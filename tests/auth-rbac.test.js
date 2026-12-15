const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.NODE_ENV = 'test';
const app = require('../src/app');
const { setDb } = require('../src/config/db');
const { COLLECTIONS, ROLES } = require('../src/config/constants');
const { createMockDb } = require('./helpers/mockDb');

let server;
let baseUrl;
let mockDb;

test.before(async () => {
  mockDb = createMockDb();
  setDb(mockDb);
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api`;
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test.beforeEach(() => {
  mockDb.reset();
});

async function api(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, headers: res.headers, data };
}

test('Authentification : register, login, cookie httpOnly, /me et protection des routes', async () => {
  // Route privée sans token -> 401
  const unauth = await api('/etudiants');
  assert.equal(unauth.status, 401);

  // Inscription publique -> crée un étudiant (même si role=admin est tenté)
  const reg = await api('/auth/register', {
    method: 'POST',
    body: {
      nom: 'Dupont',
      prenom: 'Alice',
      email: 'alice@ecole.fr',
      password: 'Password123',
      role: 'admin',
    },
  });
  assert.equal(reg.status, 201);
  assert.equal(reg.data.data.user.role, ROLES.ETUDIANT);
  assert.equal(reg.data.data.user.passwordHash, undefined);

  const setCookie = reg.headers.get('set-cookie');
  assert.ok(setCookie && setCookie.includes('HttpOnly'));

  // Connexion
  const login = await api('/auth/login', {
    method: 'POST',
    body: { email: 'alice@ecole.fr', password: 'Password123' },
  });
  assert.equal(login.status, 200);
  const token = login.data.data.token;

  // Accès /auth/me avec token
  const me = await api('/auth/me', { token });
  assert.equal(me.status, 200);
  assert.equal(me.data.data.user.email, 'alice@ecole.fr');

  // Un étudiant ne peut pas accéder à la liste globale des utilisateurs (Admin only -> 403)
  const usersRes = await api('/users', { token });
  assert.equal(usersRes.status, 403);

  // Un étudiant ne peut pas supprimer une formation (Admin only -> 403)
  const delFormation = await api('/formations/507f1f77bcf86cd799439011', {
    method: 'DELETE',
    token,
  });
  assert.equal(delFormation.status, 403);
});

test('Protection anti-injection NoSQL sur /auth/login', async () => {
  await api('/auth/register', {
    method: 'POST',
    body: {
      nom: 'Martin',
      prenom: 'Bob',
      email: 'bob@ecole.fr',
      password: 'Password123',
    },
  });

  const attack = await api('/auth/login', {
    method: 'POST',
    body: {
      email: { $ne: null },
      password: { $gt: '' },
    },
  });
  assert.equal(attack.status, 400);
});
