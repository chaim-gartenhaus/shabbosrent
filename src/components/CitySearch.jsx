import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Search, MapPin } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { israeliCities } from '@/data/israeliCities';
import { debounce } from '@/lib/debounce';

const CitySearch = ({ value, onChange, className }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [localValue, setLocalValue] = useState(value || '');
  const [suggestions, setSuggestions] = useState([]);
  const wrapperRef = useRef(null);

  // Sync external value
  useEffect(() => {
    setLocalValue(value || '');
  }, [value]);

  const updateSuggestions = useCallback((val) => {
    if (val && val.length > 0) {
      const filtered = israeliCities.filter(city => 
        city.includes(val)
      );
      setSuggestions(filtered);
    } else {
      setSuggestions([]);
    }
  }, []);

  useEffect(() => {
    updateSuggestions(localValue);
  }, [localValue, updateSuggestions]);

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

  // Debounce the parent onChange to avoid triggering heavy state/renders
  const debouncedOnChange = useCallback(
    debounce((val) => {
      onChange(val);
    }, 300),
    [onChange]
  );

  const handleSelect = (city) => {
    setLocalValue(city);
    onChange(city); // Instant update on explicit selection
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
      <Label className="text-xs text-slate-500 mb-1 block">חיפוש עיר/אזור</Label>
      <div className="relative">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
        <Input 
          placeholder="הקלד שם עיר..." 
          value={localValue}
          onChange={handleInputChange}
          onFocus={() => {
            if (localValue) setIsOpen(true);
          }}
          className="pr-9 w-full"
        />
      </div>
      
      {isOpen && suggestions.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-md shadow-lg max-h-60 overflow-y-auto">
          <ul className="py-1">
            {suggestions.map((city) => (
              <li
                key={city}
                onClick={() => handleSelect(city)}
                className="px-4 py-2 hover:bg-slate-100 cursor-pointer text-sm flex items-center gap-2 text-slate-700 transition-colors"
              >
                <MapPin className="w-3 h-3 text-slate-400" />
                {city}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default CitySearch;