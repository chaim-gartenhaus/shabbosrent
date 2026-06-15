import React, { useState, useEffect } from 'react';
import { Loader2, MapPin } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { fetchNeighborhoodsByCityName } from '@/lib/cityUtils';

const NeighborhoodSelectSearch = ({ 
  cityName, 
  value, 
  onChange, 
  className
}) => {
  const [loading, setLoading] = useState(false);
  const [neighborhoods, setNeighborhoods] = useState([]);

  useEffect(() => {
    // Reset when city changes
    setNeighborhoods([]);
    
    if (cityName) {
      loadNeighborhoods(cityName);
    }
  }, [cityName]);

  const loadNeighborhoods = async (name) => {
    setLoading(true);
    try {
      const data = await fetchNeighborhoodsByCityName(name);
      setNeighborhoods(data);
    } catch (err) {
      console.error("Error loading neighborhoods:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleNeighborhoodChange = (e) => {
    const val = e.target.value;
    onChange(val, false, null);
  };

  // If no city selected yet
  if (!cityName) {
    return (
      <div className={className}>
         <Label className="text-xs text-slate-500 mb-1 block">שכונה</Label>
         <div className="relative">
           <select 
             disabled 
             className="flex h-10 w-full items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm ring-offset-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-950 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 appearance-none text-slate-400"
           >
             <option>בחר עיר תחילה...</option>
           </select>
           <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
             <MapPin className="h-4 w-4 text-slate-300" />
           </div>
         </div>
      </div>
    );
  }

  return (
    <div className={className}>
      <Label className="text-xs text-slate-500 mb-1 block">שכונה</Label>
      
      {loading ? (
        <div className="flex items-center gap-2 h-10 px-3 border border-slate-200 rounded-md bg-slate-50 text-slate-400 text-sm">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>טוען שכונות...</span>
        </div>
      ) : (
        <div className="relative">
          <select
            value={value || ""}
            onChange={handleNeighborhoodChange}
            className="flex h-10 w-full items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-950 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 appearance-none"
            disabled={neighborhoods.length === 0}
          >
            <option value="">
              {neighborhoods.length === 0 ? "אין שכונות רשומות" : "בחר שכונה..."}
            </option>
            
            {neighborhoods.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name_he}
              </option>
            ))}
          </select>
          <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
             <MapPin className="h-4 w-4 text-slate-400" />
          </div>
        </div>
      )}
    </div>
  );
};

export default NeighborhoodSelectSearch;