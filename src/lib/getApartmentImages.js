export const FALLBACK_IMAGE_URL = 'https://pehpnqfqtrpvknnxtgpm.supabase.co/storage/v1/object/public/apartment-images/default-apartment.jpg';

export const getApartmentImages = (apartment) => {
  let coverImage = FALLBACK_IMAGE_URL;
  let galleryImages = [];

  if (!apartment || typeof apartment !== 'object') {
    return { coverImage, galleryImages };
  }

  // 1. Normalize raw images array
  let rawImages = [];
  if (Array.isArray(apartment.images)) {
    rawImages = apartment.images;
  } else if (Array.isArray(apartment.apartment_images)) {
    rawImages = [...apartment.apartment_images].sort((a, b) => {
      const orderA = typeof a.display_order === 'number' ? a.display_order : 999;
      const orderB = typeof b.display_order === 'number' ? b.display_order : 999;
      return orderA - orderB;
    });
  }

  // 2. Filter valid images from the array
  const validImages = rawImages.filter(img => 
    img && typeof img.image_url === 'string' && img.image_url.trim().length > 0
  );

  // 3. Determine if an explicit cover image exists
  let explicitCover = null;
  if (typeof apartment.final_cover_image === 'string' && apartment.final_cover_image.trim().length > 0) {
    explicitCover = apartment.final_cover_image.trim();
  } else if (typeof apartment.cover_image_url === 'string' && apartment.cover_image_url.trim().length > 0) {
    explicitCover = apartment.cover_image_url.trim();
  }

  // 4. Apply strict priority logic
  if (explicitCover) {
    // Priority 1: Explicit cover image exists
    coverImage = explicitCover;
    galleryImages = validImages; // Keep all other images as gallery
  } else if (validImages.length > 0) {
    // Priority 2: No explicit cover, but has gallery images
    coverImage = validImages[0].image_url;
    galleryImages = validImages.slice(1); // Remaining images for gallery
  }
  // Priority 3: Fallback (already set as default)

  return { coverImage, galleryImages };
};