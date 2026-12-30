import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import ConnectionBar from './components/ConnectionBar.jsx';
import Navbar from './components/Navbar.jsx';
import VerifyEmailBanner from './components/VerifyEmailBanner.jsx';
import { useAuth } from './context/AuthContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import LoginPage from './pages/LoginPage.jsx';
import SignupPage from './pages/SignupPage.jsx';
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx';
import ResetPasswordPage from './pages/ResetPasswordPage.jsx';
import VerifyEmailPage from './pages/VerifyEmailPage.jsx';
import JoinPage from './pages/JoinPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import MealPlanPage from './pages/MealPlanPage.jsx';
import PlanFromMenusPage from './pages/PlanFromMenusPage.jsx';
import MealPlanHistoryPage from './pages/MealPlanHistoryPage.jsx';
import MealPlanHistoryDetailPage from './pages/MealPlanHistoryDetailPage.jsx';
import GroceryListPage from './pages/GroceryListPage.jsx';
import ShoppingModePage from './pages/ShoppingModePage.jsx';
import PantryPage from './pages/PantryPage.jsx';
import UpdateKitchenPage from './pages/UpdateKitchenPage.jsx';
import FavoritesPage from './pages/FavoritesPage.jsx';
import RecipeBrowsePage from './pages/RecipeBrowsePage.jsx';
import ReceiptsPage from './pages/ReceiptsPage.jsx';
import ScanReceiptPage from './pages/ScanReceiptPage.jsx';
import CustomRecipeFormPage from './pages/CustomRecipeFormPage.jsx';

const TITLES = {
  plan: 'Meal plan',
  history: 'Past weeks',
  recipes: 'Recipes',
  grocery: 'Groceries',
  shopping: 'Shopping',
  pantry: 'Fridge and pantry',
  receipts: 'Receipts',
  favorites: 'Favorites',
  profile: 'Profile',
  login: 'Log in',
  signup: 'Create account',
  join: 'Join a kitchen',
};

/** These pages bring their own full-width layout and <main>, and have no menu. */
const STANDALONE = /^\/(login|signup|forgot-password|reset-password|verify-email|join)/;

function Shell({ children }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  if (!user || STANDALONE.test(pathname)) return children;
  return (
    <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-28 pt-6 outline-none sm:pt-9 lg:pb-16">
      {children}
    </main>
  );
}

export default function App() {
  const { user } = useAuth();
  const { pathname } = useLocation();

  useEffect(() => {
    const title = TITLES[pathname.split('/')[1]];
    document.title = title ? `${title} | NutriMetric` : 'NutriMetric';
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-screen">
      {user && (
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-yolk focus:text-on-yolk focus:p-3 focus:font-semibold">
          Skip to content
        </a>
      )}
      {!STANDALONE.test(pathname) && <Navbar />}
      {user && <ConnectionBar />}
      <VerifyEmailBanner />
      <Shell>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/join/:code" element={<JoinPage />} />
          <Route
            path="/plan"
            element={
              <ProtectedRoute>
                <MealPlanPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/plan/menus"
            element={
              <ProtectedRoute>
                <PlanFromMenusPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/history"
            element={
              <ProtectedRoute>
                <MealPlanHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/history/:id"
            element={
              <ProtectedRoute>
                <MealPlanHistoryDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/recipes"
            element={
              <ProtectedRoute>
                <RecipeBrowsePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/recipes/new"
            element={
              <ProtectedRoute>
                <CustomRecipeFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/grocery"
            element={
              <ProtectedRoute>
                <GroceryListPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/shopping"
            element={
              <ProtectedRoute>
                <ShoppingModePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pantry"
            element={
              <ProtectedRoute>
                <PantryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pantry/update"
            element={
              <ProtectedRoute>
                <UpdateKitchenPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/receipts"
            element={
              <ProtectedRoute>
                <ReceiptsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/receipts/new"
            element={
              <ProtectedRoute>
                <ScanReceiptPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/favorites"
            element={
              <ProtectedRoute>
                <FavoritesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route path="/" element={<Navigate to="/plan" replace />} />
          <Route path="*" element={<Navigate to="/plan" replace />} />
        </Routes>
      </Shell>
    </div>
  );
}
