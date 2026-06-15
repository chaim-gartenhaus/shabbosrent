import { supabase } from '@/lib/customSupabaseClient';

/**
 * Fetches the ID of a city by its name.
 * Robust against duplicates (takes the first one) and whitespace.
 */
export const fetchCityIdByName = async (cityName) => {
  if (!cityName) return null;
  const trimmedName = cityName.trim();
  
  const { data, error } = await supabase
    .from('cities')
    .select('id')
    .eq('name_he', trimmedName)
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error('Error fetching city ID:', error);
    return null;
  }
  return data?.id;
};

/**
 * Fetches neighborhoods directly by city name using a join.
 * This is safer than fetching by ID if there are potential duplicate cities,
 * and faster (1 round trip).
 */
export const fetchNeighborhoodsByCityName = async (cityName) => {
  if (!cityName) return [];
  const trimmedName = cityName.trim();
  
  // Use inner join to filter by city name directly
  // This finds neighborhoods for ANY city record with this name
  const { data, error } = await supabase
    .from('neighborhoods')
    .select('*, cities!inner(name_he)')
    .eq('cities.name_he', trimmedName)
    .order('name_he');

  if (error) {
    console.error('Error fetching neighborhoods by name:', error);
    return [];
  }
  return data;
};

/**
 * Legacy fetch by ID - kept for specific ID-based lookups
 */
export const fetchNeighborhoodsByCityId = async (cityId) => {
  if (!cityId) return [];
  
  const { data, error } = await supabase
    .from('neighborhoods')
    .select('*')
    .eq('city_id', cityId)
    .order('name_he');

  if (error) {
    console.error('Error fetching neighborhoods:', error);
    return [];
  }
  return data;
};

/**
 * Ensures a city exists. Returns existing ID or creates new one.
 */
export const ensureCityExists = async (cityName) => {
  const trimmedName = cityName.trim();
  // 1. Try to find first
  let cityId = await fetchCityIdByName(trimmedName);
  
  if (cityId) return cityId;

  // 2. Create if not found
  const { data, error } = await supabase
    .from('cities')
    .insert([{ name_he: trimmedName }])
    .select('id')
    .single();

  if (error) {
    // Handle race condition or unique violation
    if (error.code === '23505' || error.message?.includes('unique')) { 
       return await fetchCityIdByName(trimmedName);
    }
    
    // Fallback: Check one more time in case it was created just now
    const existing = await fetchCityIdByName(trimmedName);
    if (existing) return existing;
    
    throw error;
  }

  return data.id;
};

export const createNeighborhood = async (cityId, neighborhoodName) => {
  const trimmedName = neighborhoodName.trim();
  const { data, error } = await supabase
    .from('neighborhoods')
    .insert([{ city_id: cityId, name_he: trimmedName }])
    .select('id')
    .single();

  if (error) throw error;
  return data.id;
};