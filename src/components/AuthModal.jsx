import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mail, Key, User as UserIcon, ArrowRight, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useNavigate, useLocation } from 'react-router-dom';
import PhoneInput from '@/components/PhoneInput';
import { formatToE164, validateE164 } from '@/lib/phoneNumberUtils';

const AuthModal = ({ isOpen, onClose, mode, onModeChange }) => {
  const navigate = useNavigate();
  const location = useLocation();
  
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [phone, setPhone] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [loginError, setLoginError] = useState(null);
  const [resetSuccess, setResetSuccess] = useState(false);
  const { signIn, signUp, resetPassword, signOut } = useAuth();

  const [internalMode, setInternalMode] = useState(mode);
  const isSignupRoute = location.pathname === '/signup';
  const effectiveIsOpen = isOpen || isSignupRoute;

  useEffect(() => {
    if (isSignupRoute) {
      setInternalMode('signup');
    } else {
      setInternalMode(mode);
    }
  }, [mode, isSignupRoute]);

  useEffect(() => {
    setErrors({});
    setLoginError(null);
    setResetSuccess(false);
    setShowPassword(false);
    if (!effectiveIsOpen) {
      setLoading(false);
    }
  }, [internalMode, effectiveIsOpen]);

  const handleClose = () => {
    if (isSignupRoute) {
      navigate('/');
    } else {
      onClose();
    }
  };

  const handleModeSwitch = (newMode) => {
    setInternalMode(newMode);
    onModeChange(newMode);
  };

  const validateForm = () => {
    const newErrors = {};
    let isValid = true;

    if (internalMode === 'signup') {
      if (!fullName.trim()) {
        newErrors.fullName = 'שם מלא הוא שדה חובה';
        isValid = false;
      }
      if (!phone.trim()) {
        newErrors.phone = 'מספר טלפון הוא שדה חובה';
        isValid = false;
      } else {
        const formatted = formatToE164(phone);
        if (!validateE164(formatted)) {
          newErrors.phone = 'מספר טלפון אינו תקין';
          isValid = false;
        }
      }
    }

    if (!email.trim()) {
      newErrors.email = 'אימייל הוא שדה חובה';
      isValid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'כתובת אימייל לא תקינה';
      isValid = false;
    }

    if (internalMode !== 'reset') {
      if (!code.trim()) {
        newErrors.code = 'סיסמה היא שדה חובה';
        isValid = false;
      }
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleInputChange = (field, value) => {
    if (field === 'email') setEmail(value);
    if (field === 'code') setCode(value);
    if (field === 'phone') setPhone(value);
    if (field === 'fullName') setFullName(value);

    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: null }));
    }
    setLoginError(null);
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    setLoginError(null);
    try {
      const { error } = await resetPassword(email);
      if (!error) {
        setResetSuccess(true);
      }
    } catch (error) {
      console.error("Auth modal reset error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSuccessRedirect = () => {
    const intent = sessionStorage.getItem('signupIntent');
    sessionStorage.removeItem('signupIntent');

    onClose();

    if (intent === 'affiliate') {
      navigate('/affiliate', { replace: true });
    } else if (intent === 'add_apartment') {
      navigate('/manage', { replace: true });
    } else {
      if (location.state?.from) {
        navigate(location.state.from, { replace: true });
      } else {
        navigate('/manage', { replace: true });
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    if (!validateForm()) return;

    setLoading(true);
    setLoginError(null);

    const currentEmail = email;
    const currentPassword = code;

    try {
      if (internalMode === 'signin') {
        await signOut();
        const { error } = await signIn(currentEmail, currentPassword);
        
        if (error) {
          setLoginError(error.message || "Login failed");
        } else {
          handleSuccessRedirect();
        }
      } else {
        // ✅ SIGNUP FLOW: Pass phone and full_name in metadata ONLY
        const formattedPhone = formatToE164(phone);
        const metadata = { 
          phone: formattedPhone, 
          full_name: fullName 
        };

        const { error: signUpError } = await signUp(currentEmail, currentPassword, { 
          data: metadata
        });
        
        if (signUpError) {
          setLoginError(signUpError.message || "Sign up failed");
          setLoading(false);
          return; 
        }

        // Sign in after successful signup
        const { data: signInData, error: signInError } = await signIn(currentEmail, currentPassword);
        
        if (signInError) {
          setLoginError(signInError.message || "Login failed after signup");
        } else if (signInData?.session) {
          // ✅ REMOVED: No automatic updateUser call
          // The phone is already stored in raw_user_meta_data via signUp metadata
          // The handle_new_user trigger will create the profile with this data
          handleSuccessRedirect();
        }
      }
    } catch (err) {
      console.error("Auth process error:", err);
      setLoginError(err.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  const isSignupDisabled = internalMode === 'signup' && (!fullName || !email || !phone || !code);
  const isSigninDisabled = internalMode === 'signin' && (!email || !code);
  const isResetDisabled = internalMode === 'reset' && !email;

  const getTitle = () => {
    if (internalMode === 'signin') return 'התחברות';
    if (internalMode === 'signup') return 'הרשמה';
    return 'איפוס סיסמה';
  };

  const getDescription = () => {
    if (internalMode === 'signin') return 'הכנס את האימייל והקוד האישי שלך';
    if (internalMode === 'signup') return 'מלא את הפרטים כדי ליצור חשבון חדש';
    return 'הכנס את המייל שלך ונשלח לך קישור לאיפוס סיסמה';
  };

  return (
    <AnimatePresence>
      {effectiveIsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={handleClose}
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="relative bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md border border-slate-100"
          >
            <button onClick={handleClose} className="absolute left-4 top-4 text-slate-400 hover:text-slate-600 transition-colors">
              <X className="h-6 w-6" />
            </button>

            {internalMode === 'reset' && resetSuccess ? (
              <div className="text-center py-8">
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 20 }}>
                  <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
                </motion.div>
                <h3 className="text-xl font-bold text-slate-800 mb-2">המייל נשלח!</h3>
                <p className="text-slate-600 mb-6">בדוק את תיבת המייל שלך להמשך התהליך.</p>
                <Button onClick={() => handleModeSwitch('signin')} variant="outline" className="w-full">חזרה להתחברות</Button>
              </div>
            ) : (
              <>
                <h2 className="text-3xl font-bold text-slate-800 mb-2 text-center">{getTitle()}</h2>
                <p className="text-slate-500 text-center mb-6 text-sm">{getDescription()}</p>

                {loginError && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-md text-sm text-center">
                    {loginError}
                  </div>
                )}

                {internalMode === 'signup' && (
                  <div className="mb-6 p-4 bg-emerald-50 rounded-xl border border-emerald-100 text-center" dir="rtl">
                    <p className="text-[1.1em] font-bold text-emerald-900 leading-relaxed whitespace-pre-line">
                      הפרסום באתר – בחינם!{"\n"}
                      משלמים רק לאחר השכרה בפועל ודיווח במערכת.{"\n"}
                      פשוט להרוויח על הדרך!!
                    </p>
                  </div>
                )}

                <form onSubmit={internalMode === 'reset' ? handleForgotPassword : handleSubmit} className="space-y-4">
                  
                  {internalMode === 'signup' && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                      <Label htmlFor="fullName" className="text-slate-700 mb-1.5 block">שם מלא</Label>
                      <div className="relative">
                        <UserIcon className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-5 w-5" />
                        <Input id="fullName" value={fullName} onChange={(e) => handleInputChange('fullName', e.target.value)} className={`pr-10 ${errors.fullName ? 'border-red-500 focus-visible:ring-red-500' : ''}`} placeholder="ישראל ישראלי" />
                      </div>
                      {errors.fullName && <p className="text-red-500 text-xs mt-1">{errors.fullName}</p>}
                    </motion.div>
                  )}

                  <div>
                    <Label htmlFor="email" className="text-slate-700 mb-1.5 block">אימייל</Label>
                    <div className="relative">
                      <Mail className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-5 w-5" />
                      <Input id="email" type="email" value={email} onChange={(e) => handleInputChange('email', e.target.value)} className={`pr-10 ${errors.email ? 'border-red-500 focus-visible:ring-red-500' : ''}`} placeholder="your@email.com" />
                    </div>
                    {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
                  </div>

                  {internalMode === 'signup' && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                      <Label htmlFor="phone" className="text-slate-700 mb-1.5 block">טלפון</Label>
                      <PhoneInput 
                        id="phone" 
                        value={phone} 
                        onChange={(val) => handleInputChange('phone', val)} 
                        error={errors.phone} 
                      />
                    </motion.div>
                  )}

                  {internalMode !== 'reset' && (
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <Label htmlFor="code" className="text-slate-700">{internalMode === 'signup' ? 'בחר קוד אישי (סיסמה)' : 'קוד אישי (סיסמה)'}</Label>
                        {internalMode === 'signin' && (
                          <button type="button" onClick={() => handleModeSwitch('reset')} className="text-xs text-blue-600 hover:text-blue-800">שכחתי סיסמה?</button>
                        )}
                      </div>
                      <div className="relative">
                        <Key className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-5 w-5" />
                        <Input 
                          id="code" 
                          type={showPassword ? "text" : "password"} 
                          value={code} 
                          onChange={(e) => handleInputChange('code', e.target.value)} 
                          className={`pr-10 pl-10 ${errors.code ? 'border-red-500 focus-visible:ring-red-500' : ''}`} 
                          placeholder="לדוגמה: 123456" 
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none p-1 rounded-full hover:bg-slate-100 transition-colors"
                          tabIndex={-1}
                          aria-label={showPassword ? "הסתר סיסמה" : "הצג סיסמה"}
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      {errors.code && <p className="text-red-500 text-xs mt-1">{errors.code}</p>}
                      <p className="text-slate-400 text-xs mt-1">{internalMode === 'signup' ? 'קוד זה ישמש אותך להתחברות בעתיד' : 'הקוד שבחרת בעת ההרשמה'}</p>
                    </div>
                  )}

                  <Button type="submit" className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white" size="lg" disabled={loading || (internalMode === 'signup' ? isSignupDisabled : internalMode === 'signin' ? isSigninDisabled : isResetDisabled)}>
                    {loading ? 'מעבד...' : internalMode === 'signin' ? 'התחבר' : internalMode === 'signup' ? 'סיום והרשמה' : 'שלח קישור לאיפוס'}
                  </Button>
                </form>

                <div className="mt-6 text-center space-y-2">
                  {internalMode === 'reset' ? (
                    <button onClick={() => { handleModeSwitch('signin'); setErrors({}); setResetSuccess(false); setLoginError(null); }} className="text-slate-500 hover:text-slate-700 text-sm font-medium flex items-center justify-center gap-2 mx-auto">
                      <ArrowRight className="w-4 h-4" />חזרה להתחברות
                    </button>
                  ) : (
                    <button onClick={() => { setErrors({}); setLoginError(null); handleModeSwitch(internalMode === 'signin' ? 'signup' : 'signin'); }} className="text-blue-600 hover:text-blue-800 text-sm font-medium transition-colors">
                      {internalMode === 'signin' ? 'אין לך חשבון? הירשם כאן' : 'יש לך כבר חשבון? התחבר'}
                    </button>
                  )}
                </div>
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
export default AuthModal;