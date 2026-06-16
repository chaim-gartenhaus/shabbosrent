import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/customSupabaseClient';
import { useToast } from '@/components/ui/use-toast';
import { formatToE164, validateE164 } from '@/lib/phoneNumberUtils';

const AuthContext = createContext(undefined);

// Debug counter outside component to track real calls even across strict mode remounts
let globalGetSessionCount = 0;

export const AuthProvider = ({ children }) => {
  const { toast } = useToast();
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);

  // Helper to safely update state manually (used primarily outside the initial empty-dep effect)
  const handleSession = useCallback((currentSession) => {
    setSession(currentSession);
    setUser(currentSession?.user ?? null);
  }, []);

  // FIX 1: Single useEffect for initialization with empty dependency array
  useEffect(() => {
    let mounted = true;
    let timeoutId;

    const initAuth = async () => {
      try {
        if (!supabase) {
          console.error("AuthContext: Supabase client is not initialized");
          if (mounted) setIsInitializing(false);
          return;
        }

        // Force initialization to complete after 5 seconds
        timeoutId = setTimeout(() => {
          if (mounted) {
            console.warn("AuthContext: Initialization timed out after 5s, forcing render");
            setIsInitializing(false);
          }
        }, 5000);

        // STEP 1: Check URL parameters FIRST
        // We check both search and hash as Supabase sometimes places fragments in the hash
        const urlParams = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        
        const code = urlParams.get('code') || hashParams.get('code');
        const type = urlParams.get('type') || hashParams.get('type');
        const isResetPath = window.location.pathname.includes('/reset-password');

        console.log(`Auth init - URL check: { code: ${!!code}, type: '${type}' }`);

        // STEP 2: Early return if recovery/auth code exists
        if ((code && ['recovery', 'email_change', 'signup'].includes(type)) || (code && isResetPath)) {
          console.log("Recovery code detected - skipping getSession, letting ResetPasswordPage handle exchange");
          if (mounted) {
            clearTimeout(timeoutId);
            setIsInitializing(false);
          }
          return;
        }

        // STEP 3: No recovery code, call getSession()
        console.log("No recovery code - calling getSession()");
        
        // FIX 4: Add debugging for multiple getSession calls
        globalGetSessionCount++;
        console.log(`getSession call #${globalGetSessionCount}`);

        const { data, error } = await supabase.auth.getSession();
        
        if (!mounted) return;

        if (error) {
          console.error("Error getting initial session:", error);
          setSession(null);
          setUser(null);
        } else if (data?.session) {
          console.log("Session found");
          setSession(data.session);
          setUser(data.session.user);
        } else {
          console.log("Session not found");
          setSession(null);
          setUser(null);
        }
      } catch (err) {
        console.error("AuthContext: Unexpected auth error:", err);
        if (mounted) {
          setSession(null);
          setUser(null);
        }
      } finally {
        if (mounted) {
          clearTimeout(timeoutId);
          setIsInitializing(false);
        }
      }
    };

    initAuth();

    return () => {
      mounted = false;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, []); // ESSENTIAL: Empty dependency array

  // FIX 2: Add auth state listener as SEPARATE useEffect
  useEffect(() => {
    let mounted = true;
    let authSubscription = null;

    try {
      const { data: { subscription } } = supabase.auth.onAuthStateChange(
        async (event, currentSession) => {
          if (mounted) {
            console.log(`Auth state changed: ${event}, ${currentSession?.user?.email || 'no email'}`);
            
            setSession(currentSession);
            setUser(currentSession?.user || null);
            setIsInitializing(false);
          }
        }
      );
      authSubscription = subscription;
    } catch (error) {
      console.error("Error setting up auth state listener:", error);
    }

    return () => {
      mounted = false;
      if (authSubscription && typeof authSubscription.unsubscribe === 'function') {
        authSubscription.unsubscribe();
      }
    };
  }, []); // ESSENTIAL: Empty dependency array

  const login = useCallback(async (email, password) => {
    try {
      console.log("--- START LOGIN FLOW ---");
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        console.error("LOGIN ERROR DETAILS:", { message: error.message, fullError: error });
        
        if (error.message?.includes("bad_jwt") || error.message?.includes("missing sub")) {
           // Safe clear that preserves PKCE
           Object.keys(localStorage).forEach(key => {
             if (key.startsWith('sb-') && !key.includes('code-verifier')) {
               localStorage.removeItem(key);
             }
           });
           Object.keys(sessionStorage).forEach(key => {
             if (key.startsWith('sb-') && !key.includes('code-verifier')) {
               sessionStorage.removeItem(key);
             }
           });
           return { data: null, error: { message: "Session expired. Please try logging in again.", fullError: error } };
        }
        return { data: null, error };
      }

      if (data?.session) {
        console.log("LOGIN SUCCESS - Session established");
      }
      return { data, error: null };
    } catch (error) {
      console.error("LOGIN ERROR DETAILS (Exception caught):", error);
      return { data: null, error };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      // Protect PKCE verifier before clearing
      const projectId = 'pehpnqfqtrpvknnxtgpm';
      const verifierKeyExact = `sb-${projectId}-auth-token-code-verifier`;
      const fallbackKey = `sb-${projectId}-pkce-code-verifier`;
      
      let savedVerifier = localStorage.getItem(verifierKeyExact) || localStorage.getItem(fallbackKey);
      if (!savedVerifier) {
        savedVerifier = sessionStorage.getItem(verifierKeyExact) || sessionStorage.getItem(fallbackKey);
      }

      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      
      // Safe clear
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith('sb-') && !key.includes('code-verifier')) {
          localStorage.removeItem(key);
        }
      });
      Object.keys(sessionStorage).forEach(key => {
        if (key.startsWith('sb-') && !key.includes('code-verifier')) {
          sessionStorage.removeItem(key);
        }
      });

      // Restore PKCE verifier
      if (savedVerifier) {
        try {
          localStorage.setItem(verifierKeyExact, savedVerifier);
        } catch (e) {
          try { sessionStorage.setItem(verifierKeyExact, savedVerifier); } catch (e2) {}
        }
      }

    } catch (error) {
      console.error("Error during sign out:", error);
    } finally {
      handleSession(null);
    }
  }, [handleSession]);

  const signup = useCallback(async (email, password, options = {}) => {
    try {
      if (options?.data?.phone) {
        const formattedPhone = formatToE164(options.data.phone);
        if (!validateE164(formattedPhone)) throw new Error('מספר הטלפון שהוזן אינו תקין');
        options.data.phone = formattedPhone;
      }

      const { data, error } = await supabase.auth.signUp({ email, password, options });
      if (error) throw error;
      
      try {
        const affiliateCode = localStorage.getItem('affiliateCode');
        if (affiliateCode && data?.user?.id) {
          const { data: referrer, error: referrerError } = await supabase.from('profiles').select('id').eq('affiliate_code', affiliateCode).single();
          if (!referrerError && referrer) {
             const { error: updateError } = await supabase.from('profiles').update({ referred_by: referrer.id }).eq('id', data.user.id);
             if (!updateError) localStorage.removeItem('affiliateCode');
          }
        }
      } catch (affiliateError) {
        console.error('Error processing affiliate code:', affiliateError);
      }
      
      if (data?.session) {
        toast({ title: "הרשמה הצליחה!", description: "ברוכים הבאים לשבעס רנט", className: "bg-emerald-50 border-emerald-200 text-emerald-900" });
      } else if (data?.user && !data?.session) {
        toast({ title: "הרשמה התקבלה", description: "אנא בדוק את האימייל שלך לאימות החשבון", className: "bg-blue-50 border-blue-200 text-blue-900" });
      }
      return { data, error: null };
    } catch (error) {
      let errorDesc = error?.message || "אירעה שגיאה בהרשמה";
      const isUserExistsError = error?.code === 'user_already_exists' || error?.status === 422 || (error?.message && (error.message.toLowerCase().includes('already registered') || error.message.toLowerCase().includes('user already exists')));
      if (isUserExistsError) errorDesc = "כתובת האימייל כבר רשומה במערכת. אנא נסה להתחבר.";
      return { data: null, error: { message: errorDesc, fullError: error } };
    }
  }, [toast]);

  const resetPassword = useCallback(async (email) => {
    try {
      if (!email) throw new Error("יש להזין כתובת אימייל");
      const origin = import.meta.env.PROD ? 'https://shabbosrent.co.il' : window.location.origin;
      const redirectTo = `${origin}/reset-password`;
      
      const { data, error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) throw error;

      toast({ title: "המייל נשלח בהצלחה!", description: "בדוק את תיבת הדואר שלך לקבלת קישור לאיפוס סיסמה.", className: "bg-emerald-50 border-emerald-200 text-emerald-900" });
      return { data, error: null };
    } catch (error) {
      console.error("Reset password error:", error);
      toast({ variant: "destructive", title: "שגיאה", description: error?.message || "אירעה שגיאה בשליחת המייל" });
      return { data: null, error };
    }
  }, [toast]);

  const value = useMemo(() => ({
    user, session, isInitializing, isLoading: isInitializing, loading: isInitializing, isAuthenticated: !!user,
    login, logout, signup, resetPassword, signIn: login, signOut: logout, signUp: signup, setAuthState: handleSession
  }), [user, session, isInitializing, login, logout, signup, resetPassword, handleSession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};