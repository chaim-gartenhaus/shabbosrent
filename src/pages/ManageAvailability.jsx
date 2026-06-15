import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Calendar, Check, Loader2, ScrollText, Eye, EyeOff, AlertTriangle, MapPin } from 'lucide-react';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { useToast } from '@/components/ui/use-toast';
import Header from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { getUpcomingShabbosFromDB, getParshiotList } from '@/lib/hebcalUtils';

const ManageAvailability = () => {
  const {
    user
  } = useAuth();
  const {
    toast
  } = useToast();
  const navigate = useNavigate();
  const {
    apartmentId
  } = useParams();
  
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [apartment, setApartment] = useState(null);
  const [isActive, setIsActive] = useState(true);
  const [togglingActive, setTogglingActive] = useState(false);
  const [fetchError, setFetchError] = useState(null);
  const [parshiotList, setParshiotList] = useState([]);
  const [selectedDates, setSelectedDates] = useState(new Set());
  const [upcomingShabbat, setUpcomingShabbat] = useState(null);

  useEffect(() => {
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    
    // Filter to only include parshiot that are greater than or equal to today
    setParshiotList(getParshiotList().filter(p => p.date >= todayStr));

    const loadUpcoming = async () => {
      try {
        const upc = await getUpcomingShabbosFromDB();
        if (upc && upc.start_date) {
          setUpcomingShabbat(upc);
        } else {
          console.warn("Upcoming Shabbos data incomplete");
        }
      } catch (e) {
        console.error("Failed to load upcoming shabbos", e);
      }
    };
    loadUpcoming();
  }, []);

  const upcomingFridayDateStr = upcomingShabbat?.start_date;

  useEffect(() => {
    if (user && apartmentId) {
      fetchData();
    } else if (!apartmentId) {
      setFetchError('לא נמצא מזהה דירה. אנא חזור ונסה שוב.');
      setLoading(false);
    }
  }, [user, apartmentId]);

  const fetchData = async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const {
        data: aptData,
        error: aptError
      } = await supabase.from('apartments').select('id, title, location, city_id, neighborhood_id, is_active, cities(name_he), neighborhoods(name_he)').eq('id', apartmentId).eq('landlord_id', user.id).maybeSingle();
      if (aptError) throw aptError;
      if (!aptData) {
        toast({
          variant: "destructive",
          title: "שגיאה",
          description: "הדירה לא נמצאה או שאין לך הרשאה לערוך אותה"
        });
        navigate('/manage');
        return;
      }
      setApartment({
        ...aptData,
        city_display: aptData.cities?.name_he || aptData.location,
        neighborhood_display: aptData.neighborhoods?.name_he || ''
      });

      setIsActive(aptData.is_active !== false);
      await refreshAvailability(aptData.id);
    } catch (error) {
      console.error(error);
      setFetchError('אירעה שגיאה בטעינת הנתונים');
    } finally {
      setLoading(false);
    }
  };

  const refreshAvailability = async (id = apartmentId) => {
    const {
      data: availData,
      error: availError
    } = await supabase.from('apartment_availability').select('start_date, is_available').eq('apartment_id', id).gte('end_date', new Date().toISOString().split('T')[0]).order('start_date');
    if (availError) throw availError;
    
    const existingDates = new Set();
    
    if (availData) {
      availData.forEach(item => {
        if (item.is_available) {
          existingDates.add(item.start_date);
        }
      });
    }
    
    setSelectedDates(existingDates);
  };

  const handleActiveToggle = async newValue => {
    if (!apartment || togglingActive) return;
    setTogglingActive(true);
    try {
      const {
        error
      } = await supabase.from('apartments').update({
        is_active: newValue
      }).eq('id', apartment.id);
      if (error) throw error;
      setIsActive(newValue);
      toast({
        title: newValue ? "הדירה מוצגת כעת" : "הדירה מוסתרת כעת",
        description: newValue ? "הדירה חזרה להופיע בתוצאות החיפוש" : "הדירה הושהתה זמנית ולא תופיע בתוצאות"
      });
    } catch (error) {
      console.error("Active toggle error:", error);
      toast({
        variant: "destructive",
        title: "שגיאה",
        description: "לא ניתן היה לעדכן את הסטטוס"
      });
    } finally {
      setTogglingActive(false);
    }
  };

  const handleParshaToggle = async parsha => {
    if (toggling || !apartment) return;
    setToggling(true);
    const dateStr = parsha.date;
    const startDate = dateStr;
    const endDate = dateStr;
    const currentlySelected = selectedDates.has(dateStr);
    const newIsAvailable = !currentlySelected;
    
    try {
      const {
        data: existingRecord,
        error: fetchError
      } = await supabase.from('apartment_availability').select('*').eq('apartment_id', apartment.id).eq('start_date', startDate).eq('end_date', endDate).maybeSingle();
      
      if (fetchError) throw fetchError;
      
      if (existingRecord) {
        const {
          error: updateError
        } = await supabase.from('apartment_availability').update({
          is_available: newIsAvailable
        }).eq('apartment_id', apartment.id).eq('start_date', startDate).eq('end_date', endDate);
        
        if (updateError) throw updateError;
      } else {
        const {
          error: insertError
        } = await supabase.from('apartment_availability').insert({
          apartment_id: apartment.id,
          start_date: startDate,
          end_date: endDate,
          is_available: newIsAvailable
        });
        
        if (insertError) throw insertError;
      }
      
      await refreshAvailability(apartment.id);
      
      toast({
        title: newIsAvailable ? "השבת נפתחה להשכרה" : "השבת נסגרה להשכרה",
        description: `הזמינות עבור ${parsha.name} עודכנה`
      });
    } catch (error) {
      console.error("Toggle error:", error);
      toast({
        variant: "destructive",
        title: "שגיאה בעדכון",
        description: "לא ניתן היה לשמור את השינוי. אנא נסה שנית."
      });
    } finally {
      setToggling(false);
    }
  };

  if (loading) return <div className="min-h-screen bg-slate-50 flex items-center justify-center"><div className="flex flex-col items-center gap-3"><Loader2 className="w-8 h-8 animate-spin text-blue-600" /><span className="text-slate-400 text-sm">טוען...</span></div></div>;
  if (fetchError) return <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4"><div className="bg-white p-6 rounded-lg shadow-md max-w-md w-full text-center"><AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" /><h2 className="text-xl font-bold text-slate-800 mb-2">שגיאה בטעינת הדף</h2><p className="text-slate-600 mb-6">{fetchError}</p><Button onClick={() => navigate('/manage')} variant="outline">חזור לניהול הדירות</Button></div></div>;

  return <>
      <Helmet><title>ניהול תאריכים זמינים - דירות לשבת</title></Helmet>
      <div className="min-h-screen bg-slate-50 pb-20">
        <Header />
        <div className="sticky top-16 z-40 bg-white shadow-sm border-b border-slate-200 py-3 px-4 md:px-6 lg:px-8">
            <div className="flex items-center justify-between max-w-5xl mx-auto w-full">
                <Button variant="ghost" onClick={() => navigate(`/manage-apartment/${apartmentId}`)} className="text-primary hover:bg-primary/5 px-3 py-2 h-auto flex items-center gap-2"><ArrowRight className="h-4 w-4" />חזור לניהול הדירה</Button>
                <div className="hidden md:flex flex-col items-end"><h2 className="text-base font-bold text-slate-800">{apartment?.title}</h2><div className="flex items-center gap-1 text-xs text-slate-500"><MapPin className="w-3 h-3" />{apartment?.city_display}</div></div>
            </div>
        </div>
        <div className="container mx-auto px-4 py-8 max-w-5xl">
          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 mb-6 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-full ${isActive ? 'bg-blue-100' : 'bg-slate-100'}`}>
                      {isActive ? <Eye className="w-6 h-6 text-blue-600" /> : <EyeOff className="w-6 h-6 text-slate-400" />}
                  </div>
                  <div>
                      <h3 className="font-bold text-lg text-slate-800">סטטוס דירה: {isActive ? 'מוצג' : 'מוסתר'}</h3>
                      <p className="text-slate-500 text-sm">השהה את הדירה מהופעה בתוצאות החיפוש (לא מוחק אותה)</p>
                  </div>
              </div>
              <div className="flex items-center gap-3">
                  <Label htmlFor="active-mode" className="text-sm font-medium text-slate-700">{isActive ? 'פעיל' : 'מושהה'}</Label>
                  {togglingActive ? <Loader2 className="w-5 h-5 animate-spin text-slate-400" /> : <Switch id="active-mode" checked={isActive} onCheckedChange={handleActiveToggle} disabled={togglingActive} aria-label="הצג/הסתר מרשימה" />}
              </div>
          </div>
          
          <Alert className="bg-blue-50 border-blue-200 mb-6">
            <ScrollText className="h-4 w-4 text-blue-600" />
            <AlertTitle className="text-blue-800">ניהול זמינות לפי פרשות השבוע</AlertTitle>
            <AlertDescription className="text-blue-700">סמן את השבתות בהן הדירה פנויה להשכרה. הרשימה מציגה שבתות עתידיות בלבד.</AlertDescription>
          </Alert>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-4 mb-8">
            {parshiotList.map((parsha, index) => {
              const isSelected = selectedDates.has(parsha.date);
              const parshaDate = new Date(parsha.date);
              const isUpcoming = upcomingFridayDateStr === parsha.date;
              return <motion.div key={parsha.date} initial={{
                opacity: 0,
                scale: 0.9
              }} animate={{
                opacity: 1,
                scale: 1
              }} transition={{
                delay: index * 0.005
              }} onClick={() => handleParshaToggle(parsha)} className={`relative cursor-pointer rounded-xl border p-3 flex flex-col items-center justify-center text-center transition-all duration-200 h-28 ${isSelected ? 'bg-blue-50 border-blue-500 shadow-md ring-1 ring-blue-200' : 'bg-white border-slate-200 hover:border-blue-300 hover:shadow-sm'} ${toggling ? 'opacity-50 pointer-events-none grayscale' : ''} ${isUpcoming ? 'ring-2 ring-emerald-400 border-emerald-400 bg-emerald-50/50' : ''}`}>
                    {isUpcoming && <div className="absolute -top-2 left-1/2 -translate-x-1/2 bg-emerald-500 text-white text-[10px] px-2 py-0.5 rounded-full font-bold shadow-sm whitespace-nowrap z-10">שבת קרובה</div>}
                    <div className={`text-base font-bold mb-1 leading-tight line-clamp-2 ${isSelected ? 'text-blue-800' : 'text-slate-800'}`}>{parsha.name}</div>
                    {isSelected && <div className="absolute top-2 right-2"><div className="bg-blue-500 rounded-full p-0.5"><Check className="w-3 h-3 text-white" /></div></div>}
                    <div className="mt-auto pt-2 border-t border-slate-100 w-full flex justify-center items-center gap-1.5 text-xs text-slate-400"><Calendar className="w-3 h-3 opacity-70" /><span>{parshaDate.getDate()}/{parshaDate.getMonth() + 1}</span></div>
                  </motion.div>;
            })}
          </div>
        </div>
      </div>
    </>;
};

export default ManageAvailability;