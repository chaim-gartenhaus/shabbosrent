/**
 * Detects 'ref' parameter in URL and saves it to localStorage
 * Usage: Call this function in the main App component on mount
 */
export const detectAndSaveAffiliateCode = () => {
  try {
    // Check if we are in a browser environment
    if (typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    const refCode = params.get('ref');

    if (refCode) {
      localStorage.setItem('affiliateCode', refCode);
      
      // Optional: Clean up URL without refreshing page
      // const newUrl = window.location.pathname + window.location.hash;
      // window.history.replaceState({}, document.title, newUrl);
      
      console.log('Affiliate code detected and saved:', refCode);
    }
  } catch (error) {
    console.error('Error in detectAndSaveAffiliateCode:', error);
  }
};