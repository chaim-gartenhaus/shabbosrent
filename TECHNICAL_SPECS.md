# Technical Specifications: Upcoming Shabbos Availability Feature

## 1. Backend Action Trigger
**Context:** User interaction with the "Make Available/Unavailable for Upcoming Shabbos" button in `src/pages/ManageApartment.jsx`.

*   **Mechanism:** Direct Supabase Client (REST over HTTP) calls via `@supabase/supabase-js`.
*   **Trigger Event:** `onClick` event on the toggle button invoking `handleQuickAvailabilityToggle(shouldBeAvailable)`.
*   **Operations Sequence:**
    1.  **READ:** `SELECT id FROM apartment_availability` (To check existence).
    2.  **WRITE:** 
        *   If record exists: `UPDATE apartment_availability` (PATCH).
        *   If no record: `INSERT INTO apartment_availability` (POST).
    3.  **VERIFY:** `SELECT is_available FROM apartment_availability` (To confirm persistence).

## 2. Source of Truth for Availability
*   **Primary Table:** `public.apartment_availability`
*   **Definitive Columns:**
    *   `apartment_id` (UUID): Foreign key linking to `apartments` table.
    *   `start_date` (DATE): The Friday of the specific Shabbos (YYYY-MM-DD).
    *   `end_date` (DATE): The Friday of the specific Shabbos (YYYY-MM-DD). *Note: Logic treats single-day ranges as the Shabbos unit.*
    *   `is_available` (BOOLEAN): `true` = Available, `false` = Not Available.

*   **Legacy/Ignored Fields:**
    *   `apartments.is_available` (Boolean): This is a global flag and is **NOT** used for date-specific Shabbos availability.
    *   `upcoming_shabbos_availability` (Table): This table appears in schema but is **NOT** used by the current active feature logic.

## 3. Multi-Table Operations
The feature currently operates exclusively on the `apartment_availability` table for status updates.

*   **Write Operation:**
    *   **Table:** `apartment_availability`
    *   **Action:** Upsert-like logic (Check -> Insert/Update).
    *   **Triggers:** No database triggers are explicitly invoked by the frontend application code. Standard Supabase `updated_at` triggers may apply if configured in SQL.

## 4. Query/Filter Logic for Availability Check

**Date Determination (Upcoming Shabbos):**
*   **Logic:** Returns the date of the upcoming Friday.
    *   If Today = Friday: Returns Today.
    *   If Today = Saturday: Returns Next Friday (Today + 6 days).
    *   Else: Returns nearest future Friday.
*   **Format:** ISO 8601 Date String (`YYYY-MM-DD`).

**Supabase Query Logic:**
To determine if an apartment is available for the calculated `[TARGET_DATE]`: