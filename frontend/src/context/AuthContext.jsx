import { createContext, useContext, useMemo, useState } from 'react';
import { api } from '../services/api';

const C = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('vh_user') || 'null'));
  const [busy, setBusy] = useState(false);

  async function login(email, password) {
    setBusy(true);
    try {
      const r = await api.post('/auth/login', { email, password });
      localStorage.setItem('vh_token', r.data.token);
      localStorage.setItem('vh_user', JSON.stringify(r.data.user));
      setUser(r.data.user);
      return r.data.user;
    } finally {
      setBusy(false);
    }
  }

  async function register(formData) {
    setBusy(true);
    try {
      const r = await api.post('/auth/register', formData);
      localStorage.setItem('vh_token', r.data.token);
      localStorage.setItem('vh_user', JSON.stringify(r.data.user));
      setUser(r.data.user);
      return r.data.user;
    } finally {
      setBusy(false);
    }
  }

  function logout() {
    localStorage.removeItem('vh_token');
    localStorage.removeItem('vh_user');
    setUser(null);
  }

  const value = useMemo(() => ({ user, busy, login, register, logout }), [user, busy]);

  return <C.Provider value={value}>{children}</C.Provider>;
}

export const useAuth = () => useContext(C);
