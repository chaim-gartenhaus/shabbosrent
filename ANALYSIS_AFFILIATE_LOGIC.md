# Affiliate Statistics Logic Analysis

## 1. Counter Definition: "Users registered through your link"
The counter displayed as "נרשמים דרך הקישור שלך" (Users registered through your link) represents the **total number of registered users** who have been attributed to the current user as their referrer.

*   **Metric Type**: Simple Count.
*   **Condition**: It counts user profiles where the `referred_by` field equals the current user's ID.
*   **Exclusions**: It does **not** check for activity, apartment uploads, or payments. It strictly counts sign-ups.
*   **Variable in Code**: `stats.referred_count` inside `AffiliatePage.jsx`.

## 2. Database Query Analysis
The counter is calculated via a direct Supabase client query within the frontend application.

*   **Location**: `src/pages/AffiliatePage.jsx` (inside `loadProfileAndStats` function).
*   **Table Queried**: `profiles`
*   **Query Logic**: