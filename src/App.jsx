import React, { Suspense, useEffect } from 'react';
import { createBrowserRouter, RouterProvider, createRoutesFromElements, Route, Navigate, Outlet } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { WifiOff } from 'lucide-react';
import { AuthProvider } from '@/contexts/SupabaseAuthContext';
import { SearchFilterProvider } from '@/contexts/SearchFilterContext';
import { Toaster } from '@/components/ui/toaster';
import ProtectedRoute from '@/components/ProtectedRoute';
import LoadingSpinner from '@/components/LoadingSpinner';
import { useOfflineStatus } from '@/hooks/useOfflineStatus';
import InstallPrompt from '@/components/InstallPrompt';
import ScrollToTop from '@/components/ScrollToTop';
import { detectAndSaveAffiliateCode } from '@/lib/detectAndSaveAffiliateCode';
import { supabase } from '@/lib/customSupabaseClient';
import { testEdgeFunctionConnection } from '@/lib/edgeFunctionDiagnostics';
import { useAvailabilityCleanup } from '@/hooks/useAvailabilityCleanup';

// Critical paths loaded normally
import HomePage from '@/pages/HomePage';
import LoginPage from '@/pages/LoginPage';
import TenantDashboard from '@/pages/TenantDashboard';

// Non-critical paths lazy-loaded
const ManageApartment = React.lazy(() => import('@/pages/ManageApartment'));
const ManageAvailability = React.lazy(() => import('@/pages/ManageAvailability'));
const ApartmentDetails = React.lazy(() => import('@/pages/ApartmentDetails'));
const ContactPage = React.lazy(() => import('@/pages/ContactPage'));
const AuthCallback = React.lazy(() => import('@/pages/AuthCallback'));
const AuthDebug = React.lazy(() => import('@/pages/AuthDebug'));
const ResetPasswordPage = React.lazy(() => import('@/pages/ResetPasswordPage'));
const Terms = React.lazy(() => import('@/pages/Terms'));
const PrivacyPolicyPage = React.lazy(() => import('@/pages/PrivacyPolicyPage'));
const AffiliatePage = React.lazy(() => import('@/pages/AffiliatePage'));
const HowItWorks = React.lazy(() => import('@/pages/HowItWorks'));
const Pay = React.lazy(() => import('@/pages/Pay'));
const MapPage = React.lazy(() => import('@/pages/MapPage'));
const LandlordDashboard = React.lazy(() => import('@/pages/LandlordDashboard'));

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) { return { hasError: true, error }; }
  componentDidCatch(error, errorInfo) { 
    // Silently capture error
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4 text-center" dir="rtl">
          <div className="max-w-md w-full bg-white p-6 rounded-lg shadow-lg">
            <h1 className="text-2xl font-bold text-slate-900 mb-2">משהו השתבש</h1>
            <p className="text-slate-600 mb-4">אירעה שגיאה בטעינת האפליקציה. אנא נסה לרענן את העמוד.</p>
            <button onClick={() => { window.sessionStorage.removeItem('page-has-been-force-refreshed'); window.location.reload(); }} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 w-full">רענן עמוד</button>
          </div>
        </div>
      );
    }
    return this.props.children; 
  }
}

const OfflineBanner = () => {
  const isOffline = useOfflineStatus();
  if (!isOffline) return null;
  return (<div className="bg-slate-900 text-white px-4 py-2 text-center text-sm font-medium flex items-center justify-center gap-2 animate-in slide-in-from-top duration-300"><WifiOff className="w-4 h-4" /><span>אתה במצב לא מקוון. חלק מהתכונות עשויות להיות מוגבלות.</span></div>);
};

const RootLayout = () => {
  const { cleanup } = useAvailabilityCleanup();

  // Run cleanup ONLY ONCE on app initialization
  useEffect(() => {
    cleanup(true).catch(err => {
      console.error('[App] Global cleanup failed:', err);
    });
  }, []); // Empty dependency array ensures this runs only once

  return (<><ScrollToTop /><OfflineBanner /><InstallPrompt /><Suspense fallback={<LoadingSpinner />}><Outlet /></Suspense><Toaster /></>);
};

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<RootLayout />}>
      <Route path="/" element={<HomePage />} />
      <Route path="/signup" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/tenant-dashboard" element={<TenantDashboard />} />
      <Route path="/apartment/:id" element={<ApartmentDetails />} />
      <Route path="/map" element={<MapPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/how-it-works" element={<HowItWorks />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
      <Route path="/affiliate" element={<AffiliatePage />} />
      <Route path="/pay-rental/:apartmentId" element={<Pay />} />
      <Route path="/auth/callback" element={<AuthCallback />} />
      <Route path="/auth/debug" element={<AuthDebug />} />
      <Route path="/manage" element={<ProtectedRoute><ManageApartment /></ProtectedRoute>} />
      <Route path="/manage-apartment" element={<ProtectedRoute><ManageApartment /></ProtectedRoute>} />
      <Route path="/manage-availability/:apartmentId" element={<ProtectedRoute><ManageAvailability /></ProtectedRoute>} />
      <Route path="/landlord-dashboard" element={<ProtectedRoute><LandlordDashboard /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Route>
  )
);

const AppRoutes = () => {
  return <RouterProvider router={router} />;
};

function App() {
  useEffect(() => {
    detectAndSaveAffiliateCode();
  }, []);

  useEffect(() => {
    if (import.meta.env.DEV) {
      supabase.auth.getSession().then(({ data }) => {
        if (data?.session) {
          testEdgeFunctionConnection().catch(() => {});
        }
      });
    }
  }, []);

  useEffect(() => {
    const validateToken = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (session) {
          const { error } = await supabase.auth.getUser();
          
          if (error && (error.message?.includes('bad_jwt') || error.message?.includes('missing sub'))) {
            await supabase.auth.signOut();
            Object.keys(localStorage).forEach(key => {
              if (key.startsWith('sb-')) localStorage.removeItem(key);
            });
            Object.keys(sessionStorage).forEach(key => {
              if (key.startsWith('sb-')) sessionStorage.removeItem(key);
            });
          }
        }
      } catch (err) {
        // Silently capture error
      }
    };
    
    validateToken();
  }, []);

  return (
    <ErrorBoundary>
      <AuthProvider>
        <SearchFilterProvider>
          <Helmet><title>שאבעס רנט - מצא את הדירה המושלמת</title><meta name="description" content="שאבעס רנט - לוח דירות לשבת וחגים, פשוט ונוח" /><html lang="he" dir="rtl" /></Helmet>
          <AppRoutes />
        </SearchFilterProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
export default App;