import { createContext, useContext, useEffect, useState } from 'react';
import { api, forgetSavedAnswers, setAuthToken } from '../api/client.js';
import { IN_CLAUDE } from '../claudePage.js';
import { forgetGeminiKey } from '../utils/gemini.js';

const AuthContext = createContext(null);

const STORAGE_KEY = 'plately-token';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = IN_CLAUDE ? 'signed in to Claude' : localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      setLoading(false);
      return;
    }
    setAuthToken(stored);
    api
      .getMe()
      .then((data) => setUser(data.user))
      .catch((err) => {
        // Only a rejected token should sign someone out, not a sleeping server.
        if (err.status !== 401) return;
        logout();
      })
      .finally(() => setLoading(false));
  }, []);

  function applySession(token, user) {
    forgetSavedAnswers();
    localStorage.setItem(STORAGE_KEY, token);
    setAuthToken(token);
    setUser(user);
  }

  async function signup(payload) {
    const data = await api.signup(payload);
    applySession(data.token, data.user);
  }

  async function login(payload) {
    const data = await api.login(payload);
    applySession(data.token, data.user);
  }

  async function loginWithGoogle(credential) {
    const data = await api.loginWithGoogle(credential);
    applySession(data.token, data.user);
  }

  function logout() {
    forgetSavedAnswers();
    forgetGeminiKey();
    localStorage.removeItem(STORAGE_KEY);
    setAuthToken(null);
    setUser(null);
  }

  async function refreshUser() {
    const data = await api.getMe();
    setUser(data.user);
    return data.user;
  }

  return (
    <AuthContext.Provider value={{ user, loading, signup, login, loginWithGoogle, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
