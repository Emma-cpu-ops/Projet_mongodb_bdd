import { createContext, useContext, useEffect, useState } from 'react';
import { authService } from '../api/services';
import { clearToken, getToken, setToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Au chargement : si un jeton existe, on récupère l'utilisateur courant
  useEffect(() => {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    authService.me()
      .then(setUser)
      .catch(() => clearToken())
      .finally(() => setLoading(false));
  }, []);

  // Jeton expiré ou invalide (réponse 401) : on déconnecte
  useEffect(() => {
    const onExpired = () => {
      clearToken();
      setUser(null);
    };
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, []);

  const login = async (email, password) => {
    const { token, user: u } = await authService.login(email, password);
    setToken(token);
    setUser(u);
    return u;
  };

  const logout = async () => {
    try { await authService.logout(); } catch { /* pas grave */ }
    clearToken();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
