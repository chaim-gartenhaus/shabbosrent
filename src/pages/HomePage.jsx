import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Search, MapPin, Building, SlidersHorizontal, AlertCircle, Trash2, X, Map as MapIcon } from 'lucide-react';
import { supabase } from '@/lib/customSupabaseClient';
import { useToast } from '@/components/ui/use-toast';
import Header from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import CitySearch from '@/components/CitySearch';
import NeighborhoodSelectSearch from '@/components/NeighborhoodSelectSearch';
import { getParshiotList, getUpcomingShabbosFromDB } from '@/lib/hebcalUtils';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetFooter, SheetClose } from "@/components/ui/sheet";
import { israeliCities } from '@/data/israeliCities';
import PaginationControls from '@/components/PaginationControls';
import { useSearchFilter } from '@/contexts/SearchFilterContext';
import { getApartmentImages } from '@/lib/getApartmentImages';

const ITEMS_PER_PAGE = 30;

const FilterBar = ({
  filters,
  setFilters,
  handleSearch,
  clearFilters,
  isMobile = false,
  closeSheet
}) => {
  const [parshiot, setParshiot] = useState([]);
  const [upcomingShabbat, setUpcomingShabbat] = useState(null);
  const [cityError, setCityError] = useState("");

  useEffect(() => {
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    
    setParshiot(getParshiotList().filter(p => p.date >= todayStr));

    const loadUpcoming = async () => {
      try {
        const upc = await getUpcomingShabbosFromDB();
        if (upc && upc.start_date) {
          setUpcomingShabbat(upc);
        }
      } catch (e) {
        console.error("[HomePage - FilterBar] Error loading upcoming shabbat for filter:", e.message, e.stack);
      }
    };
    loadUpcoming();
  }, []);

  const validateAndSearch = async () => {
    if (filters.city_name && filters.city_name.trim() !== '') {
      const city = filters.city_name.trim();
      const isValid = israeliCities.some(c => c === city);

      if (!isValid) {
        setCityError("עיר לא קיימת, בחר עיר מהרשימה");
        return;
      }
    }
    setCityError("");

    await handleSearch();
    if (isMobile && closeSheet) {
      closeSheet();
    }
  };

  const handleCityChange = (val) => {
    setFilters(prev => ({ ...prev, city_name: val, neighborhood_id: '' }));
    if (cityError) setCityError("");
  };

  const hasActiveFilters = filters.city_name || filters.neighborhood_id || filters.minRooms || filters.minBeds || filters.selectedDate;

  return <div className={isMobile ? "space-y-4" : "w-full"}>
    {!isMobile && <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-2 flex flex-col lg:flex-row items-end gap-2">
      <div className="flex-1 grid grid-cols-12 gap-2 w-full">
        <div className="col-span-12 lg:col-span-3">
          <CitySearch
            value={filters.city_name}
            onChange={handleCityChange}
            className="w-full"
          />
          {cityError && <span className="text-red-500 text-xs mt-1 block px-1 font-medium">{cityError}</span>}
        </div>
        <div className="col-span-12 lg:col-span-3">
          <NeighborhoodSelectSearch cityName={filters.city_name} value={filters.neighborhood_id} onChange={val => setFilters(prev => ({ ...prev, neighborhood_id: val }))} className="w-full" />
        </div>

        <div className="col-span-12 lg:col-span-3">
          <Label className="text-xs text-slate-500 mb-1 block">מתי אתם צריכים?</Label>
          <Select value={filters.selectedDate} onValueChange={val => setFilters(prev => ({ ...prev, selectedDate: val }))}>
            <SelectTrigger className="w-full h-10 border-slate-300 text-right">
              <SelectValue placeholder="בחר תאריך / פרשה" />
            </SelectTrigger>
            <SelectContent className="max-h-[300px]">
              {upcomingShabbat && <SelectItem value={upcomingShabbat.start_date} className="font-bold border-b border-slate-100 pb-2 mb-1">
                שבת קרובה ({upcomingShabbat.name_he})
              </SelectItem>}
              {parshiot.map(p => <SelectItem key={p.date} value={p.date}>
                {p.label}
              </SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <div className="col-span-12 lg:col-span-3 flex gap-2">
          <div className="flex-1">
            <Label className="text-xs text-slate-500 mb-1 block">חדרים</Label>
            <Input type="number" placeholder="0+" className="bg-slate-50 border-slate-200 focus:bg-white transition-colors text-center" value={filters.minRooms} onChange={e => setFilters(prev => ({ ...prev, minRooms: e.target.value }))} />
          </div>
          <div className="flex-1">
            <Label className="text-xs text-slate-500 mb-1 block">מיטות</Label>
            <Input type="number" placeholder="0+" className="bg-slate-50 border-slate-200 focus:bg-white transition-colors text-center" value={filters.minBeds} onChange={e => setFilters(prev => ({ ...prev, minBeds: e.target.value }))} />
          </div>
        </div>
      </div>

      <div className="flex gap-2 w-full lg:w-auto mt-2 lg:mt-0 items-center flex-wrap lg:flex-nowrap">
        <Button onClick={validateAndSearch} className="bg-emerald-600 hover:bg-emerald-700 text-white h-10 px-6 flex-1 lg:flex-none shadow-sm shadow-emerald-200">
          <Search className="w-4 h-4 ml-2" />
          חיפוש
        </Button>

        {hasActiveFilters && (
          <Button
            variant="ghost"
            onClick={() => { clearFilters(); setCityError(""); }}
            className="h-10 text-slate-500 hover:text-red-600 hover:bg-red-50 whitespace-nowrap px-4"
            title="נקה סינונים"
          >
            <Trash2 className="h-4 w-4 ml-2" />
            נקה
          </Button>
        )}
      </div>
    </div>}

    {isMobile && <div className="space-y-4 pt-2">
      <div>
        <CitySearch
          value={filters.city_name}
          onChange={handleCityChange}
        />
        {cityError && <span className="text-red-500 text-xs mt-1 block px-1 font-medium">{cityError}</span>}
      </div>
      <NeighborhoodSelectSearch cityName={filters.city_name} value={filters.neighborhood_id} onChange={val => setFilters(prev => ({ ...prev, neighborhood_id: val }))} />

      <div>
        <Label className="text-xs text-slate-500 mb-1 block">מתי אתם צריכים את הדירה?</Label>
        <Select value={filters.selectedDate} onValueChange={val => setFilters(prev => ({ ...prev, selectedDate: val }))}>
          <SelectTrigger className="w-full h-11 border-slate-300 text-right">
            <SelectValue placeholder="בחר תאריך / פרשה" />
          </SelectTrigger>
          <SelectContent className="max-h-[300px]">
            {upcomingShabbat && <SelectItem value={upcomingShabbat.start_date} className="font-bold border-b border-slate-100 pb-2 mb-1">
              שבת קרובה ({upcomingShabbat.name_he})
            </SelectItem>}
            {parshiot.map(p => <SelectItem key={p.date} value={p.date}>
              {p.label}
            </SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs text-slate-500 mb-1 block">חדרים (מ-)</Label>
          <Input type="number" placeholder="0" className="text-center" value={filters.minRooms} onChange={e => setFilters(prev => ({ ...prev, minRooms: e.target.value }))} />
        </div>
        <div>
          <Label className="text-xs text-slate-500 mb-1 block">מיטות (מ-)</Label>
          <Input type="number" placeholder="0" className="text-center" value={filters.minBeds} onChange={e => setFilters(prev => ({ ...prev, minBeds: e.target.value }))} />
        </div>
      </div>

      <div className="pt-2 flex flex-col gap-3">
        <Button onClick={validateAndSearch} className="w-full bg-emerald-600 h-11 hover:bg-emerald-700 text-white">
          <Search className="w-4 h-4 ml-2" />
          הצג תוצאות
        </Button>
        <Button
          variant="outline"
          onClick={() => { clearFilters(); setCityError(""); }}
          className="w-full border-slate-200 text-slate-600 hover:text-red-600 hover:bg-red-50"
        >
          <Trash2 className="w-4 h-4 ml-2" />
          נקה את כל הסינונים
        </Button>
      </div>
    </div>}
  </div>;
};

const CompactApartmentCard = React.memo(({ apartment }) => {
  const { coverImage } = getApartmentImages(apartment);

  const handleClick = () => {
    window.open(`/apartment/${apartment.id}`, '_blank');
  };

  return <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden hover:shadow-md transition-shadow flex flex-col h-full group cursor-pointer" onClick={handleClick}>
    <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
      <img
        src={coverImage}
        alt={apartment.title || 'Apartment Preview'}
        loading="lazy"
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
      />
      <div className="absolute bottom-0 right-0 left-0 bg-gradient-to-t from-black/70 via-black/40 to-transparent p-2 md:p-4">
        <h3 className="text-sm md:text-lg text-white font-bold leading-tight truncate">{apartment.title}</h3>
        <p className="text-xs md:text-sm text-white/90 flex items-center gap-0.5 md:gap-1 mt-0.5 md:mt-1 font-light">
          <MapPin className="w-3 h-3 md:w-3.5 md:h-3.5" />
          {apartment.city_display}, {apartment.neighborhood_display}
        </p>
      </div>
    </div>

    <div className="p-3 md:p-4 flex-1 flex flex-col">
      <div className="grid grid-cols-3 gap-1 md:gap-3 mb-3 md:mb-4 text-center">
        <div className="bg-slate-50 p-1.5 md:p-2 rounded-lg border border-slate-100">
          <span className="block text-slate-400 text-[10px] md:text-xs mb-0.5 md:mb-1">חדרים</span>
          <span className="font-bold text-slate-700 text-sm md:text-lg leading-none">{apartment.rooms}</span>
        </div>
        <div className="bg-slate-50 p-1.5 md:p-2 rounded-lg border border-slate-100">
          <span className="block text-slate-400 text-[10px] md:text-xs mb-0.5 md:mb-1">מיטות</span>
          <span className="font-bold text-slate-700 text-sm md:text-lg leading-none">{apartment.beds}</span>
        </div>
        <div className="bg-slate-50 p-1.5 md:p-2 rounded-lg border border-slate-100">
          <span className="block text-slate-400 text-[10px] md:text-xs mb-0.5 md:mb-1">קומה</span>
          <span className="font-bold text-slate-700 text-sm md:text-lg leading-none">{apartment.floor}</span>
        </div>
      </div>

      <div className="mt-auto pt-3 md:pt-4 border-t border-slate-100 flex items-center justify-between">
        <div className="flex flex-col">
          <span className="text-xs md:text-sm text-slate-400">מחיר לשבת</span>
          <span className="text-base md:text-xl font-bold text-emerald-600">₪{apartment.price}</span>
        </div>
        <Button className="rounded-full bg-emerald-600 hover:bg-emerald-700 text-white h-8 px-3 text-xs md:h-9 md:px-4 md:text-sm shadow-sm shadow-emerald-200" onClick={e => {
          e.stopPropagation();
          window.open(`/apartment/${apartment.id}`, '_blank');
        }}>
          פרטים
        </Button>
      </div>
    </div>
  </motion.div>;
});
CompactApartmentCard.displayName = 'CompactApartmentCard';

const HomePage = () => {
  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [showClosestMessage, setShowClosestMessage] = useState(false);
  const navigate = useNavigate();

  const { filters, setFilters, currentPage, setCurrentPage, resetAll, pesachFilterActive, setPesachFilterActive } = useSearchFilter();
  const { toast } = useToast();
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  const filtersRef = useRef(filters);
  const pesachRef = useRef(pesachFilterActive);

  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);

  useEffect(() => {
    pesachRef.current = pesachFilterActive;
  }, [pesachFilterActive]);

  const fetchApartments = useCallback(async (isRetryWithoutNeighborhood = false) => {
    setLoading(true);
    try {
      const currentFilters = filtersRef.current;
      const isPesach = pesachRef.current;
      let allowedIds = null;

      if (currentFilters.selectedDate) {
        const { data: availableData, error: availError } = await supabase.from('apartment_availability')
          .select('apartment_id')
          .eq('is_available', true)
          .lte('start_date', currentFilters.selectedDate)
          .gte('end_date', currentFilters.selectedDate);

        if (availError) {
          console.error("[HomePage] Error fetching available apartments for date:", availError.message);
          throw availError;
        }

        allowedIds = [...new Set(availableData.map(d => d.apartment_id))];

        if (allowedIds.length === 0) {
          setApartments([]);
          setTotalCount(0);
          setLoading(false);
          return;
        }
      }

      if (isPesach) {
        const { data: pesachData, error: pesachError } = await supabase.from('apartment_availability')
          .select('apartment_id')
          .eq('is_available', true)
          .lte('start_date', '2026-04-01')
          .gte('end_date', '2026-04-09');

        if (pesachError) {
          console.error("[HomePage] Error fetching Pesach apartments:", pesachError.message);
          throw pesachError;
        }

        const pesachIds = [...new Set(pesachData.map(d => d.apartment_id))];

        if (allowedIds !== null) {
          allowedIds = allowedIds.filter(id => pesachIds.includes(id));
        } else {
          allowedIds = pesachIds;
        }

        if (allowedIds.length === 0) {
          setApartments([]);
          setTotalCount(0);
          setLoading(false);
          return;
        }
      }

      let query = supabase.from('apartments_with_cover').select(`
          id, title, price, rooms, beds, floor, location, area, final_cover_image, cover_image_url,
          city_id, neighborhood_id,
          cities!inner(name_he),
          neighborhoods(name_he),
          apartment_images(image_url, display_order),
          is_active, apartment_number
        `, { count: 'exact' });

      query = query.eq('is_active', true).eq('admin_approved', true);

      if (allowedIds !== null) {
        query = query.in('id', allowedIds);
      }

      if (currentFilters.city_name && currentFilters.city_name.trim()) {
        query = query.eq('cities.name_he', currentFilters.city_name.trim());
      }

      if (currentFilters.neighborhood_id && !isRetryWithoutNeighborhood) {
        query = query.eq('neighborhood_id', currentFilters.neighborhood_id);
      }

      if (currentFilters.minRooms) query = query.gte('rooms', Number(currentFilters.minRooms));
      if (currentFilters.minBeds) query = query.gte('beds', Number(currentFilters.minBeds));
      if (currentFilters.maxFloor) query = query.lte('floor', Number(currentFilters.maxFloor));

      const from = (currentPage - 1) * ITEMS_PER_PAGE;
      const to = from + ITEMS_PER_PAGE - 1;
      query = query.range(from, to).order('created_at', { ascending: false });

      const { data, error, count } = await query;
      if (error) {
        console.error("[HomePage] Error fetching apartments query:", error.message, error.details);
        throw error;
      }

      if (count === 0 && currentFilters.neighborhood_id && !isRetryWithoutNeighborhood && currentFilters.city_name) {
        setShowClosestMessage(true);
        return fetchApartments(true);
      }

      const processedData = data.map(apt => ({
        ...apt,
        city_display: apt.cities?.name_he || apt.location,
        neighborhood_display: apt.neighborhoods?.name_he || apt.area,
        images: apt.apartment_images?.sort((a, b) => a.display_order - b.display_order) || []
      }));

      if (isRetryWithoutNeighborhood) {
        setShowClosestMessage(true);
      } else {
        setShowClosestMessage(false);
      }

      setApartments(processedData);
      setTotalCount(count || 0);

    } catch (error) {
      console.error("[HomePage] Fetch apartments overall error:", error.message, error.stack);
      toast({ variant: "destructive", title: "שגיאה בחיפוש", description: "אירעה שגיאה בטעינת הנתונים" });
    } finally {
      setLoading(false);
    }
  }, [currentPage, toast]);

  useEffect(() => {
    fetchApartments();
  }, [fetchApartments]);

  const handleSearch = async () => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    } else {
      await fetchApartments();
    }
  };

  const clearFilters = useCallback(() => {
    resetAll();
    setShowClosestMessage(false);
    toast({
      title: "הסינונים נוקו",
      description: "מציג כעת את כל הדירות",
    });
    setTimeout(() => {
      if (currentPage !== 1) {
        setCurrentPage(1);
      } else {
        fetchApartments();
      }
    }, 50);
  }, [resetAll, toast, currentPage, fetchApartments, setCurrentPage]);

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleShowMap = () => {
    const params = new URLSearchParams();
    if (filters.city_name) params.set('city', filters.city_name);
    if (filters.neighborhood_id) params.set('neighborhood_id', filters.neighborhood_id);
    navigate(`/map?${params.toString()}`);
  };

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

  return <>
    <Helmet>
      <title>שאבעס רנט - דף הבית</title>
      <meta name="description" content="מצא דירות לשבת וחג בקלות עם שאבעס רנט" />
      <link rel="canonical" href="https://shabbosrent.co.il/" />
    </Helmet>
    <div className="min-h-screen bg-green-50 pb-20 font-sans">
      <Header />

      <div className="bg-white border-b border-slate-200 sticky top-16 z-30 shadow-sm hidden md:block">
        <div className="container mx-auto px-4 py-4 max-w-6xl">
          <FilterBar
            filters={filters}
            setFilters={setFilters}
            handleSearch={handleSearch}
            clearFilters={clearFilters}
          />
        </div>
      </div>

      <div className="md:hidden bg-white border-b border-slate-200 sticky top-16 z-30 px-4 py-3">
        <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
          <SheetTrigger asChild>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center gap-3 shadow-sm active:scale-[0.99] transition-transform cursor-pointer">
              <div className="bg-emerald-600 p-2 rounded-lg text-white"><Search className="h-5 w-5" /></div>
              <div className="flex-1 text-right"><span className="block text-sm font-bold text-slate-800">{filters.city_name ? `${filters.city_name}` : 'איפה אתם מחפשים לשבת?'}</span><span className="block text-xs text-slate-500 mt-0.5"> לחץ לסינון מתקדם</span></div>
              <div className="bg-white p-2 rounded-full border border-slate-100"><SlidersHorizontal className="h-4 w-4" /></div>
            </div>
          </SheetTrigger>
          <SheetContent side="bottom" className="h-[85vh] rounded-t-2xl px-5 [&>button]:hidden overflow-y-auto">
            <SheetHeader className="text-right mb-6 border-b border-slate-100 pb-4">
              <div className="flex items-center justify-between">
                <Button variant="ghost" size="icon" onClick={() => setIsSheetOpen(false)} className="text-slate-400 hover:bg-slate-100 rounded-full"><X className="w-5 h-5" /></Button>
                <SheetTitle className="text-xl">חיפוש וסינון</SheetTitle>
              </div>
            </SheetHeader>
            <FilterBar
              filters={filters}
              setFilters={setFilters}
              handleSearch={handleSearch}
              clearFilters={clearFilters}
              isMobile={true}
              closeSheet={() => setIsSheetOpen(false)}
            />
            <SheetFooter className="mt-auto pt-6 pb-6"><SheetClose asChild><Button variant="ghost" className="w-full text-slate-400">סגור ללא שינויים</Button></SheetClose></SheetFooter>
          </SheetContent>
        </Sheet>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Building className="w-5 h-5 text-emerald-600" />
            דירות פנויות
          </h2>

          <Button
            onClick={handleShowMap}
            variant="outline"
            className="bg-white border-emerald-600 text-emerald-600 hover:bg-emerald-50 shadow-sm"
          >
            <MapIcon className="w-4 h-4 ml-2" />
            הצג על גבי מפה
          </Button>
        </div>

        {showClosestMessage && <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6 flex items-start gap-3"><AlertCircle className="w-5 h-5 text-amber-50 mt-0.5 flex-shrink-0" /><div><h4 className="font-bold text-amber-800 text-sm">לא נמצאו דירות בשכונה המבוקשת</h4><p className="text-amber-700 text-sm mt-1">מציג דירות רלוונטיות נוספות בעיר {filters.city_name}.</p></div></div>}

        {loading ? (
          <div className="flex justify-center items-center py-32">
            <div className="flex flex-col items-center gap-4">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-slate-100 border-t-emerald-600"></div>
              <span className="text-slate-400 text-sm animate-pulse">טוען דירות...</span>
            </div>
          </div>
        ) : apartments.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center max-w-2xl mx-auto mt-8">
            <div className="bg-slate-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-10 h-10 text-slate-300" />
            </div>
            <h3 className="text-xl font-bold text-slate-700 mb-2">לא נמצאו תוצאות</h3>
            <p className="text-slate-500 mb-6 max-w-xs mx-auto">נסה לשנות את פרמטרים של החיפוש או נסה לחפש בעיר אחרת</p>
            <Button onClick={clearFilters} variant="outline" className="border-emerald-600/50 text-emerald-600 hover:bg-emerald-50">נקה את כל הסינונים</Button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {apartments.map(apt => (
                <CompactApartmentCard key={apt.id} apartment={apt} />
              ))}
            </div>

            <PaginationControls
              currentPage={currentPage}
              totalPages={totalPages}
              onPreviousClick={() => handlePageChange(currentPage - 1)}
              onNextClick={() => handlePageChange(currentPage + 1)}
              isLoading={loading}
            />
          </>
        )}
      </div>
    </div>
  </>;
};
export default HomePage;