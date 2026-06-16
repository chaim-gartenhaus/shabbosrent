import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wallet, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

const ConfirmWithdrawalModal = ({ isOpen, onClose, onConfirm }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" dir="rtl">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 relative"
          >
            <button 
              onClick={onClose}
              className="absolute top-4 left-4 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            
            <div className="text-center mb-6 mt-4">
              <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Wallet className="w-8 h-8 text-emerald-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">
                האם אתה בטוח שברצונך לשלוח בקשת משיכה?
              </h3>
              <p className="text-slate-600">
                הבקשה תישלח לבדיקה, ואנו נחזור אליך בהקדם.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <Button 
                onClick={onConfirm} 
                className="bg-emerald-600 hover:bg-emerald-700 text-white w-full h-12 text-base transition-all"
              >
                כן, שלח בקשה
              </Button>
              <Button 
                variant="outline" 
                onClick={onClose}
                className="w-full h-12 text-base border-slate-200 text-slate-600 hover:bg-slate-50 transition-all"
              >
                ביטול
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default ConfirmWithdrawalModal;