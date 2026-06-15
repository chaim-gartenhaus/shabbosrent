# Cover Image Logic Analysis Report

This document analyzes the implementation of the cover image feature across the application, identifies inconsistencies, and recommends fixes.

## 1. Executive Summary

The application has a feature for a dedicated "cover image" (`cover_image_url` in the `apartments` table), which is intended to be the primary image for a listing. However, its implementation is inconsistent across different components.

- **The Problem**: The main apartment details page (`ApartmentDetails.jsx`) **completely ignores** the `cover_image_url` and instead displays the first image from the general `apartment_images` gallery in its main carousel. This leads to a disconnect where a user sets a specific cover image, but a different image is shown as the primary one on the details page.
- **Correct Implementations**: The compact apartment card (`HomePage.jsx`) and the list-style card (`ApartmentCard.jsx`) correctly prioritize `cover_image_url` for their thumbnails.
- **The Cause**: The logic in `ApartmentDetails.jsx` only processes the `apartment_images` array and does not merge or prioritize the `cover_image_url` when rendering its image carousel.

## 2. Component-by-Component Analysis

### `ApartmentDetails.jsx` (Main Apartment Page)

*   **Data Fetching**: The page fetches `apartment_images(image_url, display_order)` but does not fetch `cover_image_url`.