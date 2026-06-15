import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, CheckCircle2, Eye, EyeOff, Loader2, AlertCircle, Mail, TerminalSquare, X, RefreshCw } from 'lucide-react';
import { supabase } from '@/lib/customSupabaseClient';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Helmet } from 'react-helmet';
import { useToast } from '@/components/ui/use-toast';

/*
  SUPABASE CONFIGURATION VERIFICATION CHECKLIST:
  1. Email Templates → Password Reset: Verify redirect URL format is {{ .SiteURL }}/reset-password?token_hash={{ .TokenHash }}&type=recovery
  2. Auth Settings → URL Configuration: Verify redirect URLs include http://localhost:5173/reset-password and production URL
  3. Auth Settings → PKCE: Verify PKCE is enabled
  4. Auth Settings → Session Settings: Verify session storage is localStorage
*/

const ResetPasswordPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState(null);
  const [activeSession, setActiveSession] = useState(null);

  const [updating, setUpdating] = useState(false);
  const [updateMessage, setUpdateMessage] = useState('שמור סיסמה חדשה');
  const [error, setError] = useState(null);
  const [detailedError, setDetailedError] = useState(null);
  const [success, setSuccess] = useState(false);

  // --- DEBUG STATE ---
  const [debugLogs, setDebugLogs] = useState([]);
  const [showDebug, setShowDebug] = useState(true);

  const logDebug = useCallback((message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit', fractionalSecondDigits: 3 });
    console.log(`[DEBUG ${type.toUpperCase()}] ${timestamp}: ${message}`);
    setDebugLogs(prev => {
      const newLogs = [...prev, { id: Math.random().toString(36).substr(2, 9), timestamp, message, type }];
      return newLogs.slice(-30);
    });
  }, []);

  // Process recovery token on mount
  useEffect(() => {
    let mounted = true;

    const processRecovery = async () => {
      try {
        logDebug("ResetPasswordPage mounted - checking for recovery token", "info");

        // Robust URL parsing for Safari (which often uses hash) + Chrome
        let token_hash = null;
        let type = null;

        const searchParams = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(window.location.hash.substring(1));

        // Primary checks
        token_hash = searchParams.get('token_hash') || hashParams.get('token_hash') ||
          searchParams.get('code') || hashParams.get('code');
        type = searchParams.get('type') || hashParams.get('type');

        // Extra Safari safety: if token is buried in full hash
        if (!token_hash && window.location.hash) {
          const fullHash = window.location.hash.substring(1);
          const allHashParams = new URLSearchParams(fullHash);
          token_hash = allHashParams.get('token_hash') || allHashParams.get('code') ||
            allHashParams.get('access_token');
          type = allHashParams.get('type') || type;
        }

        logDebug(`URL params: { token_hash: ${!!token_hash}, type: '${type}' }`, "info");

        if (!token_hash) {
          logDebug("No token_hash or code found in URL.", "warning");

          // Fallback: check if we ALREADY have an active session
          const { data: { session } } = await supabase.auth.getSession();
          if (session && mounted) {
            logDebug("Found existing valid session without token.", "success");
            setEmail(session.user.email);
            setActiveSession(session);
            setSessionError(null);
            setLoading(false);
            return;
          }

          if (mounted) {
            setSessionError("לא נמצא קישור תקין לאיפוס סיסמה. ייתכן שהקישור פג תוקף.");
            setLoading(false);
          }
          return;
        }

        if (type && type !== 'recovery' && !window.location.pathname.includes('reset-password')) {
          logDebug(`Invalid type for reset password: ${type}`, "error");
          if (mounted) {
            setSessionError("סוג בקשה אינו תקין. אנא בקש איפוס סיסמה מחדש.");
            setLoading(false);
          }
          return;
        }

        logDebug("Recovery token_hash found - proceeding with verifyOtp", "info");

        // Use modern Supabase method for password reset
        const { data, error } = await supabase.auth.verifyOtp({
          token_hash,
          type: 'recovery'
        });

        if (!mounted) return;

        if (error) {
          logDebug(`verifyOtp failed: ${error.message}`, "error");
          setSessionError("הקישור לאיפוס סיסמה פג תוקף או אינו תקין. אנא בקש קישור חדש.");
        } else if (data?.session || data?.user) {
          logDebug(`Recovery verification successful: ${data.session?.user?.email || data.user?.email}`, "success");

          setEmail(data.session?.user?.email || data.user?.email);
          setActiveSession(data.session || { user: data.user });
          setSessionError(null);

          // Clean URL (remove query params and hash)
          window.history.replaceState({}, document.title, window.location.pathname);
        } else {
          logDebug("Verification completed but no session/user returned", "warning");
          setSessionError("אירעה שגיאה בקריאת הקישור. אנא נסה שנית.");
        }

      } catch (err) {
        console.error("Critical error during recovery:", err);
        if (mounted) {
          logDebug(`Exception during verifyOtp: ${err.message}`, "error");
          setSessionError("שגיאת מערכת. אנא רענן את העמוד או בקש קישור חדש.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    processRecovery();

    return () => { mounted = false; };
  }, [logDebug]);

  const handleUpdatePassword = async (e) => {
    if (e && e.preventDefault) e.preventDefault();

    setError(null);
    setDetailedError(null);

    try {
      // ✅ VALIDATION: Check passwords match
      if (!newPassword || !confirmPassword) {
        setError('אנא הזן סיסמה ואימות סיסמה.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setError('הסיסמאות אינן תואמות.');
        return;
      }

      // ✅ VALIDATION: Check minimum password length (Supabase requires min 6 chars)
      if (newPassword.length < 6) {
        setError('הסיסמה חייבת להכיל לפחות 6 תווים.');
        return;
      }

      // ✅ SAFETY GUARD: Verify active session exists before updateUser
      if (!activeSession) {
        setError('לא נמצא חיבור פעיל (Session). אנא טען את העמוד מחדש דרך הקישור באימייל.');
        logDebug('No active session - cannot update password', 'error');
        return;
      }

      // ✅ SAFETY GUARD: Double-check user exists
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        setError('Session expired. Please request a new password reset link.');
        logDebug(`User session error: ${userError?.message || 'No user found'}`, 'error');
        return;
      }

      // ✅ VALIDATION: Password is not empty (redundant but explicit)
      if (!newPassword || newPassword.trim() === '') {
        setError('הסיסמה לא יכולה להיות ריקה.');
        return;
      }

      setUpdating(true);
      setUpdateMessage('שומר סיסמה חדשה...');

      // ✅ SAFE: Call updateUser with all guards in place
      // This is an EXPLICIT user action (password reset form), so updateUser is appropriate here
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (updateError) {
        // ✅ FIXED: Show actual Supabase error message, not generic
        setError(updateError.message || 'Failed to update password. Please try again.');
        console.error('Password update error:', updateError);
        logDebug(`updateUser failed: ${updateError.message}`, 'error');
        return;
      }

      logDebug('Password updated successfully', 'success');

      toast({
        title: "הסיסמה עודכנה בהצלחה",
        description: "כעת תוכל להתחבר עם הסיסמה החדשה. מועבר לפרופיל...",
      });

      setSuccess(true);
      setTimeout(() => navigate('/manage'), 1500);

    } catch (err) {
      // ✅ FIXED: Show actual error message, log full error
      setError(err.message || 'An unexpected error occurred');
      console.error('Reset password exception:', err);
      logDebug(`Exception during password update: ${err.message}`, 'error');
    } finally {
      setUpdating(false);
      setUpdateMessage('שמור סיסמה חדשה');
    }
  };

  const getLogColor = (type) => {
    switch (type) {
      case 'success': return 'text-emerald-400';
      case 'error': return 'text-red-400';
      case 'warning': return 'text-yellow-400';
      default: return 'text-blue-400';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-slate-50 to-emerald-50 flex flex-col justify-center items-center py-16 px-4 relative" dir="rtl">
      <Helmet>
        <title>איפוס סיסמה - שאבעס רנט</title>
      </Helmet>

      {/* FIXED DEBUG LOGGER UI AT BOTTOM RIGHT */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end pointer-events-none" dir="ltr">
        <AnimatePresence>
          {showDebug && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              className="bg-slate-900/95 backdrop-blur-sm text-slate-200 p-3 rounded-xl shadow-2xl border border-slate-700 w-[90vw] sm:w-[420px] mb-3 overflow-hidden flex flex-col pointer-events-auto"
            >
              <div className="flex justify-between items-center mb-2 border-b border-slate-700/50 pb-2">
                <div className="flex items-center gap-2">
                  <TerminalSquare className="w-4 h-4 text-slate-400" />
                  <h3 className="font-bold text-white text-xs">Auth Diagnostics</h3>
                </div>
                <button onClick={() => setShowDebug(false)} className="text-slate-400 hover:text-white transition-colors bg-slate-800 p-1 rounded-md">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-1 overflow-y-auto max-h-60 font-mono text-[11px] pr-2 scrollbar-thin scrollbar-thumb-slate-600 scrollbar-track-transparent flex flex-col-reverse">
                <div className="flex flex-col gap-1.5">
                  {debugLogs.length === 0 && <div className="text-slate-500 italic">Waiting for events...</div>}
                  {debugLogs.map(log => (
                    <div key={log.id} className={`flex items-start gap-1.5 ${getLogColor(log.type)} leading-tight`}>
                      <span className="text-slate-500 shrink-0 opacity-75">[{log.timestamp.split(' ')[0]}]</span>
                      <span className="break-words">{log.message}</span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {!showDebug && (
          <button
            onClick={() => setShowDebug(true)}
            className="flex items-center justify-center w-10 h-10 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-full transition-colors shadow-lg border border-slate-600 pointer-events-auto group"
            title="Show Diagnostics"
          >
            <TerminalSquare className="w-5 h-5 group-hover:scale-110 transition-transform" />
          </button>
        )}
      </div>

      <div className="w-full flex-1 flex flex-col justify-center items-center max-w-lg z-10 relative pb-12 sm:pb-0">
        {loading ? (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center p-8 bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border border-slate-100 w-full"
          >
            <Loader2 className="w-12 h-12 animate-spin text-emerald-600 mb-6" />
            <p className="text-slate-700 font-medium text-lg">מאמת את הקישור שלך...</p>
            <p className="text-slate-500 text-sm mt-2">אנא המתן מספר שניות</p>
          </motion.div>
        ) : sessionError && !success ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="bg-white p-8 sm:p-10 rounded-2xl shadow-xl border border-red-100 w-full text-center"
          >
            <div className="bg-red-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertCircle className="w-10 h-10 text-red-500" />
            </div>
            <h2 className="text-2xl font-bold text-slate-800 mb-3">שגיאה באימות הקישור</h2>
            <p className="text-slate-600 mb-8 text-base leading-relaxed">{sessionError}</p>
            <div className="flex flex-col gap-3">
              <Button onClick={() => window.location.reload()} className="w-full h-12 text-base bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-md transition-all gap-2">
                <RefreshCw className="w-4 h-4" /> נסה לטעון מחדש
              </Button>
              <Button variant="outline" onClick={() => navigate('/login')} className="w-full h-12 text-base rounded-xl transition-all">
                חזרה לעמוד ההתחברות
              </Button>
            </div>
          </motion.div>
        ) : success ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            className="bg-white p-8 sm:p-10 rounded-2xl shadow-xl border border-emerald-100 w-full text-center"
          >
            <div className="bg-emerald-50 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-12 h-12 text-emerald-500" />
            </div>
            <h2 className="text-3xl font-bold text-slate-800 mb-3">הסיסמה שונתה בהצלחה!</h2>
            <p className="text-slate-600 text-lg mb-2">הסיסמה שלך עודכנה ונשמרה במערכת.</p>
            <p className="text-slate-400 text-sm">אתה מועבר כעת לעמוד הפרופיל...</p>
            <Loader2 className="w-6 h-6 animate-spin text-emerald-600 mx-auto mt-8" />
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-8 sm:p-10 rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100 w-full relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-emerald-400 to-teal-500" />

            <div className="flex justify-center mb-6 mt-2">
              <div className="bg-emerald-50/80 p-4 rounded-full border border-emerald-100 shadow-sm">
                <Lock className="w-8 h-8 text-emerald-600" />
              </div>
            </div>

            <h1 className="text-3xl font-bold mb-3 text-center text-slate-800">הגדרת סיסמה חדשה</h1>
            <p className="text-slate-500 text-center mb-8 text-base">אנא הזן את הסיסמה החדשה שלך למטה וודא שהיא מכילה לפחות 6 תווים.</p>

            <AnimatePresence>
              {error && !detailedError && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                  className="mb-6 bg-red-50 text-red-700 p-4 rounded-xl text-sm border border-red-200 flex items-center gap-3 shadow-sm overflow-hidden"
                >
                  <AlertCircle className="w-5 h-5 shrink-0 text-red-500" />
                  <span className="font-medium">{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {detailedError && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
                  className="mb-8 bg-red-50 border border-red-200 rounded-xl p-5 relative text-left shadow-sm" dir="ltr"
                >
                  <button
                    onClick={() => setDetailedError(null)}
                    className="absolute top-3 right-3 text-red-400 hover:text-red-600 transition-colors p-1"
                  >
                    <X className="w-5 h-5" />
                  </button>
                  <div className="flex items-center gap-2 mb-3 text-red-900 font-bold border-b border-red-100 pb-2">
                    <AlertCircle className="w-5 h-5" />
                    <h3 className="text-base">Update Request Failed</h3>
                  </div>
                  <div className="text-xs text-red-800 space-y-1.5 mb-5 font-mono bg-white/60 p-3 rounded-lg border border-red-100 shadow-inner">
                    <p><strong className="text-red-900 w-16 inline-block">Message:</strong> <span className="break-words">{detailedError.message}</span></p>
                    <p><strong className="text-red-900 w-16 inline-block">Status:</strong> {detailedError.status}</p>
                    <p><strong className="text-red-900 w-16 inline-block">Code:</strong> {detailedError.code}</p>
                    <p><strong className="text-red-900 w-16 inline-block">Network:</strong> {detailedError.networkStatus}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <Button
                      onClick={handleUpdatePassword}
                      className="bg-red-600 hover:bg-red-700 text-white font-medium py-2 h-auto px-6 rounded-lg shadow-sm transition-all flex gap-2 items-center"
                    >
                      <RefreshCw className="w-4 h-4" /> Try Again
                    </Button>
                    <Link to="/contact" className="text-red-600 hover:text-red-800 text-sm font-semibold underline underline-offset-4">
                      Contact Support
                    </Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <form className="space-y-6" onSubmit={handleUpdatePassword}>
              <div className="space-y-2">
                <Label className="text-slate-700 font-semibold text-base block">כתובת אימייל</Label>
                <div className="relative">
                  <Input
                    type="email"
                    value={email}
                    disabled
                    className="bg-slate-50 text-slate-500 cursor-not-allowed pl-11 h-12 text-base text-left rounded-xl border-slate-200"
                    dir="ltr"
                  />
                  <Mail className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-slate-700 font-semibold text-base block flex justify-between">
                  <span>סיסמה חדשה</span>
                  <span className="text-xs font-normal text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">6+ תווים</span>
                </Label>
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="הזן סיסמה חדשה"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="pl-11 h-12 text-base text-left bg-white text-slate-900 rounded-xl border-slate-200 focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:border-transparent transition-all"
                    dir="ltr"
                    disabled={updating}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-emerald-600 transition-colors focus:outline-none p-1"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-slate-700 font-semibold text-base block">אימות סיסמה</Label>
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="הזן סיסמה שנית"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="pl-11 h-12 text-base text-left bg-white text-slate-900 rounded-xl border-slate-200 focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:border-transparent transition-all"
                    dir="ltr"
                    disabled={updating}
                  />
                  <Lock className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div className="pt-4">
                <Button
                  type="submit"
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white h-14 text-lg font-semibold rounded-xl relative z-10 active:scale-[0.98] transition-all duration-200 shadow-lg shadow-emerald-600/20 select-none"
                  disabled={updating || !activeSession}
                >
                  {updating ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="w-6 h-6 animate-spin" />
                      {updateMessage}
                    </span>
                  ) : (
                    updateMessage
                  )}
                </Button>
              </div>
            </form>

            <div className="mt-8 text-center border-t border-slate-100 pt-6">
              <Button variant="ghost" onClick={() => navigate('/login')} className="text-slate-500 hover:text-slate-800 hover:bg-slate-50 font-medium h-10 px-6 rounded-lg transition-colors">
                חזרה להתחברות
              </Button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default ResetPasswordPage;