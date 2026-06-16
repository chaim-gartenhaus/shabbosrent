import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import { MapPin, Home, Phone, Bed, Ruler, LayoutGrid, Share2, AlertCircle, Calendar, X, ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/customSupabaseClient';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import Autoplay from 'embla-carousel-autoplay';
import AuthModal from '@/components/AuthModal';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { AlertDialog, AlertDialogAction, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { getParshaForDate, getUpcomingShabbosFromDB } from '@/lib/hebcalUtils';
import { isAvailableForUpcomingShabbat } from '@/lib/availabilityUtils';
import { useSearchFilter } from '@/contexts/SearchFilterContext';
import { getApartmentImages, FALLBACK_IMAGE_URL } from '@/lib/getApartmentImages';
import { useCachedQuery } from '@/hooks/useCachedQuery';

const ApartmentDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [apartment, setApartment] = useState(null);
  const [displayImages, setDisplayImages] = useState({ coverImage: FALLBACK_IMAGE_URL, galleryImages: [] });
  const [error, setError] = useState(null);
  const { toast } = useToast();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('signin');

  const [showAvailabilityModal, setShowAvailabilityModal] = useState(false);
  const [availabilityDates, setAvailabilityDates] = useState([]);
  const [loadingAvailability, setLoadingAvailability] = useState(false);
  const [availabilityError, setAvailabilityError] = useState(null);

  const [isAvailableUpcoming, setIsAvailableUpcoming] = useState(false);
  const [upcomingParsha, setUpcomingParsha] = useState(null);

  const [isPhoneRevealed, setIsPhoneRevealed] = useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);

  const plugin = React.useRef(Autoplay({ delay: 4000, stopOnInteraction: false }));
  
  const { setFilters, setSearchQuery, setCurrentPage, filters, searchQuery, currentPage } = useSearchFilter();

  const fetchApartmentData = async () => {
    const { data, error } = await supabase
      .from('apartments_with_cover')
      .select(`
        id, landlord_id, title, location, area, rooms, beds, floor, price, notes, phone, contact_name, apartment_number, final_cover_image, cover_image_url, admin_approved,
        apartment_images(image_url, display_order),
        cities(name_he)
      `)
      .eq('id', id)
      .single();

    if (error) throw error;
    return data;
  };

  const fetchAdditionalData = async () => {
    const [available, parsha] = await Promise.all([
      isAvailableForUpcomingShabbat(id).catch(() => false),
      getUpcomingShabbosFromDB().catch(() => null)
    ]);
    return { available, parsha };
  };

  const { data: fetchedApartment, loading: loadingApartment, error: fetchError } = useCachedQuery(
    `apartment-${id}`,
    fetchApartmentData,
    { staleTime: 300000 } // 5 mins cache
  );

  const { data: additionalData, loading: loadingAdditional } = useCachedQuery(
    `apartment-extra-${id}`,
    fetchAdditionalData,
    { staleTime: 300000 } // 5 mins cache
  );

  useEffect(() => {
    if (fetchError) {
      setError('Failed to load apartment details.');
      toast({ variant: 'destructive', title: 'שגיאה', description: 'לא הצלחנו לטעון את פרטי הדירה.' });
    }
  }, [fetchError, toast]);

  useEffect(() => {
    if (fetchedApartment) {
      if (!fetchedApartment.admin_approved && (!user || user.id !== fetchedApartment.landlord_id)) {
        setError('This apartment is not available');
        setTimeout(() => navigate('/'), 3000);
        return;
      }
      const imgData = getApartmentImages(fetchedApartment);
      setDisplayImages(imgData);
      setApartment(fetchedApartment);
    } else if (!loadingApartment && !fetchError) {
      setError('Apartment not found.');
    }
  }, [fetchedApartment, loadingApartment, fetchError, user, navigate]);

  useEffect(() => {
    if (additionalData) {
      setIsAvailableUpcoming(additionalData.available);
      if (additionalData.parsha) {
        setUpcomingParsha(additionalData.parsha);
      }
    }
  }, [additionalData]);
  
  const handleBack = () => {
    if (location.state?.from === 'search') navigate(-1);
    else navigate('/');
  };

  const fetchAvailabilityDates = async () => {
    setLoadingAvailability(true);
    setAvailabilityError(null);
    setAvailabilityDates([]);
    try {
      const [upcoming, availabilityResult] = await Promise.all([
        getUpcomingShabbosFromDB().catch(() => null),
        supabase
          .from('apartment_availability')
          .select('id, start_date, end_date')
          .eq('apartment_id', id)
          .eq('is_available', true) 
          .gte('end_date', new Date().toISOString().split('T')[0])
          .order('start_date')
      ]);

      const { data, error } = availabilityResult;
      if (error) throw error;
      
      if (!data || data.length === 0) {
        setAvailabilityDates([]);
        return;
      }

      const upcomingFridayDate = upcoming?.start_date;
      const processedDates = data.map(record => {
        const isUpcoming = upcomingFridayDate && record.start_date <= upcomingFridayDate && record.end_date >= upcomingFridayDate;
        let displayParsha = getParshaForDate(record.start_date);
        if (isUpcoming && upcoming && upcoming.name_he) displayParsha = upcoming.name_he; 
        return { ...record, isUpcomingFriday: isUpcoming, parshaName: displayParsha };
      });
      setAvailabilityDates(processedDates);
    } catch (err) {
      setAvailabilityError('אירעה שגיאה בטעינת התאריכים. אנא נסה שוב.');
    } finally {
      setLoadingAvailability(false);
    }
  };

  const handleViewAvailability = async () => {
    setShowAvailabilityModal(true);
    await fetchAvailabilityDates();
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric', year: 'numeric' });
  };

  const getParshaDisplayString = (availabilityItem) => {
    if (availabilityItem.isUpcomingFriday && availabilityItem.parshaName) return `לשבת הקרובה - פרשת ${availabilityItem.parshaName}`;
    return `פרשת ${availabilityItem.parshaName || 'שבת'}`;
  };

  if (loadingApartment) return <div className="flex justify-center items-center min-h-screen bg-slate-50"><div className="flex flex-col items-center gap-4"><div className="animate-spin rounded-full h-12 w-12 border-4 border-slate-100 border-t-emerald-600"></div><span className="text-slate-400 text-sm animate-pulse">טוען פרטי דירה...</span></div></div>;
  if (error) return <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 p-6 text-center"><p className="text-xl text-red-600 mb-4">{error}</p><Button onClick={() => navigate('/')} className="bg-emerald-600 hover:bg-emerald-700 text-white">חזור לדף הבית</Button></div>;
  if (!apartment) return <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 p-6 text-center"><p className="text-xl text-slate-700 mb-4">הדירה שחיפשת לא נמצאה.</p><Button onClick={() => navigate('/')} className="bg-emerald-600 hover:bg-emerald-700 text-white">חזור לדף הבית</Button></div>;

  const handleShareClick = () => {
    const shareUrl = `https://shabbosrent.co.il/apartment/${id}`;
    if (navigator.share) {
      navigator.share({ title: apartment.title, text: `בדוק את הדירה המדהימה הזו לשבת: ${apartment.title} ב${apartment.location}, ${apartment.cities?.name_he || apartment.area}`, url: shareUrl }).catch(console.error);
    } else {
      navigator.clipboard.writeText(shareUrl).then(() => toast({ title: "קישור הועתק!", description: "הקישור לדירה הועתק ללוח הגזירים." }));
    }
  };

  const mapQueryString = encodeURIComponent(`${apartment.location || ''} ${apartment.cities?.name_he || apartment.area || ''}`.trim());
  const allCarouselImages = [{ image_url: displayImages.coverImage }, ...displayImages.galleryImages];

  return (
    <>
      <Helmet>
        <title>{apartment.title} - שאבעס רנט</title>
        <meta name="description" content={`דירה לשבת ב${apartment.location}, ${apartment.cities?.name_he || apartment.area}. ${apartment.rooms} חדרים, ${apartment.beds} מיטות. ${apartment.notes}`} />
        <meta property="og:image" content={displayImages.coverImage} />
        <link rel="canonical" href={`https://shabbosrent.co.il/apartment/${id}`} />
      </Helmet>
      <div className="min-h-screen bg-emerald-50 font-sans pb-20">
        <div className="sticky top-0 z-40 bg-white shadow-sm border-b border-slate-200 py-3 px-4 md:px-6 lg:px-8 flex justify-between items-center">
          <Button variant="ghost" onClick={handleBack} className="text-emerald-600 hover:bg-emerald-50 px-3 py-2 h-auto flex items-center gap-2">
            <ArrowRight className="h-4 w-4" />
            {location.state?.from === 'search' ? 'חזור לתוצאות' : 'חזור לדף הבית'}
          </Button>
        </div>
        <div className="container mx-auto px-4 md:px-6 lg:px-8 py-8 max-w-4xl">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden">
            {allCarouselImages.length > 1 ? (
              <Carousel className="w-full max-w-full" opts={{ loop: true, direction: 'rtl' }} plugins={[plugin.current]} onMouseEnter={plugin.current.stop} onMouseLeave={plugin.current.reset}>
                <CarouselContent>
                  {allCarouselImages.map((img, index) => (
                    <CarouselItem key={index}>
                      <div className="relative aspect-[3/2] bg-slate-100 overflow-hidden">
                        <img src={img.image_url} alt={`${apartment.title} - תמונה ${index + 1}`} className="w-full h-full object-cover" loading="lazy" />
                      </div>
                    </CarouselItem>
                  ))}
                </CarouselContent>
                <CarouselPrevious className="left-auto right-4" />
                <CarouselNext className="right-auto left-4" />
              </Carousel>
            ) : (
              <div className="relative aspect-[3/2] bg-slate-100 overflow-hidden">
                 <img src={displayImages.coverImage} alt={apartment.title} className="w-full h-full object-cover" loading="lazy" />
              </div>
            )}

            <div className="p-6 md:p-8">
              <div className="flex items-center justify-between mb-4">
                <h1 className="text-3xl font-bold text-slate-800 leading-tight">{apartment.title}</h1>
                <div className="flex gap-2">
                  {!loadingAdditional && (isAvailableUpcoming ? <div className="flex flex-col items-end gap-1"><span className="bg-emerald-100 text-emerald-700 text-sm px-3 py-1.5 rounded-full font-medium">פנוי לשבת הקרובה</span></div> : <span className="bg-slate-100 text-slate-600 text-sm px-3 py-1.5 rounded-full font-medium">תפוס לשבת הקרובה</span>)}
                  <Button variant="ghost" size="icon" onClick={handleShareClick} className="text-slate-400 hover:text-emerald-600 hover:bg-emerald-50" title="שתף דירה"><Share2 className="h-5 w-5" /></Button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-start sm:items-center text-slate-600 mb-6 gap-4">
                <div className="flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-slate-500" />
                  <span className="text-lg">{apartment.location}{apartment.cities?.name_he && `, ${apartment.cities.name_he}`}</span>
                </div>
                
                <button 
                  onClick={() => document.getElementById('map-iframe-section')?.scrollIntoView({ behavior: 'smooth' })}
                  className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 shadow-md h-10 px-4 py-2 hover:scale-105 hover:brightness-110 active:scale-95 border border-[#d5d5d0]"
                  style={{
                    backgroundColor: '#e8e6e1',
                    backgroundImage: `
                      linear-gradient(90deg, rgba(200, 200, 200, 0.4) 1px, transparent 1px),
                      linear-gradient(rgba(200, 200, 200, 0.4) 1px, transparent 1px)
                    `,
                    backgroundSize: '16px 16px',
                    color: '#2d5016',
                    textShadow: '0 0 3px rgba(255,255,255,0.9), 0 0 5px rgba(255,255,255,0.9)'
                  }}
                >
                  <MapPin className="w-4 h-4 ml-2" />
                  <span className="font-bold">הצג על גבי מפה</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8 text-center text-slate-700">
                <div className="flex flex-col items-center bg-slate-50 p-3 rounded-lg border border-slate-100"><LayoutGrid className="h-6 w-6 text-emerald-600 mb-2" /><span className="text-sm">חדרים</span><span className="font-semibold text-lg">{apartment.rooms}</span></div>
                <div className="flex flex-col items-center bg-slate-50 p-3 rounded-lg border border-slate-100"><Bed className="h-6 w-6 text-emerald-600 mb-2" /><span className="text-sm">מיטות</span><span className="font-semibold text-lg">{apartment.beds}</span></div>
                <div className="flex flex-col items-center bg-slate-50 p-3 rounded-lg border border-slate-100"><Ruler className="h-6 w-6 text-emerald-600 mb-2" /><span className="text-sm">קומה</span><span className="font-semibold text-lg">{apartment.floor || '-'}</span></div>
                <div className="flex flex-col items-center bg-slate-50 p-3 rounded-lg border border-slate-100">
                  <Phone className="h-6 w-6 text-emerald-600 mb-2" />
                  <span className="text-sm mb-2">ליצירת קשר עם הדירה</span>
                  {isPhoneRevealed ? (
                    <div className="flex flex-col items-center">
                      <span className="font-semibold text-lg" dir="ltr">03-382-1949</span>
                      <span className="text-sm font-medium text-slate-600">יש להזין קוד דירה: {apartment.apartment_number}</span>
                    </div>
                  ) : (
                    <Button onClick={() => setIsContactModalOpen(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white h-auto py-1.5 px-4 text-sm w-full max-w-[140px]">
                      צור קשר עם המשכיר
                    </Button>
                  )}
                </div>
              </div>
              
              <div className="mb-8 text-center"><Button onClick={handleViewAvailability} variant="outline" className="w-full sm:w-auto border-emerald-200 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"><Calendar className="w-4 h-4 ml-2" />צפה בכל התאריכים הפנויים</Button></div>
              {apartment.notes && (<div className="mb-8"><h2 className="text-xl font-bold text-slate-800 mb-3">פרטים נוספים</h2><p className="text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-lg border border-slate-100">{apartment.notes}</p></div>)}

              <div className="flex flex-col sm:flex-row items-center justify-between bg-emerald-50 rounded-xl p-5 border border-emerald-100 mb-8">
                <div className="text-center sm:text-right mb-4 sm:mb-0"><span className="text-sm text-emerald-700 block">מחיר לשבת</span><span className="text-4xl font-bold text-emerald-600">₪{apartment.price}</span></div>
                <div className="flex flex-col items-center sm:items-end gap-2">
                  {isPhoneRevealed ? (
                    <>
                      <Button asChild className="bg-emerald-600 hover:bg-emerald-700 text-white text-lg px-8 py-3 rounded-full shadow-md shadow-emerald-200 transition-all active:scale-[0.98]">
                        <a href="tel:033821949"><Phone className="ml-2 h-5 w-5" />חייג למערכת: 03-382-1949</a>
                      </Button>
                      <span className="text-sm font-bold text-slate-600 bg-white/50 px-3 py-1 rounded-full border border-emerald-100">קוד דירה להזמנה: {apartment.apartment_number}</span>
                    </>
                  ) : (
                    <Button 
                      onClick={() => setIsContactModalOpen(true)} 
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-lg px-8 py-6 rounded-full shadow-md shadow-emerald-200 transition-all active:scale-[0.98]"
                    >
                      <Phone className="ml-2 h-5 w-5" /> צור קשר עם המשכיר
                    </Button>
                  )}
                </div>
              </div>

              {mapQueryString && (
                <div id="map-iframe-section" className="mb-0 pt-4">
                  <h2 className="text-xl font-bold text-slate-800 mb-3 flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-emerald-600" /> מיקום הדירה במפה
                  </h2>
                  <div className="w-full h-[300px] md:h-[400px] rounded-xl overflow-hidden shadow-sm border border-slate-200">
                    <iframe
                      src={`https://www.google.com/maps?q=${mapQueryString}&hl=he&output=embed`}
                      width="100%"
                      height="100%"
                      frameBorder="0"
                      allowFullScreen=""
                      loading="lazy"
                      aria-label="Google Maps location of apartment"
                      className="border-0"
                    ></iframe>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </div>

      <AlertDialog open={isContactModalOpen} onOpenChange={setIsContactModalOpen}>
        <AlertDialogContent className="max-w-[90vw] w-[450px]" dir="rtl">
          <AlertDialogHeader className="text-right">
            <AlertDialogTitle className="text-2xl font-bold text-slate-800 mb-2">רגע לפני שסוגרים… 🙏</AlertDialogTitle>
            <AlertDialogDescription className="text-base text-slate-700 whitespace-pre-wrap leading-relaxed">
              אל תשכחו להגיד למשכיר שהגעתם דרך שאבעס רנט.
              {"\n"}זה עוזר לנו לקבל את התשלום מהם ולהמשיך לתחזק לכם את האתר הכי טוב שיש.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-6 sm:justify-start w-full">
            <Button
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-lg py-6 rounded-xl font-medium shadow-md shadow-emerald-200 transition-all"
              onClick={() => {
                setIsPhoneRevealed(true);
                setIsContactModalOpen(false);
              }}
            >
              הצג את המספר
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showAvailabilityModal} onOpenChange={setShowAvailabilityModal}>
        <AlertDialogContent className="max-w-[90vw] w-[500px] sm:max-w-[600px] max-h-[80vh] overflow-hidden flex flex-col">
          <AlertDialogHeader className="text-right space-y-3 pb-4 border-b border-slate-200">
            <div className="flex items-center justify-between"><AlertDialogTitle className="text-xl font-bold">תאריכים פנויים</AlertDialogTitle><button onClick={() => setShowAvailabilityModal(false)} className="text-slate-400 hover:text-slate-600 transition-colors"><X className="h-5 w-5" /></button></div>
            <AlertDialogDescription className="text-right text-sm text-slate-600">להלן כל התאריכים בהם הדירה זמינה להשכרה</AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex-1 overflow-y-auto py-4 px-1">
            {loadingAvailability ? <div className="flex justify-center items-center py-12"><div className="flex flex-col items-center gap-3"><div className="animate-spin rounded-full h-10 w-10 border-4 border-slate-100 border-t-emerald-600"></div><span className="text-slate-400 text-sm">טוען תאריכים...</span></div></div> 
            : availabilityError ? <div className="text-center py-12"><AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" /><p className="text-red-500 font-medium mb-1">שגיאה בטעינת הנתונים</p><p className="text-slate-400 text-sm">{availabilityError}</p></div> 
            : availabilityDates.length === 0 ? <div className="text-center py-12"><Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" /><p className="text-slate-500 text-sm font-medium">לא נמצאו תאריכים פנויים</p><p className="text-slate-400 text-xs mt-1">הדירה אינה פנויה לשבת הקרובה ({upcomingParsha?.name_he || 'שבת'})</p></div> 
            : (<div className="space-y-3">{availabilityDates.map((availability, index) => (<motion.div key={availability.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} className={`border rounded-lg p-4 hover:shadow-sm transition-shadow ${availability.isUpcomingFriday ? 'bg-emerald-100 border-emerald-300' : 'bg-emerald-50 border-emerald-100'}`}><div className="flex items-center gap-3"><div className={`p-2 rounded-lg ${availability.isUpcomingFriday ? 'bg-emerald-200' : 'bg-emerald-100'}`}><Calendar className="w-5 h-5 text-emerald-700" /></div><div className="flex-1 text-right"><p className={`font-bold text-lg ${availability.isUpcomingFriday ? 'text-emerald-900' : 'text-slate-800'}`}>{getParshaDisplayString(availability)}</p><div className={`flex items-center gap-1 text-sm mt-1 ${availability.isUpcomingFriday ? 'text-emerald-800' : 'text-slate-500'}`}><span>כניסה: {formatDate(availability.start_date)}</span>{availability.end_date && availability.end_date !== availability.start_date && (<><span className="mx-1">-</span><span>יציאה: {formatDate(availability.end_date)}</span></>)}</div></div></div></motion.div>))}</div>)}
          </div>
          <AlertDialogFooter className="border-t border-slate-200 pt-4"><AlertDialogAction onClick={() => setShowAvailabilityModal(false)} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">סגור</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} mode={authMode} onModeChange={setAuthMode} />
    </>
  );
};
export default ApartmentDetails;