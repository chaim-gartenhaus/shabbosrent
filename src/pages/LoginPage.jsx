import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Helmet } from 'react-helmet';
import Header from '@/components/Header';
import { Loader2 } from 'lucide-react';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const { login, user, isInitializing } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  const returnTo = searchParams.get('returnTo') || '/';

  // If already logged in, redirect to the requested page or default
  useEffect(() => {
    if (user && !isInitializing) {
      navigate(returnTo, { replace: true });
    }
  }, [user, isInitializing, navigate, returnTo]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) return;
    
    setIsLoading(true);
    setError('');
    
    const { error: loginError } = await login(email, password);
    
    if (loginError) {
      setError(loginError.message || 'שגיאה בהתחברות. אנא ודא שפרטי ההתחברות נכונים.');
      setIsLoading(false);
    }
    // Success is handled automatically by the useEffect watching the `user` state
  };

  if (isInitializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col" dir="rtl">
      <Helmet>
        <title>התחברות | שבעס רנט</title>
      </Helmet>
      
      <Header />
      
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 border border-slate-100">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-slate-900 mb-2">ברוך שובך</h1>
            <p className="text-slate-500">התחבר לחשבון שלך כדי להמשיך</p>
          </div>
          
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg mb-6 text-sm">
              {error}
            </div>
          )}
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-slate-700 font-medium">אימייל</Label>
              <Input 
                id="email" 
                type="email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                required 
                dir="ltr"
                className="text-left bg-slate-50 focus:bg-white"
                placeholder="your@email.com"
              />
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-slate-700 font-medium">סיסמה</Label>
                <Link to="/reset-password" className="text-xs text-blue-600 hover:text-blue-700 hover:underline">שכחת סיסמה?</Link>
              </div>
              <Input 
                id="password" 
                type="password" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                required 
                dir="ltr"
                className="text-left bg-slate-50 focus:bg-white"
              />
            </div>
            
            <Button 
              type="submit" 
              className="w-full bg-blue-600 hover:bg-blue-700 text-white h-12 text-lg transition-colors" 
              disabled={isLoading}
            >
              {isLoading ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : 'התחבר'}
            </Button>
          </form>
          
          <div className="mt-8 text-center text-sm text-slate-500 border-t border-slate-100 pt-6">
            אין לך חשבון?{' '}
            <Link to="/signup" className="text-blue-600 hover:text-blue-700 hover:underline font-medium">
              הירשם עכשיו
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;