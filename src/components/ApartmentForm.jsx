import React, { useState, useEffect, useRef } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Upload, Trash2, Phone, MessageCircle, Mail, CheckCircle2, MapPin, User, AlertCircle, Loader2, FileText } from 'lucide-react'; 
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import CoverImageUpload from '@/components/CoverImageUpload';
import FirstTimeConfirmationModal from '@/components/FirstTimeConfirmationModal';
import PhoneInput from '@/components/PhoneInput';
import { formatToE164, validateE164 } from '@/lib/phoneNumberUtils';
import NeighborhoodSelect from '@/components/NeighborhoodSelect';
import { useDraftPersistence } from '@/hooks/useDraftPersistence';
import { useUnsavedChangesWarning } from '@/hooks/useUnsavedChangesWarning';

// Comprehensive Zod validation schema
const apartmentFormSchema = z.object({
  title: z.string()
    .min(3, 'כותרת חייבת להכיל לפחות 3 תווים')
    .max(100, 'כותרת לא יכולה להכיל יותר מ-100 תווים')
    .trim()
    .refine(val => val.length > 0, 'יש להזין כותרת'),
  
  location: z.string().optional(),
  
  area: z.string().optional(),
  
  rooms: z.string()
    .min(1, 'יש להזין מספר חדרים')
    .refine(val => {
      const num = parseFloat(val);
      return !isNaN(num) && num > 0;
    }, 'מספר חדרים חייב להיות גדול מ-0'),
  
  beds: z.string()
    .min(1, 'יש להזין מספר מיטות')
    .refine(val => {
      const num = parseFloat(val);
      return !isNaN(num) && num > 0;
    }, 'מספר מיטות חייב להיות גדול מ-0'),
  
  price: z.string()
    .min(1, 'יש להזין מחיר')
    .refine(val => {
      const num = parseFloat(val);
      return !isNaN(num) && num > 0;
    }, 'מחיר חייב להיות מספר גדול מ-0'),
  
  notes: z.string()
    .max(500, 'הערות לא יכולות להכיל יותר מ-500 תווים')
    .trim()
    .optional(),
  
  family_friendly: z.boolean().optional(),
  
  contact_name: z.string()
    .min(2, 'שם איש קשר חייב להכיל לפחות 2 תווים')
    .trim()
    .refine(val => val.length > 0, 'יש להזין שם איש קשר'),
  
  phone: z.string().trim().optional(),
  email: z.string().trim().optional(),
  
  floor: z.string().optional(),
  apartment_number: z.string().optional(),
  
  city_id: z.string().min(1, 'יש לבחור עיר'),
  neighborhood_id: z.string().min(1, 'יש לבחור שכונה'),
  
  preferred_contact_method: z.enum(['phone', 'whatsapp', 'email'], {
    required_error: 'יש לבחור אמצעי יצירת קשר'
  })
}).refine(data => {
  // Phone required when contact method is phone or whatsapp
  if (data.preferred_contact_method === 'phone' || data.preferred_contact_method === 'whatsapp') {
    return data.phone && data.phone.trim().length > 0;
  }
  return true;
}, {
  message: 'יש להזין מספר טלפון כאשר אמצעי הקשר הוא טלפון או וואטסאפ',
  path: ['phone']
}).refine(data => {
  // Email required when contact method is email
  if (data.preferred_contact_method === 'email') {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return data.email && data.email.trim().length > 0 && emailRegex.test(data.email.trim());
  }
  return true;
}, {
  message: 'יש להזין כתובת אימייל תקינה כאשר אמצעי הקשר הוא אימייל',
  path: ['email']
});

const DraftStatusIndicator = ({ status, isDraftRestored, onDiscardDraft }) => {
  if (status === 'idle' && !isDraftRestored) return null;

  return (
    <AnimatePresence mode="wait">
      {status === 'saving' && (
        <motion.div
          key="saving"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="flex items-center gap-2 text-sm text-slate-500"
        >
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>שומר טיוטה...</span>
        </motion.div>
      )}
      
      {status === 'saved' && (
        <motion.div
          key="saved"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="flex items-center gap-2 text-sm text-emerald-600"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>טיוטה נשמרה</span>
        </motion.div>
      )}

      {isDraftRestored && (
        <motion.div
          key="restored"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 text-sm bg-blue-50 text-blue-700 px-3 py-2 rounded-lg border border-blue-200"
        >
          <FileText className="w-4 h-4" />
          <span className="flex-1">טיוטה שוחזרה</span>
          <button
            type="button"
            onClick={onDiscardDraft}
            className="text-blue-600 hover:text-blue-800 underline font-medium"
          >
            התחל מחדש
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const ApartmentForm = ({ isOpen, onClose, apartment, onUnsavedChanges }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [imageUrls, setImageUrls] = useState([]);
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [cities, setCities] = useState([]);
  const [apartmentCount, setApartmentCount] = useState(null);
  const [isConfirmationModalOpen, setIsConfirmationModalOpen] = useState(false);
  
  // React Hook Form setup
  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    control,
    formState: { errors, isDirty, isSubmitting }
  } = useForm({
    resolver: zodResolver(apartmentFormSchema),
    mode: 'onBlur',
    defaultValues: {
      title: '',
      location: '',
      area: '',
      rooms: '',
      beds: '',
      price: '',
      notes: '',
      family_friendly: false,
      contact_name: '',
      phone: '',
      email: '',
      floor: '',
      apartment_number: '',
      city_id: '',
      neighborhood_id: '',
      preferred_contact_method: 'phone'
    }
  });

  // Watch form values
  const formData = watch();
  const preferredContactMethod = watch('preferred_contact_method');
  
  // Draft persistence hook
  const { draftData, isDraftRestored, clearDraft, savingStatus } = useDraftPersistence(
    formData,
    user?.id,
    isDirty
  );

  // Unsaved changes warning
  useUnsavedChangesWarning(isDirty);

  // Notify parent of unsaved changes
  const onUnsavedChangesRef = useRef(onUnsavedChanges);
  useEffect(() => {
    onUnsavedChangesRef.current = onUnsavedChanges;
  }, [onUnsavedChanges]);

  useEffect(() => {
    if (onUnsavedChangesRef.current) {
      onUnsavedChangesRef.current(isDirty);
    }
  }, [isDirty]);

  // Check apartment count for first-time flow
  useEffect(() => {
    const checkApartmentCount = async () => {
      if (user) {
        try {
          const { count, error } = await supabase
            .from('apartments')
            .select('id', { count: 'exact', head: true })
            .eq('landlord_id', user.id);
            
          if (error) throw error;
          
          setApartmentCount(count || 0);
        } catch (error) {
          console.error("[ApartmentForm] Error checking apartment count:", error);
          setApartmentCount(0);
        }
      }
    };

    if (isOpen) {
      checkApartmentCount();
    }
  }, [user, isOpen]);

  const isFirstApartment = apartmentCount === 0 && !apartment;

  // Initialize form when modal opens
  useEffect(() => {
    if (isOpen) {
      console.log("[ApartmentForm] Modal opened - initializing form");
      
      // Check if we should restore draft
      if (draftData && !apartment) {
        console.log("[ApartmentForm] Restoring draft data");
        reset(draftData);
        return;
      }

      // Otherwise, load existing apartment or reset to empty
      if (apartment) {
        console.log("[ApartmentForm] Loading existing apartment:", apartment.id);
        const initialData = {
          title: apartment.title || '',
          location: apartment.location || '',
          area: apartment.area || '',
          rooms: String(apartment.rooms || ''),
          beds: String(apartment.beds || ''),
          price: String(apartment.price || ''),
          notes: apartment.notes || '',
          family_friendly: apartment.family_friendly || false,
          contact_name: apartment.contact_name || '',
          phone: apartment.phone || '',
          email: apartment.email || '',
          floor: String(apartment.floor || ''),
          apartment_number: String(apartment.apartment_number || ''),
          city_id: apartment.city_id || '',
          neighborhood_id: apartment.neighborhood_id || '',
          preferred_contact_method: apartment.preferred_contact_method || 'phone',
        };
        
        reset(initialData);
        setImageUrls(apartment.images?.map(img => img.image_url) || []);
        setCoverImageUrl(apartment.cover_image_url || '');
      } else {
        console.log("[ApartmentForm] Resetting to empty form");
        reset({
          title: '',
          location: '',
          area: '',
          rooms: '',
          beds: '',
          price: '',
          notes: '',
          family_friendly: false,
          contact_name: '',
          phone: '',
          email: '',
          floor: '',
          apartment_number: '',
          city_id: '',
          neighborhood_id: '',
          preferred_contact_method: 'phone'
        });
        setImageUrls([]);
        setCoverImageUrl('');
      }
    }
  }, [isOpen, apartment, draftData, reset]);

  // Fetch cities
  useEffect(() => {
    const fetchCities = async () => {
      const { data: citiesData, error: citiesError } = await supabase
        .from('cities')
        .select('id, name_he')
        .order('name_he');
      if (citiesError) console.error('[ApartmentForm] Error fetching cities:', citiesError);
      else setCities(citiesData);
    };
    fetchCities();
  }, []);

  const handleDiscardDraft = () => {
    clearDraft();
    reset({
      title: '',
      location: '',
      area: '',
      rooms: '',
      beds: '',
      price: '',
      notes: '',
      family_friendly: false,
      contact_name: '',
      phone: '',
      email: '',
      floor: '',
      apartment_number: '',
      city_id: '',
      neighborhood_id: '',
      preferred_contact_method: 'phone'
    });
    setImageUrls([]);
    setCoverImageUrl('');
    toast({
      title: "הטיוטה נמחקה",
      description: "התחלת מהתחלה עם טופס ריק",
    });
  };

  const handleAddImageUrl = () => {
    setImageUrls([...imageUrls, '']);
  };

  const handleImageUrlChange = (index, value) => {
    const newUrls = [...imageUrls];
    newUrls[index] = value;
    setImageUrls(newUrls);
  };

  const handleRemoveImage = (index) => {
    setImageUrls(imageUrls.filter((_, i) => i !== index));
  };

  const getValidImages = () => {
    return imageUrls.filter(url => url && url.trim().length > 0);
  };

  const onSubmit = async (data) => {
    // Validate phone number for phone/whatsapp contact methods
    if ((data.preferred_contact_method === 'phone' || data.preferred_contact_method === 'whatsapp') && data.phone) {
      const formattedPhone = formatToE164(data.phone);
      if (!validateE164(formattedPhone)) {
        toast({
          variant: "destructive",
          title: "שגיאה",
          description: "מספר הטלפון לפרסום אינו תקין."
        });
        return;
      }
    }

    if (isFirstApartment) {
      setIsConfirmationModalOpen(true);
    } else {
      await executeSubmit(data);
    }
  };

  const executeSubmit = async (data) => {
    if (!data) {
      data = formData; // Fallback to current form data
    }

    const validImageUrls = getValidImages();

    try {
      // Trim all text inputs
      const trimmedData = {
        title: data.title?.trim() || '',
        location: data.location?.trim() || '',
        area: data.area?.trim() || '',
        rooms: parseFloat(data.rooms),
        beds: parseFloat(data.beds),
        family_friendly: data.family_friendly || false,
        price: parseFloat(data.price),
        notes: data.notes?.trim() || '',
        floor: data.floor ? parseFloat(data.floor) : null,
        contact_name: data.contact_name?.trim() || '',
        apartment_number: data.apartment_number ? parseFloat(data.apartment_number) : null,
        city_id: data.city_id || null,
        neighborhood_id: data.neighborhood_id || null,
        preferred_contact_method: data.preferred_contact_method || 'phone',
        is_active: true,
        cover_image_url: coverImageUrl || null,
        landlord_id: user.id
      };

      // Handle phone/email based on contact method
      if (data.preferred_contact_method === 'phone' || data.preferred_contact_method === 'whatsapp') {
        trimmedData.phone = data.phone ? formatToE164(data.phone.trim()) : null;
        trimmedData.email = null;
      } else if (data.preferred_contact_method === 'email') {
        trimmedData.email = data.email?.trim() || null;
        trimmedData.phone = null;
      }

      let apartmentId;

      // STEP 1: Insert/Update apartment data FIRST
      if (apartment) {
        const { error } = await supabase
          .from('apartments')
          .update(trimmedData)
          .eq('id', apartment.id);

        if (error) throw error;
        apartmentId = apartment.id;
      } else {
        const { data: newApartment, error } = await supabase
          .from('apartments')
          .insert([trimmedData])
          .select()
          .maybeSingle();

        if (error) throw error;
        if (!newApartment) throw new Error("שגיאה ביצירת הדירה");
        apartmentId = newApartment.id;
      }

      // STEP 2: Delete old images ONLY AFTER successful insert/update
      if (apartment) {
        await supabase
          .from('apartment_images')
          .delete()
          .eq('apartment_id', apartmentId);
      }

      // STEP 3: Insert new images
      if (validImageUrls.length > 0) {
        const imageData = validImageUrls.map((url, index) => ({
          apartment_id: apartmentId,
          image_url: url.trim(),
          display_order: index
        }));

        const { error: imageError } = await supabase
          .from('apartment_images')
          .insert(imageData);

        if (imageError) {
          console.error("[ApartmentForm] Failed to insert images:", imageError);
          throw new Error("שגיאה בשמירת התמונות: " + imageError.message);
        }
      }
      
      // Clear draft ONLY after successful submission
      clearDraft();

      toast({
        title: apartment ? "הדירה עודכנה בהצלחה" : "הדירה נוספה בהצלחה",
        description: "הטיוטה נמחקה והנתונים נשמרו במערכת",
      });

      setIsConfirmationModalOpen(false);
      onClose();
    } catch (error) {
      console.error("[ApartmentForm] Submission error:", error);
      toast({
        variant: "destructive",
        title: "שגיאה בשמירה",
        description: error.message + " - הטיוטה נשמרה והנתונים לא אבדו"
      });
    }
  };

  const areas = ['מרכז', 'צפון', 'דרום', 'ירושלים', 'תל אביב', 'חיפה', 'באר שבע'];

  const ContactOption = ({ value, label, icon: Icon }) => (
    <button
      type="button"
      onClick={() => setValue('preferred_contact_method', value, { shouldDirty: true, shouldValidate: true })}
      className={cn(
        "flex-1 flex flex-col items-center justify-center p-3 rounded-lg border-2 transition-all duration-200 gap-2 relative",
        preferredContactMethod === value
          ? "border-blue-600 bg-blue-50 text-blue-700 shadow-sm"
          : "border-slate-100 bg-white text-slate-500 hover:border-slate-200 hover:bg-slate-50"
      )}
    >
      <Icon className={cn("w-5 h-5", preferredContactMethod === value ? "text-blue-600" : "text-slate-400")} />
      <span className="font-medium text-sm">{label}</span>
      {preferredContactMethod === value && (
        <CheckCircle2 className="w-4 h-4 text-blue-600 absolute top-2 right-2" />
      )}
    </button>
  );

  // Determine if submit should be disabled
  const isSubmitDisabled = !isDirty || isSubmitting || apartmentCount === null;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl my-8 overflow-hidden flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-white sticky top-0 z-10">
              <div className="flex items-center gap-4 flex-1">
                <h2 className="text-2xl font-bold text-slate-800">
                  {apartment ? 'עריכת פרטי דירה' : 'הוספת דירה חדשה'}
                </h2>
                <DraftStatusIndicator 
                  status={savingStatus} 
                  isDraftRestored={isDraftRestored}
                  onDiscardDraft={handleDiscardDraft}
                />
              </div>
              <button
                type="button"
                onClick={onClose}
                className="bg-slate-100 hover:bg-slate-200 p-2 rounded-full transition-colors"
              >
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>

            <div className="overflow-y-auto p-6 md:p-8">
              <form onSubmit={handleSubmit(onSubmit)} id="apartment-form" className="space-y-8">
                
                {/* 1. Basic Info & Address */}
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="title" className="text-base">
                      כותרת המודעה <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="title"
                      {...register('title')}
                      className="mt-1.5 h-11"
                      placeholder="לדוגמה: דירה מוארת ומרווחת בלב ירושלים"
                    />
                    {errors.title && (
                      <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                        <AlertCircle className="w-4 h-4" />
                        {errors.title.message}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="city_id">
                        עיר <span className="text-red-500">*</span>
                      </Label>
                      <Controller
                        name="city_id"
                        control={control}
                        render={({ field }) => (
                          <Select
                            value={field.value}
                            onValueChange={(value) => {
                              field.onChange(value);
                              setValue('neighborhood_id', '', { shouldDirty: true });
                              setValue('location', '', { shouldDirty: true });
                            }}
                          >
                            <SelectTrigger className="mt-1.5 h-11">
                              <SelectValue placeholder="בחר עיר" />
                            </SelectTrigger>
                            <SelectContent>
                              {cities.map((city) => (
                                <SelectItem key={city.id} value={city.id}>
                                  {city.name_he}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                      {errors.city_id && (
                        <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                          <AlertCircle className="w-4 h-4" />
                          {errors.city_id.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <Label htmlFor="neighborhood_id">
                        שכונה <span className="text-red-500">*</span>
                      </Label>
                      <Controller
                        name="neighborhood_id"
                        control={control}
                        render={({ field }) => (
                          <NeighborhoodSelect
                            cityId={formData.city_id}
                            value={field.value}
                            onChange={field.onChange}
                            allowCreate={true}
                            hideLabel={true}
                            className="mt-1.5"
                          />
                        )}
                      />
                      {errors.neighborhood_id && (
                        <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                          <AlertCircle className="w-4 h-4" />
                          {errors.neighborhood_id.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <Label htmlFor="location">רחוב ומספר (אופציונלי)</Label>
                      <div className="relative">
                        <MapPin className="absolute right-3 top-3 h-5 w-5 text-slate-400" />
                        <Input
                          id="location"
                          {...register('location')}
                          className="mt-1.5 h-11 pr-10"
                          placeholder="כתובת מדוייקת"
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="area">אזור כללי (אופציונלי)</Label>
                      <Controller
                        name="area"
                        control={control}
                        render={({ field }) => (
                          <Select value={field.value} onValueChange={field.onChange}>
                            <SelectTrigger className="mt-1.5 h-11">
                              <SelectValue placeholder="בחר אזור" />
                            </SelectTrigger>
                            <SelectContent>
                              {areas.map(area => (
                                <SelectItem key={area} value={area}>{area}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Price */}
                <div className="bg-emerald-50/50 p-5 rounded-xl border border-emerald-100">
                  <Label htmlFor="price" className="text-base font-bold text-slate-800 flex items-center gap-2">
                    <span className="w-4 h-4 text-emerald-600 text-base">₪</span>
                    מחיר לשבת / חג <span className="text-red-500">*</span>
                  </Label>
                  <p className="text-sm text-slate-500 mb-3">המחיר המבוקש עבור שבת רגילה</p>
                  <div className="relative max-w-[200px]">
                     <span className="absolute right-3 top-2.5 text-slate-400 font-bold">₪</span>
                     <Input
                      id="price"
                      type="number"
                      min="0"
                      step="1"
                      {...register('price')}
                      className="pr-8 bg-white h-11 text-lg font-bold border-emerald-200 focus:border-emerald-500 focus:ring-emerald-500"
                      placeholder="0"
                    />
                  </div>
                  {errors.price && (
                    <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" />
                      {errors.price.message}
                    </p>
                  )}
                </div>

                {/* 3. Contact Preference */}
                <div className="space-y-3">
                  <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                    <MessageCircle className="w-5 h-5 text-blue-500" />
                    איך תרצה שניצור איתך קשר? <span className="text-red-500">*</span>
                  </h3>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <ContactOption value="phone" label="טלפון" icon={Phone} />
                    <ContactOption value="whatsapp" label="וואטסאפ" icon={MessageCircle} />
                    <ContactOption value="email" label="אימייל" icon={Mail} />
                  </div>
                  {errors.preferred_contact_method && (
                    <p className="text-sm text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" />
                      {errors.preferred_contact_method.message}
                    </p>
                  )}
                </div>

                {/* 4. Contact Details (Conditional) */}
                <div className="space-y-4">
                  <h3 className="font-semibold text-slate-800 mb-2 pb-2 border-b border-slate-100">פרטי קשר</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="contact_name">
                        שם איש קשר <span className="text-red-500">*</span>
                      </Label>
                      <div className="relative">
                        <User className="absolute right-3 top-3 h-4 w-4 text-slate-400" />
                        <Input
                          id="contact_name"
                          {...register('contact_name')}
                          className="mt-1 pr-9"
                          placeholder="שם מלא"
                        />
                      </div>
                      {errors.contact_name && (
                        <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                          <AlertCircle className="w-4 h-4" />
                          {errors.contact_name.message}
                        </p>
                      )}
                    </div>

                    {(preferredContactMethod === 'phone' || preferredContactMethod === 'whatsapp') && (
                      <div>
                        <Label htmlFor="phone">
                          טלפון לפרסום <span className="text-red-500">*</span>
                        </Label>
                        <Controller
                          name="phone"
                          control={control}
                          render={({ field }) => (
                            <PhoneInput
                              id="phone"
                              value={field.value}
                              onChange={field.onChange}
                            />
                          )}
                        />
                        {errors.phone && (
                          <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                            <AlertCircle className="w-4 h-4" />
                            {errors.phone.message}
                          </p>
                        )}
                      </div>
                    )}

                    {preferredContactMethod === 'email' && (
                      <div>
                        <Label htmlFor="email">
                          כתובת אימייל <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="email"
                          type="email"
                          {...register('email')}
                          className="mt-1"
                          placeholder="example@domain.com"
                        />
                        {errors.email && (
                          <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                            <AlertCircle className="w-4 h-4" />
                            {errors.email.message}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* 5. Apartment Details */}
                <div>
                  <h3 className="font-semibold text-slate-800 mb-4 pb-2 border-b border-slate-100">מפרט הדירה</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <Label htmlFor="rooms">
                        חדרים <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="rooms"
                        type="number"
                        min="0"
                        step="0.5"
                        {...register('rooms')}
                        className="mt-1"
                      />
                      {errors.rooms && (
                        <p className="text-xs text-red-600 mt-1">{errors.rooms.message}</p>
                      )}
                    </div>

                    <div>
                      <Label htmlFor="beds">
                        מיטות <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="beds"
                        type="number"
                        min="0"
                        {...register('beds')}
                        className="mt-1"
                      />
                      {errors.beds && (
                        <p className="text-xs text-red-600 mt-1">{errors.beds.message}</p>
                      )}
                    </div>

                    <div>
                      <Label htmlFor="floor">קומה (אופציונלי)</Label>
                      <Input
                        id="floor"
                        type="number"
                        {...register('floor')}
                        className="mt-1"
                      />
                    </div>

                    <div>
                      <Label htmlFor="apartment_number">מספר דירה (אופציונלי)</Label>
                      <Input
                        id="apartment_number"
                        type="number"
                        {...register('apartment_number')}
                        className="mt-1"
                      />
                    </div>
                  </div>
                </div>

                {/* 6. Additional Info */}
                <div className="space-y-4">
                  <h3 className="font-semibold text-slate-800 mb-2 pb-2 border-b border-slate-100">פרטים נוספים</h3>

                  <div className="pt-2">
                    <div className="flex items-center space-x-2 mb-4">
                      <Controller
                        name="family_friendly"
                        control={control}
                        render={({ field }) => (
                          <Checkbox
                            id="familyFriendly"
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        )}
                      />
                      <label htmlFor="familyFriendly" className="text-sm font-medium mr-2 cursor-pointer text-slate-700">
                        מתאים למשפחות
                      </label>
                    </div>

                    <Label htmlFor="notes">הערות ותיאור נוסף (אופציונלי)</Label>
                    <textarea
                      id="notes"
                      {...register('notes')}
                      className="w-full px-3 py-3 mt-1.5 border rounded-lg focus:outline-none focus:ring-2 min-h-[120px] border-slate-300 focus:ring-blue-500 bg-slate-50 focus:bg-white transition-colors"
                      placeholder="כאן המקום לפרט על יתרונות הדירה, מרפסת, מזגן, נגישות, קרבה לבית כנסת..."
                      maxLength={500}
                    />
                    {errors.notes && (
                      <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                        <AlertCircle className="w-4 h-4" />
                        {errors.notes.message}
                      </p>
                    )}
                  </div>
                </div>

                {/* 7. Images */}
                <div className="bg-slate-50 p-5 rounded-xl border border-dashed border-slate-300 space-y-8">
                  <CoverImageUpload 
                    imageUrl={coverImageUrl}
                    onImageChange={setCoverImageUrl}
                    folderPath={`apartment_${user?.id}`}
                  />

                  <div className="pt-6 border-t border-slate-200">
                    <div className="flex justify-between items-center mb-4">
                      <Label className="text-base font-semibold">גלריית תמונות נוספות</Label>
                      <Button
                        type="button"
                        onClick={handleAddImageUrl}
                        variant="outline"
                        size="sm"
                        className="bg-white"
                      >
                        <Upload className="ml-2 h-4 w-4" />
                        הוסף קישור לתמונה
                      </Button>
                    </div>
                    <div className="space-y-3">
                      {imageUrls.map((url, index) => (
                        <div key={index} className="flex gap-2">
                          <Input
                            value={url}
                            onChange={(e) => handleImageUrlChange(index, e.target.value)}
                            placeholder="https://..."
                            className="bg-white"
                          />
                          <Button
                            type="button"
                            onClick={() => handleRemoveImage(index)}
                            variant="ghost"
                            size="icon"
                            className="text-slate-400 hover:text-red-500 hover:bg-red-50"
                          >
                            <Trash2 className="h-5 w-5" />
                          </Button>
                        </div>
                      ))}
                      {imageUrls.length === 0 && (
                         <div className="text-center py-6 text-slate-400">
                           <p>ניתן להוסיף תמונות נוספות לגלריה.</p>
                         </div>
                      )}
                    </div>
                  </div>
                </div>

              </form>
            </div>

            {/* Footer Actions */}
            <div className="p-6 border-t border-slate-100 bg-slate-50 sticky bottom-0 z-10">
              <div className="flex gap-4">
                <Button
                  type="submit"
                  form="apartment-form"
                  className={cn(
                    "flex-1 h-12 text-base shadow-lg",
                    isSubmitDisabled 
                      ? "bg-slate-300 text-slate-500 cursor-not-allowed" 
                      : "bg-blue-600 hover:bg-blue-700 shadow-blue-600/20"
                  )}
                  disabled={isSubmitDisabled}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin ml-2" />
                      שומר שינויים...
                    </>
                  ) : (
                    isFirstApartment ? 'צור דירה' : 'שמור שינויים'
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="px-8 h-12 border-slate-300"
                >
                  ביטול
                </Button>
              </div>
            </div>

          </motion.div>
        </div>
      )}
      <FirstTimeConfirmationModal 
        isOpen={isConfirmationModalOpen} 
        onClose={() => setIsConfirmationModalOpen(false)} 
        onConfirm={() => executeSubmit(formData)} 
      />
    </AnimatePresence>
  );
};

export default ApartmentForm;