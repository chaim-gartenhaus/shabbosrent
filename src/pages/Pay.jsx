import React, { useState, useRef, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { CreditCard, ArrowRight, ShieldCheck, Loader2, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/customSupabaseClient';
import PaymentSpinner from '@/components/PaymentSpinner';
import PaymentSuccess from '@/components/PaymentSuccess';

const Pay = () => {
  const { apartmentId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  
  // Payment Amount States
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [unpaidCount, setUnpaidCount] = useState(0);
  const [isFetchingAmount, setIsFetchingAmount] = useState(true);

  // Owner Data States
  const [ownerName, setOwnerName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");

  // Polling & Status States
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  
  const iframeRef = useRef(null);
  const responseTimeoutRef = useRef(null);
  const pollingIntervalRef = useRef(null);
  const processingTimeoutRef = useRef(null);

  // Constants
  const NEDARIM_ORIGIN = "https://www.matara.pro";
  const NEDARIM_IFRAME_SRC = "https://www.matara.pro/nedarimplus/iframe/";
  const CALLBACK_BASE = "https://pehpnqfqtrpvknnxtgpm.supabase.co/functions/v1/payment-webhook";

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current);
      if (processingTimeoutRef.current) clearTimeout(processingTimeoutRef.current);
      if (responseTimeoutRef.current) clearTimeout(responseTimeoutRef.current);
    };
  }, []);

  // --- NEW: Check Specific Rental Payment Status via Edge Function ---
  useEffect(() => {
    const verifySpecificRentalStatus = async () => {
      const searchParams = new URLSearchParams(location.search);
      const rentalId = searchParams.get('rentalId');

      if (!rentalId) {
        // No specific rental ID to check, skip Edge Function invocation
        return;
      }

      console.log(`Checking payment status for rentalId: ${rentalId}`);
      setIsProcessing(true); // Use processing state to show loading overlay

      try {
        // PRE-FLIGHT CHECK: Ensure valid session exists to prevent "missing sub claim" error
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError || !sessionData?.session) {
          console.warn('Session verification failed. Skipping edge function call to prevent auth error.', sessionError);
          toast({
            title: 'שגיאת התחברות',
            description: 'פג תוקף החיבור. אנא התחבר מחדש כדי לבדוק סטטוס תשלום.',
            variant: 'destructive'
          });
          setIsProcessing(false);
          // Redirect to login if absolutely no session
          if (!sessionData?.session) {
            setTimeout(() => navigate('/login'), 2000);
          }
          return;
        }

        console.log('Session verified, proceeding with edge function invocation.');

        const { data, error } = await supabase.functions.invoke('check-payment-status', {
          body: { rentalId }
        });

        if (error) {
          console.error('Edge Function error:', error);
          toast({
            title: 'שגיאה בבדיקת תשלום',
            description: error.message || 'Payment status check failed',
            variant: 'destructive'
          });
          return;
        }

        console.log('Payment status response from Edge Function:', data);
        
        if (data && data.paid) {
          setIsSuccess(true);
          setTimeout(() => {
            navigate('/manage');
          }, 2000);
        } else {
          toast({
            title: 'טרם התקבל תשלום',
            description: 'נראה שהתשלום עבור דיווח זה טרם הושלם בהצלחה.',
            variant: 'default'
          });
        }
      } catch (err) {
        console.error('FunctionsHttpError:', err.message);
        toast({ 
          title: 'שגיאה', 
          description: 'שגיאת רשת בבדיקת מצב תשלום. אנא נסה שוב.', 
          variant: 'destructive' 
        });
      } finally {
        setIsProcessing(false);
      }
    };

    verifySpecificRentalStatus();
  }, [location.search, navigate, toast]);
  // ------------------------------------------------------------------

  // Fetch payment amount and owner details
  useEffect(() => {
    const fetchData = async () => {
      if (!apartmentId) {
        setIsFetchingAmount(false);
        return;
      }

      try {
        // Run both queries concurrently
        const countPromise = supabase
          .from('rental_reports')
          .select('*', { count: 'exact', head: true })
          .eq('apartment_id', apartmentId)
          .eq('paid', false);

        const ownerPromise = supabase
          .from('rental_reports')
          .select('owner_id')
          .eq('apartment_id', apartmentId)
          .limit(1)
          .maybeSingle()
          .then(async ({ data }) => {
            if (data?.owner_id) {
              const { data: profile } = await supabase
                .from('profiles')
                .select('full_name, email')
                .eq('id', data.owner_id)
                .maybeSingle();
              return profile;
            }
            return null;
          });

        const [countResult, profileData] = await Promise.all([countPromise, ownerPromise]);

        if (countResult.error) throw countResult.error;

        const currentUnpaidCount = countResult.count || 0;
        setUnpaidCount(currentUnpaidCount);
        setPaymentAmount(currentUnpaidCount * 50);

        if (profileData) {
          setOwnerName(profileData.full_name || "");
          setOwnerEmail(profileData.email || "");
        }

      } catch (error) {
        console.error("Error fetching payment data:", error);
        toast({
          variant: "destructive",
          title: "שגיאה בטעינת הנתונים",
          description: "לא הצלחנו לחשב את סכום התשלום. נסה שוב מאוחר יותר."
        });
      } finally {
        setIsFetchingAmount(false);
      }
    };

    fetchData();
  }, [apartmentId, toast]);

  // Handle iframe load event (network level)
  const handleIframeLoad = () => {
    setIsLoading(false);
    console.log("[IFRAME] Loaded (network event)");
  };

  // Listen for messages from iframe
  useEffect(() => {
    const handleMessage = (event) => {
      let logData = event.data;
      try { logData = JSON.stringify(event.data); } catch (e) {}
      
      if (event.origin.includes("matara.pro") || event.origin === window.location.origin) {
        console.log(`[IFRAME MESSAGE] Accepted message from valid origin: ${event.origin} | Data: ${logData}`);
      } else {
        console.warn(`[IFRAME SECURITY] Ignored message from invalid origin: ${event.origin}`);
        return;
      }

      const height = event.data?.Height || event.data?.height;
      if (height) {
         const frame = document.getElementById("nedarimFrame");
         if (frame) {
             const newHeight = parseInt(height) + 20;
             frame.style.height = `${newHeight}px`;
             console.log(`[IFRAME ACTION] Resized to ${newHeight}px`);
         }
      }

      if (event.data?.Status === "OK" || event.data?.TransactionId) {
          console.log("[PAYMENT SUCCESS] Transaction initiated/completed in iframe");
      } else if (event.data?.Error) {
          console.error("[PAYMENT ERROR] Error from iframe:", event.data.Error);
          toast({
              title: "שגיאה",
              description: "התקבלה שגיאה ממערכת התשלום",
              variant: "destructive"
          });
      }
    };

    window.addEventListener('message', handleMessage);
    
    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, [toast]);

  const checkPaymentStatus = async (aptId) => {
    console.log(`Polling payment status for apartment: ${aptId}`);
    try {
      const { count, error } = await supabase
        .from('rental_reports')
        .select('*', { count: 'exact', head: true })
        .eq('apartment_id', aptId)
        .eq('paid', false);

      if (!error && count === 0) {
        return true;
      }
    } catch (err) {
      console.error("Polling execution error:", err);
    }
    return false;
  };

  const handlePaymentClick = () => {
    console.log("[PAYMENT FLOW] Button Clicked");

    if (paymentAmount === 0) {
        toast({
            title: "אין חובות",
            description: "אין תשלומים פתוחים עבור דירה זו.",
        });
        return;
    }

    if (!apartmentId) {
        console.error("[PAYMENT FLOW] Apartment ID missing");
        toast({
            variant: "destructive",
            title: "שגיאה",
            description: "חסר מזהה דירה",
        });
        return;
    }

    const paymentData = {
      Mosad: "7017269",
      ApiValid: "Ch+oM7Sx1U",
      PaymentType: "Ragil",
      Amount: paymentAmount,
      Currency: 1,
      Tashlumim: 1,
      Zeout: "",
      FirstName: ownerName,
      LastName: "",
      Street: "",
      City: "",
      Phone: "",
      Mail: ownerEmail,
      Comment: "pay page apartment=" + apartmentId,
      Param1: "",
      Param2: apartmentId,
      CallBack: `${CALLBACK_BASE}?apartment=${apartmentId}`,
      CallBackMailError: ""
    };

    const messageToSend = {
        Name: "FinishTransaction2",
        Value: paymentData
    };

    console.log("[PAYMENT FLOW] Sending payload");
    console.log("[PAYMENT FLOW] postMessage object:", JSON.stringify(messageToSend, null, 2));

    const frame = document.getElementById("nedarimFrame");
    
    if (frame && frame.contentWindow) {
        frame.contentWindow.postMessage(messageToSend, NEDARIM_ORIGIN);
        console.log(`[PAYMENT FLOW] postMessage sent to ${NEDARIM_ORIGIN}`);

        setIsProcessing(true);
        
        pollingIntervalRef.current = setInterval(async () => {
          const isPaid = await checkPaymentStatus(apartmentId);
          if (isPaid) {
            handleSuccess();
          }
        }, 2000); 

        processingTimeoutRef.current = setTimeout(() => {
          handleTimeout();
        }, 60000);

    } else {
        console.error("[PAYMENT FLOW] Iframe element not found");
        toast({
            variant: "destructive",
            title: "שגיאה",
            description: "לא ניתן לתקשר עם חלונית התשלום",
        });
    }
  };

  const handleSuccess = () => {
    console.log("Payment confirmed! Redirecting to /manage");
    
    if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current);
    if (processingTimeoutRef.current) clearTimeout(processingTimeoutRef.current);

    setIsProcessing(false);
    setIsSuccess(true);

    setTimeout(() => {
      navigate('/manage');
    }, 2000);
  };

  const handleTimeout = () => {
    console.log("Payment timeout - no confirmation after 60 seconds");
    
    if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current);
    
    setIsProcessing(false); 
    
    toast({
      variant: "destructive",
      title: "לא התקבל אישור תשלום",
      description: "אם חויבת בפועל נעדכן זאת תוך רגע, נסה לרענן או לחזור לדף ניהול הדירה.",
      duration: 8000,
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4" dir="rtl">
      <Helmet>
        <title>תשלום | שבעס רנט</title>
      </Helmet>
      
      {/* Overlays */}
      <PaymentSpinner isVisible={isProcessing} />
      <PaymentSuccess isVisible={isSuccess} />

      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 border border-slate-100 text-center space-y-6">
        <div className="flex justify-center">
          <div className="h-16 w-16 bg-blue-50 rounded-full flex items-center justify-center animate-in zoom-in duration-300">
            <CreditCard className="h-8 w-8 text-blue-600" />
          </div>
        </div>
        
        <div className="space-y-2">
            <h1 className="text-2xl font-bold text-slate-900">תשלום עבור דיווח דירה</h1>
            <p className="text-slate-500 text-sm">
                תשלום מאובטח באמצעות כרטיס אשראי
            </p>
        </div>
        
        {apartmentId && (
            <div className="bg-slate-50 py-2 px-4 rounded-lg inline-block border border-slate-100">
                <p className="text-xs text-slate-500 mb-1">מזהה דירה</p>
                <p className="font-mono text-slate-700 font-medium tracking-wide text-sm truncate max-w-[200px] mx-auto">{apartmentId}</p>
            </div>
        )}

        {!isFetchingAmount && paymentAmount === 0 && (
            <div className="bg-green-50 border border-green-200 text-green-800 rounded-xl p-6 flex flex-col items-center justify-center gap-3">
               <CheckCircle2 className="w-10 h-10 text-green-500" />
               <h2 className="text-lg font-bold">אין חובות לתשלום</h2>
               <p className="text-sm text-green-700 text-center">כל הדיווחים עבור דירה זו שולמו במלואם. תודה!</p>
            </div>
        )}

        <div 
          id="payment-frame-container"
          className={`w-full min-h-[600px] bg-white rounded-xl border border-slate-200 flex flex-col items-center justify-center relative overflow-hidden shadow-sm ${(!isFetchingAmount && paymentAmount === 0) ? 'hidden' : ''}`}
        >
          {isLoading && (
             <div className="absolute inset-0 bg-white/80 z-10 flex flex-col items-center justify-center text-slate-500 gap-3">
                <Loader2 className="w-8 h-8 animate-spin" />
                <span className="text-sm">טוען טופס תשלום מאובטח...</span>
            </div>
          )}
          
          <iframe
            id="nedarimFrame"
            ref={iframeRef}
            src={NEDARIM_IFRAME_SRC}
            style={{ width: '100%', height: '600px', border: '0', visibility: isLoading ? 'hidden' : 'visible' }}
            onLoad={handleIframeLoad}
            title="Nedarim Plus Payment"
            scrolling="no"
          />
        </div>

        <div className="w-full">
            <Button 
              id="submit-payment-button" 
              className="w-full bg-green-600 hover:bg-green-700 text-white disabled:opacity-50 disabled:cursor-not-allowed" 
              size="lg"
              onClick={handlePaymentClick}
              disabled={isProcessing || isSuccess || isFetchingAmount || paymentAmount === 0}
            >
                {isFetchingAmount ? (
                    <><Loader2 className="w-4 h-4 ml-2 animate-spin" /> טוען סכום לתשלום...</>
                ) : paymentAmount === 0 ? (
                    'אין חובות פתוחים'
                ) : (
                    `שלם עכשיו ₪${paymentAmount}`
                )}
            </Button>
            
            {!isFetchingAmount && paymentAmount > 0 && unpaidCount > 1 && (
               <p className="text-xs text-slate-500 mt-3 text-center">
                  הסכום כולל תשלום עבור {unpaidCount} דיווחים פתוחים
               </p>
            )}
        </div>

        <div className="pt-6 border-t border-slate-100">
            <Button variant="ghost" onClick={() => navigate('/manage')} className="text-slate-500 hover:text-slate-800 hover:bg-slate-50 w-full">
                <ArrowRight className="w-4 h-4 ml-2" />
                חזור לדף ניהול
            </Button>
        </div>
      </div>
      
      <div className="mt-8 text-center">
        <p className="text-xs text-slate-400 flex items-center gap-1 justify-center">
            <ShieldCheck className="w-3 h-3" />
            התשלום מאובטח באמצעות נדרים פלוס בתקן PCI DSS
        </p>
      </div>
    </div>
  );
};

export default Pay;