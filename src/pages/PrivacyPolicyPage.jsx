import React from 'react';
import { Helmet } from 'react-helmet';
import Header from '@/components/Header';

export default function PrivacyPolicyPage() {
  return (
    <>
      <Helmet>
        <title>מדיניות פרטיות - שאבעס רנט</title>
        <meta name="description" content="מדיניות פרטיות באתר שאבעס רנט - דירות לשבת" />
      </Helmet>
      
      <div className="min-h-screen bg-slate-50 font-sans pb-20" dir="rtl">
        <Header />
        
        <main className="container mx-auto px-4 py-12 max-w-4xl">
          <article className="bg-white rounded-2xl shadow-lg border border-slate-100 p-8 md:p-12 text-right">
            <h1 className="text-3xl md:text-4xl font-bold mb-10 text-center text-slate-900">מדיניות פרטיות</h1>
            
            <div className="text-slate-700 leading-relaxed text-lg text-justify">
              <p className="text-xl font-bold mb-8 text-slate-800">מדיניות פרטיות</p>
              
              <p className="mb-8">
                אנו ב'שאבעס רנט' מייחסים חשיבות רבה לפרטיות המשתמשים שלנו. מסמך זה מפרט באופן מלא את מדיניות הפרטיות של האתר ואת אופן איסוף, שימוש ושמירת המידע.
              </p>

              <div className="mb-8 bg-slate-50 p-6 rounded-xl border border-slate-100">
                <p className="font-semibold text-slate-900 mb-4">
                  המידע נאסף ומשמש למטרות הבאות:
                </p>
                <ul className="list-disc list-inside space-y-3 pr-2">
                  <li>יצירת חשבון משתמש וניהולו</li>
                  <li>התחברות ואימות משתמשים</li>
                  <li>ניהול, פרסום ותחזוקת דירות באתר</li>
                  <li>יצירת קשר עם משתמשים לצורך מתן שירות ותמיכה</li>
                </ul>
              </div>

              <p className="mb-6">
                האתר אוסף ושומר מידע אישי כגון שם, כתובת דוא"ל, מספר טלפון ופרטי הדירות המפורסמות באתר, אשר נמסר על ידי המשתמשים מרצונם החופשי בעת ההרשמה והשימוש בשירותי האתר.
              </p>

              <p className="mb-6">
                המידע נשמר במערכות מאובטחות ונעשה בו שימוש אך ורק לצורך תפעולו התקין של האתר ומתן השירותים למשתמשים.
              </p>

              <p className="mb-6">
                האתר עושה שימוש בשירותים חיצוניים ואמינים לצורך תפעולו התקין, לרבות שירותי אחסון, שירותי אימות משתמשים ושירותים נוספים הנדרשים להפעלת המערכת.
              </p>

              <p className="mb-6">
                ייתכן כי נעשה שימוש בשירותי Google, כגון שירותי התחברות (Google Login) או שירותי מפות (Google Maps), כחלק מחוויית המשתמש באתר.
              </p>

              <p className="mb-8">
                אנו מתחייבים שלא להעביר את המידע האישי של המשתמשים לצדדים שלישיים ללא הסכמתם המפורשת, למעט במקרים הנדרשים על פי חוק, או במקרים בהם הדבר נדרש לצורך אספקת שירותי האתר באופן תקין.
              </p>

              <p className="mb-8">
                האתר נוקט באמצעי אבטחת מידע מקובלים ומתקדמים על מנת לשמור על סודיות המידע ולמנוע גישה בלתי מורשית אליו. יחד עם זאת, אין באפשרותנו להבטיח הגנה מוחלטת מפני חדירות למערכות.
              </p>

              <p className="mb-8">
                המשתמשים רשאים לפנות אלינו בכל עת בבקשה לעיין במידע האישי שלהם, לעדכן אותו או לבקש את מחיקתו, בהתאם להוראות החוק.
              </p>

              <p className="mb-10 font-medium text-slate-800">
                השימוש באתר מהווה הסכמה למדיניות פרטיות זו.
              </p>

              <div className="mt-12 pt-8 border-t border-slate-200">
                <p className="font-bold text-slate-900 mb-2">ליצירת קשר:</p>
                <p className="mb-8 text-blue-600 hover:text-blue-800 transition-colors">
                  <a href="mailto:shabbosrent@gmail.com">shabbosrent@gmail.com</a>
                </p>

                <div className="text-sm text-slate-500 space-y-1">
                  <p>ט.ל.ח</p>
                  <p>עודכן לאחרונה: 19.3.2026</p>
                </div>
              </div>
            </div>
          </article>
        </main>
      </div>
    </>
  );
}