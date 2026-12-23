export const CATEGORIES = {
  tshirt: { label: "T-shirt", slot: "top" }, shirt: { label: "Shirt", slot: "top" }, polo: { label: "Polo shirt", slot: "top" }, top: { label: "Top", slot: "top" }, blouse: { label: "Blouse", slot: "top" },
  jeans: { label: "Jeans", slot: "bottom" }, trousers: { label: "Trousers", slot: "bottom" }, cargo: { label: "Cargo pants", slot: "bottom" }, shorts: { label: "Shorts", slot: "bottom" }, skirt: { label: "Skirt", slot: "bottom" },
  dress: { label: "Dress", slot: "onepiece" },
  jacket: { label: "Jacket", slot: "layer" }, hoodie: { label: "Hoodie", slot: "layer" }, sweater: { label: "Sweater", slot: "layer" }, blazer: { label: "Blazer", slot: "layer" },
  suit: { label: "Suit", slot: "set" }, kurta: { label: "Kurta", slot: "top" }, kurti: { label: "Kurti", slot: "top" }, saree: { label: "Saree", slot: "drape" }, lehenga: { label: "Lehenga", slot: "set" }, sherwani: { label: "Sherwani", slot: "set" },
  dupatta: { label: "Dupatta", slot: "accessory" }, ethnic: { label: "Ethnic set", slot: "set" }, sportswear: { label: "Sportswear", slot: "set" },
  footwear: { label: "Footwear", slot: "footwear" }, watch: { label: "Watch", slot: "accessory" }, belt: { label: "Belt", slot: "accessory" }, bag: { label: "Bag", slot: "accessory" },
  jewellery: { label: "Jewellery", slot: "accessory" }, sunglasses: { label: "Sunglasses", slot: "accessory" }, hat: { label: "Hat", slot: "accessory" }, accessory: { label: "Accessory", slot: "accessory" },
} as const satisfies Record<string, { label: string; slot: Slot }>;
export type Slot = "top" | "bottom" | "onepiece" | "set" | "drape" | "layer" | "footwear" | "accessory";
export type Category = keyof typeof CATEGORIES;
export const CATEGORY_KEYS = Object.keys(CATEGORIES) as [Category, ...Category[]];

export const OCCASIONS = ["casual", "college", "office", "interview", "presentation", "business", "date", "party", "wedding", "engagement", "festival", "traditional", "religious", "family", "shopping", "travel", "beach", "gym"] as const;
export type Occasion = (typeof OCCASIONS)[number];
export const OCCASION_LABELS: Record<Occasion, string> = { casual: "Casual outing", college: "College", office: "Office", interview: "Interview", presentation: "Presentation", business: "Business meeting", date: "Date", party: "Party", wedding: "Wedding", engagement: "Engagement", festival: "Festival", traditional: "Traditional celebration", religious: "Religious event", family: "Family gathering", shopping: "Shopping", travel: "Travel", beach: "Beach", gym: "Gym" };

export const AESTHETICS = ["casual", "minimalist", "streetwear", "old money", "formal", "business casual", "sporty", "luxury", "vintage", "oversized", "traditional Indian", "Indo-Western", "party", "Korean", "bohemian", "smart casual"] as const;
export type Aesthetic = (typeof AESTHETICS)[number];
export const MOODS = ["confident", "relaxed", "elegant", "professional", "bold", "romantic", "comfortable", "creative"] as const;
export type Mood = (typeof MOODS)[number];
export const SEASONS = ["summer", "monsoon", "autumn", "winter", "spring"] as const;
export type Season = (typeof SEASONS)[number];
export const PATTERNS = ["solid", "striped", "checked", "printed", "floral", "graphic", "embroidered", "textured", "polka", "colourblock"] as const;
export type Pattern = (typeof PATTERNS)[number];
export const FITS = ["slim", "regular", "relaxed", "oversized", "tailored", "flowy"] as const;
export type Fit = (typeof FITS)[number];
export const STATUSES = ["available", "worn", "needs_washing", "washing", "drying", "ironing", "dry_cleaner", "repair", "archived"] as const;
export type ItemStatus = (typeof STATUSES)[number];
export const STATUS_LABELS: Record<ItemStatus, string> = { available: "Available", worn: "Being worn", needs_washing: "Needs washing", washing: "Washing", drying: "Drying", ironing: "Ironing", dry_cleaner: "At dry cleaner", repair: "Under repair", archived: "Archived" };
export const CURRENCIES = ["INR", "USD", "EUR", "GBP"] as const;
export type Currency = (typeof CURRENCIES)[number];
export const LOCALES = ["en", "hi", "gu"] as const;
export type Locale = (typeof LOCALES)[number];

export interface Colour { hex: string; name: string }
/** The view of a garment that styling decisions need. Database rows are mapped onto this. */
export interface Garment {
  id: string; name: string; category: Category; colours: Colour[]; pattern: Pattern; material?: string | null; fit?: Fit | null; brand?: string | null;
  formality: number; warmth: number; seasons: Season[]; occasions: Occasion[]; tags: string[]; status: ItemStatus;
  favourite: boolean; wearCount: number; lastWornOn: string | null; price: number | null; currency: Currency; createdAt?: string;
  purchaseDate?: string | null; embedding?: number[] | null;
}
export interface Verdict { a: string; b: string; verdict: 1 | -1 }
export interface StylePrefs {
  aesthetics: Partial<Record<Aesthetic, number>>; favouriteColours: string[]; dislikedColours: string[]; avoidMaterials: string[];
  preferredFit?: string | null; palette?: string[]; avoidRepeatDays: number; monthlyBudget?: number | null;
  weights?: Partial<Record<ScoreKey, number>> | null;
}
export type ScoreKey = "colour" | "occasion" | "preference" | "weather" | "style" | "fit" | "rotation" | "feedback";
export interface Weather { temperature: number; rain?: number; label?: string }
export interface OutfitRequest {
  occasion: Occasion; date?: string; weather?: Weather | null; mood?: Mood | null; aesthetic?: Aesthetic | null; dressCode?: 1 | 2 | 3 | 4 | 5 | null;
  colours?: string[]; include?: string[]; exclude?: string[]; count?: number; accessories?: boolean; ignoreAvailability?: boolean; allowRepeats?: boolean; formalityShift?: number;
  recentGroups?: string[][];
}
export interface Outfit {
  key: string; items: Garment[]; score: number; scores: Record<ScoreKey, number>; reasons: string[]; tips: string[]; warnings: string[];
}
