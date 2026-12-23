import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { showAuthSuccess, showError } from '../utils/feedback';
import { createId, readJSON, removeKey, STORAGE_KEYS, writeJSON } from '../utils/storage';

const AuthContext = createContext(null);

const stripPassword = ({ password, ...safeUser }) => safeUser;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [savedUsers, savedSession] = await Promise.all([
          readJSON(STORAGE_KEYS.users, []),
          readJSON(STORAGE_KEYS.session, null),
        ]);
        if (!active) return;
        setUsers(savedUsers);
        setUser(savedSession);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const register = useCallback(async ({ name, email, phone, password }) => {
    setError(null);
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      const message = 'Email already registered';
      setError(message);
      showError('Registration failed', message);
      return { ok: false, error: message };
    }
    const newUser = {
      id: createId('user'),
      name: String(name || '').trim(),
      email: normalizedEmail,
      phone: String(phone || '').trim(),
      password,
      location: 'Maple Street',
      photo: null,
      createdAt: new Date().toISOString(),
    };
    const nextUsers = [...users, newUser];
    await writeJSON(STORAGE_KEYS.users, nextUsers);
    const safeUser = stripPassword(newUser);
    await writeJSON(STORAGE_KEYS.session, safeUser);
    setUsers(nextUsers);
    setUser(safeUser);
    showAuthSuccess('Account created!', `Welcome to ToolShare, ${safeUser.name}. You can now borrow and list tools.`);
    return { ok: true, user: safeUser };
  }, [users]);

  const login = useCallback(async ({ email, password }) => {
    setError(null);
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const found = users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!found) {
      const message = 'No account found for this email';
      setError(message);
      showError('Login failed', message);
      return { ok: false, error: message };
    }
    if (found.password !== password) {
      const message = 'Wrong password';
      setError(message);
      showError('Login failed', message);
      return { ok: false, error: message };
    }
    const safeUser = stripPassword(found);
    await writeJSON(STORAGE_KEYS.session, safeUser);
    setUser(safeUser);
    showAuthSuccess('Welcome back!', `Signed in as ${safeUser.name}.`);
    return { ok: true, user: safeUser };
  }, [users]);

  const updateProfile = useCallback(async (updates) => {
    if (!user) return { ok: false, error: 'Not signed in' };
    const updatedUser = { ...user, ...updates };
    const nextUsers = users.map((u) => (u.id === user.id ? { ...u, ...updates } : u));
    await Promise.all([
      writeJSON(STORAGE_KEYS.users, nextUsers),
      writeJSON(STORAGE_KEYS.session, updatedUser),
    ]);
    setUsers(nextUsers);
    setUser(updatedUser);
    return { ok: true, user: updatedUser };
  }, [user, users]);

  const logout = useCallback(async () => {
    await removeKey(STORAGE_KEYS.session);
    setUser(null);
    setError(null);
  }, []);

  const value = useMemo(
    () => ({ user, users, loading, error, setError, register, login, logout, updateProfile }),
    [user, users, loading, error, register, login, logout, updateProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export default AuthContext;
