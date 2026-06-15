# Apartment Image Display Logic

This document details the centralized priority logic implemented for rendering apartment images consistently across the entire platform.

## The Problem
Previously, different components used varying logic or raw fallback images to display an apartment's thumbnail or cover image. This led to discrepancies between pages (like `HomePage`, `TenantDashboard`, `ApartmentDetails`).

## The Solution
A centralized helper function, `getApartmentImages(apartment)`, now dictates exactly how images are resolved from the database payload.

**Helper Path:** `src/lib/getApartmentImages.js`

### Priority Rules (Strict Evaluation Order)

1. **Explicit Cover Image:**
   If the database provides `final_cover_image` or `cover_image_url` containing a valid string, this explicit choice is marked as the `coverImage`. 
   All remaining valid images from `apartment_images` are marked as `galleryImages`.

2. **First Image Fallback:**
   If no explicit cover image is designated, but the `apartment_images` array contains valid items, the very first image (after sorting by `display_order`) is used as the `coverImage`.
   The rest of the images become the `galleryImages`.

3. **System Fallback Image:**
   If an apartment has zero valid images attached to it, the system injects a default placeholder as the `coverImage` and returns an empty `galleryImages` array.

### Function Output Structure