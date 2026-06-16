import React, { createContext, useContext, useState, useEffect } from 'react';

const SearchFilterContext = createContext();

const STORAGE_KEY = 'search_filter_state_v1';

const DEFAULT_FILTERS = {
  city_name: '',
  neighborhood_id: '',
  minRooms: '',
  minBeds: '',
  maxFloor: '',
  selectedDate: '',
  // Tenant Dashboard specific filters
  area: '', 
  maxRooms: '',
  minPrice: '',
  maxPrice: '',
  startDate: '',
  endDate: '',
  familyFriendly: false
};

const DEFAULT_STATE = {
  searchQuery: '',
  filters: DEFAULT_FILTERS,
  currentPage: 1,
  pesachFilterActive: false,
};

export const SearchFilterProvider = ({ children }) => {
  // Initialize state from localStorage or default
  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_STATE;
    } catch (e) {
      console.error("Failed to parse search state", e);
      return DEFAULT_STATE;
    }
  });

  // Update localStorage whenever state changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error("Failed to save search state", e);
    }
  }, [state]);

  const setSearchQuery = (query) => {
    setState(prev => ({ ...prev, searchQuery: query, currentPage: 1 })); // Reset page on search change
  };

  const setFilters = (newFilters) => {
    setState(prev => {
      // Handle both functional updates and direct object updates
      const updatedFilters = typeof newFilters === 'function' 
        ? newFilters(prev.filters) 
        : { ...prev.filters, ...newFilters };
        
      return { 
        ...prev, 
        filters: updatedFilters, 
        currentPage: 1 // Reset page on filter change
      };
    });
  };

  const setCurrentPage = (page) => {
    setState(prev => ({ ...prev, currentPage: page }));
  };

  const setPesachFilterActive = (isActive) => {
    setState(prev => ({ ...prev, pesachFilterActive: isActive, currentPage: 1 }));
  };

  const resetAll = () => {
    setState(DEFAULT_STATE);
    localStorage.removeItem(STORAGE_KEY);
  };

  const value = {
    searchQuery: state.searchQuery,
    filters: state.filters,
    currentPage: state.currentPage,
    pesachFilterActive: state.pesachFilterActive,
    setSearchQuery,
    setFilters,
    setCurrentPage,
    setPesachFilterActive,
    resetAll
  };

  return (
    <SearchFilterContext.Provider value={value}>
      {children}
    </SearchFilterContext.Provider>
  );
};

export const useSearchFilter = () => {
  const context = useContext(SearchFilterContext);
  if (!context) {
    throw new Error('useSearchFilter must be used within a SearchFilterProvider');
  }
  return context;
};