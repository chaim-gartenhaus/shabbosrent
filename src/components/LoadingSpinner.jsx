import React from 'react';
import { Loader2 } from 'lucide-react';

const LoadingSpinner = () => (
  <div className="flex flex-col items-center justify-center min-h-[50vh] w-full gap-3">
    <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
    <span className="text-slate-400 text-sm">טוען...</span>
  </div>
);

export default LoadingSpinner;