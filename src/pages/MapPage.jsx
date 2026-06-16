import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { Map as MapIcon, Loader2, ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/customSupabaseClient';
import Header from '@/components/Header';
import MapMarkerPopup from '@/components/MapMarkerPopup';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';

const MapPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const markersRef = useRef([]);
  
  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mapError, setMapError] = useState(false);
  const [selectedApartment, setSelectedApartment] = useState(null);

  const cityName = searchParams.get('city') || '';
  const neighborhoodId = searchParams.get('neighborhood_id') || '';

  // Fetch apartments
  useEffect(() => {
    const fetchApartments = async () => {
      setLoading(true);
      try {
        let query = supabase.from('apartments').select(`
          id, title, price, location, area, latitude, longitude,
          city_id, neighborhood_id,
          cities!inner(name_he),
          neighborhoods(name_he),
          apartment_images(image_url, display_order)
        `).eq('is_active', true).eq('admin_approved', true);

        if (cityName) {
          query = query.eq('cities.name_he', cityName);
        }
        if (neighborhoodId) {
          query = query.eq('neighborhood_id', neighborhoodId);
        }

        const { data, error } = await query;

        if (error) throw error;

        // Filter out apartments without coordinates
        const withCoords = (data || []).filter(apt => apt.latitude && apt.longitude);
        setApartments(withCoords);
      } catch (err) {
        console.error("Error fetching apartments for map:", err);
        toast({ variant: "destructive", title: "שגיאה", description: "לא הצלחנו לטעון את הדירות למפה." });
      } finally {
        setLoading(false);
      }
    };

    fetchApartments();
  }, [cityName, neighborhoodId, toast]);

  // Load Google Maps Script
  useEffect(() => {
    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    
    if (!apiKey) {
      console.error("Google Maps API key is missing");
      setMapError(true);
      return;
    }

    const loadScript = () => {
      if (window.google && window.google.maps) {
        initMap();
        return;
      }
      
      const existingScript = document.getElementById('google-maps-script');
      if (existingScript) {
        // If script is already loading, wait for it
        existingScript.addEventListener('load', initMap);
        return;
      }

      const script = document.createElement('script');
      script.id = 'google-maps-script';
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&language=he&region=IL`;
      script.async = true;
      script.defer = true;
      script.onload = initMap;
      script.onerror = () => setMapError(true);
      document.head.appendChild(script);
    };

    const initMap = () => {
      if (!mapRef.current || !window.google) return;
      
      if (!mapInstance.current) {
        mapInstance.current = new window.google.maps.Map(mapRef.current, {
          center: { lat: 31.7683, lng: 35.2137 }, // Default to Jerusalem
          zoom: 8,
          disableDefaultUI: false,
          zoomControl: true,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
          clickableIcons: false, // Disable POI clicks
        });

        // Close popup when clicking on the map
        mapInstance.current.addListener('click', () => {
          setSelectedApartment(null);
        });
      }
      
      renderMarkers();
    };

    if (!loading) {
       loadScript();
    }
    
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]); // Only re-run when loading state changes

  // Render Markers
  const renderMarkers = () => {
    if (!mapInstance.current || !window.google) return;

    // Clear existing
    markersRef.current.forEach(m => m.setMap(null));
    markersRef.current = [];

    if (apartments.length === 0) return;

    const bounds = new window.google.maps.LatLngBounds();
    let validMarkersCount = 0;

    apartments.forEach(apt => {
      if (apt.latitude && apt.longitude) {
        const pos = { lat: apt.latitude, lng: apt.longitude };
        
        const marker = new window.google.maps.Marker({
          position: pos,
          map: mapInstance.current,
          title: apt.title,
          // Custom SVG marker for better look
          icon: {
            path: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z',
            fillColor: '#059669', // emerald-600
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 2,
            scale: 1.8,
            anchor: new window.google.maps.Point(12, 24)
          },
          animation: window.google.maps.Animation.DROP
        });

        marker.addListener('click', () => {
          setSelectedApartment(apt);
          mapInstance.current.panTo(pos);
          // Slightly offset center to make room for popup on mobile
          if (window.innerWidth < 768) {
             mapInstance.current.panBy(0, 100);
          }
        });

        markersRef.current.push(marker);
        bounds.extend(pos);
        validMarkersCount++;
      }
    });

    if (validMarkersCount > 0) {
      if (validMarkersCount === 1) {
        mapInstance.current.setCenter(bounds.getCenter());
        mapInstance.current.setZoom(14);
      } else {
        mapInstance.current.fitBounds(bounds);
        // Prevent too much zoom
        const listener = window.google.maps.event.addListener(mapInstance.current, "idle", () => {
            if (mapInstance.current.getZoom() > 16) mapInstance.current.setZoom(16);
            window.google.maps.event.removeListener(listener);
        });
      }
    }
  };

  // Update markers if apartments change after init
  useEffect(() => {
    if (mapInstance.current && !loading) {
       renderMarkers();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apartments]);


  return (
    <>
      <Helmet>
        <title>מפת דירות | שאבעס רנט</title>
      </Helmet>
      
      <div className="flex flex-col h-screen bg-slate-50 overflow-hidden">
        <Header />
        
        <div className="bg-white px-4 py-2 border-b border-slate-200 flex items-center justify-between z-10 shadow-sm relative">
           <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="text-slate-600">
             <ArrowRight className="w-4 h-4 ml-2" />
             חזרה לתוצאות
           </Button>
           
           <div className="flex flex-col text-center">
             <span className="font-bold text-slate-800 text-sm md:text-base">תצוגת מפה</span>
             {(cityName || neighborhoodId) && (
               <span className="text-xs text-slate-500">
                 {cityName} {cityName && neighborhoodId ? '-' : ''} {apartments[0]?.neighborhoods?.name_he || ''}
               </span>
             )}
           </div>
           
           <div className="w-[100px]"></div> {/* Spacer for balance */}
        </div>

        <div className="flex-1 relative w-full h-full">
          {loading && (
            <div className="absolute inset-0 bg-slate-50 flex flex-col items-center justify-center z-20">
              <Loader2 className="w-10 h-10 animate-spin text-emerald-600 mb-4" />
              <p className="text-slate-500 font-medium">טוען דירות למפה...</p>
            </div>
          )}

          {mapError && (
            <div className="absolute inset-0 bg-slate-50 flex flex-col items-center justify-center z-20 p-6 text-center">
              <MapIcon className="w-12 h-12 text-slate-300 mb-4" />
              <h3 className="text-lg font-bold text-slate-700 mb-2">שגיאה בטעינת המפה</h3>
              <p className="text-slate-500 max-w-sm">לא ניתן לטעון את המפה כרגע. אנא נסה שוב מאוחר יותר או חזור לתצוגת הרשימה.</p>
              <Button onClick={() => navigate(-1)} className="mt-4 bg-emerald-600 hover:bg-emerald-700">חזרה לרשימה</Button>
            </div>
          )}

          <div ref={mapRef} className="w-full h-full bg-slate-200 outline-none" />

          {/* Marker Popup */}
          <MapMarkerPopup 
             apartment={selectedApartment} 
             onClose={() => setSelectedApartment(null)} 
          />
        </div>
      </div>
    </>
  );
};

export default MapPage;