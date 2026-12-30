const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

let authToken = null;
let onLoggedOut = () => {};
let lastChange = 0;

export function setAuthToken(token) {
  authToken = token;
}

/** Calls `handler` with the sign-in that the server no longer accepts. */
export function whenLoggedOut(handler) {
  onLoggedOut = handler;
}

/** Removes what the last person or the last kitchen left on this device (public/sw.js, utils/waitingTicks.js). */
export function forgetSavedAnswers() {
  localStorage.removeItem('plately-ticks');
  return window.caches?.delete('nutrimetric-answers');
}

async function request(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = authToken;
  if (token) headers.Authorization = `Bearer ${token}`;

  const url = `${API_BASE_URL}${path}`;
  let res;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: Date.now() - lastChange < 15000 ? 'reload' : 'default', // see public/sw.js
    });
  } catch (err) {
    console.error(`Network error calling ${method} ${url}:`, err);
    throw new Error("Couldn't reach NutriMetric. Check your connection and try again.");
  }

  if (res.ok && method !== 'GET') lastChange = Date.now();
  if (res.status === 204) return null;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token && token === authToken) onLoggedOut(token);
    const err = new Error(data.error || 'Something went wrong. Try again in a moment.');
    err.status = res.status;
    throw err;
  }
  if (res.headers.get('X-Saved')) data.saved = true; // No connection: this is the copy from last time.
  return data;
}

export const api = {
  signup: (payload) => request('/auth/signup', { method: 'POST', body: payload }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload }),
  loginWithGoogle: (credential) => request('/auth/google', { method: 'POST', body: { credential } }),
  resendVerification: () => request('/auth/resend-verification', { method: 'POST' }),
  verifyEmail: (token) => request('/auth/verify-email', { method: 'POST', body: { token } }),
  forgotPassword: (email) => request('/auth/forgot-password', { method: 'POST', body: { email } }),
  resetPassword: (token, password) =>
    request('/auth/reset-password', { method: 'POST', body: { token, password } }),
  changePassword: (currentPassword, password) =>
    request('/auth/change-password', { method: 'POST', body: { currentPassword, password } }),
  signOutOthers: () => request('/auth/sign-out-others', { method: 'POST' }),

  getMe: () => request('/profile/me'),
  updateMe: (payload) => request('/profile/me', { method: 'PATCH', body: payload }),
  getDiets: () => request('/profile/diets'),

  getRecipes: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
    return request(`/recipes${qs ? `?${qs}` : ''}`);
  },
  getRecipe: (id) => request(`/recipes/${id}`),
  createCustomRecipe: (payload) => request('/recipes', { method: 'POST', body: payload }),
  deleteCustomRecipe: (id) => request(`/recipes/${id}`, { method: 'DELETE' }),

  getRatings: () => request('/ratings'),
  setRating: (recipeId, rating) => request(`/ratings/${recipeId}`, { method: 'PUT', body: { rating } }),
  clearRating: (recipeId) => request(`/ratings/${recipeId}`, { method: 'DELETE' }),

  // The server can't know what day it is where the person is.
  generateMealPlan: (template) =>
    request('/mealplans/generate', { method: 'POST', body: { template, today: new Date().toLocaleDateString('en-CA') } }),
  saveMealPlan: (meals, recipes) =>
    request('/mealplans', { method: 'POST', body: { meals, recipes, today: new Date().toLocaleDateString('en-CA') } }),
  getCurrentMealPlan: () => request('/mealplans/current'),
  getMealPlanHistory: () => request('/mealplans/history'),
  getMealPlanById: (id) => request(`/mealplans/${id}`),
  swapMeal: (dayIndex, mealType) =>
    request(`/mealplans/current/items/${dayIndex}/${mealType}`, { method: 'PATCH' }),
  swapMealPositions: (mealType, dayIndexA, dayIndexB) =>
    request('/mealplans/current/items/swap-positions', {
      method: 'PATCH',
      body: { mealType, dayIndexA, dayIndexB },
    }),

  getGroceryList: () => request('/grocery/current'),
  toggleGroceryItem: (id, checked) =>
    request(`/grocery/items/${id}`, { method: 'PATCH', body: { checked } }),

  addExtra: (name) => request('/grocery/extras', { method: 'POST', body: { name } }),
  toggleExtra: (id, checked) => request(`/grocery/extras/${id}`, { method: 'PATCH', body: { checked } }),
  deleteExtra: (id) => request(`/grocery/extras/${id}`, { method: 'DELETE' }),
  setTrip: (shopOn, emailAt, remindAt) => request('/grocery/trip', { method: 'PUT', body: { shopOn, emailAt, remindAt } }),
  clearTrip: () => request('/grocery/trip', { method: 'DELETE' }),
  getReminderKey: () => request('/grocery/reminders'),
  remindDevice: (endpoint, remindAt) => request('/grocery/reminders', { method: 'PUT', body: { endpoint, remindAt } }),
  emailList: (to) => request('/email', { method: 'POST', body: { to } }), // only in the page inside Claude

  getReceipts: () => request('/receipts'),
  parseReceipt: (text) => request('/receipts/parse', { method: 'POST', body: { text } }),
  saveReceipt: (receipt) => request('/receipts', { method: 'POST', body: receipt }),
  deleteReceipt: (id) => request(`/receipts/${id}`, { method: 'DELETE' }),

  getPantry: () => request('/pantry'),
  addPantryItem: (payload) => request('/pantry', { method: 'POST', body: payload }),
  updatePantry: (items, usedUp) => request('/pantry', { method: 'PUT', body: { items, usedUp } }),
  updatePantryItem: (id, changes) => request(`/pantry/${id}`, { method: 'PATCH', body: changes }),
  usedUpPantryItem: (id) => request(`/pantry/${id}/used-up`, { method: 'POST' }),
  deletePantryItem: (id) => request(`/pantry/${id}`, { method: 'DELETE' }),

  getKitchen: () => request('/kitchen'),
  createInvite: () => request('/kitchen/invites', { method: 'POST' }),
  getInvite: (code) => request(`/kitchen/invites/${encodeURIComponent(code)}`),
  joinKitchen: (code) => request('/kitchen/join', { method: 'POST', body: { code } }),
  removeMember: (id) => request(`/kitchen/members/${id}`, { method: 'DELETE' }),

  getFavorites: () => request('/favorites'),
  addFavorite: (recipeId) => request('/favorites', { method: 'POST', body: { recipeId } }),
  removeFavorite: (recipeId) => request(`/favorites/${recipeId}`, { method: 'DELETE' }),

  sendToInstacart: () => request('/instacart/send', { method: 'POST' }),
};
