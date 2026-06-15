import React from 'react';
import { Loader2 } from 'lucide-react';

const PaymentSpinner = ({ isVisible }) => {
  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex flex-col items-center justify-center backdrop-blur-sm">
      <div className="bg-white p-8 rounded-2xl shadow-2xl flex flex-col items-center gap-4 animate-in fade-in zoom-in duration-300">
        <Loader2 className="w-12 h-12 text-blue-600 animate-spin" />
        <span className="text-lg font-medium text-slate-700">מעבד תשלום… נא להמתין</span>
      </div>
    </div>
  );
};

export default PaymentSpinner;