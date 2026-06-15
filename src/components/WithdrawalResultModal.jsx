import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, XCircle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

const WithdrawalResultModal = ({ isOpen, onClose, type, title, message }) => {
  const isSuccess = type === 'success';

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" dir="rtl">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 relative text-center"
          >
            <button 
              onClick={onClose}
              className="absolute top-4 left-4 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-6 mt-2">
              {isSuccess ? (
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-8 h-8 text-green-600" />
                </div>
              ) : (
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <XCircle className="w-8 h-8 text-red-600" />
                </div>
              )}
              
              <h3 className="text-2xl font-bold text-slate-800 mb-2">{title}</h3>
              <p className="text-slate-600 whitespace-pre-line">{message}</p>
            </div>
            
            <Button 
              onClick={onClose}
              className={`${
                isSuccess 
                  ? 'bg-emerald-600 hover:bg-emerald-700' 
                  : 'bg-slate-800 hover:bg-slate-900'
              } text-white w-full h-12 text-base transition-all`}
            >
              סגור
            </Button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default WithdrawalResultModal;