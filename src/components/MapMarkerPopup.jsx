import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { X, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/lib/customSupabaseClient';
import { getApartmentImages } from '@/lib/getApartmentImages';

const MapMarkerPopup = ({ apartment, onClose }) => {
  const navigate = useNavigate();
  const [imageUrl, setImageUrl] = useState('');

  useEffect(() => {
    if (!apartment?.id) return;

    let isMounted = true;

    // Set an initial fallback immediately from the utility
    const { coverImage: fallbackImage } = getApartmentImages(apartment);
    setImageUrl(fallbackImage);

    const fetchImage = async () => {
      try {
        // 1. Query apartments table for cover_image_url
        const { data: aptData, error: aptError } = await supabase
          .from('apartments')
          .select('cover_image_url')
          .eq('id', apartment.id)
          .maybeSingle();

        if (!aptError && aptData?.cover_image_url) {
          if (isMounted) setImageUrl(aptData.cover_image_url);
          return; // Stop here if we have a valid cover_image_url
        }

        // 2. Fallback: query apartment_images if cover_image_url is missing
        const { data: imgData, error: imgError } = await supabase
          .from('apartment_images')
          .select('image_url')
          .eq('apartment_id', apartment.id)
          .order('display_order', { ascending: true })
          .limit(1)
          .maybeSingle();

        if (!imgError && imgData?.image_url) {
          if (isMounted) setImageUrl(imgData.image_url);
        }
      } catch (error) {
        console.error('Error fetching apartment image:', error);
      }
    };

    fetchImage();

    return () => {
      isMounted = false;
    };
  }, [apartment]);

  if (!apartment) return null;

  const cityDisplay = apartment.cities?.name_he || apartment.location || '';
  const neighborhoodDisplay = apartment.neighborhoods?.name_he || apartment.area || '';

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 50, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.95 }}
        transition={{ duration: 0.2 }}
        className="fixed bottom-4 left-4 right-4 md:left-1/2 md:right-auto md:-translate-x-1/2 md:w-96 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden z-50 pointer-events-auto"
        dir="rtl"
      >
        <div className="relative h-40 bg-slate-100">
          <img 
            src={imageUrl} 
            alt={apartment.title} 
            className="w-full h-full object-cover"
          />
          <button 
            onClick={onClose}
            className="absolute top-2 right-2 bg-black/50 hover:bg-black/70 text-white rounded-full p-1.5 transition-colors backdrop-blur-sm"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="absolute bottom-2 left-2 bg-emerald-600 text-white px-3 py-1 rounded-lg font-bold shadow-md">
            ₪{apartment.price}
          </div>
        </div>

        <div className="p-4 flex flex-col gap-3">
          <div>
            <h3 className="font-bold text-lg text-slate-800 leading-tight mb-1 line-clamp-1">{apartment.title}</h3>
            <p className="text-slate-500 text-sm flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              {cityDisplay}{neighborhoodDisplay ? `, ${neighborhoodDisplay}` : ''}
            </p>
          </div>
          
          <Button 
            onClick={() => navigate(`/apartment/${apartment.id}`)}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            צפייה בפרטי הדירה
          </Button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default MapMarkerPopup;