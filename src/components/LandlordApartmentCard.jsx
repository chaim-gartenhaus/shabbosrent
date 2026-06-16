import React, { useState, useEffect, memo } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Users, Bed, Edit, Trash2, Calendar, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getApartmentImages } from '@/lib/getApartmentImages';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { isAvailableForUpcomingShabbat } from '@/lib/availabilityUtils';

const LandlordApartmentCard = memo(({ apartment, index, onEdit, onDelete, onManageAvailability }) => {
  const [isAvailableUpcoming, setIsAvailableUpcoming] = useState(false);

  useEffect(() => {
    let mounted = true;
    const checkAvailability = async () => {
      const available = await isAvailableForUpcomingShabbat(apartment.id);
      if (mounted) {
        setIsAvailableUpcoming(available);
      }
    };
    checkAvailability();
    return () => { mounted = false; };
  }, [apartment.id]);

  const { coverImage } = getApartmentImages(apartment);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className="bg-white rounded-xl shadow-lg overflow-hidden"
    >
      <div className="relative h-40 md:h-48 overflow-hidden bg-slate-100">
        <img
          src={coverImage}
          alt={apartment.title || 'Apartment preview'}
          className="w-full h-full object-cover"
          loading="lazy"
        />

        {apartment.family_friendly && (
          <div className="absolute top-1 right-1 md:top-2 md:right-2 bg-green-500 text-white px-1.5 py-0.5 md:px-2 md:py-1 rounded-full text-[10px] md:text-sm font-semibold shadow-sm">
            משפחתי
          </div>
        )}
      </div>

      <div className="p-3 md:p-6">
        <h3 className="text-sm md:text-xl font-bold text-slate-800 mb-1 line-clamp-1">{apartment.title}</h3>
        <div className="flex items-center text-slate-600 text-xs md:text-sm mb-2 md:mb-4">
          <MapPin className="w-3 h-3 md:w-3.5 md:h-3.5 ml-1 md:ml-2" />
          <span className="text-xs md:text-sm line-clamp-1">{apartment.location}, {apartment.area}</span>
        </div>

        {apartment.phone && (
           <div className="flex items-center text-green-600 text-xs md:text-sm mb-2 md:mb-3 font-medium">
             <Phone className="w-3 h-3 md:w-3.5 md:h-3.5 ml-1 md:ml-2" />
             <span dir="ltr">{apartment.phone}</span>
           </div>
        )}

        <div className="flex gap-1 md:gap-3 mb-3 md:mb-4 text-xs md:text-sm">
          <div className="flex items-center gap-0.5 md:gap-1 text-slate-600">
            <Users className="w-3 h-3 md:w-3.5 md:h-3.5" />
            <span>{apartment.rooms}</span>
          </div>
          <div className="flex items-center gap-0.5 md:gap-1 text-slate-600">
            <Bed className="w-3 h-3 md:w-3.5 md:h-3.5" />
            <span>{apartment.beds}</span>
          </div>
          <div className="mr-auto font-bold text-blue-600 text-base md:text-lg">
            ₪{apartment.price}
          </div>
        </div>

        <div className="flex gap-1 md:gap-2">
          <Button
            onClick={() => onManageAvailability(apartment)}
            variant="outline"
            size="sm"
            className="flex-1 h-8 px-2 text-xs md:h-9 md:px-4 md:text-sm bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-200"
          >
            <Calendar className="ml-1 h-3.5 w-3.5 md:ml-2 md:h-4 md:w-4" />
            זמינות
          </Button>
          <Button
            onClick={() => onEdit(apartment)}
            variant="outline"
            size="sm"
            className="flex-1 h-8 px-2 text-xs md:h-9 md:px-4 md:text-sm"
          >
            <Edit className="ml-1 h-3.5 w-3.5 md:ml-2 md:h-4 md:w-4" />
            ערוך
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="sm" className="h-8 w-8 p-0 hover:bg-red-50 hover:text-red-600 md:h-9 md:w-9">
                <Trash2 className="h-3.5 w-3.5 md:h-4 md:w-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle className="text-base md:text-lg">האם אתה בטוח?</AlertDialogTitle>
                <AlertDialogDescription className="text-sm md:text-base">
                  פעולה זו תמחק את הדירה לצמיתות. לא ניתן לבטל פעולה זו.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="text-sm md:text-base h-9 md:h-10">ביטול</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => onDelete(apartment.id)}
                  className="bg-red-600 hover:bg-red-700 text-sm md:text-base h-9 md:h-10"
                >
                  מחק
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </motion.div>
  );
});

LandlordApartmentCard.displayName = 'LandlordApartmentCard';

export default LandlordApartmentCard;