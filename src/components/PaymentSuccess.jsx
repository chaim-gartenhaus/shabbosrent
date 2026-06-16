import React from 'react';
import { CheckCircle2 } from 'lucide-react';

const PaymentSuccess = ({ isVisible }) => {
  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex flex-col items-center justify-center backdrop-blur-sm">
      <div className="bg-white p-8 rounded-2xl shadow-2xl flex flex-col items-center gap-4 animate-in fade-in zoom-in duration-300 border-2 border-green-100">
        <div className="h-16 w-16 bg-green-100 rounded-full flex items-center justify-center">
          <CheckCircle2 className="w-10 h-10 text-green-600" />
        </div>
        <span className="text-xl font-bold text-green-700">התשלום התקבל בהצלחה ✅</span>
      </div>
    </div>
  );
};

export default PaymentSuccess;