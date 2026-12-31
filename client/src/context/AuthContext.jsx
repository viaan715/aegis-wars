import { createContext, useContext, useEffect, useState } from 'react';
import { api, forgetSavedAnswers, setAuthToken, whenLoggedOut } from '../api/client.js';
import { IN_CLAUDE } from '../claudePage.js';
import { forgetGeminiKey } from '../utils/gemini.js';
import { forgetMenus } from '../utils/menuPhotos.js';
import { stopReminding } from '../utils/reminders.js';

const AuthContext = createContext(null);

const STORAGE_KEY = 'plately-token';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    whenLoggedOut((token) => {
      // Another tab may have saved a newer sign-in, after changing the password.
      if (localStorage.getItem(STORAGE_KEY) === token) logout();
      else window.location.reload();
    });
    const stored = IN_CLAUDE ? 'signed in to Claude' : localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      setLoading(false);
      return;
    }
    setAuthToken(stored);
    api
      .getMe()
      .then((data) => setUser(data.user))
      .catch(() => {}) // A rejected sign-in is handled above, and a sleeping server shouldn't log anyone out.
      .finally(() => setLoading(false));
  }, []);

  function keepToken(token) {
    localStorage.setItem(STORAGE_KEY, token);
    setAuthToken(token);
  }

  function applySession(token, user) {
    forgetSavedAnswers();
    keepToken(token);
    setUser(user);
  }

  /** Both log out every other device, so this one gets a new sign-in. */
  const changePassword = async (current, next) => keepToken((await api.changePassword(current, next)).token);
  const signOutOthers = async () => keepToken((await api.signOutOthers()).token);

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
    forgetMenus();
    stopReminding().catch(console.error);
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
    <AuthContext.Provider value={{ user, loading, signup, login, loginWithGoogle, logout, refreshUser, changePassword, signOutOthers }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
