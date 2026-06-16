import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Search, MapPin, Loader2, ChevronDown } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/lib/customSupabaseClient';
import { debounce } from '@/lib/debounce';

const StreetSearch = ({ city, value, onChange, disabled, className }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [localValue, setLocalValue] = useState(value || '');
  const [allStreets, setAllStreets] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    setLocalValue(value || '');
  }, [value]);

  useEffect(() => {
    setAllStreets([]);
    setSuggestions([]);
    
    if (value) {
        onChange('');
    }
    
    if (city) {
      fetchStreets(city);
    }
  }, [city]);

  useEffect(() => {
    if (!allStreets.length) {
        setSuggestions([]);
        return;
    }

    if (localValue) {
      const filtered = allStreets.filter(street => 
        street.includes(localValue)
      );
      setSuggestions(filtered.slice(0, 100)); 
    } else {
      setSuggestions(allStreets.slice(0, 100));
    }
  }, [localValue, allStreets]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [wrapperRef]);

  const fetchStreets = async (cityName) => {
    setLoading(true);
    try {
      let { data, error } = await supabase
        .from('Street names raw')
        .select('שם_רחוב')
        .eq('שם_ישוב', cityName);

      if (!error && (!data || data.length === 0) && cityName.includes('-')) {
         const spacedName = cityName.replace('-', ' - ');
         const { data: data2 } = await supabase
            .from('Street names raw')
            .select('שם_רחוב')
            .eq('שם_ישוב', spacedName);
            
         if (data2 && data2.length > 0) {
             data = data2;
         } else {
             const spaceInsteadOfHyphen = cityName.replace('-', ' ');
             const { data: data3 } = await supabase
                .from('Street names raw')
                .select('שם_רחוב')
                .eq('שם_ישוב', spaceInsteadOfHyphen);
                
             if (data3 && data3.length > 0) {
                 data = data3;
             }
         }
      }

      if (data) {
        const streets = [...new Set(data.map(item => item['שם_רחוב']).filter(Boolean))].sort();
        setAllStreets(streets);
        setSuggestions(streets.slice(0, 100));
      }
    } catch (err) {
      // Handle gracefully
    } finally {
      setLoading(false);
    }
  };

  const debouncedOnChange = useCallback(
    debounce((val) => {
      onChange(val);
    }, 300),
    [onChange]
  );

  const handleSelect = (street) => {
    setLocalValue(street);
    onChange(street);
    setIsOpen(false);
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    setLocalValue(val);
    debouncedOnChange(val);
    setIsOpen(true);
  };

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <Label className="text-xs text-slate-500 mb-1 block">רחוב / שכונה</Label>
      <div className="relative">
        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center pointer-events-none text-slate-400">
           {loading ? (
             <Loader2 className="h-4 w-4 animate-spin" />
           ) : (
             <Search className="h-4 w-4" />
           )}
        </div>
        <Input 
          placeholder={disabled ? "בחר עיר קודם..." : "הקלד שם רחוב..."}
          value={localValue}
          onChange={handleInputChange}
          onClick={() => !disabled && setIsOpen(true)}
          disabled={disabled}
          autoComplete="off"
          className="pr-9 w-full bg-white transition-colors disabled:bg-slate-50 disabled:text-slate-400"
        />
        {!disabled && !loading && allStreets.length > 0 && (
             <div 
                className="absolute left-3 top-1/2 -translate-y-1/2 cursor-pointer p-1 hover:bg-slate-100 rounded-full transition-colors z-10"
                onClick={(e) => {
                    e.stopPropagation();
                    setIsOpen(!isOpen);
                }}
             >
                <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
             </div>
        )}
      </div>
      
      {isOpen && !disabled && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-md shadow-lg max-h-60 overflow-y-auto">
          {loading && (
             <div className="p-4 text-center text-slate-500 text-sm flex items-center justify-center gap-2">
                <Loader2 className="h-3 w-3 animate-spin" />
                טוען נתונים...
             </div>
          )}
          
          {!loading && suggestions.length > 0 && (
              <ul className="py-1">
                {suggestions.map((street, idx) => (
                  <li
                    key={`${street}-${idx}`}
                    onClick={() => handleSelect(street)}
                    className="px-4 py-2 hover:bg-slate-100 cursor-pointer text-sm flex items-center gap-2 text-slate-700 transition-colors"
                  >
                    <MapPin className="w-3 h-3 text-slate-400 flex-shrink-0" />
                    <span className="truncate">{street}</span>
                  </li>
                ))}
              </ul>
          )}

          {!loading && suggestions.length === 0 && (
            <div className="p-3 text-center text-sm text-slate-500">
              {allStreets.length === 0 
                ? "לא נמצאו רחובות לעיר זו" 
                : "לא נמצאו תוצאות לחיפוש"}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default StreetSearch;