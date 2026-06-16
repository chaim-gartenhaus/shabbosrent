import React, { useState, useEffect, useCallback, memo } from 'react';
import { motion } from 'framer-motion';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { debounce } from '@/lib/debounce';

const FilterPanel = memo(({ filters, setFilters, onReset }) => {
  const areas = ['מרכז', 'צפון', 'דרום', 'ירושלים', 'תל אביב', 'חיפה', 'באר שבע'];
  
  // Use local state to prevent lag during typing
  const [localFilters, setLocalFilters] = useState(filters);

  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  const pushFilters = useCallback(
    debounce((newFilters) => {
      setFilters(newFilters);
    }, 300),
    [setFilters]
  );

  const handleChange = (key, value) => {
    const updated = { ...localFilters, [key]: value };
    setLocalFilters(updated);
    pushFilters(updated);
  };

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className="mt-6 pt-6 border-t border-slate-200"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <Label className="text-slate-700 mb-2 block">אזור</Label>
          <select
            value={localFilters.area || ''}
            onChange={(e) => handleChange('area', e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
          >
            <option value="">כל האזורים</option>
            {areas.map(area => (
              <option key={area} value={area}>{area}</option>
            ))}
          </select>
        </div>

        <div>
          <Label className="text-slate-700 mb-2 block">חדרים - מינימום</Label>
          <Input
            type="number"
            min="0"
            value={localFilters.minRooms || ''}
            onChange={(e) => handleChange('minRooms', e.target.value)}
            placeholder="0"
          />
        </div>

        <div>
          <Label className="text-slate-700 mb-2 block">חדרים - מקסימום</Label>
          <Input
            type="number"
            min="0"
            value={localFilters.maxRooms || ''}
            onChange={(e) => handleChange('maxRooms', e.target.value)}
            placeholder="∞"
          />
        </div>

        <div>
          <Label className="text-slate-700 mb-2 block">מחיר - מינימום (₪)</Label>
          <Input
            type="number"
            min="0"
            value={localFilters.minPrice || ''}
            onChange={(e) => handleChange('minPrice', e.target.value)}
            placeholder="0"
          />
        </div>

        <div>
          <Label className="text-slate-700 mb-2 block">מחיר - מקסימום (₪)</Label>
          <Input
            type="number"
            min="0"
            value={localFilters.maxPrice || ''}
            onChange={(e) => handleChange('maxPrice', e.target.value)}
            placeholder="∞"
          />
        </div>

        <div className="flex items-center space-x-2 pt-8">
          <Checkbox
            id="familyFriendly"
            checked={localFilters.familyFriendly || false}
            onCheckedChange={(checked) => handleChange('familyFriendly', checked)}
          />
          <label
            htmlFor="familyFriendly"
            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 mr-2"
          >
            דירות משפחתיות בלבד
          </label>
        </div>
      </div>

      <div className="mt-6 flex justify-end border-t border-slate-100 pt-4">
        <Button
          onClick={onReset}
          variant="ghost"
          className="text-slate-600 hover:text-red-600 hover:bg-red-50 w-full sm:w-auto transition-colors duration-200 flex items-center justify-center gap-2"
        >
          <Trash2 className="h-4 w-4" />
          נקה את כל הסינונים
        </Button>
      </div>
    </motion.div>
  );
});

FilterPanel.displayName = 'FilterPanel';

export default FilterPanel;