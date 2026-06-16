/**
 * Referral Code Utility Functions
 * 
 * These functions handle the storage and retrieval of referral codes.
 * Security Note: These functions MUST NOT contain any authentication logic,
 * user fetching, or session management. They are strictly for string storage.
 */

export const storeReferralCode = (code) => {
  if (code) {
    // Store in sessionStorage so it persists only while the tab is open
    // and is cleared when the session ends. 
    // We do NOT use localStorage to avoid persistence across sessions.
    try {
      sessionStorage.setItem('referral_code', code);
    } catch (e) {
      console.error('Failed to store referral code:', e);
    }
  }
};

export const getReferralCode = () => {
  try {
    return sessionStorage.getItem('referral_code');
  } catch (e) {
    return null;
  }
};

export const clearReferralCode = () => {
  try {
    sessionStorage.removeItem('referral_code');
  } catch (e) {
    console.error('Failed to clear referral code:', e);
  }
};