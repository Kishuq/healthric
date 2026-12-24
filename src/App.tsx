import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import LoadingSpinner from "./components/LoadingSpinner";
import DashboardLayout from "./components/DashboardLayout";
import CookieBanner from "./components/CookieBanner";
import ErrorBoundary from "./components/ErrorBoundary";
import InstallAppBanner from "./components/InstallAppBanner";

// Route-level code splitting
const LandingPage = lazy(() => import("./pages/LandingPage"));
const Login = lazy(() => import("./pages/Login"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const UpdatePassword = lazy(() => import("./pages/UpdatePassword"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const ScanMeal = lazy(() => import("./pages/ScanMeal"));
const History = lazy(() => import("./pages/History"));
const Goals = lazy(() => import("./pages/Goals"));
const Settings = lazy(() => import("./pages/Settings"));
const ProfessionalDashboard = lazy(() => import("./pages/ProfessionalDashboard"));
const InviteClients = lazy(() => import("./pages/InviteClients"));
const AcceptInvite = lazy(() => import("./pages/AcceptInvite"));
const MealSolver = lazy(() => import("./pages/MealSolver"));
const FridgePlanner = lazy(() => import("./pages/FridgePlanner"));
const FoodQuiz = lazy(() => import("./pages/FoodQuiz"));
const MenuScan = lazy(() => import("./pages/MenuScan"));
const SocialBattles = lazy(() => import("./pages/SocialBattles"));
const Recipes = lazy(() => import("./pages/Recipes"));
const Assistant = lazy(() => import("./pages/Assistant"));
const MealPlanner = lazy(() => import("./pages/MealPlanner"));
const CompareFoods = lazy(() => import("./pages/CompareFoods"));
const LegalPage = lazy(() => import("./pages/LegalPage"));

function RequireAuth({ children }: { children: JSX.Element }) {
  const { session, loading } = useAuth();
  if (loading) return <LoadingSpinner fullPage text="Loading..." />;
  if (!session) return <Navigate to="/login" replace />;
  return children;
}

/** Redirect already-logged-in users away from public pages */
function PublicOnly({ children }: { children: JSX.Element }) {
  const { session, loading } = useAuth();
  if (loading) return <LoadingSpinner fullPage text="Loading..." />;
  if (session) return <Navigate to="/app" replace />;
  return children;
}

function HomeRouter() {
  // Route to the right experience based on role — the frontend routing
  // is just UX convenience. The real enforcement is RLS: even if a
  // client somehow loaded ProfessionalDashboard, the queries would
  // return nothing because they aren't in anyone's client_professional_links.
  const { profile, loading } = useAuth();
  if (loading) return <LoadingSpinner fullPage text="Loading..." />;
  if (profile?.role === "professional") return <ProfessionalDashboard />;
  return <Dashboard />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
        <Suspense fallback={<LoadingSpinner fullPage text="Loading..." />}>
          <Routes>
            {/* Public routes */}
            <Route
              path="/"
              element={
                <PublicOnly>
                  <LandingPage />
                </PublicOnly>
              }
            />
            <Route
              path="/login"
              element={
                <PublicOnly>
                  <Login />
                </PublicOnly>
              }
            />
            <Route
              path="/reset-password"
              element={
                <PublicOnly>
                  <ResetPassword />
                </PublicOnly>
              }
            />
            {/* Update password uses the recovery token from the email link.
                It needs to be accessible even with a temporary session. */}
            <Route path="/update-password" element={<UpdatePassword />} />

            {/* Accept invite — accessible by anyone (handles own auth checks) */}
            <Route path="/invite/:token" element={<AcceptInvite />} />

            {/* Legal pages */}
            <Route path="/privacy" element={<LegalPage type="privacy" />} />
            <Route path="/terms" element={<LegalPage type="terms" />} />

            {/* Authenticated routes — wrapped in sidebar layout */}
            <Route
              path="/app"
              element={
                <RequireAuth>
                  <DashboardLayout />
                </RequireAuth>
              }
            >
              <Route index element={<HomeRouter />} />
              <Route path="scan" element={<ScanMeal />} />
              <Route path="history" element={<History />} />
              <Route path="goals" element={<Goals />} />
              <Route path="solver" element={<MealSolver />} />
              <Route path="fridge" element={<FridgePlanner />} />
              <Route path="quiz" element={<FoodQuiz />} />
              <Route path="menu-scan" element={<MenuScan />} />
              <Route path="battles" element={<SocialBattles />} />
              <Route path="recipes" element={<Recipes />} />
              <Route path="assistant" element={<Assistant />} />
              <Route path="planner" element={<MealPlanner />} />
              <Route path="compare" element={<CompareFoods />} />
              <Route path="settings" element={<Settings />} />
              <Route path="invite" element={<InviteClients />} />
            </Route>

            {/* Catch-all redirect */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        <CookieBanner />
        <InstallAppBanner />
      </BrowserRouter>
    </AuthProvider>
    </ThemeProvider>
    </ErrorBoundary>
  );
}

