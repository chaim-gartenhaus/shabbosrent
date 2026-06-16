import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Home, LogOut, PlusCircle, User, Menu, Settings, Mail, Loader2, ScrollText, Award, HelpCircle, X, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/customSupabaseClient';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import AuthModal from '@/components/AuthModal';

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, signOut } = useAuth();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('signin');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [hasApartment, setHasApartment] = useState(false);
  const { toast } = useToast();

  const LOGO_URL = "https://horizons-cdn.hostinger.com/ff5778a7-db0a-4995-93db-ce141de82e77/225bd559aa3ad8af26a749dddbe2223c.jpg";

  useEffect(() => {
    const checkUserApartments = async () => {
      if (!user) {
        setHasApartment(false);
        return;
      }
      try {
        const { count, error } = await supabase.from('apartments').select('*', { count: 'exact', head: true }).eq('landlord_id', user.id).eq('admin_approved', true);
        if (!error) setHasApartment(count > 0);
      } catch (error) { 
        // Fail silently
      }
    };
    checkUserApartments();
  }, [user]);

  const handleSignOut = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await signOut();
      navigate('/', { replace: true });
      toast({ title: "התנתקת בהצלחה", description: "נתראה בקרוב!" });
    } catch (error) {
      navigate('/', { replace: true });
    } finally {
      setIsLoggingOut(false);
      setIsMenuOpen(false);
    }
  };

  const handleAddApartment = () => {
    sessionStorage.setItem('signupIntent', 'add_apartment');
    
    if (user) {
      navigate('/manage');
    } else {
      setAuthMode('signup');
      setShowAuthModal(true);
      navigate(location.pathname, { state: { from: '/manage' }, replace: true });
    }
  };

  const getUserDisplayName = () => {
    if (!user) return '';
    if (user.user_metadata?.full_name) return user.user_metadata.full_name;
    if (user.user_metadata?.name) return user.user_metadata.name;
    return user.email?.split('@')[0] || 'משתמש';
  };

  const getFirstName = () => {
    const fullName = getUserDisplayName();
    if (!fullName || fullName === 'משתמש') return 'משתמש';
    return fullName.split(' ')[0];
  };

  return (
    <>
      <header className="bg-white shadow-sm border-b border-slate-200 sticky top-0 z-40">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          {/* Left Side: Actions & Menu */}
          <div className="flex items-center gap-3">
            <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="text-slate-600 hover:bg-slate-100">
                  <Menu className="h-6 w-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px] sm:w-[400px] p-0 [&>button]:hidden">
                <SheetHeader className="h-16 border-b border-slate-100 mb-6">
                  <div className="flex items-center justify-between w-full h-full px-4">
                    <SheetTitle className="m-0">
                      <img src={LOGO_URL} alt="שאבעס רנט" className="h-9 w-auto object-contain" />
                    </SheetTitle>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => setIsMenuOpen(false)} 
                      className="text-slate-500 hover:bg-slate-100 rounded-full h-10 w-10 shrink-0"
                    >
                      <X className="h-6 w-6" />
                      <span className="sr-only">סגור תפריט</span>
                    </Button>
                  </div>
                </SheetHeader>
                
                <div className="flex flex-col gap-2 px-5 sm:px-6">
                  {user && (
                    <div className="bg-slate-100 rounded-[14px] p-4 mb-4 flex items-center justify-center gap-3 shadow-sm border border-slate-200">
                      <div className="bg-white p-2 rounded-full shadow-sm border border-slate-200 shrink-0">
                        <User className="h-5 w-5 text-slate-600" />
                      </div>
                      <span className="font-bold text-slate-900 text-lg">{getUserDisplayName()}</span>
                    </div>
                  )}

                  <Button variant="ghost" className="justify-start text-lg h-12" onClick={() => { navigate('/'); setIsMenuOpen(false); }}>
                    <Home className="ml-3 h-5 w-5" />דף הבית
                  </Button>
                  
                  <Button variant="ghost" className="justify-start text-lg h-12 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50" onClick={() => { handleAddApartment(); setIsMenuOpen(false); }}>
                    {(user && hasApartment) ? <Settings className="ml-3 h-5 w-5" /> : <PlusCircle className="ml-3 h-5 w-5" />}
                    {(user && hasApartment) ? "נהל את הדירה שלי" : "הוסף את הדירה שלך"}
                  </Button>
                  
                  <Button variant="ghost" className="justify-start text-lg h-12 text-slate-600 hover:text-slate-700 hover:bg-slate-50" onClick={() => { navigate('/how-it-works'); setIsMenuOpen(false); }}>
                    <HelpCircle className="ml-3 h-5 w-5" />איך זה עובד
                  </Button>
                  
                  <Button variant="ghost" className="justify-start text-lg h-12 text-slate-600 hover:text-slate-700 hover:bg-slate-50" onClick={() => { navigate('/contact'); setIsMenuOpen(false); }}>
                    <Mail className="ml-3 h-5 w-5" />צור קשר
                  </Button>
                  
                  <Button variant="ghost" className="justify-start text-lg h-12 text-slate-600 hover:text-slate-700 hover:bg-slate-50" onClick={() => { navigate('/terms'); setIsMenuOpen(false); }}>
                    <ScrollText className="ml-3 h-5 w-5" />תקנון
                  </Button>
                  
                  <Button variant="ghost" className="justify-start text-lg h-12 text-slate-600 hover:text-slate-700 hover:bg-slate-50" onClick={() => { navigate('/affiliate'); setIsMenuOpen(false); }}>
                    <Award className="ml-3 h-5 w-5" />תוכנית שותפים
                  </Button>

                  <Button variant="ghost" className="justify-start text-lg h-12 text-slate-600 hover:text-slate-700 hover:bg-slate-50" onClick={() => { navigate('/privacy-policy'); setIsMenuOpen(false); }}>
                    <Shield className="ml-3 h-5 w-5" />מדיניות פרטיות
                  </Button>
                  
                  {user ? (
                     <Button variant="ghost" className="justify-start text-lg h-12 mt-4 border-t pt-6 rounded-none text-red-600 hover:text-red-700 hover:bg-red-50" onClick={handleSignOut} disabled={isLoggingOut}>
                       {isLoggingOut ? <Loader2 className="ml-3 h-5 w-5 animate-spin" /> : <LogOut className="ml-3 h-5 w-5" />}
                       התנתק
                     </Button>
                  ) : (
                     <Button variant="ghost" className="justify-start text-lg h-12 mt-4 border-t pt-6 rounded-none" onClick={() => { setAuthMode('signin'); setShowAuthModal(true); setIsMenuOpen(false); }}>
                       <User className="ml-3 h-5 w-5" />התחברות למערכת
                     </Button>
                  )}
                </div>
              </SheetContent>
            </Sheet>
            
            <Button onClick={handleAddApartment} className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm hidden md:flex" size="sm">
              <PlusCircle className="ml-2 h-4 w-4" /><span>{hasApartment ? "נהל את הדירה שלי" : "הוסף את הדירה שלך"}</span>
            </Button>
            
            <Button onClick={handleAddApartment} className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm md:hidden text-xs px-3 h-8 rounded-md font-medium" size="sm">
              {(user && hasApartment) ? "נהל את הדירה שלי" : "הוסף את הדירה שלך"}
            </Button>

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger className="flex items-center gap-2 pl-3 pr-1 py-1 sm:pl-3 sm:pr-1 sm:py-1 p-0 rounded-full border border-slate-200 sm:border-slate-200 border-transparent hover:bg-slate-50 transition-all focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2 bg-white sm:bg-white bg-transparent">
                  <div className="bg-slate-100 p-1.5 rounded-full hidden sm:flex items-center justify-center">
                    <User className="h-4 w-4 text-slate-600" />
                  </div>
                  
                  <div className="sm:hidden bg-slate-100 text-slate-900 px-3 h-8 rounded-full flex items-center justify-center font-semibold text-sm shadow-sm border border-slate-200">
                    {getFirstName()}
                  </div>
                  
                  <span className="text-sm font-medium text-slate-700 max-w-[100px] truncate hidden sm:block">{getUserDisplayName()}</span>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="text-right">
                    <div className="flex flex-col"><span className="font-bold">{getUserDisplayName()}</span><span className="font-normal text-xs text-slate-500">{user.email}</span></div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate('/manage')} className="cursor-pointer justify-end">ניהול הדירה שלי<Home className="ml-2 h-4 w-4" /></DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/how-it-works')} className="cursor-pointer justify-end">איך זה עובד<HelpCircle className="ml-2 h-4 w-4" /></DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/affiliate')} className="cursor-pointer justify-end">תוכנית שותפים<Award className="ml-2 h-4 w-4" /></DropdownMenuItem>
                  <DropdownMenuItem onClick={handleSignOut} disabled={isLoggingOut} className="cursor-pointer text-red-600 justify-end">{isLoggingOut ? <span className="flex items-center">מתנתק...<Loader2 className="ml-2 h-4 w-4 animate-spin" /></span> : <>התנתק<LogOut className="ml-2 h-4 w-4" /></>}</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button variant="ghost" onClick={() => { setAuthMode('signin'); setShowAuthModal(true); }} className="text-slate-600 hover:text-emerald-600">התחבר</Button>
            )}
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/affiliate')}
              className="hidden md:flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-4 py-2 rounded-xl font-bold text-sm shadow-md transition-all hover:scale-105 active:scale-95"
            >
              <Award className="w-4 h-4" />
              תוכנית שותפים
            </button>
            <button onClick={() => navigate('/')} className="flex items-center hover:opacity-90 transition-opacity focus:outline-none py-1">
              <img 
                src={LOGO_URL} 
                alt="שאבעס רנט לוגו" 
                className="w-[90px] md:w-[130px] h-auto object-contain" 
              />
            </button>
          </div>
        </div>
      </header>
      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} mode={authMode} onModeChange={setAuthMode} />
    </>
  );
};
export default Header;