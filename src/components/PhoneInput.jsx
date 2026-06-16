import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Phone, AlertCircle } from 'lucide-react';
import { formatToE164, normalizePhoneInput, validateE164 } from '@/lib/phoneNumberUtils';

const PhoneInput = ({ value, onChange, error, className, placeholder = "050-0000000", id, disabled }) => {
  const [localError, setLocalError] = useState('');

  const handleBlur = () => {
    if (!value) {
      setLocalError('');
      return;
    }
    const formatted = formatToE164(value);
    if (!validateE164(formatted)) {
      setLocalError('פורמט טלפון לא תקין');
    } else {
      setLocalError('');
      onChange(formatted);
    }
  };

  const handleChange = (e) => {
    const normalized = normalizePhoneInput(e.target.value);
    onChange(normalized);
    if (localError) setLocalError('');
  };

  const displayError = error || localError;

  return (
    <div className="w-full">
      <div className="relative">
        <Phone className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-4 w-4" />
        <Input
          id={id}
          type="tel"
          dir="ltr"
          value={value}
          onChange={handleChange}
          onBlur={handleBlur}
          disabled={disabled}
          className={`pr-10 text-left ${displayError ? 'border-red-500 focus-visible:ring-red-500' : ''} ${className || ''}`}
          placeholder={placeholder}
        />
      </div>
      {displayError ? (
        <div className="flex items-center gap-1 text-red-500 text-xs mt-1">
          <AlertCircle className="h-3 w-3" />
          <span>{displayError}</span>
        </div>
      ) : (
        <p className="text-slate-400 text-xs mt-1">פורמט: +972501234567 או 0501234567</p>
      )}
    </div>
  );
};

export default PhoneInput;