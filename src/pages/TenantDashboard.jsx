import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Helmet } from 'react-helmet';
import { Search, SlidersHorizontal, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/customSupabaseClient';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import Header from '@/components/Header';
import ApartmentCard from '@/components/ApartmentCard';
import FilterPanel from '@/components/FilterPanel';
import PaginationControls from '@/components/PaginationControls';
import NeighborhoodSelectSearch from '@/components/NeighborhoodSelectSearch';
import { useSearchFilter } from '@/contexts/SearchFilterContext';
import { useCachedQuery } from '@/hooks/useCachedQuery';

const PAGE_SIZE = 50;

const TenantDashboard = () => {
  const [apartments, setApartments] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  
  const { 
    searchQuery, 
    setSearchQuery, 
    filters, 
    setFilters, 
    currentPage, 
    setCurrentPage,
    resetAll
  } = useSearchFilter();
  
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const { toast } = useToast();

  const [localSearchTerm, setLocalSearchTerm] = useState(searchQuery);

  useEffect(() => {
    setLocalSearchTerm(searchQuery);
  }, [searchQuery]);

  const fetchApartmentsData = useCallback(async () => {
    const from = (currentPage - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    let query = supabase
      .from('apartments_with_cover')
      .select(`
        id, landlord_id, title, location, area, rooms, beds, price, notes, family_friendly, floor, is_active, admin_approved, cover_image_url,
        apartment_images(image_url, display_order)
      `, { count: 'exact' })
      .eq('is_active', true)
      .eq('admin_approved', true);

    if (searchQuery) {
      query = query.or(`title.ilike.%${searchQuery}%,location.ilike.%${searchQuery}%,area.ilike.%${searchQuery}%`);
    }
    if (filters.area) query = query.eq('area', filters.area);
    if (filters.minRooms) query = query.gte('rooms', parseInt(filters.minRooms));
    if (filters.maxRooms) query = query.lte('rooms', parseInt(filters.maxRooms));
    if (filters.minPrice) query = query.gte('price', parseFloat(filters.minPrice));
    if (filters.maxPrice) query = query.lte('price', parseFloat(filters.maxPrice));
    if (filters.familyFriendly) query = query.eq('family_friendly', true);

    query = query.order('created_at', { ascending: false }).range(from, to);

    const { data, error, count } = await query;

    if (error) throw error;

    const apartmentsWithImages = data?.map(apt => ({
      ...apt,
      images: apt.apartment_images?.sort((a, b) => a.display_order - b.display_order) || []
    })) || [];

    return { data: apartmentsWithImages, count: count || 0 };
  }, [currentPage, searchQuery, filters]);

  const queryKey = `tenant-dashboard-${currentPage}-${searchQuery}-${JSON.stringify(filters)}`;
  
  const { data: cachedData, loading, error } = useCachedQuery(
    queryKey,
    fetchApartmentsData,
    { staleTime: 300000, dependencies: [queryKey] }
  );

  useEffect(() => {
    if (cachedData) {
      setApartments(cachedData.data);
      setTotalItems(cachedData.count);
      setTotalPages(Math.ceil(cachedData.count / PAGE_SIZE));
    }
  }, [cachedData]);

  useEffect(() => {
    if (error) {
      toast({
        variant: "destructive",
        title: "שגיאה בטעינת דירות",
        description: "לא הצלחנו לטעון את הרשימה. אנא נסה שוב.",
      });
    }
  }, [error, toast]);

  useEffect(() => {
    if (currentPage > 1) {
       window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [currentPage]);

  const handleSearch = () => {
    setSearchQuery(localSearchTerm);
    if (currentPage !== 1) {
        setCurrentPage(1); 
    }
  };

  const handleResetFilters = () => {
    resetAll();
    setLocalSearchTerm('');
    setTimeout(() => {
        if (currentPage !== 1) {
            setCurrentPage(1);
        }
    }, 50);
  };

  return (
    <>
      <Helmet>
        <title>חיפוש דירות - מצא את הבית המושלם</title>
      </Helmet>

      <div className="min-h-screen bg-slate-50">
        <Header />

        <div className="container mx-auto px-4 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-slate-800 mb-6">חיפוש דירות</h1>

            <div className="bg-white rounded-xl shadow-sm p-4 border border-slate-200">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1 relative">
                  <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
                  <Input
                    placeholder="חיפוש חופשי..."
                    value={localSearchTerm}
                    onChange={(e) => setLocalSearchTerm(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSearch();
                    }}
                    className="pr-10"
                  />
                </div>
                <div className="flex gap-2">
                  <Button 
                    onClick={handleSearch} 
                    className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm flex-1 sm:flex-none"
                  >
                    <Search className="ml-2 h-4 w-4" />
                    חיפוש
                  </Button>
                  <Button
                    onClick={() => setShowFilters(!showFilters)}
                    variant="outline"
                    className="flex-1 sm:flex-none"
                  >
                    <SlidersHorizontal className="ml-2 h-4 w-4" />
                    סינון
                  </Button>
                </div>
              </div>

              {showFilters && (
                <FilterPanel
                  filters={filters}
                  setFilters={setFilters}
                  onReset={handleResetFilters}
                  NeighborhoodSelectComponent={NeighborhoodSelectSearch}
                />
              )}
            </div>
          </div>

          <div className="mb-4 text-slate-600">
            נמצאו <span className="font-bold">{totalItems}</span> דירות
          </div>

          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="h-10 w-10 animate-spin text-teal-600" />
            </div>
          ) : apartments.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-xl border border-dashed">
              <Search className="h-12 w-12 mx-auto text-slate-300 mb-3" />
              <h3 className="text-lg font-medium text-slate-900">לא נמצאו דירות</h3>
              <p className="text-slate-500">נסה לשנות את הסינון וללחוץ על כפתור החיפוש</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {apartments.map((apartment, index) => (
                  <ApartmentCard key={apartment.id} apartment={apartment} index={index} />
                ))}
              </div>

              <PaginationControls 
                currentPage={currentPage}
                totalPages={totalPages}
                onPreviousClick={() => setCurrentPage(p => p - 1)}
                onNextClick={() => setCurrentPage(p => p + 1)}
                isLoading={loading}
              />
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default TenantDashboard;