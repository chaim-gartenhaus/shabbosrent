import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import { Plus, Building2 } from 'lucide-react';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import Header from '@/components/Header';
import ApartmentForm from '@/components/ApartmentForm';
import LandlordApartmentCard from '@/components/LandlordApartmentCard';
import AvailabilityManager from '@/components/AvailabilityManager';

const LandlordDashboard = () => {
  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingApartment, setEditingApartment] = useState(null);
  const [selectedApartmentForAvailability, setSelectedApartmentForAvailability] = useState(null);
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (user) {
        fetchMyApartments();
    }
  }, [user]);

  const fetchMyApartments = async () => {
    try {
      const { data, error } = await supabase
        .from('apartments_with_cover')
        .select(`
          *,
          apartment_images(image_url, display_order)
        `)
        .eq('landlord_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const apartmentsWithImages = data.map(apt => ({
        ...apt,
        images: apt.apartment_images.sort((a, b) => a.display_order - b.display_order)
      }));

      setApartments(apartmentsWithImages);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "שגיאה בטעינת דירות",
        description: error.message
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (apartment) => {
    setEditingApartment(apartment);
    setShowForm(true);
  };

  const handleDelete = async (apartmentId) => {
    try {
      const { error } = await supabase
        .from('apartments')
        .delete()
        .eq('id', apartmentId);

      if (error) throw error;

      toast({
        title: "הדירה נמחק בהצלחה",
      });

      fetchMyApartments();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "שגיאה במחיקת הדירה",
        description: error.message
      });
    }
  };

  const handleFormClose = () => {
    setShowForm(false);
    setEditingApartment(null);
    fetchMyApartments();
  };

  return (
    <>
      <Helmet>
        <title>ניהול דירות - פאנל בעלים</title>
        <meta name="description" content="נהל את הדירות שלך, עדכן זמינות ופרסם מודעות חדשות" />
      </Helmet>

      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-teal-50 to-green-50">
        <Header />

        <div className="container mx-auto px-4 py-8">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center">
                <Building2 className="w-8 h-8 text-blue-600 ml-3" />
                <h1 className="text-4xl font-bold text-slate-800">הדירות שלי</h1>
              </div>
              <Button
                onClick={() => setShowForm(true)}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <Plus className="ml-2 h-5 w-5" />
                הוסף דירה חדשה
              </Button>
            </div>
          </motion.div>

          {loading ? (
            <div className="flex justify-center items-center py-20">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600"></div>
            </div>
          ) : apartments.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-20 bg-white rounded-xl shadow-lg"
            >
              <Building2 className="w-20 h-20 text-slate-300 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-slate-600 mb-2">אין לך דירות עדיין</h2>
              <p className="text-slate-500 mb-6">התחל על ידי הוספת הדירה הראשונה שלך</p>
              <Button
                onClick={() => setShowForm(true)}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <Plus className="ml-2 h-5 w-5" />
                הוסף דירה
              </Button>
            </motion.div>
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {apartments.map((apartment, index) => (
                <LandlordApartmentCard
                  key={apartment.id}
                  apartment={apartment}
                  index={index}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onManageAvailability={setSelectedApartmentForAvailability}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <ApartmentForm
        isOpen={showForm}
        onClose={handleFormClose}
        apartment={editingApartment}
      />

      <AvailabilityManager
        isOpen={!!selectedApartmentForAvailability}
        onClose={() => setSelectedApartmentForAvailability(null)}
        apartment={selectedApartmentForAvailability}
      />
    </>
  );
};

export default LandlordDashboard;