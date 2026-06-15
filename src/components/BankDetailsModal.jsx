import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const BankDetailsModal = ({ isOpen, onClose, onSubmit, isLoading }) => {
  const [formData, setFormData] = useState({
    accountHolderName: '',
    bankName: '',
    branch: '',
    accountNumber: ''
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setFormData({
        accountHolderName: '',
        bankName: '',
        branch: '',
        accountNumber: ''
      });
      setError('');
    }
  }, [isOpen]);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError('');
  };

  const handleSubmit = () => {
    if (!formData.accountHolderName || !formData.bankName || !formData.branch || !formData.accountNumber) {
      setError('אנא מלא את כל השדות (כל השדות חובה)');
      return;
    }
    onSubmit(formData);
  };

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
              disabled={isLoading}
              className="absolute top-4 left-4 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-6 mt-2">
              <h3 className="text-xl font-bold text-slate-800 mb-2">הכנס פרטי בנק לקבלת התשלום</h3>
            </div>

            <div className="space-y-4 mb-6">
              <div className="space-y-1.5">
                <Label>שם בעל החשבון</Label>
                <Input
                  name="accountHolderName"
                  value={formData.accountHolderName}
                  onChange={handleChange}
                  placeholder="שם מלא"
                  disabled={isLoading}
                />
              </div>
              
              <div className="space-y-1.5">
                <Label>שם הבנק</Label>
                <Input
                  name="bankName"
                  value={formData.bankName}
                  onChange={handleChange}
                  placeholder="שם הבנק"
                  disabled={isLoading}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>מספר סניף</Label>
                  <Input
                    name="branch"
                    value={formData.branch}
                    onChange={handleChange}
                    placeholder="מספר סניף"
                    disabled={isLoading}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>מספר חשבון</Label>
                  <Input
                    name="accountNumber"
                    value={formData.accountNumber}
                    onChange={handleChange}
                    placeholder="מספר חשבון"
                    disabled={isLoading}
                  />
                </div>
              </div>

              {error && <p className="text-sm text-red-500 font-medium">{error}</p>}
            </div>

            <div className="flex flex-col gap-3">
              <Button
                onClick={handleSubmit}
                disabled={isLoading}
                className="bg-emerald-600 hover:bg-emerald-700 text-white w-full h-11 text-base transition-all"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 ml-2 animate-spin" /> שולח...
                  </>
                ) : (
                  'שלח בקשה'
                )}
              </Button>
              <Button
                variant="outline"
                onClick={onClose}
                disabled={isLoading}
                className="w-full h-11 text-base border-slate-200 text-slate-600 hover:bg-slate-50 transition-all"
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

export default BankDetailsModal;