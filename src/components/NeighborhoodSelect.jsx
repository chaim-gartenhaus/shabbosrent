import React, { useState, useEffect } from 'react';
import { Loader2, MapPin, Check, X } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { fetchNeighborhoodsByCityName, fetchNeighborhoodsByCityId, createNeighborhood, ensureCityExists } from '@/lib/cityUtils';
import { useToast } from '@/components/ui/use-toast';

const NeighborhoodSelect = ({ 
  cityName, 
  cityId,
  value, 
  onChange, 
  className,
  allowCreate = false,
  allowAddNew = false,
  hideLabel = false
}) => {
  const [loading, setLoading] = useState(false);
  const [neighborhoods, setNeighborhoods] = useState([]);
  const [isCreating, setIsCreating] = useState(false);
  const [newNeighborhoodName, setNewNeighborhoodName] = useState('');
  const { toast } = useToast();

  const canCreate = allowCreate || allowAddNew;

  useEffect(() => {
    // Reset when city changes
    setNeighborhoods([]);
    setIsCreating(false);
    setNewNeighborhoodName('');
    
    if (cityId) {
      loadNeighborhoodsById(cityId);
    } else if (cityName) {
      loadNeighborhoodsByName(cityName);
    }
  }, [cityName, cityId]);

  const loadNeighborhoodsByName = async (name) => {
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

  const loadNeighborhoodsById = async (id) => {
    setLoading(true);
    try {
      const data = await fetchNeighborhoodsByCityId(id);
      setNeighborhoods(data);
    } catch (err) {
      console.error("Error loading neighborhoods:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectChange = (e) => {
    const val = e.target.value;
    if (val === 'NEW') {
      setIsCreating(true);
    } else {
      onChange(val, false, null);
    }
  };

  const handleCreate = async () => {
    if (!newNeighborhoodName.trim()) return;

    setLoading(true);
    try {
      let actualCityId = cityId;
      
      // If we don't have a cityId but have a cityName, ensure the city exists first
      if (!actualCityId && cityName) {
         actualCityId = await ensureCityExists(cityName);
      }
      
      if (!actualCityId) {
         toast({ variant: "destructive", title: "שגיאה", description: "חסר זיהוי עיר ליצירת שכונה" });
         setLoading(false);
         return;
      }

      const newId = await createNeighborhood(actualCityId, newNeighborhoodName);
      const newNeighborhood = { id: newId, name_he: newNeighborhoodName.trim(), city_id: actualCityId };
      
      setNeighborhoods(prev => [...prev, newNeighborhood].sort((a, b) => a.name_he.localeCompare(b.name_he)));
      setIsCreating(false);
      setNewNeighborhoodName('');
      
      // Auto-select the newly created neighborhood
      onChange(newId, true, newNeighborhood.name_he);
      
      toast({
        title: "הצלחה",
        description: "השכונה נוצרה בהצלחה",
      });
    } catch (error) {
      console.error("Error creating neighborhood:", error);
      toast({
        variant: "destructive",
        title: "שגיאה",
        description: "שגיאה ביצירת השכונה. ייתכן שהיא כבר קיימת.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCancelCreate = () => {
    setIsCreating(false);
    setNewNeighborhoodName('');
    onChange('', false, null);
  };

  // If no city selected yet
  if (!cityName && !cityId) {
    return (
      <div className={className}>
         {!hideLabel && <Label className="text-xs text-slate-500 mb-1 block">שכונה</Label>}
         <div className="relative">
           <select 
             disabled 
             className="flex h-11 w-full items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm ring-offset-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-950 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 appearance-none text-slate-400"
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

  if (isCreating) {
    return (
      <div className={className}>
        {!hideLabel && <Label className="text-xs text-slate-500 mb-1 block">הוספת שכונה חדשה</Label>}
        <div className="flex items-center gap-2">
          <Input
            value={newNeighborhoodName}
            onChange={(e) => setNewNeighborhoodName(e.target.value)}
            placeholder="הזן את שם השכונה..."
            className="h-11 flex-1"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleCreate();
              }
            }}
          />
          <Button 
            type="button" 
            size="icon" 
            onClick={handleCreate} 
            disabled={loading || !newNeighborhoodName.trim()} 
            className="bg-emerald-600 hover:bg-emerald-700 h-11 w-11 shrink-0"
            title="שמור"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          </Button>
          <Button 
            type="button" 
            size="icon" 
            variant="outline" 
            onClick={handleCancelCreate} 
            disabled={loading} 
            className="h-11 w-11 shrink-0 text-slate-500"
            title="ביטול"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      {!hideLabel && <Label className="text-xs text-slate-500 mb-1 block">שכונה</Label>}
      
      {loading ? (
        <div className="flex items-center gap-2 h-11 px-3 border border-slate-200 rounded-md bg-slate-50 text-slate-400 text-sm">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>טוען שכונות...</span>
        </div>
      ) : (
        <div className="relative">
          <select
            value={value || ""}
            onChange={handleSelectChange}
            className="flex h-11 w-full items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-950 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 appearance-none"
            disabled={neighborhoods.length === 0 && !canCreate}
          >
            <option value="">
              {neighborhoods.length === 0 ? (canCreate ? "בחר או הוסף שכונה..." : "אין שכונות רשומות") : "בחר שכונה..."}
            </option>
            
            {neighborhoods.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name_he}
              </option>
            ))}
            
            {canCreate && (
              <option value="NEW" className="font-bold text-emerald-600 bg-emerald-50">
                ➕ הוסף שכונה חדשה...
              </option>
            )}
          </select>
          <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
             <MapPin className="h-4 w-4 text-slate-400" />
          </div>
        </div>
      )}
    </div>
  );
};

export default NeighborhoodSelect;