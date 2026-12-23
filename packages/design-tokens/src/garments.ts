import type { Category, Garment, Pattern } from "@drapemind/shared-types";

/**
 * Original flat-lay drawings on a 200 × 240 field. They stand in for a piece until it has a photo,
 * and are plain path data so that web (SVG) and mobile (react-native-svg) draw the same thing.
 * fill: takes the garment colour · shade: darkens it · light: lifts it · line: seams · accent: second colour · metal / sole: fixed tones
 */
export interface Layer { d: string; role: "fill" | "shade" | "light" | "line" | "accent" | "metal" | "sole"; both?: boolean; w?: number }
const L = (role: Layer["role"], d: string, both = false, w?: number): Layer => ({ role, d, ...(both ? { both } : {}), ...(w ? { w } : {}) });

const torso = "M70 32 C82 46 118 46 130 32 L154 44 C152 70 149 96 149 120 L151 206 C118 213 82 213 49 206 L51 120 C51 96 48 70 46 44 Z";
const shortSleeve = L("fill", "M46 44 C32 52 20 74 13 100 L43 110 C46 98 49 84 49 72 Z", true);
const shortHem = L("line", "M15 94 L45 104", true);
const longSleeve = L("fill", "M46 44 C32 52 26 78 22 112 L12 194 L36 199 L50 112 Z", true);
const cuff = L("shade", "M14 180 L12 194 L36 199 L39 185 Z", true);
const fold = L("shade", "M49 206 L51 120 C51 104 50 86 48 70 C56 104 56 160 62 208 Z");
const collar = [L("shade", "M70 32 C82 46 118 46 130 32 L122 27 C110 36 90 36 78 27 Z"), L("light", "M78 27 L68 34 L84 60 L100 44 Z", true)];
const placket = [L("line", "M100 46 L100 209"), ...[66, 94, 122, 150, 178].map((y) => L("line", `M104 ${y} a1.6 1.6 0 1 0 .1 0`))];
const rib = "M49 196 C82 203 118 203 151 196 L151 208 C118 215 82 215 49 208 Z";
const crew = [L("shade", "M70 32 C82 46 118 46 130 32 L124 29 C112 39 88 39 76 29 Z"), L("line", "M68 35 C82 52 118 52 132 35")];

const leg = (hem: number, w = 0) => `M58 24 L142 24 L${152 + w} ${hem} L${112 - w * 0.3} ${hem} L100 92 L${88 + w * 0.3} ${hem} L${48 - w} ${hem} Z`;
const trouser = [L("line", "M58 36 L142 36"), L("line", "M100 36 L100 90"), L("line", "M100 36 C108 48 106 66 100 72")];
const crease = L("line", "M70 44 L68 226", true);
const longTunic = "M72 24 C82 36 118 36 128 24 L148 34 C146 60 143 84 144 110 L156 226 C120 233 80 233 44 226 L56 110 C57 84 54 60 52 34 Z";
const tunicSleeve = L("fill", "M52 34 C40 42 33 66 29 98 L20 162 L42 166 L56 100 Z", true);
const neckBand = [L("accent", "M90 28 L90 98 L110 98 L110 28 C104 32 96 32 90 28 Z"), L("line", "M100 32 L100 96"), L("line", "M99 48 h2 M99 62 h2 M99 76 h2", false, 3)];

export type Art = keyof typeof ART;
const ART = {
  tshirt: [shortSleeve, L("fill", torso), fold, shortHem, ...crew],
  shirt: [longSleeve, cuff, L("fill", torso), fold, ...placket, ...collar, L("line", "M116 78 L138 78 L138 98 L127 104 L116 98 Z")],
  polo: [shortSleeve, L("fill", torso), fold, shortHem, L("line", "M94 46 L94 88 L106 88 L106 46"), L("line", "M100 58 h.1 M100 72 h.1", false, 3), ...collar],
  top: [L("fill", "M64 40 L72 26 L80 28 C84 62 116 62 120 28 L128 26 L136 40 C138 72 146 84 146 100 L150 196 C118 204 82 204 50 196 L54 100 C54 84 62 72 64 40 Z"), L("shade", "M50 196 L54 100 C54 92 57 84 60 74 C62 110 58 160 64 199 Z"), L("line", "M80 28 C84 66 116 66 120 28"), L("line", "M84 120 C82 150 84 176 82 198 M116 116 C120 146 116 176 119 198")],
  blouse: [L("fill", "M58 60 C46 66 38 80 34 98 L58 106 L66 86 Z", true), L("fill", "M66 52 C80 74 120 74 134 52 L146 62 C144 88 138 110 138 140 C114 148 86 148 62 140 C62 110 56 88 54 62 Z"), L("accent", "M62 130 C86 138 114 138 138 130 L138 141 C114 149 86 149 62 141 Z"), L("accent", "M36 91 L34 98 L58 106 L61 98 Z", true), L("line", "M66 52 C80 78 120 78 134 52")],
  jeans: [L("fill", leg(228)), L("shade", "M58 24 L48 228 L60 228 L70 60 Z"), L("line", "M58 38 L142 38"), L("line", "M100 38 L100 92"), L("line", "M61 38 C62 54 72 60 82 58 L84 38", true), L("light", "M64 104 L60 176 L78 178 L82 104 Z", true), L("line", "M49 219 L87 219", true), L("metal", "M100 31 a2.6 2.6 0 1 0 .1 0")],
  trousers: [L("fill", leg(230, 2)), L("shade", "M58 24 L46 230 L58 230 L68 60 Z"), ...trouser, crease, L("line", "M64 40 L58 68", true)],
  cargo: [L("fill", leg(228, 7)), L("shade", "M58 24 L41 228 L54 228 L68 60 Z"), ...trouser, L("shade", "M51 112 L80 114 L78 156 L47 154 Z", true), L("line", "M50 122 L80 124", true), L("line", "M42 218 L86 218", true)],
  shorts: [L("fill", "M56 50 L144 50 L158 158 L110 162 L100 108 L90 162 L42 158 Z"), L("shade", "M56 50 L42 158 L56 159 L68 74 Z"), L("line", "M55 64 L145 64 M100 64 L100 108"), L("line", "M94 66 C92 82 88 88 86 92 M106 66 C108 82 112 88 114 92"), L("line", "M43 149 L89 153", true)],
  skirt: [L("fill", "M66 36 L134 36 C140 90 160 150 168 206 C126 220 74 220 32 206 C40 150 60 90 66 36 Z"), L("shade", "M66 36 L134 36 L135 48 L65 48 Z"), L("shade", "M74 50 C68 110 58 170 56 212 L70 214 C72 160 80 100 84 50 Z"), L("line", "M100 50 L100 216"), L("line", "M116 50 C122 110 134 170 138 212")],
  dress: [L("fill", "M68 28 L78 22 L84 26 C88 52 112 52 116 26 L122 22 L132 28 C130 54 138 66 132 98 C138 140 160 184 166 220 C124 234 76 234 34 220 C40 184 62 140 68 98 C62 66 70 54 68 28 Z"), L("shade", "M67 94 C88 100 112 100 133 94 L133 104 C112 110 88 110 67 104 Z"), L("shade", "M72 108 C66 150 52 190 52 225 L68 228 C68 188 78 146 84 110 Z"), L("line", "M104 110 C106 150 112 196 112 230 M122 108 C130 150 142 190 146 226"), L("line", "M84 26 C88 56 112 56 116 26")],
  jacket: [longSleeve, cuff, L("fill", torso), fold, L("shade", "M96 44 L104 44 L104 210 L96 210 Z"), L("metal", "M99 48 h2 v160 h-2 Z"), ...collar, L("line", "M62 104 L88 104 L88 130 L75 135 L62 130 Z", true), L("line", "M62 111 L88 111", true)],
  hoodie: [longSleeve, L("shade", "M15 172 L12 194 L36 199 L41 177 Z", true), L("fill", torso), fold, L("shade", rib), L("line", "M66 148 L134 148 L146 188 L54 188 Z"), L("light", "M66 38 C62 10 138 10 134 38 C128 58 112 66 100 68 C88 66 72 58 66 38 Z"), L("shade", "M76 36 C76 20 124 20 124 36 C120 50 110 56 100 58 C90 56 80 50 76 36 Z"), L("line", "M90 60 L88 98 M110 60 L112 94", false, 2.4)],
  sweater: [longSleeve, L("shade", "M15 172 L12 194 L36 199 L41 177 Z", true), L("fill", torso), fold, L("shade", rib), ...crew, L("shade", "M72 31 C84 46 116 46 128 31 L134 36 C118 57 82 57 66 36 Z"), ...[62, 74, 86, 98, 110, 122, 134, 146].map((x) => L("line", `M${x} 197 L${x} 210`))],
  blazer: [longSleeve, L("fill", torso), fold, L("shade", "M76 28 C88 40 112 40 124 28 L100 128 Z"), L("light", "M76 26 L60 44 L70 72 L62 78 L100 132 L100 118 Z", true), L("line", "M100 130 C101 160 104 190 110 210"), L("line", "M60 152 L86 150 L86 160 L60 162 Z", true), L("metal", "M100 138 a3 3 0 1 0 .1 0 M101 160 a3 3 0 1 0 .1 0"), L("line", "M118 88 L138 85"), L("metal", "M20 182 h.1 M19 188 h.1", true, 3)],
  suit: [L("shade", "M66 150 L134 150 L142 234 L108 234 L100 172 L92 234 L58 234 Z"), L("fill", "M50 36 C40 42 34 62 31 90 L24 152 L43 156 L56 92 Z", true), L("fill", "M72 26 C84 36 116 36 128 26 L150 37 C148 60 145 80 146 100 L150 168 L104 172 L100 160 L96 172 L50 168 L54 100 C55 80 52 60 50 37 Z"), L("sole", "M80 26 L100 110 L120 26 C110 32 90 32 80 26 Z"), L("accent", "M96 34 L104 34 L107 88 L100 100 L93 88 Z"), L("light", "M78 23 L64 38 L73 60 L66 66 L100 116 L100 104 Z", true), L("metal", "M100 122 a2.6 2.6 0 1 0 .1 0 M100 140 a2.6 2.6 0 1 0 .1 0")],
  kurta: [tunicSleeve, L("fill", longTunic), L("shade", "M44 226 L56 110 C57 94 55 76 54 60 C62 110 58 170 60 229 Z"), ...neckBand, L("shade", "M80 21 C90 29 110 29 120 21 L118 30 C108 37 92 37 82 30 Z"), L("accent", "M21 154 L20 162 L42 166 L43 158 Z", true), L("line", "M52 176 L48 227", true)],
  kurti: [L("fill", "M54 34 C42 42 34 60 30 84 L50 92 L58 76 Z", true), L("fill", "M74 24 C84 50 116 50 126 24 L146 34 C144 60 136 78 138 104 C144 150 158 190 162 222 C122 232 78 232 38 222 C42 190 56 150 62 104 C64 78 56 60 54 34 Z"), L("shade", "M62 104 C56 150 42 190 38 222 L56 226 C58 180 68 140 72 110 Z"), L("accent", "M74 24 C84 50 116 50 126 24 L133 27 C122 62 78 62 67 27 Z"), L("accent", "M40 212 C80 222 120 222 160 212 L162 222 C122 232 78 232 38 222 Z"), L("line", "M100 58 L100 120")],
  saree: [L("fill", "M66 104 L134 104 C142 146 156 194 160 226 C122 236 78 236 40 226 C44 194 58 146 66 104 Z"), L("shade", "M92 110 L96 230 L104 230 L104 110 Z M110 110 L118 229 L125 228 L118 110 Z M76 110 L72 230 L80 230 L84 110 Z"), L("light", "M58 30 L82 22 C104 60 132 84 142 116 L154 214 L128 220 C124 170 112 132 66 112 C72 84 66 56 58 30 Z"), L("accent", "M58 30 L65 27 C74 60 80 84 74 113 L66 112 C72 84 66 56 58 30 Z M128 209 L153 203 L154 214 L128 220 Z"), L("accent", "M41 216 C78 226 122 226 159 216 L160 226 C122 236 78 236 40 226 Z"), L("line", "M74 30 C96 70 128 92 134 126 L144 212")],
  lehenga: [L("light", "M66 26 C80 40 120 40 134 26 L144 36 C142 52 136 62 136 76 C114 83 86 83 64 76 C64 62 58 52 56 36 Z"), L("accent", "M64 70 C86 77 114 77 136 70 L136 77 C114 84 86 84 64 77 Z"), L("fill", "M70 98 L130 98 C142 138 170 182 180 218 C130 238 70 238 20 218 C30 182 58 138 70 98 Z"), L("shade", "M80 104 C70 150 50 190 44 226 L62 230 C68 188 84 146 90 104 Z M110 104 C116 146 130 190 138 230 L156 226 C148 186 128 146 120 104 Z"), L("accent", "M70 98 L130 98 L133 107 L67 107 Z M26 204 C74 222 126 222 174 204 L180 218 C130 238 70 238 20 218 Z")],
  sherwani: [tunicSleeve, L("fill", longTunic), L("shade", "M44 226 L56 110 C57 94 55 76 54 60 C62 110 58 170 60 229 Z"), L("accent", "M94 26 L106 26 L108 230 L92 230 Z"), L("metal", [44, 62, 80, 98, 116, 134].map((y) => `M100 ${y} a2.4 2.4 0 1 0 .1 0`).join(" ")), L("accent", "M78 18 C90 28 110 28 122 18 L121 32 C109 40 91 40 79 32 Z"), L("accent", "M22 148 L20 162 L42 166 L44 152 Z", true), L("line", "M118 74 L138 71")],
  dupatta: [L("fill", "M54 26 C74 18 96 22 108 30 L140 218 L92 226 L64 60 Z"), L("light", "M108 30 C122 22 138 26 148 34 L116 224 L70 220 L92 90 Z"), L("accent", "M136 198 L140 218 L92 226 L89 207 Z M74 202 L120 206 L116 224 L70 220 Z"), L("line", "M78 26 L106 214 M124 30 L92 216")],
  ethnic: [L("shade", "M70 160 L130 160 L138 236 L108 236 L100 180 L92 236 L62 236 Z"), tunicSleeve, L("fill", "M72 24 C82 36 118 36 128 24 L148 34 C146 60 143 84 144 110 L150 186 C120 192 80 192 50 186 L56 110 C57 84 54 60 52 34 Z"), ...neckBand, L("accent", "M50 178 C80 184 120 184 150 178 L150 187 C120 193 80 193 50 187 Z")],
  sportswear: [L("shade", "M66 140 L134 140 L146 218 L106 220 L100 176 L94 220 L54 218 Z"), L("fill", "M66 30 L78 26 C86 52 114 52 122 26 L134 30 C132 56 142 66 146 78 L146 148 C116 154 84 154 54 148 L54 78 C58 66 68 56 66 30 Z"), L("accent", "M54 86 L60 84 L60 149 L54 148 Z", true), L("line", "M78 26 C86 56 114 56 122 26")],
  sneaker: [L("fill", "M20 150 C20 128 24 104 32 92 C44 100 58 98 66 88 C82 104 104 124 134 130 C160 134 180 142 182 158 L182 164 L20 164 Z"), L("shade", "M20 150 C20 128 24 104 32 92 L48 97 C42 118 44 142 50 164 L20 164 Z"), L("light", "M134 130 C160 134 180 142 182 158 L150 160 C148 146 142 136 134 130 Z"), L("line", "M74 98 L88 88 M86 109 L100 98 M99 118 L112 107", false, 3), L("accent", "M62 150 C78 146 92 136 100 122 L110 126 C104 142 88 156 70 160 Z"), L("sole", "M16 162 L184 162 C186 176 180 180 170 180 L30 180 C18 180 15 174 16 162 Z")],
  loafer: [L("fill", "M20 152 C18 130 22 114 34 108 C50 116 74 114 88 112 C108 126 130 134 154 138 C174 142 184 150 184 162 L20 164 Z"), L("shade", "M34 108 C50 116 74 114 88 112 C80 124 50 128 28 122 Z"), L("line", "M92 114 C106 136 134 148 170 146"), L("light", "M84 124 L112 128 L108 144 L78 138 Z"), L("line", "M88 132 L106 136", false, 3), L("sole", "M18 162 L184 162 L184 170 L64 172 L60 180 L20 180 Z")],
  derby: [L("fill", "M20 150 C20 124 24 104 34 96 C48 104 62 102 72 94 C90 116 118 132 150 138 C172 142 184 150 184 162 L20 164 Z"), L("shade", "M20 150 C20 124 24 104 34 96 L52 101 C46 124 48 146 52 164 L20 164 Z"), L("line", "M72 94 C74 116 84 134 104 142"), L("line", "M78 104 L90 98 M86 114 L99 107 M96 123 L109 116", false, 2.6), L("line", "M136 135 C142 146 142 154 140 162"), L("sole", "M18 162 L184 162 L184 170 L64 172 L60 181 L20 181 Z")],
  jutti: [L("fill", "M22 160 C20 138 26 124 38 120 C58 130 80 132 100 128 C126 128 152 138 170 146 C182 150 186 138 180 130 C192 136 194 156 180 164 L24 168 Z"), L("accent", "M100 128 C126 128 152 138 170 146 C164 156 140 160 118 158 C110 148 104 138 100 128 Z"), L("line", "M120 138 C134 140 146 146 154 150 M116 148 C128 150 138 152 146 154"), L("sole", "M22 164 L176 164 L170 174 L26 174 Z")],
  watch: [L("fill", "M84 22 L116 22 L120 82 L80 82 Z M80 158 L120 158 L116 220 L84 220 Z"), L("line", "M85 40 h30 M84 54 h32 M83 68 h34 M82 174 h36 M83 188 h34 M84 202 h32"), L("metal", "M100 74 a46 46 0 1 0 .1 0 Z"), L("sole", "M100 84 a36 36 0 1 0 .1 0 Z"), L("line", "M100 120 L100 96 M100 120 L118 128", false, 3), L("metal", "M146 114 h8 v12 h-8 Z")],
  belt: [L("fill", "M100 48 C150 48 180 78 180 120 C180 162 150 192 100 192 C50 192 20 162 20 120 C20 78 50 48 100 48 Z M100 72 C64 72 44 92 44 120 C44 148 64 168 100 168 C136 168 156 148 156 120 C156 92 136 72 100 72 Z"), L("line", "M100 54 C146 54 173 82 173 120 C173 158 146 186 100 186 C54 186 27 158 27 120 C27 82 54 54 100 54 Z"), L("metal", "M78 162 h44 v36 h-44 Z M86 170 v20 h28 v-20 Z"), L("line", "M100 170 L100 190", false, 3)],
  bag: [L("line", "M66 92 C66 20 134 20 134 92", false, 7), L("fill", "M38 88 L162 88 L172 212 C130 220 70 220 28 212 Z"), L("shade", "M38 88 L28 212 L46 214 L54 88 Z"), L("line", "M37 102 L163 102"), L("light", "M66 128 L134 128 L138 184 L62 184 Z")],
  jewellery: [L("line", "M46 40 C46 130 78 168 100 172 C122 168 154 130 154 40", false, 5), L("metal", "M100 168 L118 190 L100 216 L82 190 Z"), L("fill", "M100 178 L110 190 L100 205 L90 190 Z"), L("metal", "M66 138 a6 6 0 1 0 .1 0 M80 156 a6 6 0 1 0 .1 0", true)],
  sunglasses: [L("fill", "M18 92 L92 92 L100 100 L108 92 L182 92 L180 112 C176 146 160 156 142 156 C120 156 110 142 106 116 C104 110 96 110 94 116 C90 142 80 156 58 156 C40 156 24 146 20 112 Z"), L("shade", "M28 100 L86 100 C86 128 78 148 58 148 C38 148 28 130 28 100 Z", true), L("light", "M36 106 L52 106 L40 126 Z M122 106 L138 106 L126 126 Z")],
  hat: [L("fill", "M58 150 C50 88 74 66 100 66 C126 66 150 88 142 150 Z"), L("accent", "M57 132 C84 140 116 140 143 132 L142 152 L58 152 Z"), L("fill", "M12 160 C40 142 160 142 188 160 C176 180 24 180 12 160 Z"), L("line", "M22 160 C60 172 140 172 178 160"), L("shade", "M86 68 C92 82 108 82 114 68 C106 64 94 64 86 68 Z")],
  accessory: [L("fill", "M58 40 C78 66 122 66 142 40 L160 62 C140 96 120 104 110 108 L122 206 L98 212 L90 112 C70 104 52 88 40 62 Z"), L("shade", "M90 112 L98 212 L106 210 L102 110 Z"), L("line", "M100 200 l1 14 M108 199 l1 14 M116 198 l1 14")],
} satisfies Record<string, Layer[]>;

export function artFor(g: { category: Category; name?: string; tags?: string[] }): Layer[] {
  if (g.category === "footwear") {
    const n = (g.name ?? "").toLowerCase(), t = g.tags ?? [];
    if (/jutti|mojari|kolhapuri|sandal|flat/.test(n) || t.includes("ethnic")) return ART.jutti;
    if (/loafer|moccasin/.test(n)) return ART.loafer;
    if (/derby|derbies|oxford|formal|brogue|boot|heel/.test(n)) return ART.derby;
    return ART.sneaker;
  }
  return (ART as Record<string, Layer[]>)[g.category] ?? ART.accessory;
}
/** Repeating fabric tiles, drawn over the base colour. */
export const FABRIC: Partial<Record<Pattern, { size: number; d: string; mode: "fill" | "stroke"; w?: number }>> = {
  striped: { size: 14, d: "M4 0 V14", mode: "stroke", w: 3.4 }, checked: { size: 22, d: "M0 6 H22 M6 0 V22", mode: "stroke", w: 5 },
  printed: { size: 34, d: "M6 14 C10 2 18 4 18 14 C12 20 8 20 6 14 Z M24 30 C26 22 32 22 32 28 C30 34 26 34 24 30 Z", mode: "fill" },
  floral: { size: 34, d: "M10 6 a4 4 0 1 1 .1 0 M4 11 a4 4 0 1 1 .1 0 M16 11 a4 4 0 1 1 .1 0 M7 18 a4 4 0 1 1 .1 0 M14 18 a4 4 0 1 1 .1 0 M27 28 a3 3 0 1 1 .1 0", mode: "fill" },
  polka: { size: 18, d: "M5 3 a3 3 0 1 0 .1 0 M14 12 a3 3 0 1 0 .1 0", mode: "fill" }, embroidered: { size: 26, d: "M8 5 L11 9 L8 13 L5 9 Z M21 18 L24 22 L21 26 L18 22 Z", mode: "fill" },
  textured: { size: 8, d: "M0 5 L4 2 L8 5", mode: "stroke", w: 1 }, graphic: { size: 240, d: "M78 92 h44 v44 h-44 Z M88 102 a12 12 0 1 0 24 0", mode: "fill" }, colourblock: { size: 240, d: "M0 128 H240 V240 H0 Z", mode: "fill" },
};
const toRgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export function mix(a: string, b: string, t: number) { const x = toRgb(a), y = toRgb(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); }
/** Resolved paint for each layer role given the garment's colours. */
export function paints(primary: string, secondary?: string) {
  const [r, g, b] = toRgb(primary), dark = (r * 299 + g * 587 + b * 114) / 1000 < 70;
  return { fill: primary, shade: mix(primary, "#000000", dark ? 0.4 : 0.14), light: mix(primary, "#FFFFFF", dark ? 0.13 : 0.3), line: dark ? mix(primary, "#FFFFFF", 0.3) : mix(primary, "#000000", 0.4), accent: secondary ?? (dark ? mix(primary, "#C7A66B", 0.55) : mix(primary, "#8A6A2F", 0.4)), metal: "#C9B27E", sole: "#EFEAE0" };
}
/** Sixteen looks for the style quiz, one per aesthetic, composed from the same drawings. */
export interface QuizLook { id: string; aesthetic: string; title: string; tags: string[]; pieces: { category: Category; name: string; hex: string; second?: string; pattern?: Pattern }[] }
const q = (aesthetic: string, title: string, tags: string[], ...p: [Category, string, string, Pattern?, string?][]): QuizLook => ({ id: aesthetic.toLowerCase().replace(/\s+/g, "-"), aesthetic, title, tags: [aesthetic, ...tags], pieces: p.map(([category, name, hex, pattern, second]) => ({ category, name, hex, pattern, second })) });
export const QUIZ_LOOKS: QuizLook[] = [
  q("casual", "Weekend, unhurried", [], ["tshirt", "tee", "#E2D6C2"], ["jeans", "jeans", "#3D5578"], ["footwear", "sneaker", "#F5F4F0"]),
  q("minimalist", "Two colours, no logo", [], ["shirt", "shirt", "#F4F2EC"], ["trousers", "trousers", "#232324"], ["footwear", "loafer", "#1B1B1C"]),
  q("streetwear", "Hood up, cargos on", ["oversized"], ["hoodie", "hoodie", "#2A2A2D"], ["cargo", "cargo", "#656845"], ["footwear", "sneaker", "#D9D5CB"]),
  q("old money", "Tennis club, off season", [], ["sweater", "knit", "#EFE3C8"], ["trousers", "trousers", "#8A7450"], ["footwear", "loafer", "#5B3724"]),
  q("formal", "The good suit", [], ["suit", "suit", "#26304A", "solid", "#6B1B26"], ["footwear", "derby", "#19191B"], ["watch", "watch", "#4B2F20"]),
  q("business casual", "Meetings, then dinner", [], ["blazer", "blazer", "#37415A"], ["trousers", "trousers", "#C9B795"], ["footwear", "loafer", "#6A4128"]),
  q("sporty", "Out by six", [], ["sportswear", "set", "#2E4A5C", "solid", "#E8772E"], ["footwear", "sneaker", "#C9D3D8"], ["bag", "bag", "#2B2D31"]),
  q("luxury", "Quiet but expensive", [], ["dress", "slip dress", "#4A1F2B"], ["footwear", "heel", "#2A1418"], ["jewellery", "pendant", "#0D6B4F"]),
  q("vintage", "Found, not bought new", [], ["polo", "polo", "#A6502F", "striped", "#F0DDB5"], ["jeans", "jeans", "#7391B0"], ["sunglasses", "frames", "#5A3B22"]),
  q("oversized", "Room to move", [], ["tshirt", "tee", "#8B9A86"], ["shorts", "shorts", "#2C2C2E"], ["hat", "bucket hat", "#C9BBA0"]),
  q("traditional Indian", "Six yards", ["ethnic"], ["saree", "saree", "#7A1F35", "embroidered", "#C7A66B"], ["blouse", "blouse", "#C7A66B"], ["footwear", "jutti", "#B07B4C"]),
  q("Indo-Western", "Kurta, jeans, done", ["ethnic"], ["kurta", "kurta", "#355E63", "solid", "#C7A66B"], ["jeans", "jeans", "#222A38"], ["footwear", "jutti", "#8A5A35"]),
  q("party", "Last to leave", [], ["top", "satin top", "#0E5E4A"], ["skirt", "skirt", "#18181A"], ["footwear", "heel", "#C7A66B"]),
  q("Korean", "Soft layers, Seoul", ["minimalist"], ["jacket", "jacket", "#CFC6B6"], ["trousers", "wide trousers", "#5F646C"], ["bag", "bag", "#EEEAE1"]),
  q("bohemian", "Barefoot by sunset", [], ["dress", "dress", "#C98A5A", "floral", "#F5E5CC"], ["hat", "straw hat", "#D8BE8B"], ["jewellery", "necklace", "#3BB3B5"]),
  q("smart casual", "Always appropriate", [], ["shirt", "oxford", "#A9C4DE"], ["trousers", "chinos", "#CDBB9C"], ["footwear", "sneaker", "#F5F4F0"]),
];
/** A quiz look as garments, ready to be laid out. */
export const lookGarments = (l: QuizLook): Garment[] => l.pieces.map((p, i) => ({ id: `${l.id}-${i}`, name: p.name, category: p.category, colours: [{ hex: p.hex, name: "" }, ...(p.second ? [{ hex: p.second, name: "" }] : [])], pattern: p.pattern ?? "solid", formality: 3, warmth: 2, seasons: [], occasions: [], tags: l.tags, status: "available", favourite: false, wearCount: 0, lastWornOn: null, price: null, currency: "INR" }));
