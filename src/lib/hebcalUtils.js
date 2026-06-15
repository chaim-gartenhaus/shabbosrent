import { supabase } from '@/lib/customSupabaseClient';

// Comprehensive Parsha Database for 2026 (5786) - Kept only for fallback/display lists
const PARSHIOT_DATA = [
    { date: "2026-01-02", nameHe: "ויחי", nameEn: "Vayechi", start: "2026-01-02", end: "2026-01-03" },
    { date: "2026-01-09", nameHe: "שמות", nameEn: "Shemot", start: "2026-01-09", end: "2026-01-10" },
    { date: "2026-01-16", nameHe: "וארא", nameEn: "Vaera", start: "2026-01-16", end: "2026-01-17" },
    { date: "2026-01-23", nameHe: "בא", nameEn: "Bo", start: "2026-01-23", end: "2026-01-24" },
    { date: "2026-01-30", nameHe: "בשלח", nameEn: "Beshalach", start: "2026-01-30", end: "2026-01-31" },
    { date: "2026-02-06", nameHe: "יתרו", nameEn: "Yitro", start: "2026-02-06", end: "2026-02-07" },
    { date: "2026-02-13", nameHe: "משפטים (שקלים)", nameEn: "Mishpatim (Shekalim)", start: "2026-02-13", end: "2026-02-14" },
    { date: "2026-02-20", nameHe: "תרומה", nameEn: "Terumah", start: "2026-02-20", end: "2026-02-21" },
    { date: "2026-02-27", nameHe: "תצוה (זכור)", nameEn: "Tetzaveh (Zachor)", start: "2026-02-27", end: "2026-02-28" },
    { date: "2026-03-06", nameHe: "כי תשא (פרה)", nameEn: "Ki Tisa (Parah)", start: "2026-03-06", end: "2026-03-07" },
    { date: "2026-03-13", nameHe: "ויקהל-פקודי (החודש)", nameEn: "Vayakhel-Pekudei (HaChodesh)", start: "2026-03-13", end: "2026-03-14" },
    { date: "2026-03-20", nameHe: "ויקרא", nameEn: "Vayikra", start: "2026-03-20", end: "2026-03-21" },
    { date: "2026-03-27", nameHe: "צו (שבת הגדול)", nameEn: "Tzav (Shabbat HaGadol)", start: "2026-03-27", end: "2026-03-28" },
    { date: "2026-04-03", nameHe: "חול המועד פסח", nameEn: "Chol Hamoed Pesach", start: "2026-04-03", end: "2026-04-04" },
    { date: "2026-04-10", nameHe: "שמיני", nameEn: "Shemini", start: "2026-04-10", end: "2026-04-11" },
    { date: "2026-04-17", nameHe: "תזריע-מצורע", nameEn: "Tazria-Metzora", start: "2026-04-17", end: "2026-04-18" },
    { date: "2026-04-24", nameHe: "אחרי מות-קדושים", nameEn: "Achrei Mot-Kedoshim", start: "2026-04-24", end: "2026-04-25" },
    { date: "2026-05-01", nameHe: "אמור", nameEn: "Emor", start: "2026-05-01", end: "2026-05-02" },
    { date: "2026-05-08", nameHe: "בהר-בחוקותי", nameEn: "Behar-Bechukotai", start: "2026-05-08", end: "2026-05-09" },
    { date: "2026-05-15", "nameHe": "במדבר", nameEn: "Bamidbar", start: "2026-05-15", end: "2026-05-16" },
    { date: "2026-05-22", nameHe: "חג השבועות", nameEn: "Shavuot", start: "2026-05-22", end: "2026-05-23" },
    { date: "2026-05-29", nameHe: "בהעלותך", nameEn: "Beha'alotcha", start: "2026-05-29", end: "2026-05-30" },
    { date: "2026-06-05", nameHe: "שלח", nameEn: "Shlach", start: "2026-06-05", end: "2026-06-06" },
    { date: "2026-06-12", nameHe: "קרח", nameEn: "Korach", start: "2026-06-12", end: "2026-06-13" },
    { date: "2026-06-19", nameHe: "חקת", nameEn: "Chukat", start: "2026-06-19", end: "2026-06-20" },
    { date: "2026-06-26", nameHe: "בלק", nameEn: "Balak", start: "2026-06-26", end: "2026-06-27" },
    { date: "2026-07-03", nameHe: "פנחס", nameEn: "Pinchas", start: "2026-07-03", end: "2026-07-04" },
    { date: "2026-07-10", "nameHe": "מטות-מסעי", nameEn: "Matot-Masei", start: "2026-07-10", end: "2026-07-11" },
    { date: "2026-07-17", "nameHe": "דברים", nameEn: "Devarim", start: "2026-07-17", end: "2026-07-18" },
    { date: "2026-07-24", "nameHe": "ואתחנן (שבת נחמו)", nameEn: "Vaetchanan (Nachamu)", start: "2026-07-24", end: "2026-07-25" },
    { date: "2026-07-31", "nameHe": "עקב", nameEn: "Eikev", start: "2026-07-31", end: "2026-08-01" },
    { date: "2026-08-07", "nameHe": "ראה", nameEn: "Re'eh", start: "2026-08-07", end: "2026-08-08" },
    { date: "2026-08-14", "nameHe": "שופטים", nameEn: "Shoftim", start: "2026-08-14", end: "2026-08-15" },
    { date: "2026-08-21", "nameHe": "כי תצא", nameEn: "Ki Teitzei", start: "2026-08-21", end: "2026-08-22" },
    { date: "2026-08-28", "nameHe": "כי תבוא", nameEn: "Ki Tavo", start: "2026-08-28", end: "2026-08-29" },
    { date: "2026-09-04", "nameHe": "ניצבים-וילך", nameEn: "Nitzavim-Vayelech", start: "2026-09-04", end: "2026-09-05" },
    { date: "2026-09-11", "nameHe": "ראש השנה", nameEn: "Rosh Hashana", start: "2026-09-11", end: "2026-09-12" },
    { date: "2026-09-18", "nameHe": "האזינו (שבת שובה)", nameEn: "Ha'azinu (Shuva)", start: "2026-09-18", end: "2026-09-19" },
    { date: "2026-09-25", "nameHe": "חג הסוכות", nameEn: "Sukkot", start: "2026-09-25", end: "2026-09-26" },
    { date: "2026-10-02", "nameHe": "וזאת הברכה / שמחת תורה", nameEn: "V'Zot HaBerachah / Simchat Torah", start: "2026-10-02", end: "2026-10-03" },
    { date: "2026-10-09", "nameHe": "בראשית", nameEn: "Bereshit", start: "2026-10-09", end: "2026-10-10" },
    { date: "2026-10-16", "nameHe": "נח", nameEn: "Noach", start: "2026-10-16", end: "2026-10-17" },
    { date: "2026-10-23", "nameHe": "לך לך", nameEn: "Lech-Lecha", start: "2026-10-23", end: "2026-10-24" },
    { date: "2026-10-30", "nameHe": "וירא", nameEn: "Vayera", start: "2026-10-30", end: "2026-10-31" },
    { date: "2026-11-06", "nameHe": "חיי שרה", nameEn: "Chayei Sara", start: "2026-11-06", end: "2026-11-07" },
    { date: "2026-11-13", "nameHe": "תולדות", nameEn: "Toldot", start: "2026-11-13", end: "2026-11-14" },
    { date: "2026-11-20", "nameHe": "ויצא", nameEn: "Vayetze", start: "2026-11-20", end: "2026-11-21" },
    { date: "2026-11-27", "nameHe": "וישלח", nameEn: "Vayishlach", start: "2026-11-27", end: "2026-11-28" },
    { date: "2026-12-04", "nameHe": "וישב", nameEn: "Vayeshev", start: "2026-12-04", end: "2026-12-05" },
    { date: "2026-12-11", "nameHe": "מקץ (חנוכה)", nameEn: "Miketz (Chanukah)", start: "2026-12-11", end: "2026-12-12" },
    { date: "2026-12-18", "nameHe": "ויגש", nameEn: "Vayigash", start: "2026-12-18", end: "2026-12-19" },
    { date: "2026-12-25", "nameHe": "ויחי", nameEn: "Vayechi", start: "2026-12-25", end: "2026-12-26" }
];

// Fallback date - Updated to Jan 31, 2026 to ensure proper fallback behavior in line with system expectations
const SIMULATED_TODAY = '2026-01-31';
const START_FILTER_DATE = '2026-01-30';

const toISODate = (d) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

/**
 * Retrieves the next upcoming Shabbos directly from the DB.
 * Queries: SELECT * FROM parshiyos WHERE start_date >= TODAY ORDER BY start_date ASC LIMIT 1
 * This is the SINGLE SOURCE OF TRUTH for "upcoming Shabbos".
 * @returns {Promise<Object>} Parsha object or fallback data if error/not found
 */
export const getUpcomingShabbosFromDB = async () => {
    try {
        const now = new Date();
        const targetYear = 2026; 
        
        // Construct YYYY-MM-DD using local time day/month but forced year
        const todayStr = `${targetYear}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        
        console.log("[hebcalUtils] Fetching upcoming shabbos from DB. Calculated todayStr:", todayStr);

        // DEBUG: Test raw connection to verify data exists
        try {
            const { data: testData, error: testError } = await supabase.from('parshiyos').select('id, name_he, start_date').limit(3);
            if (testError) {
                 console.error("[hebcalUtils DEBUG] Raw parshiyos query failed:", testError.message, testError.details);
            } else {
                 console.log(`[hebcalUtils DEBUG] Raw parshiyos query success. Found ${testData?.length || 0} rows. First row:`, testData?.[0]);
            }
        } catch (e) {
            console.error("[hebcalUtils DEBUG] Exception during test query:", e.message);
        }

        // We use limit(1) instead of single() to avoid PGRST116 (No rows found) which throws an error
        const { data, error } = await supabase
            .from('parshiyos')
            .select('*')
            .gte('start_date', todayStr)
            .order('start_date', { ascending: true })
            .limit(1);

        if (error) {
            console.error("[hebcalUtils] Supabase query error fetching upcoming shabbos:", error.message, error.details, error.hint);
            return getUpcomingFriday(); 
        }
        
        if (!data || data.length === 0) {
             console.warn(`[hebcalUtils] No upcoming parsha found in DB for date >= ${todayStr}. Using fallback.`);
             return getUpcomingFriday(); 
        }

        const parshaRecord = data[0];
        console.log("[hebcalUtils] Found upcoming parsha from DB:", parshaRecord.name_he, parshaRecord.start_date);

        // Ensure we return a structured object compatible with our components
        return {
            ...parshaRecord,
            date: parshaRecord.start_date, // Alias for legacy component compatibility
            nameHe: parshaRecord.name_he,
            nameEn: parshaRecord.name_en,
            parsha: parshaRecord.name_he
        };
    } catch (err) {
        console.error("[hebcalUtils] Exception in getUpcomingShabbosFromDB:", err.message, err.stack);
        return getUpcomingFriday(); // Fallback to local calculation if DB fails
    }
};

/**
 * Fallback local calculation
 * Keeps backward compatibility for synchronous calls if absolutely needed,
 * but returns simulated 2026 data.
 */
export const getUpcomingFriday = (from = new Date(SIMULATED_TODAY)) => {
    try {
        const d = new Date(from);
        const day = d.getDay();
        const diff = 5 - day; 
        const daysToAdd = diff >= 0 ? diff : 6;
        const friday = new Date(d);
        friday.setDate(d.getDate() + daysToAdd);
        const isoDate = toISODate(friday);
        const parshaEntry = PARSHIOT_DATA.find(p => p.date === isoDate);
        
        console.log("[hebcalUtils] Using local fallback parsha logic for date:", isoDate);
        
        return {
            date: isoDate,
            parsha: parshaEntry ? parshaEntry.nameHe : "שבת",
            nameHe: parshaEntry ? parshaEntry.nameHe : "שבת",
            nameEn: parshaEntry ? parshaEntry.nameEn : "Shabbat",
            start: parshaEntry ? parshaEntry.start : isoDate,
            end: parshaEntry ? parshaEntry.end : isoDate,
            start_date: parshaEntry ? parshaEntry.start : isoDate,
            end_date: parshaEntry ? parshaEntry.end : isoDate,
            name_he: parshaEntry ? parshaEntry.nameHe : "שבת",
            name_en: parshaEntry ? parshaEntry.nameEn : "Shabbat"
        };
    } catch (e) {
        console.error("Error in getUpcomingFriday fallback:", e);
        const today = new Date();
        const iso = toISODate(today);
        return {
            date: iso,
            parsha: "שבת",
            nameHe: "שבת",
            nameEn: "Shabbat",
            start: iso,
            end: iso,
            start_date: iso,
            end_date: iso,
            name_he: "שבת",
            name_en: "Shabbat"
        };
    }
};

export const getParshaForDate = (date) => {
    let dateString;
    if (typeof date === 'string') {
        dateString = date.split('T')[0];
    } else if (date instanceof Date) {
        dateString = toISODate(date);
    } else {
        return "שבת";
    }
    const entry = PARSHIOT_DATA.find(p => p.date === dateString);
    return entry ? entry.nameHe : "שבת";
};

export const getParshiotList = () => {
    return PARSHIOT_DATA
        .filter(p => p.date >= START_FILTER_DATE)
        .map(p => ({
            date: p.date,
            name: p.nameHe,
            label: `${p.nameHe} (${p.date.split('-').reverse().slice(0, 2).join('/')})`
        }));
};

/**
 * @deprecated Use getUpcomingShabbosFromDB
 */
export const getUpcomingShabbosParsha = async () => {
    return getUpcomingShabbosFromDB();
};