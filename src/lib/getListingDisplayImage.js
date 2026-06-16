import { getApartmentImages } from './getApartmentImages';

export const getListingDisplayImage = (apartment) => {
  // Wrap the new centralized helper to maintain backward compatibility
  // for components that only expect a single string URL
  const { coverImage } = getApartmentImages(apartment);
  return coverImage;
};