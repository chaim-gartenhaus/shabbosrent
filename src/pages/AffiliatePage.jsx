import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import { Copy, Gift, Users, Award, Wallet, Loader2, Link as LinkIcon, AlertCircle } from 'lucide-react';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { supabase } from '@/lib/customSupabaseClient';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import Header from '@/components/Header';
import { useAffiliateCode } from '@/hooks/useAffiliateCode';
import AuthModal from '@/components/AuthModal';
import ConfirmWithdrawalModal from '@/components/ConfirmWithdrawalModal';
import BankDetailsModal from '@/components/BankDetailsModal';
import WithdrawalResultModal from '@/components/WithdrawalResultModal';

const AffiliatePage = () => {
  const {
    user,
    session,
    loading: authLoading
  } = useAuth();
  const {
    getOrCreateCode,
    loading: codeLoading
  } = useAffiliateCode();
  const {
    toast
  } = useToast();
  const [affiliateCode, setAffiliateCode] = useState(null);
  const [stats, setStats] = useState({
    referred_count: 0,
    rentals_completed: 0,
    pending_rewards: 0,
    total_earnings: 0,
    total_paid_amount: 0
  });
  const [loadingStats, setLoadingStats] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Withdraw flow state
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showBankDetailsModal, setShowBankDetailsModal] = useState(false);
  const [isSubmittingWithdraw, setIsSubmittingWithdraw] = useState(false);
  const [resultModalState, setResultModalState] = useState({
    isOpen: false,
    type: 'success',
    title: '',
    message: ''
  });

  useEffect(() => {
    if (user) {
      loadProfileAndStats();
    }
  }, [user]);

  const loadProfileAndStats = async () => {
    setLoadingStats(true);
    try {
      const {
        data: profile,
        error: profileError
      } = await supabase.from('profiles').select('affiliate_code').eq('id', user.id).maybeSingle();
      if (profileError) {
        console.error("Error fetching profile:", profileError);
      }
      if (profile?.affiliate_code) {
        setAffiliateCode(profile.affiliate_code);
        const {
          count: referredCount
        } = await supabase.from('profiles').select('id', {
          count: 'exact',
          head: true
        }).eq('referred_by', user.id);
        const {
          data: rewards
        } = await supabase.from('affiliate_rewards').select('status, amount, referrer_paid').eq('referrer_user_id', user.id);
        const pending = rewards?.filter(r => r.status === 'pending').length || 0;
        const completed = rewards?.filter(r => r.status === 'complete').length || 0;
        const earnings = rewards?.filter(r => r.status === 'complete' && r.referrer_paid !== true).reduce((sum, r) => sum + (r.amount || 0), 0) || 0;
        const paidAmount = rewards?.filter(r => r.referrer_paid === true).reduce((sum, r) => sum + (r.amount || 0), 0) || 0;
        setStats({
          referred_count: referredCount || 0,
          rentals_completed: completed,
          pending_rewards: pending,
          total_earnings: earnings,
          total_paid_amount: paidAmount
        });
      }
    } catch (error) {
      console.error("Error loading affiliate stats:", error);
    } finally {
      setLoadingStats(false);
    }
  };

  const handleGenerateCode = async () => {
    const code = await getOrCreateCode();
    if (code) {
      setAffiliateCode(code);
      toast({
        title: "קוד שותפים נוצר!",
        description: "כעת תוכל להתחיל להזמין חברים ולהרוויח."
      });
      loadProfileAndStats();
    }
  };

  const copyToClipboard = () => {
    if (!affiliateCode) return;
    const url = `https://shabbosrent.co.il/signup?ref=${affiliateCode}`;
    navigator.clipboard.writeText(url);
    toast({
      title: "הקישור הועתק!",
      description: "הקישור שלך הועתק ללוח. שתף אותו עם חברים!"
    });
  };

  const handleOpenConfirm = () => {
    if (!user || !session?.access_token) {
      toast({
        variant: "destructive",
        title: "שגיאה",
        description: "משתמש אינו מחובר או פג תוקף חיבור."
      });
      return;
    }
    setShowConfirmModal(true);
  };

  const handleConfirmWithdrawal = () => {
    setShowConfirmModal(false);
    setShowBankDetailsModal(true);
  };

  const executeWithdrawalRequest = async (bankDetails) => {
    setIsSubmittingWithdraw(true);
    try {
      const url = 'https://pehpnqfqtrpvknnxtgpm.supabase.co/functions/v1/request-payout--rewards-';
      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`
      };
      const body = {
        user_id: user.id,
        account_holder_name: bankDetails.accountHolderName,
        bank_name: bankDetails.bankName,
        branch: bankDetails.branch,
        account_number: bankDetails.accountNumber
      };
      
      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(body)
      });
      
      const rawResponseText = await response.text();
      let data;
      try {
        data = JSON.parse(rawResponseText);
      } catch (parseError) {
        data = {
          error: "תגובה לא חוקית מהשרת"
        };
      }
      
      setShowBankDetailsModal(false);

      if (response.ok && data?.success !== false) {
        setResultModalState({
          isOpen: true,
          type: 'success',
          title: 'הבקשה נשלחה בהצלחה',
          message: 'קיבלנו את הבקשה שלך. ניצור איתך קשר בהקדם.'
        });
      } else {
        const errorMessage = data?.message || data?.error || 'אירעה שגיאה בעיבוד הבקשה.';
        setResultModalState({
          isOpen: true,
          type: 'error',
          title: 'שגיאה בבקשה',
          message: errorMessage
        });
      }
    } catch (error) {
      setShowBankDetailsModal(false);
      setResultModalState({
        isOpen: true,
        type: 'error',
        title: 'הבקשה לא נשלחה',
        message: 'אירעה תקלה זמנית. נא לנסות שוב מאוחר יותר.'
      });
    } finally {
      setIsSubmittingWithdraw(false);
    }
  };

  const handleCloseResultModal = () => {
    setResultModalState(prev => ({
      ...prev,
      isOpen: false
    }));
    if (resultModalState.type === 'success') {
      loadProfileAndStats();
    }
  };

  if (authLoading) return <div className="min-h-screen bg-green-50 flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  const ExplanationSection = () => <div className="flex flex-col gap-12">
      <div className="text-center space-y-8 max-w-3xl mx-auto">
        <h2 className="text-3xl font-bold text-slate-800">איך זה עובד? 🔗💰</h2>
        <p className="text-xl text-slate-600 whitespace-pre-line leading-relaxed">
          מקבלים קישור שותפים אישי.
          אפשר לשלוח אותו לחברים, משפחה וקבוצות 📲
          כל מי שנרשם לאתר דרך הקישור שלכם ומשכיר דירה בפעם הראשונה – מזכה אתכם ב־₪40.
        </p>

        <div className="inline-block text-right bg-white p-8 rounded-2xl shadow-sm border border-slate-200 mx-auto w-full max-w-2xl">
           <div className="space-y-4 text-lg text-slate-700">
              <p>1️⃣ מקבלים קישור שותפים אישי</p>
              <p>2️⃣ שולחים אותו לחברים, משפחה או לקבוצות</p>
              <p>3️⃣ בעל דירה נרשם דרך הקישור ומשכיר דירה בפעם הראשונה</p>
              <p>4️⃣ אתם מקבלים ₪40 לאחר השלמת התשלום</p>
           </div>
        </div>
        
        <div className="flex flex-col gap-3 items-center text-slate-600 text-lg">
           <p className="flex items-center gap-2 font-medium"><span className="text-emerald-500 font-bold">✔</span> תשלום ניתן רק על השכרה ראשונה</p>
           <p className="flex items-center gap-2 font-medium"><span className="text-emerald-500 font-bold">✔</span> כל משתמש מזכה פעם אחת בלבד</p>
           <p className="flex items-center gap-2 font-medium"><span className="text-emerald-500 font-bold">✔</span> אין הגבלה על מספר הפניות</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-xl p-8 text-center border border-slate-100 max-w-2xl mx-auto w-full">
        <Gift className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-slate-900 mb-2">
          {!user ? "הצטרף לתוכנית השותפים" : "הפעל את חשבון השותפים שלך"}
        </h2>
        <p className="text-slate-600 mb-6">
          {!user ? "כדי לקבל את קישור השותפים האישי שלך ולצפות ברווחים, עליך להתחבר למערכת." : "כדי להתחיל להרוויח, עליך לייצר קוד שותפים ייחודי."}
        </p>
        
        {!user ? <Button onClick={() => {
        sessionStorage.setItem('signupIntent', 'affiliate');
        setShowAuthModal(true);
      }} size="lg" className="bg-emerald-600 hover:bg-emerald-700 text-white w-full sm:w-auto px-8 py-6 text-lg">
            התחברו או הירשמו להתחיל
          </Button> : <Button onClick={handleGenerateCode} disabled={codeLoading} size="lg" className="bg-emerald-600 hover:bg-emerald-700 text-white w-full sm:w-auto px-8 py-6 text-lg">
            {codeLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : "צור קישור שותפים אישי"}
          </Button>}
      </div>
    </div>;

  return <>
      <Helmet><title>תוכנית שותפים - שאבעס רנט</title></Helmet>
      <div className="min-h-screen bg-green-50 pb-20 font-sans" dir="rtl">
        <Header />
        
        <div className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white py-16 px-4 mb-8">
          <div className="container mx-auto max-w-4xl text-center">
            <h1 className="text-4xl font-bold mb-4">שתף חברים ותרוויח עוד על הדרך!</h1>
            <p className="text-xl text-emerald-100 mb-8 max-w-2xl mx-auto">
              עוזרים לנו לגדול ומזמינים בעלי דירות להצטרף לפלטפורמה. כל מי שנרשם דרך הקישור שלכם ומשכיר דירה בפעם הראשונה , מזכה אתכם ב־₪40.
            </p>
          </div>
        </div>

        <div className="container mx-auto px-4 max-w-4xl mt-16"> 
          {!user || !affiliateCode ? <ExplanationSection /> : (
            <div className="space-y-6">
              <motion.div initial={{
            opacity: 0,
            y: 10
          }} animate={{
            opacity: 1,
            y: 0
          }} className="bg-white rounded-2xl shadow-lg border border-slate-100 p-6 md:p-8">
                <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-8 bg-slate-50 p-6 rounded-xl border border-slate-200">
                   <div className="text-center md:text-right w-full">
                      <h3 className="text-lg font-semibold text-slate-800 mb-2">הקישור האישי שלך לשיתוף 🔗</h3>
                      <p className="text-sm text-slate-500 mb-3">שלחו את הקישור הזה לחברים, למשפחה ולקבוצות רלוונטיים .</p>
                      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 md:gap-2 bg-white border border-slate-300 rounded-lg p-2 pl-3 w-full md:max-w-lg">
                        <LinkIcon className="w-4 h-4 text-slate-400 flex-shrink-0" />
                        <input readOnly value={`https://shabbosrent.co.il/signup?ref=${affiliateCode}`} className="flex-1 bg-transparent border-none text-slate-600 text-sm focus:outline-none font-mono text-left dir-ltr break-all w-full" />
                        <Button onClick={copyToClipboard} size="sm" variant="ghost" className="hover:bg-slate-100 text-emerald-600 font-medium w-full md:w-auto">
                          <Copy className="w-4 h-4 ml-1" /> העתק
                        </Button>
                      </div>
                   </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-blue-50 border border-blue-100 p-6 rounded-xl text-center">
                    <Users className="w-8 h-8 text-blue-500 mx-auto mb-2" />
                    <span className="block text-3xl font-bold text-slate-800 mb-1">{stats.referred_count}</span>
                    <span className="text-sm text-slate-600 font-medium">נרשמים דרך הקישור שלך</span>
                  </div>
                  <div className="bg-purple-50 border border-purple-100 p-6 rounded-xl text-center">
                    <Award className="w-8 h-8 text-purple-500 mx-auto mb-2" />
                    <span className="block text-3xl font-bold text-slate-800 mb-1">{stats.rentals_completed}</span>
                    <span className="text-sm text-slate-600 font-medium">השכרות ראשונות שהושלמו</span>
                  </div>
                  <div className="bg-emerald-50 border border-emerald-100 p-6 rounded-xl text-center">
                    <Wallet className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                    <span className="block text-3xl font-bold text-emerald-700 mb-1">{stats.pending_rewards}</span>
                    <span className="text-sm text-emerald-700 font-medium">תגמולים בהמתנה (עד אישור)</span>
                  </div>
                </div>

                <div className="mt-8 bg-white border border-emerald-100 rounded-2xl shadow-lg p-0 relative overflow-hidden group hover:shadow-xl transition-shadow duration-300">
                  <div className="absolute top-0 right-0 w-full h-2 bg-emerald-500"></div>
                  
                  <div className="flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-slate-100">
                    <div className="flex-1 p-8 text-center bg-white flex flex-col justify-center items-center">
                      <h3 className="text-2xl font-bold text-slate-800 mb-2">הכסף שמגיע לך</h3>
                      <p className="text-slate-500 mb-6">רווחים זמינים למשיכה (הופנו בהצלחה)</p>
                      <div className="text-6xl font-extrabold text-emerald-600 mb-8">
                        ₪{stats.total_earnings.toLocaleString()}
                      </div>
                      {stats.total_earnings > 0 ? (
                        <Button 
                          onClick={handleOpenConfirm} 
                          disabled={isSubmittingWithdraw} 
                          className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-6 rounded-xl text-lg shadow-md hover:shadow-lg transition-all"
                        >
                          משוך את הכסף
                        </Button>
                      ) : (
                        <div className="text-slate-500 bg-slate-50 py-3 px-6 rounded-xl inline-block border border-slate-200">
                          אין עדיין רווחים זמינים למשיכה
                        </div>
                      )}
                    </div>
                    <div className="flex-1 p-8 text-center bg-slate-50/50 flex flex-col justify-center items-center">
                      <h3 className="text-xl font-bold text-slate-700 mb-2">סכום ששולם לך</h3>
                      <p className="text-slate-500 mb-6">סכום כולל שהועבר אליך בעבר</p>
                      <div className="text-5xl font-extrabold text-slate-400 mb-4">
                        ₪{stats.total_paid_amount.toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-8 p-4 bg-yellow-50 border border-yellow-100 rounded-lg flex gap-3">
                  <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-yellow-800 text-sm">איך זה עובד בפועל? 👇</h4>
                    <p className="text-sm text-yellow-700 mt-1">
                      כשמישהו נרשם דרך הקישור שלך ומשכיר דירה בפעם הראשונה, נוצר לך תגמול במערכת. לאחר שבעל הדירה השלים את התשלום לאתר עבור ההשכרה, צוות האתר ייצור איתך קשר כדי להעביר לך את התשלום עבור התגמולים שאושרו.
                    </p>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </div>
      </div>
      
      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} mode="signin" onModeChange={() => {}} />

      <ConfirmWithdrawalModal isOpen={showConfirmModal} onClose={() => setShowConfirmModal(false)} onConfirm={handleConfirmWithdrawal} />
      
      <BankDetailsModal 
        isOpen={showBankDetailsModal} 
        onClose={() => setShowBankDetailsModal(false)} 
        onSubmit={executeWithdrawalRequest} 
        isLoading={isSubmittingWithdraw} 
      />

      <WithdrawalResultModal isOpen={resultModalState.isOpen} onClose={handleCloseResultModal} type={resultModalState.type} title={resultModalState.title} message={resultModalState.message} />
    </>;
};

export default AffiliatePage;