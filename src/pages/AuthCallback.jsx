import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { Loader2, AlertCircle, CheckCircle2, RefreshCw, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Helmet } from 'react-helmet';

const AuthCallback = () => {
  const navigate = useNavigate();
  const { setAuthState, signOut, isInitializing, isAuthenticated } = useAuth();
  
  const [status, setStatus] = useState('processing'); // processing | success | error | timeout
  const [errorMsg, setErrorMsg] = useState('');

  // We primarily rely on the AuthContext (via App wrapper) to handle the initial session check from the URL.
  // When this component mounts, App has already waited for isInitializing to be false.
  
  useEffect(() => {
    const handleAuthCheck = async () => {
      // If we are still initializing (shouldn't happen if App blocks, but safety first)
      if (isInitializing) return;

      // 1. Check if we are already authenticated by the context
      if (isAuthenticated) {
        setStatus('success');
        setTimeout(() => {
          navigate('/manage-apartment', { replace: true });
        }, 1500);
        return;
      }

      // 2. Recovery Flow Check
      const hash = window.location.hash;
      if (hash && hash.includes('type=recovery')) {
         // Recovery flows might need explicit handling if context didn't pick it up (though it should have)
         // But if we are here and NOT authenticated, it might mean the session set failed or needs a nudge.
         // However, usually context handles it. If we are here and not authed, something might be wrong.
         try {
             // Try one manual check just in case
             const { data, error } = await supabase.auth.getSession();
             if (error) throw error;
             
             if (data.session) {
                 setAuthState(data.session);
                 navigate('/reset-password');
                 return;
             }
         } catch (e) {
             console.error("Recovery check failed:", e);
             setStatus('error');
             setErrorMsg('שגיאה בחידוש הסיסמה. הקישור פג תוקף.');
             return;
         }
      }

      // 3. Fallback: If we aren't authenticated and no session found after init
      // It means the magic link failed, expired, or was invalid.
      if (!isAuthenticated) {
         // One final check manually to be absolutely sure
         const { data } = await supabase.auth.getSession();
         if (data.session) {
             setAuthState(data.session);
             setStatus('success');
             setTimeout(() => navigate('/manage-apartment', { replace: true }), 1500);
         } else {
             setStatus('error');
             setErrorMsg('לא נמצאה התחברות פעילה. הקישור עשוי להיות פג תוקף.');
         }
      }
    };

    handleAuthCheck();
  }, [isInitializing, isAuthenticated, navigate, setAuthState]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4" dir="rtl">
      <Helmet>
        <title>אימות התחברות | דירות לשבת</title>
      </Helmet>
      
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 text-center border border-slate-100">
        
        {status === 'processing' && (
          <div className="flex flex-col items-center gap-6 py-6 animate-in fade-in zoom-in">
            <Loader2 className="h-14 w-14 text-blue-600 animate-spin" />
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-slate-800">מאמת פרטים...</h2>
              <p className="text-slate-500 text-sm">אנא המתן בזמן שאנו בודקים את ההתחברות</p>
            </div>
          </div>
        )}

        {status === 'success' && (
          <div className="flex flex-col items-center gap-6 py-6 animate-in fade-in zoom-in">
            <div className="h-16 w-16 rounded-full bg-emerald-100 flex items-center justify-center">
              <CheckCircle2 className="h-8 w-8 text-emerald-600" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-slate-800">ההתחברות הצליחה!</h2>
              <p className="text-slate-500">מיד תועבר לאזור האישי...</p>
            </div>
          </div>
        )}

        {(status === 'error' || status === 'timeout') && (
          <div className="flex flex-col items-center gap-6 py-4 animate-in fade-in zoom-in">
            <div className="h-16 w-16 rounded-full bg-red-100 flex items-center justify-center">
              <AlertCircle className="h-8 w-8 text-red-600" />
            </div>
            
            <div className="space-y-2 w-full">
              <h2 className="text-xl font-bold text-slate-800">
                {status === 'timeout' ? 'הבדיקה ארכה זמן רב מדי' : 'שגיאה בהתחברות'}
              </h2>
              <p className="text-slate-500 text-sm px-4">
                {status === 'timeout' 
                  ? 'השרת לא הגיב בזמן סביר. בדוק את חיבור האינטרנט שלך.' 
                  : (errorMsg || 'לא הצלחנו לאמת את פרטי ההתחברות.')}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 w-full mt-4">
              <Button onClick={() => window.location.reload()} className="w-full gap-2">
                <RefreshCw className="h-4 w-4" /> נסה שוב
              </Button>
              <Button variant="outline" onClick={() => navigate('/')} className="w-full gap-2">
                <Home className="h-4 w-4" /> חזור לדף הבית
              </Button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default AuthCallback;