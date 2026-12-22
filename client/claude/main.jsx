import React, { useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { MemoryRouter, useLocation } from 'react-router-dom';
import App from '../src/App.jsx';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import '../src/index.css';
import { startBackend } from './backend.js';

const LAST_PAGE = 'plately-page';
const status = document.getElementById('status');

// Allowing the camera reloads the page, so remember where the person was.
function RememberPage() {
  const { pathname } = useLocation();
  useEffect(() => {
    try {
      sessionStorage.setItem(LAST_PAGE, pathname);
    } catch {
      // Not every browser allows it here; the page then opens on the plan.
    }
  }, [pathname]);
  return null;
}

function lastPage() {
  try {
    return sessionStorage.getItem(LAST_PAGE);
  } catch {
    return null;
  }
}

async function start() {
  const slow = setTimeout(() => (status.textContent = 'Still opening your kitchen. Check your connection if this goes on.'), 10000);
  try {
    const db = await window.claude?.use('db');
    if (!db) throw new Error('no database in this view');
    const isNew = await startBackend(db);
    ReactDOM.createRoot(document.getElementById('root')).render(
      <React.StrictMode>
        <MemoryRouter initialEntries={[lastPage() ?? (isNew ? '/profile' : '/plan')]}>
          <RememberPage />
          <AuthProvider>
            <App />
          </AuthProvider>
        </MemoryRouter>
      </React.StrictMode>
    );
  } catch (err) {
    console.error(err);
    status.textContent = "Your saved kitchen can't be opened here. Sign in to Claude, then open this page again.";
  } finally {
    clearTimeout(slow);
  }
}

start();
