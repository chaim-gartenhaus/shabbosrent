import React from 'react';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const PaginationControls = ({ 
  currentPage, 
  totalPages, 
  onPreviousClick, 
  onNextClick,
  isLoading = false,
  className 
}) => {
  // If we have 1 or fewer pages, we don't need pagination
  if (!totalPages || totalPages <= 1) return null;

  return (
    <div className={cn("flex flex-col sm:flex-row items-center justify-center gap-4 py-8 mt-8 border-t border-slate-100 w-full", className)} dir="ltr">
      <div className="flex items-center gap-3 bg-white p-2 rounded-xl shadow-sm border border-slate-100">
        <Button
          variant="ghost"
          size="sm"
          onClick={onPreviousClick}
          disabled={currentPage <= 1 || isLoading}
          className="flex items-center gap-1 min-w-[100px] hover:bg-slate-50 transition-colors"
          aria-label="Previous Page"
        >
          <ChevronLeft className="h-4 w-4" />
          <span className="font-medium">הקודם</span>
        </Button>

        <div className="flex items-center justify-center min-w-[9rem] px-2 h-8 border-x border-slate-100">
          <span className="text-sm text-slate-600">
            עמוד <span className="font-bold text-slate-900">{currentPage}</span> מתוך <span className="font-medium text-slate-900">{totalPages}</span>
          </span>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={onNextClick}
          disabled={currentPage >= totalPages || isLoading}
          className="flex items-center gap-1 min-w-[100px] hover:bg-slate-50 transition-colors"
          aria-label="Next Page"
        >
          <span className="font-medium">הבא</span>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
      
      {isLoading && (
        <span className="text-xs text-teal-600 font-medium animate-pulse bg-teal-50 px-3 py-1 rounded-full">
          Loading...
        </span>
      )}
    </div>
  );
};

export default PaginationControls;