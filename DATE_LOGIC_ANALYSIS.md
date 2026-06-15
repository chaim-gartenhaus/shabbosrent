# Date Calculation Logic Analysis: Upcoming Shabbos Availability

## 1. Core Algorithm: `getUpcomingFriday()`
**Source:** `src/lib/hebcalUtils.js`

This function calculates the Gregorian date of the relevant "upcoming" Friday. This Friday serves as the unique identifier (Primary Key logic) for a specific Shabbos.

**Logic Flow:**
1.  **Input:** Defaults to `SIMULATED_TODAY` ('2026-01-25') or accepts a `Date` object.
2.  **Determine Day of Week:** Uses JavaScript `Date.getDay()` (0=Sunday, 5=Friday, 6=Saturday).
3.  **Calculate Offset:**
    *   Target is Friday (Index 5).
    *   `diff = 5 - currentDay`.
4.  **Branching Logic:**
    *   **If Today is Sunday-Friday (diff >= 0):** `daysToAdd = diff`. (e.g., Sunday + 5 days = Friday).
    *   **If Today is Saturday (diff < 0):** `daysToAdd = 6`. (e.g., Saturday + 6 days = Next Friday).
5.  **Output:** Returns a Gregorian Date object adjusted by `daysToAdd`, formatted to ISO string `YYYY-MM-DD`.

**Code Reference:**