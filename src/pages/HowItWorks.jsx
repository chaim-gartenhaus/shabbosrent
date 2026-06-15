import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import Header from '@/components/Header';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import AuthModal from '@/components/AuthModal';

const HowItWorks = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('signin');

  // Ensure page consistently loads at the top 
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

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

  return (
    <>
      <Helmet>
        <title>איך זה עובד? - שאבעס רנט</title>
        <meta name="description" content="איך המערכת של שאבעס רנט עובדת - המדריך המלא למשכירים ושוכרים" />
      </Helmet>
      
      <div className="min-h-screen bg-slate-50 font-sans" dir="rtl">
        <Header />

        <main className="container mx-auto px-4 py-12 max-w-3xl">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 md:p-12">
            <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-8 text-center border-b border-slate-100 pb-6">
              איך זה עובד? פשוט, הגון ובטוח.
            </h1>

            <div className="text-slate-800 leading-relaxed text-lg whitespace-pre-wrap text-right space-y-6">
{`ב"שאבעס רנט" אנחנו מחברים בין משפחות מאנ"ש לבין בעלי בתים, על בסיס של אמון, שקיפות ואחריות הדדית. כדי להבטיח חוויה טובה ושקט נפשי לכולם, יצרנו מערכת פשוטה וברורה:

1. מעלים דירה בחינם – בונים מוניטין
ההרשמה והפרסום באתר הם ללא עלות. הדירה שלכם נחשפת לאלפי שוכרים, אך חשוב לדעת: האמינות היא המפתח. משכירים שמדווחים על עסקאות ומשלמים את דמי הפלטפורמה בזמן, זוכים לדירוג 'משכיר פרימיום' – מה שמקנה להם תעדוף בתוצאות החיפוש וחשיפה גדולה בהרבה.

2. סגירת העסקה – קשר ישיר ואחריות
השוכרים פונים אליכם ישירות לסגירת הפרטים.

חשוב להדגיש: האתר מהווה פלטפורמת חיבור בלבד. האחריות על טיב הדירה, התשלום בפועל ושמירה על הרכוש חלה על הצדדים בלבד. "שאבעס רנט" אינה צד בעסקה או בנזקי רכוש, ואנו סומכים על הגינות הקהילה שלנו.

3. אמנת הביטולים: שומרים על ההגינות
כדי למנוע עוגמת נפש והפסד כספי, אנו קובעים נורמת קהילה ברורה:
ביטול עסקה לאחר יום רביעי בערב יחייב את הצד המבטל בפיצוי כספי לצד השני (הנוהג המקובל: 50% מעלות השבת), למעט במקרי אונס חריגים. כך כולם יכולים להתכונן לשבת בלב שקט.

4. דיווח ודמי פלטפורמה
לאחר שהדירה הושכרה והתשלום אצלכם, יש לעדכן במערכת ולשלם דמי פלטפורמה סמליים של 50 ש"ח בלבד (במוצאי שבת). תשלום זה הוא ההשקעה שלכם במוניטין שלכם באתר; הוא מאפשר לנו להמשיך להביא לכם שוכרים איכותיים ולכם – להמשיך להופיע בראש הרשימה כמשכירים אמינים.

למה "שאבעס רנט"?
כי כשיש כללים ברורים, יש פחות אי-הבנות.

אנחנו בונים פלטפורמה שמבוססת על אנשים ישרים והגונים.

לא השכרתם? לא שילמתם.

פשוט להרוויח על הדרך. כי בשבת – כולם מרגישים בבית.`}
            </div>

            <div className="mt-12 pt-8 border-t border-slate-100 flex flex-col items-center text-center">
              <Button 
                onClick={handleAddApartment} 
                size="lg"
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-lg px-10 py-7 h-auto rounded-full shadow-lg shadow-emerald-100 transition-all hover:scale-105 active:scale-95 font-bold"
              >
                העלה את הדירה שלך
              </Button>
            </div>
          </div>
        </main>
      </div>
      
      <AuthModal 
        isOpen={showAuthModal} 
        onClose={() => setShowAuthModal(false)} 
        mode={authMode} 
        onModeChange={setAuthMode} 
      />
    </>
  );
};

export default HowItWorks;