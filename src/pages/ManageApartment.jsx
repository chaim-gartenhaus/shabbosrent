import React, { useState, useEffect, useRef } from 'react';
import { Helmet } from 'react-helmet';
import { motion, AnimatePresence } from 'framer-motion';
import { Save, Loader2, ArrowRight, AlertCircle, Building2, MapPin, Home, CalendarCheck, ChevronLeft, CheckCircle2, Trash2, Phone, MessageCircle, Mail, History, DollarSign, ChevronDown, ChevronUp, Edit, Sparkles } from 'lucide-react';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { useToast } from '@/components/ui/use-toast';
import Header from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import ImageUpload from '@/components/ImageUpload';
import CoverImageUpload from '@/components/CoverImageUpload';
import CitySearch from '@/components/CitySearch';
import NeighborhoodSelect from '@/components/NeighborhoodSelect';
import FirstTimeConfirmationModal from '@/components/FirstTimeConfirmationModal';
import { ensureCityExists } from '@/lib/cityUtils';
import { getUpcomingShabbosFromDB, getParshaForDate } from '@/lib/hebcalUtils';
import { useNavigate, Link, useParams } from 'react-router-dom';
import { cn } from '@/lib/utils';
import PhoneInput from '@/components/PhoneInput';
import { formatToE164, validateE164 } from '@/lib/phoneNumberUtils';
import { getApartmentImages, FALLBACK_IMAGE_URL } from '@/lib/getApartmentImages';

const ManageApartment = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { id: urlParamId } = useParams();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [apartmentId, setApartmentId] = useState(urlParamId || null);
  const [justCreated, setJustCreated] = useState(false);
  const [isAvailableThisShabbos, setIsAvailableThisShabbos] = useState(false);
  const [togglingAvailability, setTogglingAvailability] = useState(false);

  // Rental Reporting
  const [isReported, setIsReported] = useState(false);
  const [paymentRequired, setPaymentRequired] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [upcomingShabbosDate, setUpcomingShabbosDate] = useState(null);
  const [upcomingParshaName, setUpcomingParshaName] = useState('');
  const [reportId, setReportId] = useState(null);

  // Unpaid Rentals State
  const [unpaidRentals, setUnpaidRentals] = useState([]);
  const [unpaidLoading, setUnpaidLoading] = useState(false);

  // Rental History
  const [reports, setReports] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(false);

  // Layout State
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  // First-time detection states
  const [isFirstApartment, setIsFirstApartment] = useState(false);
  const [isConfirmationModalOpen, setIsConfirmationModalOpen] = useState(false);

  // User Apartment Status for Button Text
  const [hasExistingApartments, setHasExistingApartments] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    city_name: '',
    address: '',
    rooms: '',
    beds: '',
    floor: '',
    price: '',
    phone: '',
    notes: '',
    family_friendly: true,
    preferred_contact_method: 'phone'
  });
  const [selectedNeighborhoodId, setSelectedNeighborhoodId] = useState('');
  const [isNewNeighborhood, setIsNewNeighborhood] = useState(false);
  const [newNeighborhoodName, setNewNeighborhoodName] = useState('');
  
  // Image State
  const [imageUrls, setImageUrls] = useState([]);
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [previewImage, setPreviewImage] = useState(FALLBACK_IMAGE_URL);

  const [initialState, setInitialState] = useState(null);
  const [isDirty, setIsDirty] = useState(false);
  
  const getStateSnapshot = (data, images, cover, neighId, isNewNeigh, newNeighName) => {
    return JSON.stringify({
      ...data,
      imageUrls: images ? [...images].sort() : [],
      coverImageUrl: cover || '',
      selectedNeighborhoodId: neighId,
      isNewNeighborhood: isNewNeigh,
      newNeighborhoodName: newNeighName
    });
  };

  const checkUserApartmentsStatus = async () => {
    if (!user?.id) return;
    try {
      const { count, error } = await supabase.from('apartments').select('*', { count: 'exact', head: true }).eq('landlord_id', user.id);
      if (error) return;
      setHasExistingApartments(count > 0);
    } catch (e) {
      console.error("Exception:", e);
    }
  };

  useEffect(() => {
    if (user) {
      const checkFirstApartmentStatus = async () => {
        try {
          const { count, error } = await supabase
            .from('apartments')
            .select('id', { count: 'exact', head: true })
            .eq('landlord_id', user.id);
            
          if (!error) {
             if (count === 0) {
                 setIsFirstApartment(true);
             } else {
                 setIsFirstApartment(false);
             }
          }
        } catch (err) {
          console.error("Error checking initial apartment count:", err);
        }
      };
      
      checkFirstApartmentStatus();
      fetchUserApartment();
      checkUserApartmentsStatus();
    }
  }, [user]);

  useEffect(() => {
    if (!initialState) return;
    const currentSnapshot = getStateSnapshot(formData, imageUrls, coverImageUrl, selectedNeighborhoodId, isNewNeighborhood, newNeighborhoodName);
    setIsDirty(currentSnapshot !== initialState);
  }, [formData, imageUrls, coverImageUrl, selectedNeighborhoodId, isNewNeighborhood, newNeighborhoodName, initialState]);

  useEffect(() => {
    const handleBeforeUnload = e => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  useEffect(() => {
    const updateShabbatDate = async () => {
      try {
        const parshaData = await getUpcomingShabbosFromDB();
        if (parshaData) {
          if (parshaData.start_date !== upcomingShabbosDate) {
            setUpcomingShabbosDate(parshaData.start_date);
            setUpcomingParshaName(parshaData.name_he);
          }
        }
      } catch (err) {
        console.error("Failed to fetch upcoming shabbat info:", err);
      }
    };
    updateShabbatDate();
    const intervalId = setInterval(updateShabbatDate, 1000 * 60 * 60);
    return () => clearInterval(intervalId);
  }, [upcomingShabbosDate]);

  const fetchReports = async () => {
    if (!apartmentId) return;
    setReportsLoading(true);
    try {
      const { data, error } = await supabase.from('rental_reports').select('*').eq('apartment_id', apartmentId).order('shabbos_date', { ascending: false });
      if (error) throw error;
      setReports(data || []);
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setReportsLoading(false);
    }
  };

  const fetchUnpaidRentals = async () => {
    if (!apartmentId) return;
    setUnpaidLoading(true);
    try {
      const { data, error } = await supabase
        .from('rental_reports')
        .select('id, shabbos_date')
        .eq('apartment_id', apartmentId)
        .eq('paid', false)
        .order('shabbos_date', { ascending: false });

      if (error) throw error;

      const enriched = (data || []).map(report => ({
        ...report,
        parsha_name: getParshaForDate(report.shabbos_date),
        formatted_date: new Date(report.shabbos_date).toLocaleDateString('he-IL')
      }));

      setUnpaidRentals(enriched);
    } catch (error) {
      console.error("Error fetching unpaid rentals:", error);
    } finally {
      setUnpaidLoading(false);
    }
  };

  useEffect(() => {
    if (apartmentId) {
      fetchReports();
      fetchUnpaidRentals();

      const channel = supabase
        .channel(`public:rental_reports:apartment_id=eq.${apartmentId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'rental_reports',
            filter: `apartment_id=eq.${apartmentId}`
          },
          () => {
            fetchReports();
            fetchUnpaidRentals();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [apartmentId]);

  useEffect(() => {
    let isMounted = true;
    const checkReportExistence = async () => {
      if (!apartmentId || !upcomingShabbosDate) return;
      try {
        const { data, error } = await supabase.from('rental_reports').select('id, paid').eq('apartment_id', apartmentId).eq('shabbos_date', upcomingShabbosDate).maybeSingle();
        if (error && error.code !== 'PGRST116') return;
        if (isMounted) {
          setIsReported(!!data);
          setReportId(data ? data.id : null);
          setPaymentRequired(data && !data.paid);
        }
      } catch (err) {
        console.error("Failed to check rental report:", err);
      }
    };
    checkReportExistence();
    return () => { isMounted = false; };
  }, [apartmentId, upcomingShabbosDate]);

  const fetchUserApartment = async () => {
    try {
      await supabase.rpc('ensure_upcoming_shabbos_rows');

      const { data, error } = await supabase.from('apartments_with_cover').select(`
          id, title, location, rooms, beds, floor, price, phone, notes, family_friendly, preferred_contact_method, final_cover_image, cover_image_url, is_available,
          city_id, neighborhood_id,
          apartment_images(image_url, display_order),
          cities(name_he),
          neighborhoods(name_he)
        `).eq('landlord_id', user.id).limit(1).maybeSingle();
      if (error && error.code !== 'PGRST116') throw error;
      
      let initialData = {
        title: '',
        city_name: '',
        address: '',
        rooms: '',
        beds: '',
        floor: '',
        price: '',
        phone: '',
        notes: '',
        family_friendly: true,
        preferred_contact_method: 'phone'
      };
      let initialImages = [];
      let initialCover = '';
      let initialNeighId = '';

      if (data) {
        setApartmentId(data.id);
        
        initialData = {
          title: data.title || '',
          city_name: data.cities?.name_he || (data.city_id ? '' : data.location) || '',
          address: data.city_id ? data.location || '' : '',
          rooms: data.rooms?.toString() || '',
          beds: data.beds?.toString() || '',
          floor: data.floor?.toString() || '',
          price: data.price?.toString() || '',
          phone: data.phone || '',
          notes: data.notes || '',
          family_friendly: data.family_friendly,
          preferred_contact_method: data.preferred_contact_method || 'phone'
        };
        if (data.neighborhood_id) {
          initialNeighId = data.neighborhood_id;
          setSelectedNeighborhoodId(data.neighborhood_id);
        }
        
        initialImages = data.apartment_images?.sort((a, b) => a.display_order - b.display_order).map(img => img.image_url) || [];
        initialCover = data.final_cover_image || '';

        setFormData(initialData);
        setImageUrls(initialImages);
        setCoverImageUrl(initialCover);

        const { coverImage } = getApartmentImages(data);
        setPreviewImage(coverImage);

        let currentAvailability = data.is_available === true;
        const parsha = await getUpcomingShabbosFromDB();
        if (parsha) {
          const { data: availData } = await supabase.from('apartment_availability').select('is_available').eq('apartment_id', data.id).lte('start_date', parsha.start_date).gte('end_date', parsha.start_date).maybeSingle();
          if (availData) {
            currentAvailability = availData.is_available === true;
          }
        }
        setIsAvailableThisShabbos(currentAvailability);

        setIsDetailsOpen(false);
      } else {
        setFormData(initialData);
        setImageUrls([]);
        setCoverImageUrl('');
        setPreviewImage(FALLBACK_IMAGE_URL);
        setSelectedNeighborhoodId('');
        setIsDetailsOpen(true);
      }
      setInitialState(getStateSnapshot(initialData, initialImages, initialCover, initialNeighId, false, ''));
    } catch (error) {
      toast({
        variant: "destructive",
        title: "שגיאה בטעינת הנתונים",
        description: error.message
      });
    } finally {
      setLoading(false);
    }
  };

  const handleNeighborhoodChange = (id, isNew, newName) => {
    setSelectedNeighborhoodId(id);
    setIsNewNeighborhood(isNew);
    setNewNeighborhoodName(newName);
  };

  const handleQuickAvailabilityToggle = async shouldBeAvailable => {
    if (!apartmentId || togglingAvailability) return;
    setTogglingAvailability(true);
    try {
      // 1. Update the apartments table general is_available field to match schema
      const { error: aptUpdateError } = await supabase
        .from('apartments')
        .update({ is_available: shouldBeAvailable })
        .eq('id', apartmentId);
        
      if (aptUpdateError) throw aptUpdateError;

      // 2. Safely sync the apartment_availability table for the specific upcoming Shabbos
      try {
        const parsha = await getUpcomingShabbosFromDB();
        if (parsha && parsha.start_date) {
          const startDate = parsha.start_date;
          const endDate = parsha.end_date || parsha.start_date; // Safe fallback

          const { data: existingRecord } = await supabase
            .from('apartment_availability')
            .select('id')
            .eq('apartment_id', apartmentId)
            .lte('start_date', startDate)
            .gte('end_date', startDate)
            .maybeSingle();

          if (existingRecord) {
            await supabase
              .from('apartment_availability')
              .update({ is_available: shouldBeAvailable })
              .eq('id', existingRecord.id);
          } else {
            await supabase
              .from('apartment_availability')
              .insert({ 
                apartment_id: apartmentId, 
                start_date: startDate, 
                end_date: endDate, 
                is_available: shouldBeAvailable 
              });
          }
        }
      } catch (syncError) {
        console.error('Non-critical error syncing detailed availability dates:', syncError);
      }

      setIsAvailableThisShabbos(shouldBeAvailable);
      
      toast({
        title: shouldBeAvailable ? "הדירה עודכנה כפנויה" : "הדירה עודכנה כלא פנויה",
        description: "סטטוס הזמינות עודכן בהצלחה במערכת"
      });
    } catch (error) {
      console.error('Toggle error:', error);
      toast({ variant: "destructive", title: "שגיאה בעדכון הזמינות", description: error.message || "אירעה שגיאה בעת עדכון הנתונים." });
      // Revert the local state if the API fails
      setIsAvailableThisShabbos(!shouldBeAvailable);
    } finally {
      setTogglingAvailability(false);
    }
  };

  const handleReportRental = async () => {
    if (!apartmentId || !upcomingShabbosDate) return;
    setReportLoading(true);
    setPaymentRequired(true);
    try {
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      const { data: existing } = await supabase.from('rental_reports').select('id, paid').eq('apartment_id', apartmentId).eq('shabbos_date', upcomingShabbosDate).maybeSingle();
      if (existing) {
        setIsReported(true);
        setReportId(existing.id);
        if (!existing.paid) setPaymentRequired(true);
        toast({ title: "הדיווח כבר קיים", description: "כבר דיווחת על שבת זו." });
      } else {
        const { data: insertedData, error } = await supabase.from('rental_reports').insert({ apartment_id: apartmentId, owner_id: currentUser.id, shabbos_date: upcomingShabbosDate, reported_at: new Date().toISOString(), paid: false }).select().single();
        if (error) throw error;
        setIsReported(true);
        setReportId(insertedData.id);
        setPaymentRequired(true);
        setIsAvailableThisShabbos(false);
        toast({ title: "הדיווח נקלט בהצלחה", description: `הדירה סומנה כמושכרת לשבת ${upcomingParshaName}` });
        fetchReports();
        fetchUnpaidRentals();
      }
    } catch (error) {
      toast({ variant: "destructive", title: "שגיאה בדיווח", description: "לא ניתן היה לשמור את הדיווח" });
      setPaymentRequired(false);
    } finally {
      setReportLoading(false);
    }
  };

  const handleCancelReport = async () => {
    if (!reportId) return;
    setReportLoading(true);
    try {
      const { error } = await supabase.from('rental_reports').delete().eq('id', reportId);
      if (error) throw error;
      setIsReported(false);
      setReportId(null);
      setPaymentRequired(false);
      setIsAvailableThisShabbos(true);
      toast({ title: "הדיווח בוטל", description: "הסטטוס חזר לקדמותו." });
      fetchReports();
      fetchUnpaidRentals();
    } catch (error) {
      toast({ variant: "destructive", title: "שגיאה בביטול", description: error.message });
    } finally {
      setReportLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!apartmentId) return;
    setDeleting(true);
    try {
      await supabase.from('apartment_availability').delete().eq('apartment_id', apartmentId);
      await supabase.from('apartments').delete().eq('id', apartmentId);
      setIsDirty(false);
      setInitialState(null);
      toast({ title: "הדירה נמחקה בהצלחה", description: "הדירה הוסרה מהמערכת" });
      navigate('/landlord-dashboard');
    } catch (error) {
      toast({ variant: "destructive", title: "שגיאה במחיקה", description: error.message });
    } finally {
      setDeleting(false);
    }
  };

  const handleEnhanceDescription = async () => {
    setIsEnhancing(true);
    try {
      const payload = {
        city: formData.city_name,
        rooms: formData.rooms,
        beds: formData.beds,
        floor: formData.floor,
        family_friendly: formData.family_friendly,
        price: formData.price,
        phone: formData.phone,
        contact_method: formData.preferred_contact_method,
        current_notes: formData.notes
      };

      const { data, error } = await supabase.functions.invoke('enhance-apartment-description', {
        body: payload
      });

      if (error) throw error;

      if (data && data.description) {
         setFormData(prev => ({ ...prev, notes: data.description }));
         toast({
           title: "התיאור שופר בהצלחה! ✨",
           description: "הטקסט עודכן בהתאם לפרטים שהזנת."
         });
      }
    } catch (error) {
      console.error("AI enhancement failed:", error);
      toast({
        variant: "destructive",
        title: "שגיאה בשיפור התיאור",
        description: "לא הצלחנו לשפר את התיאור כרגע. נסו שוב מאוחר יותר."
      });
    } finally {
      setIsEnhancing(false);
    }
  };

  const executeSubmit = async (finalPhoneOverride) => {
    let finalPhone = finalPhoneOverride !== undefined ? finalPhoneOverride : formData.phone;
    if (finalPhone && typeof finalPhone === 'string') {
       finalPhone = formatToE164(finalPhone);
    }
    
    setSaving(true);
    try {
      const cityId = await ensureCityExists(formData.city_name);
      
      let finalNeighborhoodId = selectedNeighborhoodId;
      
      const apartmentData = {
        landlord_id: user.id,
        title: formData.title,
        location: formData.address,
        area: isNewNeighborhood ? newNeighborhoodName : "",
        city_id: cityId,
        neighborhood_id: finalNeighborhoodId,
        rooms: parseInt(formData.rooms) || 0,
        beds: parseInt(formData.beds) || 0,
        floor: parseInt(formData.floor) || 0,
        price: parseFloat(formData.price) || 0,
        phone: finalPhone,
        notes: formData.notes,
        family_friendly: formData.family_friendly,
        preferred_contact_method: formData.preferred_contact_method || 'phone',
        cover_image_url: coverImageUrl || null
      };
      
      let currentId = apartmentId;
      let isCreate = !currentId;
      
      if (currentId) {
        await supabase.from('apartments').update(apartmentData).eq('id', currentId);
      } else {
        const { data, error } = await supabase.from('apartments').insert([{ ...apartmentData, is_active: true, is_available: true }]).select().single();
        if (error) throw error;
        currentId = data.id;
        setApartmentId(currentId);
        setJustCreated(true);
        setIsFirstApartment(false);
      }
      
      await supabase.from('apartment_images').delete().eq('apartment_id', currentId);
      const validImages = imageUrls ? imageUrls.filter(url => url && url.trim().length > 0) : [];
      if (validImages.length > 0) {
        const imagesToInsert = validImages.map((url, index) => ({ apartment_id: currentId, image_url: url.trim(), display_order: index }));
        await supabase.from('apartment_images').insert(imagesToInsert);
      }
      
      setInitialState(getStateSnapshot(formData, imageUrls, coverImageUrl, selectedNeighborhoodId, isNewNeighborhood, newNeighborhoodName));
      setIsDirty(false);
      
      toast({ 
          title: isCreate ? "הדירה נוצרה בהצלחה!" : "השינויים נשמרו בהצלחה!", 
          description: isCreate ? "כעת ניתן לנהל זמינות" : "הדירה עודכנה במאגר." 
      });
      
      if (!isCreate) fetchUserApartment();
      checkUserApartmentsStatus();
      return true;
    } catch (error) {
      toast({ variant: "destructive", title: "שגיאה בשמירה", description: error.message });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async e => {
    if (e) e.preventDefault();
    const errors = [];
    if (!formData.title?.trim()) errors.push("כותרת");
    if (!formData.city_name?.trim()) errors.push("עיר");
    if (isNewNeighborhood && !newNeighborhoodName?.trim()) errors.push("שם שכונה חדשה");
    if (!isNewNeighborhood && !selectedNeighborhoodId) errors.push("שכונה");
    if (!formData.address?.trim()) errors.push("כתובת");
    
    let finalPhone = formData.phone;
    if (finalPhone) {
      finalPhone = formatToE164(finalPhone);
      if (!validateE164(finalPhone)) {
        toast({ variant: "destructive", title: "שגיאה", description: "מספר הטלפון אינו תקין." });
        setIsDetailsOpen(true);
        return false;
      }
    }

    if (errors.length > 0) {
      toast({ variant: "destructive", title: "חסרים פרטים", description: `נא למלא: ${errors.join(", ")}` });
      setIsDetailsOpen(true);
      return false;
    }
    
    if (isFirstApartment) {
        setIsConfirmationModalOpen(true);
        return false;
    }

    return await executeSubmit(finalPhone);
  };

  const ContactOption = ({ value, label, icon: Icon }) => (
    <button type="button" onClick={() => setFormData({ ...formData, preferred_contact_method: value })} className={cn("flex-1 flex flex-col items-center justify-center p-4 rounded-lg border-2 transition-all duration-200 gap-2 relative bg-white", formData.preferred_contact_method === value ? "border-blue-600 bg-blue-50 text-blue-700 shadow-sm" : "border-slate-100 text-slate-500 hover:border-slate-200 hover:bg-slate-50")}>
      <Icon className={cn("w-6 h-6", formData.preferred_contact_method === value ? "text-blue-600" : "text-slate-400")} />
      <span className="font-medium text-sm">{label}</span>
      {formData.preferred_contact_method === value && <CheckCircle2 className="w-5 h-5 text-blue-600 absolute top-2 right-2" />}
    </button>
  );

  const unpaidCount = unpaidRentals.length;
  const totalOwed = unpaidCount * 50;

  if (loading) return <div className="min-h-screen bg-slate-50 flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-blue-600" /></div>;
  if (justCreated && apartmentId) {
    return (
      <div className="min-h-screen bg-slate-50 pb-20">
        <Header />
        <div className="container mx-auto px-4 py-12 max-w-2xl text-center">
           <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-2xl shadow-xl p-8 border border-slate-100">
             <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6"><CheckCircle2 className="w-10 h-10 text-green-600" /></div>
             <h1 className="text-2xl font-bold text-slate-900 mb-2">הדירה נוצרה בהצלחה!</h1>
             <p className="text-slate-500 mb-8 max-w-md mx-auto">הפרטים הבסיסיים נשמרו. כעת, השלב החשוב ביותר הוא לעדכן מתי הדירה פנויה להשכרה.</p>
             <div className="space-y-4">
                <Button onClick={() => navigate(`/manage-availability/${apartmentId}`)} className="w-full bg-blue-600 hover:bg-blue-700 h-14 text-lg shadow-lg shadow-blue-200"><CalendarCheck className="w-6 h-6 ml-2" />ניהול תאריכים וזמינות (מומלץ)</Button>
                <Button variant="outline" onClick={() => setJustCreated(false)} className="w-full border-slate-200 text-slate-600 hover:bg-slate-50 h-12">חזור לעריכת פרטי הדירה</Button>
             </div>
           </motion.div>
        </div>
      </div>
    );
  }
  return (
    <>
      <Helmet><title>ניהול הדירה - דירות לשבת</title></Helmet>
      <div className="min-h-screen bg-slate-50 pb-20">
        <Header />
        <div className="sticky top-16 z-40 bg-white shadow-sm border-b border-slate-200 py-3 px-4 md:px-6 lg:px-8">
            <Button variant="ghost" onClick={() => navigate('/')} className="text-primary hover:bg-primary/5 px-3 py-2 h-auto flex items-center gap-2"><ArrowRight className="h-4 w-4" />חזור לדף הבית</Button>
        </div>
        <div className="container mx-auto px-4 py-8 max-w-3xl">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="bg-slate-900 text-white p-6 text-right" dir="rtl">
              <h1 className="text-2xl font-bold mb-2">{apartmentId ? 'ניהול הדירה' : 'הוספת דירה חדשה'}</h1>
              <p className="text-slate-300 text-sm leading-relaxed">
                לנוחותכם, ניתן לנהל את הדירה גם דרך קו טלפוני: 03-382-2486 (עדכון זמינות, דיווח על סגירת עסקה ותשלום).
              </p>
            </div>

            {apartmentId && (
              <div className="p-6 md:p-8 border-b border-slate-100 bg-white">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="order-1 md:order-1 h-auto py-6 flex flex-col gap-3 bg-white border border-slate-200 shadow-sm rounded-md items-center justify-center text-center transition-all hover:bg-slate-50 hover:border-slate-300 relative">
                    {togglingAvailability && <div className="absolute inset-0 bg-white/80 flex items-center justify-center z-10 rounded-md"><Loader2 className="w-6 h-6 animate-spin text-blue-600" /></div>}
                    {isAvailableThisShabbos ? <CalendarCheck className="w-8 h-8 text-blue-600" /> : <AlertCircle className="w-8 h-8 text-slate-300" />}
                    <span className={cn("font-bold text-lg leading-tight transition-colors", isAvailableThisShabbos ? "text-slate-900" : "text-slate-400")}>
                        {isAvailableThisShabbos ? <>הדירה זמינה <br /> לשבת הקרובה</> : <>הדירה לא זמינה <br /> לשבת הקרובה</>}
                    </span>
                    {upcomingShabbosDate && <span className="text-sm text-gray-600 font-medium">שבת פרשת {getParshaForDate(upcomingShabbosDate)}</span>}
                    <div className="mt-1">
                        <Switch checked={isAvailableThisShabbos} onCheckedChange={handleQuickAvailabilityToggle} disabled={togglingAvailability} aria-label="Toggle availability" />
                    </div>
                  </div>
                  
                  <div className="order-2 md:order-3 flex flex-col gap-2">
                    <Button 
                      type="button" 
                      variant={isReported ? "ghost" : "outline"} 
                      className={cn(
                        "group h-auto py-6 flex flex-col gap-2 border-slate-200 shadow-sm transition-all w-full flex-1", 
                        !isReported && "bg-white hover:bg-slate-50 hover:border-slate-300", 
                        isReported && "bg-slate-50 opacity-100 cursor-default"
                      )} 
                      onClick={handleReportRental} 
                      disabled={isReported || reportLoading}
                    >
                      <CheckCircle2 className={cn("w-6 h-6", isReported ? "text-slate-400" : "text-green-600")} />
                      <span className={cn("font-semibold", isReported ? "text-slate-500" : "text-slate-700")}>{isReported ? `דווח שהדירה הושכרה לשבת ${upcomingParshaName}` : "דווח סגירה לשבת הקרובה"}</span>
                      {upcomingShabbosDate && <span className="text-sm text-gray-600 font-normal">שבת פרשת {getParshaForDate(upcomingShabbosDate)}</span>}
                      
                      {!isReported && !reportLoading && (
                        <span className="inline-flex mt-2 items-center justify-center rounded-xl border border-slate-200 bg-white/60 w-24 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition-colors group-hover:bg-white group-hover:border-slate-300">
                          לדיווח
                        </span>
                      )}
                    </Button>
                    {isReported && <button type="button" onClick={handleCancelReport} disabled={reportLoading} className="text-xs text-slate-400 hover:text-red-500 underline text-center transition-colors">בטל</button>}
                  </div>
                  
                  <Button 
                    type="button" 
                    variant="outline" 
                    className={cn(
                      "group order-3 md:order-2 h-auto py-4 px-4 flex flex-col gap-2 border-slate-200 shadow-sm transition-all w-full",
                      unpaidCount > 0 ? "bg-red-50 hover:bg-red-100 border-red-200" : "bg-white hover:bg-slate-50 cursor-default"
                    )} 
                    onClick={() => {
                        if (apartmentId) {
                            navigate(`/pay-rental/${apartmentId}`);
                        }
                    }}
                    disabled={unpaidCount === 0 || unpaidLoading}
                  >
                    {unpaidLoading ? (
                      <div className="flex items-center justify-center flex-1">
                        <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
                      </div>
                    ) : unpaidCount === 0 ? (
                      <div className="flex flex-col items-center justify-center flex-1 gap-2">
                        <span className="w-6 h-6 text-xl text-blue-600 flex items-center justify-center font-bold">₪</span>
                        <span className="font-semibold text-slate-700">תשלום</span>
                      </div>
                    ) : unpaidCount === 1 ? (
                      <div className="flex flex-col items-center justify-center flex-1 w-full text-center">
                        <span className="font-bold text-red-600 text-lg mb-1">סה״כ לתשלום: ₪50</span>
                        <span className="text-sm font-medium text-red-700">עבור פרשת {unpaidRentals[0].parsha_name}</span>
                        <span className="text-xs text-red-600/80 mb-2">({unpaidRentals[0].formatted_date})</span>
                        
                        <span className="inline-flex mt-auto items-center justify-center rounded-xl border border-red-200 bg-white/60 w-24 py-1.5 text-xs font-medium text-red-700 shadow-sm transition-colors group-hover:bg-white group-hover:border-red-300">
                          לתשלום
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center flex-1 w-full">
                        <span className="font-bold text-red-600 text-lg mb-2">סה״כ לתשלום: ₪{totalOwed}</span>
                        <div className="w-full text-right bg-red-100/50 rounded-md p-2 mb-3">
                          <span className="font-semibold text-sm text-red-800 block mb-1">עבור:</span>
                          <ul className="text-xs text-red-700 space-y-1 list-disc pr-4">
                             {unpaidRentals.map(r => (
                               <li key={r.id}>פרשת {r.parsha_name} ({r.formatted_date})</li>
                             ))}
                          </ul>
                        </div>
                        
                        <span className="inline-flex mt-auto items-center justify-center rounded-xl border border-red-200 bg-white/60 w-24 py-1.5 text-xs font-medium text-red-700 shadow-sm transition-colors group-hover:bg-white group-hover:border-red-300">
                          לתשלום
                        </span>
                      </div>
                    )}
                  </Button>
                </div>
              </div>
            )}
            
            <form onSubmit={handleSubmit} className="p-6 md:p-8 space-y-8">
              {apartmentId && <Link to={`/manage-availability/${apartmentId}`} className="block group">
                  <div className="bg-white border-2 border-blue-100 rounded-xl p-6 shadow-sm hover:shadow-md hover:border-blue-400 transition-all duration-300 flex items-center justify-between relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-2 h-full bg-blue-500 rounded-r-xl" />
                    <div className="flex items-center gap-5 z-10">
                      <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 group-hover:scale-110 transition-transform duration-300"><CalendarCheck className="w-6 h-6" /></div>
                      <div><h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-700 transition-colors">ניהול זמינות ותאריכים</h3><p className="text-slate-500 text-sm mt-1 group-hover:text-slate-600">לחץ כאן כדי לעדכן מתי הדירה פנויה לשבתות וחגים</p></div>
                    </div>
                    <div className="bg-slate-50 p-2 rounded-full group-hover:bg-blue-50 transition-colors"><ChevronLeft className="w-5 h-5 text-slate-400 group-hover:text-blue-600" /></div>
                  </div>
                </Link>}

              {apartmentId && <div className="space-y-4 pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-2 pb-2">
                    <History className="w-5 h-5 text-slate-500" />
                    <h3 className="text-lg font-semibold">היסטוריית דיווחים</h3>
                  </div>
                  <div className="bg-white rounded-md border border-slate-200 overflow-hidden shadow-sm">
                     <div className="grid grid-cols-3 bg-slate-50 p-3 text-sm font-medium text-slate-500 border-b">
                        <div>תאריך שבת</div>
                        <div>דווח בתאריך</div>
                        <div>סטטוס</div>
                     </div>
                     {reportsLoading ? <div className="p-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-slate-400" /></div> : reports.length === 0 ? <div className="p-8 text-center text-slate-500">אין דיווחים עדיין</div> : reports.map(report => <div key={report.id} className="grid grid-cols-3 p-3 text-sm border-b last:border-0 hover:bg-slate-50 transition-colors items-center">
                              <div>{new Date(report.shabbos_date).toLocaleDateString('he-IL')}</div>
                              <div>{report.reported_at ? new Date(report.reported_at).toLocaleDateString('he-IL') : '-'}</div>
                              <div>
                                 {report.paid ? <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">שולם</span> : <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800">ממתין לתשלום</span>}
                              </div>
                           </div>)}
                  </div>
                </div>}

              <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm mt-8">
                 <button type="button" onClick={() => setIsDetailsOpen(!isDetailsOpen)} className="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-slate-100 transition-colors border-b border-slate-200">
                    <div className="flex items-center gap-3">
                       <div className="bg-white p-2 rounded-full border border-slate-200">
                           <Edit className="w-5 h-5 text-slate-600" />
                       </div>
                       <div className="text-right">
                           <h3 className="font-bold text-lg text-slate-900">ניהול פרטי הדירה</h3>
                           <p className="text-sm text-slate-500">עריכת מיקום, פרטי קשר, תמונות והערות</p>
                       </div>
                    </div>
                    {isDetailsOpen ? <ChevronUp className="w-5 h-5 text-slate-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
                 </button>
                 
                 <AnimatePresence>
                   {isDetailsOpen && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }} className="overflow-hidden">
                         <div className="p-6 space-y-8">
                            <div className="space-y-4">
                              <div className="flex items-center gap-2 pb-2 border-b"><Building2 className="w-5 h-5 text-slate-500" /><h3 className="text-lg font-semibold">פרטי מיקום וזיהוי (חובה)</h3></div>
                              {!apartmentId && <Alert className="bg-slate-50 border-slate-200"><AlertCircle className="h-4 w-4" /><AlertTitle>התחלה מהירה</AlertTitle><AlertDescription>מלא רק את פרטי החובה כדי ליצור את הדירה ולהתחיל לנהל זמינות.</AlertDescription></Alert>}
                              <div className="grid grid-cols-1 gap-6">
                                <div className="space-y-2"><Label htmlFor="title" className="text-base">כותרת המודעה <span className="text-red-500">*</span></Label><Input id="title" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} placeholder="לדוגמה: דירה מוארת במרכז העיר" className="h-12 text-lg" /></div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div className="space-y-2"><Label className="text-base">עיר <span className="text-red-500">*</span></Label><CitySearch value={formData.city_name} onChange={val => { setFormData({ ...formData, city_name: val }); if (val !== formData.city_name) { setSelectedNeighborhoodId(''); setIsNewNeighborhood(false); setNewNeighborhoodName(''); } }} className="w-full [&_input]:h-11" /></div>
                                  <div className="space-y-2"><Label className="text-base">שכונה <span className="text-red-500">*</span></Label><NeighborhoodSelect cityName={formData.city_name} value={selectedNeighborhoodId} onChange={handleNeighborhoodChange} allowAddNew={true} className="w-full [&_select]:h-11" /></div>
                                </div>
                                <div className="space-y-2"><Label htmlFor="address" className="text-base">רחוב <span className="text-red-500">*</span></Label><div className="relative"><MapPin className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 pointer-events-none" /><Input id="address" value={formData.address} onChange={e => setFormData({ ...formData, address: e.target.value })} placeholder="רחוב ומספר בית" className="pr-10 h-12" /></div></div>
                              </div>
                            </div>
                            
                            <div className="space-y-4">
                              <div className="flex items-center gap-2 pb-2 border-b"><Home className="w-5 h-5 text-slate-500" /><h3 className="text-lg font-semibold">פרטי קשר ומפרט</h3></div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <Label htmlFor="phone">מספר טלפון</Label>
                                  <PhoneInput
                                    id="phone"
                                    value={formData.phone}
                                    onChange={(val) => setFormData({ ...formData, phone: val })}
                                  />
                                </div>
                                <div className="space-y-2"><Label htmlFor="price">מחיר לשבת/חג (₪)</Label><Input id="price" type="number" min="0" value={formData.price} onChange={e => setFormData({ ...formData, price: e.target.value })} /></div>
                              </div>
                              <div className="space-y-3 pt-2">
                                <Label className="text-base font-semibold text-slate-800 flex items-center gap-2">
                                  <MessageCircle className="w-4 h-4 text-blue-500" />
                                  בחר אמצעי תקשורת (בחירתך תשמש אותך לעדכון זמינות הדירה, דיווח על סגירה ותשלום)
                                </Label>
                                <div className="grid grid-cols-3 gap-3">
                                  <ContactOption value="email" label="אימייל" icon={Mail} />
                                  <ContactOption value="phone" label="טלפון" icon={Phone} />
                                  <ContactOption value="whatsapp" label="וואטסאפ" icon={MessageCircle} />
                                </div>
                              </div>
                              <div className="grid grid-cols-3 gap-4">
                                 <div className="space-y-2"><Label htmlFor="rooms">חדרים</Label><Input id="rooms" type="number" min="0" value={formData.rooms} onChange={e => setFormData({ ...formData, rooms: e.target.value })} /></div>
                                 <div className="space-y-2"><Label htmlFor="beds">מיטות</Label><Input id="beds" type="number" min="0" value={formData.beds} onChange={e => setFormData({ ...formData, beds: e.target.value })} /></div>
                                 <div className="space-y-2"><Label htmlFor="floor">קומה</Label><Input id="floor" type="number" value={formData.floor} onChange={e => setFormData({ ...formData, floor: e.target.value })} /></div>
                              </div>
                              <div className="flex items-center space-x-2 pt-2"><Checkbox id="family" checked={formData.family_friendly} onCheckedChange={checked => setFormData({ ...formData, family_friendly: checked })} /><Label htmlFor="family" className="mr-2">מתאים למשפחות</Label></div>
                            </div>
                            
                            <div className="space-y-4">
                               <div className="w-full bg-green-50 border border-green-100 rounded-lg px-4 py-3 flex items-start gap-3 text-right">
                                  <Sparkles className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                                  <div>
                                    <p className="font-semibold text-green-900 text-base leading-tight">המלצה על הדרך!</p>
                                    <p className="text-green-800 text-sm mt-0.5">דירות עם תמונות מקבלות הרבה יותר פניות!</p>
                                  </div>
                               </div>

                               <CoverImageUpload 
                                  imageUrl={coverImageUrl}
                                  onImageChange={setCoverImageUrl}
                                  folderPath={`apartment_${user?.id}`}
                                />
                               <div className="pt-4 border-t border-slate-100 mt-4">
                                  <Label className="text-base font-medium mb-2 block">גלריית תמונות נוספות</Label>
                                  <ImageUpload images={imageUrls} onImagesChange={setImageUrls} folderPath={`apartment_${user.id}`} />
                               </div>
                            </div>
                            
                            <div className="border border-slate-200 rounded-lg p-5 bg-white shadow-sm space-y-4 mt-6">
                              <div dir="rtl" className="text-right">
                                <h3 className="text-lg font-semibold text-slate-900">פרטים נוספים על הדירה</h3>
                                <p className="text-sm text-slate-500 mt-1">
                                  כתבו כמה מילים שיעזרו לאנשים להבין מה יש בדירה ומה מיוחד בה. לדוגמה: נוף יפה, פלטה לשבת, לול לתינוק, קרוב לבית כנסת.
                                </p>
                              </div>

                              <Textarea 
                                id="notes" 
                                value={formData.notes} 
                                onChange={e => setFormData({ ...formData, notes: e.target.value })} 
                                className="min-h-[120px] text-base resize-y" 
                                placeholder="כתבו כאן כמה פרטים על הדירה…" 
                                dir="rtl"
                              />
                              
                              <div dir="rtl">
                                <Button 
                                  type="button" 
                                  onClick={handleEnhanceDescription} 
                                  disabled={isEnhancing} 
                                  className="w-full bg-green-100 hover:bg-green-200 text-green-800 font-medium h-11 transition-colors mt-3 rounded-lg"
                                >
                                  {isEnhancing ? (
                                    <><Loader2 className="w-5 h-5 ml-2 animate-spin" /> משפר את התיאור...</>
                                  ) : (
                                    <>✨ שפר את התיאור בעזרת AI</>
                                  )}
                                </Button>
                                <p className="text-xs text-slate-500 text-center mt-2">
                                  המערכת תסדר את הטקסט בצורה יפה וברורה על בסיס הפרטים שכבר הזנתם בטופס.
                                </p>
                              </div>
                            </div>
                         </div>
                      </motion.div>}
                 </AnimatePresence>
              </div>

              <div className={`pt-4 sticky bottom-0 bg-white border-t p-4 -mx-6 -mb-6 mt-8 shadow-inner flex ${apartmentId ? 'justify-between' : 'justify-end'} items-center z-10`}>
                {apartmentId && <AlertDialog><AlertDialogTrigger asChild><Button variant="destructive" type="button" disabled={deleting || saving}>{deleting ? <Loader2 className="w-4 h-4 ml-2 animate-spin" /> : <Trash2 className="w-4 h-4 ml-2" />}מחק דירה</Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>האם אתה בטוח?</AlertDialogTitle><AlertDialogDescription>פעולה זו תמחק את הדירה לצמיתות. לא ניתן לשחזר את הנתונים לאחר המחיקה.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>ביטול</AlertDialogCancel><AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">מחק לצמיתות</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>}
                <Button type="submit" size="lg" disabled={saving || deleting} className="bg-blue-600 hover:bg-blue-700 min-w-[200px]">
                  {saving ? (
                    <><Loader2 className="w-4 h-4 ml-2 animate-spin" />{isFirstApartment ? 'יוצר דירה...' : 'שומר שינויים...'}</>
                  ) : (
                    <><Save className="w-4 h-4 ml-2" />{isFirstApartment ? 'צור דירה' : 'שמור שינויים'}</>
                  )}
                </Button>
              </div>
            </form>
          </motion.div>
        </div>
        
        <FirstTimeConfirmationModal 
          isOpen={isConfirmationModalOpen}
          onConfirm={() => {
            setIsConfirmationModalOpen(false);
            executeSubmit();
          }}
          onClose={() => setIsConfirmationModalOpen(false)}
        />
      </div>
    </>
  );
};
export default ManageApartment;