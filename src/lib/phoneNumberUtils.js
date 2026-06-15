/**
 * Utility functions for handling and formatting phone numbers.
 */

export const normalizePhoneInput = (input) => {
  if (!input) return '';
  // Keep only digits and leading plus
  return input.replace(/(?!^\+)[^\d]/g, '');
};

export const formatToE164 = (phoneNumber, countryCode = 'IL') => {
  if (!phoneNumber) return '';
  
  let cleaned = normalizePhoneInput(phoneNumber);
  
  if (countryCode === 'IL') {
    // If it's already a valid E.164 Israeli number
    if (cleaned.startsWith('+972') && cleaned.length >= 12) {
      return cleaned;
    }
    // If it starts with 972 without plus
    if (cleaned.startsWith('972') && cleaned.length >= 11) {
      return '+' + cleaned;
    }
    // If it starts with 0 (e.g. 0501234567 or 033821949)
    if (cleaned.startsWith('0')) {
      return '+972' + cleaned.substring(1);
    }
  }

  // Fallback: if it has a plus, assume it's international, otherwise return original cleaned
  return cleaned.startsWith('+') ? cleaned : cleaned;
};

export const validateE164 = (phoneNumber) => {
  if (!phoneNumber) return false;
  // Basic E.164 validation: + followed by 1 to 14 digits
  const e164Regex = /^\+[1-9]\d{1,14}$/;
  return e164Regex.test(phoneNumber);
};