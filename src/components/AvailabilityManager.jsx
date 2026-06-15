import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Trash2, Calendar } from 'lucide-react';
import { supabase } from '@/lib/customSupabaseClient';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const AvailabilityManager = ({ isOpen, onClose, apartment }) => {
  const [availabilities, setAvailabilities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [newAvailability, setNewAvailability] = useState({
    start_date: '',
    end_date: '',
    is_available: true
  });
  const { toast } = useToast();

  useEffect(() => {
    if (apartment && isOpen) {
      fetchAvailabilities();
    }
  }, [apartment, isOpen]);

  const fetchAvailabilities = async () => {
    try {
      const { data, error } = await supabase
        .from('apartment_availability')
        .select('*')
        .eq('apartment_id', apartment.id)
        .order('start_date', { ascending: true });

      if (error) throw error;
      setAvailabilities(data || []);
    } catch (error) {
      console.error('Error fetching availabilities:', error);
      toast({
        variant: "destructive",
        title: "שגיאה בטעינת זמינות",
        description: error.message || "אירעה שגיאה בטעינת הנתונים"
      });
    }
  };

  const handleAddAvailability = async () => {
    if (!newAvailability.start_date || !newAvailability.end_date) {
      toast({
        variant: "destructive",
        title: "שגיאה",
        description: "יש למלא תאריכי התחלה וסיום"
      });
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from('apartment_availability')
        .insert([{
          apartment_id: apartment.id,
          ...newAvailability
        }]);

      if (error) throw error;

      toast({
        title: "זמינות נוספה בהצלחה",
      });

      setNewAvailability({
        start_date: '',
        end_date: '',
        is_available: true
      });

      fetchAvailabilities();
    } catch (error) {
      console.error('Error adding availability:', error);
      toast({
        variant: "destructive",
        title: "שגיאה",
        description: error.message || "אירעה שגיאה בשמירת הנתונים"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAvailability = async (id) => {
    try {
      const { error } = await supabase
        .from('apartment_availability')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "זמינות נמחקה בהצלחה",
      });

      fetchAvailabilities();
    } catch (error) {
      console.error('Error deleting availability:', error);
      toast({
        variant: "destructive",
        title: "שגיאה",
        description: error.message || "אירעה שגיאה במחיקת הנתונים"
      });
    }
  };

  if (!apartment) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/50"
            onClick={onClose}
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="relative bg-white rounded-2xl shadow-2xl p-8 w-full max-w-2xl my-8"
          >
            <button
              onClick={onClose}
              className="absolute left-4 top-4 text-slate-400 hover:text-slate-600"
            >
              <X className="h-6 w-6" />
            </button>

            <div className="flex items-center mb-6">
              <Calendar className="w-8 h-8 text-blue-600 ml-3" />
              <div>
                <h2 className="text-3xl font-bold text-slate-800">ניהול זמינות</h2>
                <p className="text-slate-600">{apartment.title}</p>
              </div>
            </div>

            <div className="bg-blue-50 rounded-xl p-6 mb-6">
              <h3 className="text-lg font-semibold text-slate-800 mb-4">הוסף תקופת זמינות</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <Label htmlFor="start_date">תאריך התחלה</Label>
                  <Input
                    id="start_date"
                    type="date"
                    value={newAvailability.start_date}
                    onChange={(e) => setNewAvailability({ ...newAvailability, start_date: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="end_date">תאריך סיום</Label>
                  <Input
                    id="end_date"
                    type="date"
                    value={newAvailability.end_date}
                    onChange={(e) => setNewAvailability({ ...newAvailability, end_date: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 mb-4">
                <input
                  type="checkbox"
                  id="is_available"
                  checked={newAvailability.is_available}
                  onChange={(e) => setNewAvailability({ ...newAvailability, is_available: e.target.checked })}
                  className="w-4 h-4"
                />
                <Label htmlFor="is_available" className="cursor-pointer">זמין להשכרה</Label>
              </div>
              <Button
                onClick={handleAddAvailability}
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700"
              >
                <Plus className="ml-2 h-5 w-5" />
                הוסף זמינות
              </Button>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-slate-800 mb-4">תקופות זמינות קיימות</h3>
              {availabilities.length === 0 ? (
                <p className="text-center text-slate-500 py-8">לא הוגדרו תקופות זמינות</p>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {availabilities.map((availability) => (
                    <div
                      key={availability.id}
                      className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium text-slate-700">
                            {new Date(availability.start_date).toLocaleDateString('he-IL')}
                          </span>
                          <span className="text-slate-400">-</span>
                          <span className="text-sm font-medium text-slate-700">
                            {new Date(availability.end_date).toLocaleDateString('he-IL')}
                          </span>
                        </div>
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          availability.is_available 
                            ? 'bg-green-100 text-green-700' 
                            : 'bg-red-100 text-red-700'
                        }`}>
                          {availability.is_available ? 'זמין' : 'לא זמין'}
                        </span>
                      </div>
                      <Button
                        onClick={() => handleDeleteAvailability(availability.id)}
                        variant="outline"
                        size="icon"
                        className="hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default AvailabilityManager;