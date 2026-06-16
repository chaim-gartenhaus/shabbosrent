import React, { useState, memo } from 'react';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

const ImageGallery = memo(({ images = [] }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  if (!images || images.length === 0) {
    return (
      <div className="w-full aspect-video bg-slate-100 rounded-2xl flex items-center justify-center border border-slate-200 overflow-hidden">
         <img src="/default-apartment.jpg" alt="אין תמונות זמינות" className="w-full h-full object-cover opacity-50" />
      </div>
    );
  }

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % images.length);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const goToSlide = (index) => {
    setCurrentIndex(index);
  };

  return (
    <div className="space-y-4">
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-slate-100 group">
        <img
          src={images[currentIndex].image_url}
          alt={`תמונה ${currentIndex + 1}`}
          className="w-full h-full object-cover transition-transform duration-500"
          loading="lazy"
        />
        
        {images.length > 1 && (
          <>
            <Button
              variant="secondary"
              size="icon"
              className="absolute left-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity rounded-full h-10 w-10 bg-white/80 hover:bg-white backdrop-blur-sm shadow-md"
              onClick={handlePrev}
            >
              <ChevronLeft className="h-6 w-6 text-slate-800" />
            </Button>
            
            <Button
              variant="secondary"
              size="icon"
              className="absolute right-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity rounded-full h-10 w-10 bg-white/80 hover:bg-white backdrop-blur-sm shadow-md"
              onClick={handleNext}
            >
              <ChevronRight className="h-6 w-6 text-slate-800" />
            </Button>
          </>
        )}

        <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur-md text-white px-3 py-1 rounded-full text-xs font-medium">
          {currentIndex + 1} / {images.length}
        </div>
      </div>

      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide snap-x">
          {images.map((img, idx) => (
            <button
              key={idx}
              onClick={() => goToSlide(idx)}
              className={cn(
                "relative flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all snap-start",
                currentIndex === idx 
                  ? "border-blue-600 ring-2 ring-blue-100 ring-offset-1" 
                  : "border-transparent opacity-70 hover:opacity-100"
              )}
            >
              <img
                src={img.image_url}
                alt={`Thumbnail ${idx + 1}`}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
});

ImageGallery.displayName = 'ImageGallery';

export default ImageGallery;