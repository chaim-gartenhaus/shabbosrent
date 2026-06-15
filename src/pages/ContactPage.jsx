import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import { Send, MessageSquare, AlertCircle, Mail, User, FileText } from 'lucide-react';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { supabase } from '@/lib/customSupabaseClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/use-toast';
import Header from '@/components/Header';
import { useNavigate } from 'react-router-dom';

const ContactPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (user) {
      setName(user.user_metadata?.full_name || user.user_metadata?.name || '');
      setEmail(user.email || '');
    }
  }, [user]);

  const validateForm = () => {
    const newErrors = {};
    if (!name.trim()) newErrors.name = 'נא להזין שם מלא';
    if (!email.trim()) {
      newErrors.email = 'נא להזין כתובת אימייל';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'נא להזין כתובת אימייל תקינה';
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
      const messageData = {
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
        user_id: user?.id || null
      };

      // 1. Send Email via Edge Function
      try {
        const { data: emailData, error: emailError } = await supabase.functions.invoke('send-contact-email', {
          body: messageData
        });
        
        if (emailError) {
          console.error('Edge Function error (send-contact-email):', emailError);
          toast({ title: 'שגיאה', description: 'אירעה שגיאה בשליחת המייל, אך הפנייה תישמר במערכת.', variant: 'destructive' });
          throw emailError;
        }
      } catch (err) {
        console.error('FunctionsFetchError in send-contact-email:', err.message);
        toast({ title: 'שגיאה', description: 'שגיאת רשת בשליחת המייל. אנא נסה שוב.', variant: 'destructive' });
        setLoading(false);
        return; // Halt if email transmission completely fails
      }

      // 2. Save to Supabase
      const { error: dbError } = await supabase.from('contact_messages').insert(messageData);

      if (dbError) throw dbError;

      toast({
        title: "ההודעה נשלחה בהצלחה",
        description: "קיבלנו את הפנייה שלך ונחזור אליך בהקדם.",
        className: "bg-emerald-50 border-emerald-200 text-emerald-900",
      });

      setSubject('');
      setMessage('');
      if (!user) {
        setName('');
        setEmail('');
      }
      setErrors({});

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
    <>
      <Helmet>
        <title>צור קשר - שאבעס רנט</title>
        <meta name="description" content="צור קשר עם צוות האתר לכל שאלה או בקשה" />
      </Helmet>

      <div className="min-h-screen bg-slate-50 pb-20 font-sans">
        <Header />

        <div className="container mx-auto px-4 py-8 max-w-2xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-slate-800 mb-2">צור קשר</h1>
              <p className="text-slate-600">אנחנו כאן לכל שאלה, בקשה או הצעה לשיפור</p>
            </div>

            <div className="bg-white rounded-xl shadow-lg border border-slate-100 overflow-hidden">
              <div className="h-2 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-500 w-full"></div>
              
              <div className="p-6 md:p-8">
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-lg border border-slate-100">
                    <div className="space-y-2">
                      <Label htmlFor="name" className="text-slate-600 flex items-center gap-2">
                        <User className="w-4 h-4" />
                        שם מלא <span className="text-red-500">*</span>
                      </Label>
                      <Input 
                        id="name"
                        value={name} 
                        onChange={(e) => {
                          setName(e.target.value);
                          if (errors.name) setErrors({...errors, name: null});
                        }}
                        placeholder="הכנס שם מלא"
                        disabled={!!user}
                        className={`${!!user ? 'bg-slate-50 text-slate-500' : 'bg-white'} border-slate-200 focus:border-emerald-500 focus:ring-emerald-500 transition-all ${errors.name ? 'border-red-500 focus:ring-red-200' : ''}`}
                      />
                      {errors.name && (
                        <div className="flex items-center gap-1 text-red-500 text-sm mt-1 animate-in slide-in-from-top-1 fade-in">
                          <AlertCircle className="h-3.5 w-3.5" />
                          <span>{errors.name}</span>
                        </div>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email" className="text-slate-600 flex items-center gap-2">
                        <Mail className="w-4 h-4" />
                        אימייל <span className="text-red-500">*</span>
                      </Label>
                      <Input 
                        id="email"
                        value={email} 
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (errors.email) setErrors({...errors, email: null});
                        }}
                        placeholder="your@email.com"
                        className={`${!!user ? 'bg-slate-50 text-slate-500' : 'bg-white'} border-slate-200 focus:border-emerald-500 focus:ring-emerald-500 transition-all ${errors.email ? 'border-red-500 focus:ring-red-200' : ''}`}
                        dir="ltr"
                        disabled={!!user}
                      />
                      {errors.email && (
                        <div className="flex items-center gap-1 text-red-500 text-sm mt-1 animate-in slide-in-from-top-1 fade-in">
                          <AlertCircle className="h-3.5 w-3.5" />
                          <span>{errors.email}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="subject" className="text-slate-800 font-medium flex items-center gap-2">
                      <FileText className="w-4 h-4 text-emerald-600" />
                      נושא הפנייה <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="subject"
                      value={subject}
                      onChange={(e) => {
                        setSubject(e.target.value);
                        if (errors.subject) setErrors({...errors, subject: null});
                      }}
                      placeholder="בנוגע ל..."
                      className={`bg-white h-11 border-slate-200 focus:border-emerald-500 focus:ring-emerald-500 transition-all ${errors.subject ? 'border-red-500 focus:ring-red-200' : ''}`}
                    />
                    {errors.subject && (
                      <div className="flex items-center gap-1 text-red-500 text-sm mt-1 animate-in slide-in-from-top-1 fade-in">
                        <AlertCircle className="h-3.5 w-3.5" />
                        <span>{errors.subject}</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="message" className="text-slate-800 font-medium flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-emerald-600" />
                      ההודעה שלך <span className="text-red-500">*</span>
                    </Label>
                    <Textarea
                      id="message"
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        if (errors.message) setErrors({...errors, message: null});
                      }}
                      placeholder="רשום כאן את תוכן הפנייה..."
                      rows={6}
                      className={`bg-white border-slate-200 resize-none focus:border-emerald-500 focus:ring-emerald-500 transition-all ${errors.message ? 'border-red-500 focus:ring-red-200' : ''}`}
                    />
                    {errors.message && (
                      <div className="flex items-center gap-1 text-red-500 text-sm mt-1 animate-in slide-in-from-top-1 fade-in">
                        <AlertCircle className="h-3.5 w-3.5" />
                        <span>{errors.message}</span>
                      </div>
                    )}
                  </div>

                  <div className="pt-4">
                    <Button 
                      type="submit" 
                      className="w-full h-12 text-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-md hover:shadow-lg transition-all duration-300 rounded-lg"
                      disabled={loading}
                    >
                      {loading ? (
                        <span className="flex items-center gap-2">
                          <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                          שולח הודעה...
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          <Send className="h-5 w-5 ml-1" />
                          שלח הודעה
                        </span>
                      )}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </>
  );
};

export default ContactPage;