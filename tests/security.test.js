const test = require('node:test');
const assert = require('node:assert/strict');
const { escapeHtml, sanitizeNoSql, isValidObjectId } = require('../src/utils/security');
const { validateEmail, validatePassword, validateNote } = require('../src/utils/validators');

test('Sécurité XSS : escapeHtml neutralise les balises HTML et scripts', () => {
  const payload = `<script>alert("XSS")</script> & 'test'`;
  const escaped = escapeHtml(payload);
  assert.equal(
    escaped,
    '&lt;script&gt;alert(&quot;XSS&quot;)&lt;&#x2F;script&gt; &amp; &#39;test&#39;'
  );
});

test('Sécurité NoSQL : sanitizeNoSql supprime les opérateurs $ et clés avec .', () => {
  const malicious = {
    email: { $ne: null },
    password: { $gt: '' },
    'profile.role': 'admin',
    nested: {
      $where: '1 == 1',
      ok: 'valeur_saine',
    },
  };

  const cleaned = sanitizeNoSql(malicious);
  assert.deepEqual(cleaned, {
    email: {},
    password: {},
    nested: { ok: 'valeur_saine' },
  });
});

test('Validation ObjectId : rejette les identifiants malformés', () => {
  assert.equal(isValidObjectId('507f1f77bcf86cd799439011'), true);
  assert.equal(isValidObjectId('invalid-id'), false);
  assert.equal(isValidObjectId('12345'), false);
});

test('Validateurs : email, mot de passe et note [0..20]', () => {
  assert.equal(validateEmail('  Etudiant@Ecole.FR '), 'etudiant@ecole.fr');
  assert.throws(() => validateEmail('not-an-email'), /Format d'email invalide/);

  assert.equal(validatePassword('Securite2026'), 'Securite2026');
  assert.throws(() => validatePassword('court1'), /entre 8 et 128/);
  assert.throws(() => validatePassword('sanschiffre'), /au moins une lettre et un chiffre/);

  assert.equal(validateNote(15.5), 15.5);
  assert.equal(validateNote(0), 0);
  assert.equal(validateNote(20), 20);
  assert.throws(() => validateNote(-1), /compris entre 0 et 20/);
  assert.throws(() => validateNote(21), /compris entre 0 et 20/);
});
