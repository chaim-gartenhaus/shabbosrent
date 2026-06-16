import React, { useState } from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, Search, Building2, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import AuthModal from '@/components/AuthModal';
import { useAuth } from '@/contexts/SupabaseAuthContext';

const LandingPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('signin');

  const handleLandlordClick = () => {
    if (user) {
      navigate('/landlord');
    } else {
      setAuthMode('signin');
      setShowAuthModal(true);
    }
  };

  const handleTenantClick = () => {
    navigate('/tenant');
  };

  return (
    <>
      <Helmet>
        <title>שאבעס רנט - השכרת דירות לשבת</title>
        <meta name="description" content="ברוכים הבאים לשאבעס רנט - הפלטפורמה המובילה להשכרת דירות לשבת וחגים בישראל" />
      </Helmet>

      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-br from-blue-100 via-teal-50 to-green-100">
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <div className="flex items-center justify-center mb-6">
            <Home className="w-16 h-16 text-teal-600" />
          </div>
          <h1 className="text-5xl font-bold text-slate-800 mb-4">
            שאבעס רנט
          </h1>
          <p className="text-xl text-slate-600">
            מצא את הבית המושלם שלך לשבת או פרסם נכס להשכרה
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-6 max-w-4xl w-full">
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            whileHover={{ scale: 1.02 }}
            className="bg-white rounded-2xl shadow-xl p-8 border-2 border-teal-200 hover:border-teal-400 transition-all cursor-pointer"
            onClick={handleTenantClick}
          >
            <div className="flex flex-col items-center text-center">
              <div className="bg-teal-100 p-6 rounded-full mb-6">
                <Search className="w-12 h-12 text-teal-600" />
              </div>
              <h2 className="text-3xl font-bold text-slate-800 mb-4">מחפש דירה</h2>
              <p className="text-slate-600 mb-6 text-lg">
                גלה דירות זמינות במיקום המועדף עליך עם חיפוש מתקדם וסינון
              </p>
              <Button
                className="w-full bg-teal-600 hover:bg-teal-700 text-white text-lg py-6"
                onClick={handleTenantClick}
              >
                התחל לחפש דירות
                <ArrowLeft className="mr-2 h-5 w-5" />
              </Button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            whileHover={{ scale: 1.02 }}
            className="bg-white rounded-2xl shadow-xl p-8 border-2 border-blue-200 hover:border-blue-400 transition-all cursor-pointer"
            onClick={handleLandlordClick}
          >
            <div className="flex flex-col items-center text-center">
              <div className="bg-blue-100 p-6 rounded-full mb-6">
                <Building2 className="w-12 h-12 text-blue-600" />
              </div>
              <h2 className="text-3xl font-bold text-slate-800 mb-4">משכיר דירה</h2>
              <p className="text-slate-600 mb-6 text-lg">
                פרסם את הדירה שלך, נהל זמינות ומצא שוכרים מתאימים
              </p>
              <Button
                className="w-full bg-blue-600 hover:bg-blue-700 text-white text-lg py-6"
                onClick={handleLandlordClick}
              >
                פרסם דירה להשכרה
                <ArrowLeft className="mr-2 h-5 w-5" />
              </Button>
            </div>
          </motion.div>
        </div>

        {user && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="mt-8 text-center"
          >
            <p className="text-slate-600">
              מחובר כ: <span className="font-semibold">{user.email}</span>
            </p>
          </motion.div>
        )}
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

export default LandingPage;