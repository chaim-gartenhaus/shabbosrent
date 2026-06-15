import React, { useState, useEffect, memo } from 'react';
import { MapPin, Users, Bed, Layers, Phone, Calendar, X, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { isAvailableForUpcomingShabbat } from '@/lib/availabilityUtils';
import { supabase } from '@/lib/customSupabaseClient';
import { getUpcomingShabbosFromDB, getParshaForDate } from '@/lib/hebcalUtils';
import { getApartmentImages } from '@/lib/getApartmentImages';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const ApartmentCard = memo(({ apartment, index }) => {
  const [isAvailableUpcoming, setIsAvailableUpcoming] = useState(false);
  
  const [showAvailabilityModal, setShowAvailabilityModal] = useState(false);
  const [availabilityDates, setAvailabilityDates] = useState([]);
  const [loadingAvailability, setLoadingAvailability] = useState(false);
  const [availabilityError, setAvailabilityError] = useState(null);
  const [upcomingParsha, setUpcomingParsha] = useState(null);

  useEffect(() => {
    if (!apartment || !apartment.id) return;
    
    let mounted = true;
    const checkAvailability = async () => {
      try {
        const available = await isAvailableForUpcomingShabbat(apartment.id);
        if (mounted) {
          setIsAvailableUpcoming(available);
        }
      } catch (err) {
        // gracefully fail
      }
    };
    checkAvailability();
    return () => { mounted = false; };
  }, [apartment]);

  if (!apartment) return null;

  const handleClick = () => {
    window.open(`/apartment/${apartment.id}`, '_blank');
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('he-IL', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      });
    } catch (e) {
      return '';
    }
  };

  const getParshaDisplayString = (availabilityItem) => {
    if (availabilityItem?.isUpcomingFriday && availabilityItem?.parshaName) {
      return `לשבת הקרובה - פרשת ${availabilityItem.parshaName}`;
    }
    return `פרשת ${availabilityItem?.parshaName || 'שבת'}`;
  };

  const handleOpenAvailability = async (e) => {
    e.stopPropagation();
    setShowAvailabilityModal(true);
    
    if (availabilityDates.length > 0) return; 
    
    setLoadingAvailability(true);
    setAvailabilityError(null);
    
    try {
      let upcoming = null;
      try {
          upcoming = await getUpcomingShabbosFromDB();
      } catch (dbErr) {
          // Gracefully fail
      }
      
      setUpcomingParsha(upcoming);
      const upcomingFridayDate = upcoming?.start_date;

      const { data, error } = await supabase
        .from('apartment_availability')
        .select('id, start_date, end_date, is_available')
        .eq('apartment_id', apartment.id)
        .eq('is_available', true)
        .gte('end_date', new Date().toISOString().split('T')[0])
        .order('start_date', { ascending: true });

      if (error) throw error;

      if (!data || data.length === 0) {
        setAvailabilityDates([]);
      } else {
        const processedDates = data.map(record => {
          const isUpcoming = upcomingFridayDate && record.start_date <= upcomingFridayDate && record.end_date >= upcomingFridayDate;
          let displayParsha = getParshaForDate(record.start_date);
          
          if (isUpcoming && upcoming && upcoming.name_he) {
              displayParsha = upcoming.name_he; 
          }

          return {
            ...record,
            isUpcomingFriday: isUpcoming,
            parshaName: displayParsha
          };
        });
        setAvailabilityDates(processedDates);
      }
    } catch (err) {
      setAvailabilityError('שגיאה בטעינת תאריכים. אנא נסה שוב.');
    } finally {
      setLoadingAvailability(false);
    }
  };

  const { coverImage } = getApartmentImages(apartment);

  return (
    <>
      <div
        className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-all cursor-pointer group border border-slate-100 flex flex-col h-full"
        onClick={handleClick}
      >
        <div className="relative h-40 md:h-56 overflow-hidden bg-slate-100">
          <img
            src={coverImage}
            alt={apartment?.title || 'Apartment Image'}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={(e) => {
               e.target.onerror = null;
               e.target.src = 'https://pehpnqfqtrpvknnxtgpm.supabase.co/storage/v1/object/public/apartment-images/default-apartment.jpg';
            }}
          />

          <div className="absolute bottom-2 right-2 md:bottom-3 md:right-3 bg-white/95 backdrop-blur px-2 py-0.5 md:px-3 md:py-1 rounded-full shadow-sm">
            <span className="font-bold text-sm md:text-lg text-slate-900">₪{apartment?.price || 0}</span>
            <span className="text-xs md:text-sm text-slate-500 mr-0.5 md:mr-1">לשבת</span>
          </div>

          {apartment?.family_friendly && (
            <div className="absolute top-2 right-2 md:top-3 md:right-3 bg-blue-600 text-white text-[10px] md:text-sm px-1.5 py-0.5 md:px-2 md:py-1 rounded-md font-medium shadow-sm">
              מתאים למשפחות
            </div>
          )}
        </div>

        <div className="p-3 md:p-4 flex flex-col flex-grow">
          <div className="mb-2 md:mb-3">
            <div className="flex items-start justify-between gap-1 md:gap-2">
              <h3 className="font-bold text-sm md:text-lg text-slate-900 leading-tight line-clamp-1">{apartment?.title || 'ללא כותרת'}</h3>
            </div>
            <div className="flex items-center text-slate-500 text-xs md:text-sm mt-0.5 md:mt-1">
              <MapPin className="w-3 h-3 md:w-3.5 md:h-3.5 ml-1 text-blue-500" />
              <span className="line-clamp-1">{apartment?.location || ''}, {apartment?.area || ''}</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1 md:gap-2 mb-3 md:mb-4 bg-slate-50 p-1.5 md:p-2 rounded-lg">
            <div className="text-center">
              <span className="text-[10px] md:text-sm text-slate-400 block mb-0.5 md:mb-1">חדרים</span>
              <div className="flex items-center justify-center gap-0.5 md:gap-1 font-semibold text-sm md:text-lg text-slate-700">
                <Users className="w-3 h-3" />
                {apartment?.rooms || 0}
              </div>
            </div>
            <div className="text-center border-r border-slate-200">
              <span className="text-[10px] md:text-sm text-slate-400 block mb-0.5 md:mb-1">מיטות</span>
              <div className="flex items-center justify-center gap-0.5 md:gap-1 font-semibold text-sm md:text-lg text-slate-700">
                <Bed className="w-3 h-3" />
                {apartment?.beds || 0}
              </div>
            </div>
            <div className="text-center border-r border-slate-200">
              <span className="text-[10px] md:text-sm text-slate-400 block mb-0.5 md:mb-1">קומה</span>
              <div className="flex items-center justify-center gap-0.5 md:gap-1 font-semibold text-sm md:text-lg text-slate-700">
                <Layers className="w-3 h-3" />
                {apartment?.floor || 0}
              </div>
            </div>
          </div>

          <div className="mt-auto pt-2 flex items-center justify-between border-t border-slate-100 gap-1 md:gap-2">
            {apartment?.phone ? (
              <a
                href={`tel:${apartment.phone}`}
                onClick={(e) => e.stopPropagation()}
                className="flex-1 text-xs md:text-sm text-green-600 hover:text-green-700 hover:bg-green-50 px-2 h-8 md:h-9 rounded-md flex items-center justify-center transition-colors font-medium" 
              >
                <div className="w-5 h-5 md:w-6 md:h-6 rounded-full bg-green-100 flex items-center justify-center ml-1 md:ml-2"> 
                  <Phone className="w-3 h-3 md:w-3.5 md:h-3.5 text-green-600" /> 
                </div>
                <span className="text-xs md:text-sm" dir="ltr">{apartment.phone}</span>
              </a>
            ) : (
              <div className="flex-1 text-xs md:text-sm text-slate-400 px-2 h-8 md:h-9 flex items-center justify-center">
                 <span className="text-xs md:text-sm">אין טלפון</span>
              </div>
            )}

            <Button
              variant="ghost"
              className="flex-1 text-xs md:text-sm text-blue-600 hover:text-blue-700 hover:bg-blue-50 px-2 h-8 md:h-9"
              onClick={handleOpenAvailability}
            >
              <Calendar className="w-3.5 h-3.5 md:w-4 md:h-4 ml-1 md:ml-1.5" />
              <span className="text-xs md:text-sm">תאריכים</span>
            </Button>
          </div>
        </div>
      </div>

      <AlertDialog open={showAvailabilityModal} onOpenChange={setShowAvailabilityModal}>
        <AlertDialogContent onClick={(e) => e.stopPropagation()} className="max-w-[90vw] w-[500px] sm:max-w-[600px] max-h-[80vh] overflow-hidden flex flex-col">
          <AlertDialogHeader className="text-right space-y-2 md:space-y-3 pb-3 md:pb-4 border-b border-slate-200">
            <div className="flex items-center justify-between">
              <AlertDialogTitle className="text-base md:text-xl font-bold">תאריכים פנויים - {apartment?.title}</AlertDialogTitle>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowAvailabilityModal(false);
                }}
                className="text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="h-4 w-4 md:h-5 md:w-5" />
              </button>
            </div>
            <AlertDialogDescription className="text-right text-xs md:text-sm text-slate-600">
              להלן כל התאריכים בהם הדירה זמינה להשכרה
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="flex-1 overflow-y-auto py-3 md:py-4 px-1">
            {loadingAvailability ? (
              <div className="flex justify-center items-center py-8 md:py-12">
                <div className="flex flex-col items-center gap-2 md:gap-3">
                  <div className="animate-spin rounded-full h-8 w-8 md:h-10 md:w-10 border-4 border-slate-100 border-t-emerald-500"></div>
                  <span className="text-xs md:text-base text-slate-400">טוען תאריכים...</span>
                </div>
              </div>
            ) : availabilityError ? (
                <div className="text-center py-8 md:py-12">
                   <AlertCircle className="w-10 h-10 md:w-12 md:h-12 text-red-400 mx-auto mb-2 md:mb-3" />
                   <p className="text-sm md:text-base text-red-500 font-medium mb-0.5 md:mb-1">שגיאה בטעינת הנתונים</p>
                   <p className="text-xs md:text-sm text-slate-400">{availabilityError}</p>
                </div>
            ) : availabilityDates.length === 0 ? (
              <div className="text-center py-8 md:py-12">
                <Calendar className="w-10 h-10 md:w-12 md:h-12 text-slate-300 mx-auto mb-2 md:mb-3" />
                <p className="text-sm md:text-base text-slate-500 font-medium">לא נמצאו תאריכים פנויים</p>
                <p className="text-xs md:text-sm text-slate-400 mt-0.5 md:mt-1">
                  הדירה אינה פנויה לשבת הקרובה ({upcomingParsha?.name_he || 'שבת'})
                </p>
              </div>
            ) : (
              <div className="space-y-2 md:space-y-3">
                {availabilityDates.map((availability, idx) => (
                  <div
                    key={availability.id}
                    className={`border rounded-lg p-3 md:p-4 hover:shadow-sm transition-shadow ${
                      availability.isUpcomingFriday 
                        ? 'bg-emerald-100 border-emerald-300' 
                        : 'bg-emerald-50 border-emerald-100'
                    }`}
                  >
                    <div className="flex items-center gap-2 md:gap-3">
                      <div className={`p-1.5 md:p-2 rounded-lg ${
                        availability.isUpcomingFriday ? 'bg-emerald-200' : 'bg-emerald-100'
                      }`}>
                        <Calendar className="w-4 h-4 md:w-5 md:h-5 text-emerald-700" />
                      </div>
                      <div className="flex-1 text-right">
                        <p className={`font-bold text-sm md:text-lg ${
                          availability.isUpcomingFriday ? 'text-emerald-900' : 'text-slate-800'
                        }`}>
                            {getParshaDisplayString(availability)}
                        </p>
                        <div className={`flex items-center gap-0.5 md:gap-1 text-xs md:text-sm mt-0.5 md:mt-1 ${
                          availability.isUpcomingFriday ? 'text-emerald-800' : 'text-slate-500'
                        }`}>
                            <span>{formatDate(availability.start_date)}</span>
                            {availability.end_date && (
                                <>
                                    <span>-</span>
                                    <span>{formatDate(availability.end_date)}</span>
                                </>
                            )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <AlertDialogFooter className="border-t border-slate-200 pt-3 md:pt-4">
            <AlertDialogAction
              onClick={(e) => {
                e.stopPropagation();
                setShowAvailabilityModal(false);
              }}
              className="w-full bg-primary hover:bg-primary/90 text-sm md:text-base h-9 md:h-10"
            >
              סגור
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
});

ApartmentCard.displayName = 'ApartmentCard';

export default ApartmentCard;