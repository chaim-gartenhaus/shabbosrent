import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

const FirstTimeConfirmationModal = ({ isOpen, onClose, onConfirm }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="relative bg-white rounded-2xl shadow-2xl p-6 md:p-8 w-full max-w-lg border border-slate-100"
            dir="rtl"
          >
            <button
              onClick={onClose}
              className="absolute left-4 top-4 text-slate-400 hover:text-slate-600 transition-colors p-1"
            >
              <X className="h-6 w-6" />
            </button>

            <h2 className="text-2xl font-bold text-slate-800 mb-4 pr-2">
              רגע לפני שהדירה עולה לאתר...
            </h2>

            <div className="text-base text-slate-700 whitespace-pre-wrap leading-relaxed space-y-3 pr-2">
              <p>כדי שנוכל להמשיך להביא לכם שוכרים איכותיים ולשמור על הגינות בשאבעס רנט, חשוב לנו לסכם:</p>
              
              <ol className="list-decimal pr-5 space-y-2">
                <li>חובת הדיווח עליכם – ברגע שנסגרה עסקה לשבת דרך האתר, חשוב לעדכן אותנו מיד.</li>
                <li>עלות כל עסקה שנסגרת היא 50 ש"ח בלבד. זה התשלום שמאפשר לנו להמשיך לתחזק את המערכת בשבילכם.</li>
                <li>המחיר שציינתם באתר הוא המחיר הסופי. כדי לשמור על אמון השוכרים, אין להעלות את המחיר בשיחה הטלפונית מול הלקוח.</li>
              </ol>

              <p className="pt-2 font-medium">בלחיצה על "בסדר גמור", הדירה תעבור לאישור המערכת ותפורסם בהקדם!</p>
            </div>

            <div className="mt-8 flex justify-end">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  onConfirm();
                }}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white text-lg py-4 rounded-xl font-medium shadow-md shadow-blue-200 transition-all"
              >
                בסדר גמור, שלחו לאישור
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default FirstTimeConfirmationModal;