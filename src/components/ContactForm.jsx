import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, MessageSquare, AlertCircle, User, Mail } from 'lucide-react';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { supabase } from '@/lib/customSupabaseClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/use-toast';
import PhoneInput from '@/components/PhoneInput';
import { formatToE164, validateE164 } from '@/lib/phoneNumberUtils';

const ContactForm = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // Initialize/Reset form
  useEffect(() => {
    if (isOpen) {
      if (user) {
        setName(user.user_metadata?.full_name || user.user_metadata?.name || '');
        setEmail(user.email || '');
        setPhone(user.user_metadata?.phone || '');
      } else {
        setName('');
        setEmail('');
        setPhone('');
      }
      setSubject('');
      setMessage('');
      setErrors({});
    }
  }, [isOpen, user]);

  const validateForm = () => {
    const newErrors = {};
    if (!name.trim()) newErrors.name = 'נא להזין שם מלא';
    if (!email.trim()) {
      newErrors.email = 'נא להזין אימייל';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'אימייל לא תקין';
    }
    
    if (phone) {
      const formatted = formatToE164(phone);
      if (!validateE164(formatted)) {
        newErrors.phone = 'מספר טלפון אינו תקין';
      }
    }

    if (!subject.trim()) newErrors.subject = 'נא להזין נושא להודעה';
    if (!message.trim()) newErrors.message = 'נא להזין תוכן להודעה';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);

    try {
      const formattedPhone = phone ? formatToE164(phone) : null;
      
      const messageData = {
        name: name.trim(),
        email: email.trim(),
        phone: formattedPhone, // Assumes contact_messages has or accepts phone
        subject: subject.trim(),
        message: message.trim(),
        user_id: user?.id || null // Allow null for anonymous users
      };

      // 1. Send Email via Edge Function
      try {
        const { data: emailData, error: emailError } = await supabase.functions.invoke('send-contact-email', {
          body: messageData
        });
        
        if (emailError) {
          console.error('Edge Function error (send-contact-email):', emailError);
          toast({ title: 'שגיאה', description: 'אירעה שגיאה בשליחת המייל', variant: 'destructive' });
          throw emailError;
        }
        
      } catch (err) {
        console.error('FunctionsFetchError in send-contact-email:', err.message);
        toast({ title: 'שגיאה', description: 'שגיאת רשת בשליחת ההודעה. אנא נסה שוב.', variant: 'destructive' });
        setLoading(false);
        return; // Halt if email sending explicitly failed
      }

      // 2. Save to Supabase (Database)
      const { error: dbError } = await supabase.from('contact_messages').insert(messageData);

      if (dbError) throw dbError;

      // 3. Provide Feedback
      toast({
        title: "ההודעה נשלחה בהצלחה",
        description: "קיבלנו את הפנייה שלך ונחזור אליך בהקדם.",
        className: "bg-emerald-50 border-emerald-200 text-emerald-900",
      });
      
      setTimeout(() => {
        onClose();
      }, 2000);

    } catch (error) {
      console.error('Error submitting form:', error);
      toast({
        variant: "destructive",
        title: "שגיאה בשליחת ההודעה",
        description: "אנא נסה שוב מאוחר יותר.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", duration: 0.5 }}
            className="relative w-full max-w-lg bg-white/90 backdrop-blur-md rounded-2xl shadow-2xl overflow-hidden border border-white/20 max-h-[90vh] overflow-y-auto"
            dir="rtl"
          >
            <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-6 text-white relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl pointer-events-none"></div>
              <button
                onClick={onClose}
                className="absolute left-4 top-4 text-white/70 hover:text-white hover:bg-white/20 rounded-full p-1 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
              
              <div className="flex items-center gap-3 relative z-10">
                <div className="bg-white/20 p-2 rounded-lg backdrop-blur-sm">
                  <MessageSquare className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">צור קשר</h2>
                  <p className="text-emerald-50 text-sm">נשמח לשמוע ממך!</p>
                </div>
              </div>
            </div>

            <div className="p-6 md:p-8 space-y-5">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="c-name" className="text-slate-600 flex items-center gap-1">
                      <User className="w-3 h-3" /> שם מלא
                    </Label>
                    <Input 
                      id="c-name"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors({...errors, name: null});
                      }}
                      placeholder="שם מלא"
                      disabled={!!user}
                      className={`${!!user ? 'bg-slate-50 text-slate-500' : 'bg-white'} border-slate-200 focus:border-emerald-500`}
                    />
                    {errors.name && (
                      <div className="flex items-center gap-1 text-red-500 text-xs mt-1">
                        <AlertCircle className="h-3 w-3" />
                        <span>{errors.name}</span>
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="c-email" className="text-slate-600 flex items-center gap-1">
                        <Mail className="w-3 h-3" /> אימייל
                      </Label>
                      <Input 
                        id="c-email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (errors.email) setErrors({...errors, email: null});
                        }}
                        placeholder="your@email.com"
                        dir="ltr"
                        disabled={!!user}
                        className={`${!!user ? 'bg-slate-50 text-slate-500' : 'bg-white'} border-slate-200 focus:border-emerald-500`}
                      />
                      {errors.email && (
                        <div className="flex items-center gap-1 text-red-500 text-xs mt-1">
                          <AlertCircle className="h-3 w-3" />
                          <span>{errors.email}</span>
                        </div>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="c-phone" className="text-slate-600 flex items-center gap-1">
                        טלפון (אופציונלי)
                      </Label>
                      <PhoneInput
                        id="c-phone"
                        value={phone}
                        onChange={(val) => {
                          setPhone(val);
                          if (errors.phone) setErrors({...errors, phone: null});
                        }}
                        disabled={!!user && !!user.user_metadata?.phone}
                        error={errors.phone}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="c-subject" className="text-slate-700">נושא הפנייה <span className="text-red-500">*</span></Label>
                  <Input
                    id="c-subject"
                    value={subject}
                    onChange={(e) => {
                      setSubject(e.target.value);
                      if (errors.subject) setErrors({...errors, subject: null});
                    }}
                    placeholder="בנוגע ל..."
                    className={`bg-white border-slate-200 focus:border-emerald-500 focus:ring-emerald-500 transition-all ${errors.subject ? 'border-red-500' : ''}`}
                  />
                  {errors.subject && (
                    <div className="flex items-center gap-1 text-red-500 text-xs mt-1">
                      <AlertCircle className="h-3 w-3" />
                      <span>{errors.subject}</span>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="c-message" className="text-slate-700">ההודעה שלך <span className="text-red-500">*</span></Label>
                  <Textarea
                    id="c-message"
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      if (errors.message) setErrors({...errors, message: null});
                    }}
                    placeholder="רשום כאן את תוכן הפנייה..."
                    rows={4}
                    className={`bg-white border-slate-200 resize-none focus:border-emerald-500 focus:ring-emerald-500 transition-all ${errors.message ? 'border-red-500' : ''}`}
                  />
                  {errors.message && (
                    <div className="flex items-center gap-1 text-red-500 text-xs mt-1">
                      <AlertCircle className="h-3 w-3" />
                      <span>{errors.message}</span>
                    </div>
                  )}
                </div>

                <div className="pt-2">
                  <Button 
                    type="submit" 
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-md hover:shadow-lg transition-all duration-300"
                    disabled={loading}
                    size="lg"
                  >
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                        שולח...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <Send className="h-4 w-4 ml-1" />
                        שלח הודעה
                      </span>
                    )}
                  </Button>
                </div>
              </form>
            </div>
            
            <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-500 bg-[length:200%_100%] animate-gradient"></div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default ContactForm;