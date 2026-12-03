import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/lib/auth';
import { PageLoader } from '@/components/States';
import { ToastManager } from '@/components/Toast';
import { PublicHeader, PublicFooter } from '@/components/Layout';
import Home from '@/pages/Home';
import FindHouse from '@/pages/FindHouse';
import PropertyDetails from '@/pages/PropertyDetails';
import About from '@/pages/About';
import Login from '@/pages/Login';
import Signup from '@/pages/Signup';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import PrivacyPolicy from '@/pages/PrivacyPolicy';
import Terms from '@/pages/Terms';
import NotFound from '@/pages/NotFound';
import DashboardLayout from '@/pages/dashboard/DashboardLayout';
import Overview from '@/pages/dashboard/Overview';
import SavedHomes from '@/pages/dashboard/SavedHomes';
import MyRequests from '@/pages/dashboard/MyRequests';
import Messages from '@/pages/dashboard/Messages';
import ProfileSettings from '@/pages/dashboard/ProfileSettings';
import MyProperties from '@/pages/dashboard/MyProperties';
import PropertyForm from '@/pages/dashboard/PropertyForm';
import RentalRequests from '@/pages/dashboard/RentalRequests';
import Tenants from '@/pages/dashboard/Tenants';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />
      <main className="flex-1">{children}</main>
      <PublicFooter />
    </div>
  );
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { session, profile, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader label="Checking your session…" />;
  if (!session) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (!profile) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center px-4">
        <div className="card max-w-md p-8 text-center">
          <h2 className="text-lg font-semibold text-navy-900">Almost there</h2>
          <p className="mt-2 text-sm text-navy-500">
            Your account is ready, but your HomePoint profile is still being set up. Please try signing in again in a
            moment.
          </p>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}

function RequireRole({ role, children }: { role: 'tenant' | 'landlord'; children: React.ReactNode }) {
  const { profile } = useAuth();
  if (profile && profile.role !== role) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <ToastManager />
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<PublicShell><Home /></PublicShell>} />
          <Route path="/find-house" element={<PublicShell><FindHouse /></PublicShell>} />
          <Route path="/property/:id" element={<PublicShell><PropertyDetails /></PublicShell>} />
          <Route path="/about" element={<PublicShell><About /></PublicShell>} />
          <Route path="/privacy" element={<PublicShell><PrivacyPolicy /></PublicShell>} />
          <Route path="/terms" element={<PublicShell><Terms /></PublicShell>} />
          <Route path="/login" element={<PublicShell><Login /></PublicShell>} />
          <Route path="/signup" element={<PublicShell><Signup /></PublicShell>} />
          <Route path="/forgot-password" element={<PublicShell><ForgotPassword /></PublicShell>} />
          <Route path="/reset-password" element={<PublicShell><ResetPassword /></PublicShell>} />

          <Route
            path="/dashboard"
            element={
              <RequireAuth>
                <DashboardLayout />
              </RequireAuth>
            }
          >
            <Route index element={<Overview />} />
            <Route
              path="saved"
              element={
                <RequireRole role="tenant">
                  <SavedHomes />
                </RequireRole>
              }
            />
            <Route
              path="requests"
              element={
                <RequireRole role="tenant">
                  <MyRequests />
                </RequireRole>
              }
            />
            <Route
              path="properties"
              element={
                <RequireRole role="landlord">
                  <MyProperties />
                </RequireRole>
              }
            />
            <Route
              path="properties/add"
              element={
                <RequireRole role="landlord">
                  <PropertyForm />
                </RequireRole>
              }
            />
            <Route
              path="properties/:id/edit"
              element={
                <RequireRole role="landlord">
                  <PropertyForm />
                </RequireRole>
              }
            />
            <Route
              path="incoming-requests"
              element={
                <RequireRole role="landlord">
                  <RentalRequests />
                </RequireRole>
              }
            />
            <Route
              path="tenants"
              element={
                <RequireRole role="landlord">
                  <Tenants />
                </RequireRole>
              }
            />
            <Route path="messages" element={<Messages />} />
            <Route path="messages/:partnerId" element={<Messages />} />
            <Route path="profile" element={<ProfileSettings />} />
          </Route>

          <Route path="*" element={<PublicShell><NotFound /></PublicShell>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
