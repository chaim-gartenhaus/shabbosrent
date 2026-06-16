# Project Codebase Analysis: Shabbos Rent

## 1. PROJECT OVERVIEW

**Total File Count:** ~85 files
**Directory Breakdown:**
- `src/pages/`: 18 files
- `src/components/`: ~35+ files (including UI components)
- `src/lib/`: 14 files
- `src/contexts/`: 2 files
- `src/hooks/`: 4 files
- `src/data/`: 1 file
- `src/utils/`: 1 file
- `public/`: 4 files
- Root config/entry files: 7 files

**High-Level Architecture Description:**
The project is a Single Page Application (SPA) built with React. It serves as a marketplace connecting landlords who want to rent out their apartments for Shabbos and holidays with prospective tenants. The frontend relies heavily on context for global state (Authentication and Search/Filters) and directly communicates with a backend-as-a-service (Supabase) for data persistence, authentication, and edge functions. The app uses a component-based architecture with separated concerns: pages handle layout and data fetching, components handle UI rendering, and hooks/utils abstract complex logic. The app is PWA-enabled with offline fallback support.

**Technology Stack Summary:**
- **Core:** React 18.2.0, Vite
- **Routing:** React Router v6
- **Styling:** Tailwind CSS 3.3.2, shadcn/ui components
- **Backend & Auth:** Supabase (Database, Auth, Storage, Edge Functions)
- **Icons & Animations:** Lucide React, Framer Motion
- **Maps:** Google Maps API (`@react-google-maps/api` or native script loading)
- **Payments:** Nedarim Plus (integrated via iframe and Supabase webhooks)
- **Deployment:** Progressive Web App (PWA) configured

---

## 2. DETAILED FILE ANALYSIS

### `src/pages/`
- **File:** `src/pages/HomePage.jsx`
  - **Purpose:** Main entry point for users searching for apartments.
  - **Functionality:** Displays search filters, a grid of apartment cards, and handles pagination.
  - **Key Functions/Components:** `HomePage`, `FilterBar`, `CompactApartmentCard`.
  - **Dependencies:** `react`, `framer-motion`, `lucide-react`, `customSupabaseClient`, Contexts.
  - **Connections:** Used by `App.jsx` as the root route. Imports `ApartmentCard`, `PaginationControls`, `CitySearch`.
  - **Data Flow:** Reads search state from `SearchFilterContext`, queries `apartments_with_cover` from Supabase, passes data to cards.

- **File:** `src/pages/ApartmentDetails.jsx`
  - **Purpose:** Displays full details of a single apartment.
  - **Functionality:** Shows image carousel, amenities, pricing, availability calendar, and landlord contact info.
  - **Key Functions/Components:** `ApartmentDetails`.
  - **Dependencies:** `embla-carousel-autoplay`, `react-helmet`, `customSupabaseClient`.
  - **Connections:** Routed via `/apartment/:id`.
  - **Data Flow:** Fetches apartment by ID from Supabase. Checks `availabilityUtils` for Shabbos status.

- **File:** `src/pages/ManageApartment.jsx`
  - **Purpose:** Dashboard for landlords to add or edit apartment listings.
  - **Functionality:** Form handling for apartment details, image uploads, AI description enhancement, and deletion.
  - **Key Functions/Components:** `ManageApartment`.
  - **Dependencies:** `framer-motion`, `customSupabaseClient`, `SupabaseAuthContext`.
  - **Connections:** Routed via `/manage` or `/manage-apartment`. Imports `CoverImageUpload`, `ImageUpload`.
  - **Data Flow:** Reads user ID from auth context. Upserts data to `apartments` and `apartment_images` tables.

- **File:** `src/pages/ManageAvailability.jsx`
  - **Purpose:** Allows landlords to mark their apartment as available/unavailable for upcoming Shabbosim.
  - **Functionality:** Grid of upcoming Parshiyot, toggle functionality for dates, Pesach bulk toggle.
  - **Key Functions/Components:** `ManageAvailability`.
  - **Dependencies:** `hebcalUtils`, `customSupabaseClient`.
  - **Connections:** Routed via `/manage-availability/:apartmentId`.
  - **Data Flow:** Syncs with `apartment_availability` table.

- **File:** `src/pages/Pay.jsx`
  - **Purpose:** Handles the payment process for landlords paying the platform fee.
  - **Functionality:** Embeds the Nedarim Plus iframe, polls payment status, and uses edge functions to verify.
  - **Key Functions/Components:** `Pay`.
  - **Dependencies:** `react-router-dom`, `customSupabaseClient`.
  - **Connections:** Routed via `/pay-rental/:apartmentId`. Imports `PaymentSpinner`, `PaymentSuccess`.
  - **Data Flow:** Calculates unpaid rentals from `rental_reports`. Posts messages to iframe. Polls Supabase for status change.

- **File:** `src/pages/AffiliatePage.jsx`
  - **Purpose:** Dashboard for the referral program.
  - **Functionality:** Generate referral codes, view referred users, pending rewards, and request payouts.
  - **Key Functions/Components:** `AffiliatePage`.
  - **Dependencies:** `useAffiliateCode`, `customSupabaseClient`.
  - **Connections:** Routed via `/affiliate`. Imports `ConfirmWithdrawalModal`, `BankDetailsModal`.
  - **Data Flow:** Fetches stats from `profiles` and `affiliate_rewards`. Triggers payout edge function.

- **File:** `src/pages/MapPage.jsx`
  - **Purpose:** Visual map representation of available apartments.
  - **Functionality:** Loads Google Maps script, plots markers, shows popups on click.
  - **Key Functions/Components:** `MapPage`.
  - **Dependencies:** Google Maps API, `customSupabaseClient`.
  - **Connections:** Routed via `/map`. Imports `MapMarkerPopup`.
  - **Data Flow:** Queries `apartments` with coordinates. Selected marker state drives popup UI.

- **File:** `src/pages/LoginPage.jsx`
  - **Purpose:** User authentication interface.
  - **Functionality:** Email/Password login form.
  - **Key Functions/Components:** `LoginPage`.
  - **Dependencies:** `SupabaseAuthContext`.
  - **Connections:** Routed via `/login`.
  - **Data Flow:** Triggers `login()` from AuthContext.

- **File:** `src/pages/ContactPage.jsx`
  - **Purpose:** Support request form.
  - **Functionality:** Captures user queries and sends them via edge function.
  - **Key Functions/Components:** `ContactPage`.
  - **Dependencies:** `customSupabaseClient`, `lucide-react`.
  - **Connections:** Routed via `/contact`.
  - **Data Flow:** Inserts into `contact_messages` table and invokes `send-contact-email` edge function.

- **File:** `src/pages/ResetPasswordPage.jsx`
  - **Purpose:** Handle password recovery flow.
  - **Functionality:** Exchanges URL code for session, validates new password, updates user.
  - **Key Functions/Components:** `ResetPasswordPage`.
  - **Dependencies:** `customSupabaseClient`.
  - **Connections:** Routed via `/reset-password`.
  - **Data Flow:** Uses `supabase.auth.exchangeCodeForSession` and `updateUser`.

- **Other Pages (`TenantDashboard.jsx`, `HowItWorks.jsx`, `LandingPage.jsx`, `AuthCallback.jsx`, `AuthDebug.jsx`, `PrivacyPolicyPage.jsx`, `Terms.jsx`):**
  - **Purpose:** Informational pages, specialized dashboards, and authentication lifecycle handlers.
  - **Data Flow:** Mostly static content or simple context consumption. `AuthDebug` tests connections.

### `src/components/`
- **File:** `src/components/Header.jsx`
  - **Purpose:** Main navigation bar.
  - **Functionality:** Responsive menu, login/logout buttons, user avatar, quick actions.
  - **Connections:** Imported by almost every page.

- **File:** `src/components/ApartmentCard.jsx`
  - **Purpose:** UI component representing a single apartment in lists.
  - **Functionality:** Displays image, title, price, icons. Opens availability modal.
  - **Data Flow:** Receives `apartment` prop. Uses `availabilityUtils` to check Shabbos status.

- **File:** `src/components/AuthModal.jsx`
  - **Purpose:** Popup modal for login/signup/reset.
  - **Connections:** Used by Header, LandingPage, HomePage.
  - **Data Flow:** Interacts directly with `SupabaseAuthContext`.

- **File:** `src/components/ApartmentForm.jsx`
  - **Purpose:** Modular form for apartment details.
  - **Functionality:** Validates inputs, handles image arrays, submits to DB.
  - **Connections:** Used inside `ManageApartment.jsx`.

- **File:** `src/components/ImageGallery.jsx` & `CoverImageUpload.jsx`
  - **Purpose:** Handling image display and Supabase Storage uploads.
  - **Data Flow:** Uploads to `apartment-images` bucket and returns public URLs.

- **File:** `src/components/NeighborhoodSelect.jsx` & `CitySearch.jsx`
  - **Purpose:** Location auto-complete and selection.
  - **Data Flow:** Queries `cities` and `neighborhoods` tables based on input.

- **UI Components (`src/components/ui/*`)**
  - **Purpose:** Radix UI / shadcn base components (Button, Input, Dialog, etc.).
  - **Dependencies:** `@radix-ui/react-*`, `tailwind-merge`.

### `src/lib/`
- **File:** `src/lib/customSupabaseClient.js`
  - **Purpose:** Initializes and exports the Supabase client.
  - **Dependencies:** `@supabase/supabase-js`.
  - **Connections:** Imported across the entire app for DB/Auth/Functions calls.

- **File:** `src/lib/availabilityUtils.js` & `hebcalUtils.js`
  - **Purpose:** Date math and database queries to determine the current/upcoming Shabbos Parsha and verify if an apartment is available.
  - **Data Flow:** Queries `parshiyos` table and `apartment_availability`.

- **File:** `src/lib/getApartmentImages.js`
  - **Purpose:** Centralizes logic to determine the cover image vs gallery images from an apartment record.

- **File:** `src/lib/phoneNumberUtils.js`
  - **Purpose:** Formats and validates Israeli phone numbers to E.164 format.

### `src/contexts/`
- **File:** `src/contexts/SupabaseAuthContext.jsx`
  - **Purpose:** Global state for user session.
  - **Functionality:** Handles `onAuthStateChange`, exposes `login`, `signup`, `logout`.
  - **Connections:** Wraps `<AppRoutes />` in `App.jsx`.

- **File:** `src/contexts/SearchFilterContext.jsx`
  - **Purpose:** Global state for search parameters.
  - **Functionality:** Persists filters (city, rooms, dates) to `localStorage`.

### `src/hooks/`
- **File:** `src/hooks/useCachedQuery.js`
  - **Purpose:** Simple in-memory caching for repeated DB queries.
- **File:** `src/hooks/useAvailabilityCleanup.js`
  - **Purpose:** Invokes edge function to clear old availability dates automatically.

### Root & Config Files
- **File:** `App.jsx`
  - **Purpose:** Root component. Configures React Router, Error Boundary, Context Providers.
- **File:** `vite.config.js`
  - **Purpose:** Vite bundler configuration, handles port settings, aliases (`@/`), and custom error overlays.
- **File:** `tailwind.config.js`
  - **Purpose:** Defines custom color variables (`--primary`, `--emerald`, etc.) and shadcn animations.

---

## 3. DATA FLOW DIAGRAM

**1. Authentication Flow:**
`User Input (AuthModal/LoginPage)` -> `SupabaseAuthContext.login/signup` -> `supabase.auth` API -> Returns JWT Session -> `AuthContext` updates state -> `ProtectedRoute` allows access to `/manage`.

**2. Apartment Data Flow (Read):**
`HomePage` mounts -> Reads `SearchFilterContext` -> Calls `fetchApartments` -> `supabase.from('apartments_with_cover')` -> Response mapped through `getApartmentImages` -> Rendered via `CompactApartmentCard`.

**3. Apartment Data Flow (Write):**
`ManageApartment` Form -> Validates Data -> Uploads images via `CoverImageUpload` to Supabase Storage -> Inserts/Updates `apartments` table -> Updates `apartment_images` table -> Triggers `geocode_apartment_trigger` (Backend Postgres).

**4. Availability & Payment Flow:**
Landlord toggles date in `ManageAvailability` -> Upserts `apartment_availability`.
Landlord clicks "Report Rental" -> Inserts `rental_reports` (paid: false) -> Landlord goes to `Pay.jsx` -> Sends `postMessage` to Nedarim iframe -> Nedarim processes card -> Webhook hits Supabase Edge Function -> Updates `rental_reports` to paid: true. `Pay.jsx` polls DB and redirects on success.

---

## 4. DEPENDENCY GRAPH

- **App.jsx**
  - depends on: `SupabaseAuthContext`, `SearchFilterContext`, `react-router-dom`
  - renders: `HomePage`, `LoginPage`, `ManageApartment`, `ApartmentDetails`, etc.
  
- **Pages (e.g., HomePage, ManageApartment)**
  - depend on: `Header`, UI Components (`Button`, `Input`, etc.)
  - depend on Contexts: `useAuth()`, `useSearchFilter()`
  - depend on Libs: `customSupabaseClient`, `hebcalUtils`, `availabilityUtils`
  
- **Contexts**
  - `SupabaseAuthContext` depends on `customSupabaseClient`.
  - `SearchFilterContext` depends on `localStorage` (browser API).

- **External Libraries Usage:**
  - `lucide-react`: Used across all UI for iconography.
  - `framer-motion`: Used in Pages and Modals for page transitions and micro-interactions.
  - `@supabase/supabase-js`: Core communication layer in `/lib/customSupabaseClient.js`.
  - `react-helmet`: Used in every Page for SEO (titles, meta descriptions).
  - `embla-carousel-react`: Used exclusively in `ApartmentDetails.jsx` for image swiping.

---

## 5. KEY FEATURES BREAKDOWN

1.  **Authentication System:** Email/Password based authentication handled entirely by Supabase. Supports magic links and password resets. Enforces protection via `<ProtectedRoute>`.
2.  **Apartment Listings & Search:** Users can filter by city, neighborhood, rooms, beds, price, and specific dates (including Pesach). Search state is globally persisted to avoid losing filters during navigation.
3.  **Landlord Dashboard:** Secure area where landlords can create listings, upload images via drag-and-drop, enhance descriptions using an AI edge function, and set contact preferences.
4.  **Availability Management:** A visual grid system mapping dates to Hebrew Parshiyot. Landlords toggle specific weekends or bulk-toggle holidays like Pesach.
5.  **Payment Integration:** Uses Nedarim Plus iframe. Landlords pay a fixed fee upon successfully renting. Post-payment verification relies on Supabase webhooks updating the transaction status.
6.  **Affiliate System:** Users generate unique referral codes. When new landlords register using the code and complete a paid rental, the referrer earns a commission trackable in the Affiliate Dashboard.
7.  **Map View:** Google Maps integration to visualize apartment locations geographically, showing price markers and interactive popups.
8.  **PWA Capabilities:** Configured with a `manifest.json` and a service worker to cache assets and provide offline fallback (`offline.html`). Includes an `InstallPrompt` component.

---

## 6. DATABASE SCHEMA SUMMARY

**Main Tables:**
- `apartments`: Stores core listing data (title, location, rooms, price, landlord_id, coordinates).
  - *Foreign Keys:* `landlord_id` -> `auth.users`, `city_id` -> `cities`, `neighborhood_id` -> `neighborhoods`.
- `apartment_images`: Stores gallery image URLs.
  - *Foreign Keys:* `apartment_id` -> `apartments`.
- `apartment_availability`: Maps specific date ranges to availability boolean.
- `rental_reports`: Tracks successful rentals and payment status.
- `profiles`: Extended user data and affiliate code storage.
- `affiliate_rewards`: Tracks referral bonuses earned by users.
- `cities` & `neighborhoods`: Look-up tables for location hierarchy.
- `parshiyos`: Look-up table for Hebrew calendar events mapped to Gregorian dates.

**Key Policies (RLS):**
- **Apartments:** Anyone can read approved/active listings. Only `landlord_id` or `admin` can update/delete.
- **Rental Reports:** Landlords can only insert/read their own reports.
- **Images/Availability:** Managed exclusively by the owning landlord.

**Important Triggers:**
- `geocode_apartment_trigger`: Calls an edge function to fetch lat/lng when an apartment is inserted or its location changes.
- `on_apartment_created_send_email`: Triggers a welcome/confirmation email upon listing creation.
- `trigger_affiliate_reward_on_report`: Automatically calculates and inserts a pending reward into `affiliate_rewards` when a referred landlord reports a rental.
- `update_affiliate_status_on_payment`: Marks pending rewards as 'complete' once the rental report is paid.