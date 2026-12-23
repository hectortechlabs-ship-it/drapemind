import { colourName } from "./colour";
export type Swatch = { hex: string; name: string; role: "best" | "neutral" | "accent" | "alternative" };
export type Undertone = "warm" | "cool" | "neutral" | "olive"; export type Contrast = "low" | "medium" | "high";
const P = (best: string, neutral: string, accent: string): Swatch[] => ([["best", best], ["neutral", neutral], ["accent", accent]] as const).flatMap(([role, s]) => s.split(" ").map((h) => ({ hex: "#" + h, name: colourName("#" + h), role })));
// Common colour-harmony guidance, for people who prefer not to use a photo.
export const COLOUR_GUIDE: Record<Undertone, Swatch[]> = { warm: P("C2703D 7A8450 B5533C D9A441 8A5A3C 5E6B3A", "F3E9D8 C9AD85 5A4433 6B6353", "1F6F6B E08E5B A23B2A"), cool: P("24407A 7B2D43 3E7C6B 8E7BB0 B24C74 2F5D8A", "F7F8FA 8A9099 2A2F3A 5C6470", "C2185B 1F8A8A 6A4C93"), neutral: P("4F6D7A 7A9A83 B56576 8C6A5D 355070 A98467", "F5F2EC B8B0A4 4A4A4A 7D7468", "C08497 2A7F7F D4A35A"), olive: P("6B705C 8C3B3B 2F5D50 B08968 5B3A56 3D5A73", "EDE6D6 A89F8B 3B3A36 6E6A5E", "C46B45 1E7F7A E0B04C") };
