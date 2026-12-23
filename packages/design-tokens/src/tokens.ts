export const palette = { ivory: "#F8F7F4", white: "#FFFFFF", charcoal: "#191919", sand: "#E8DFD5", gold: "#C7A66B", sage: "#A9B5A2", rose: "#D8B6AF" } as const;
/** Semantic colours. `goldInk` is a darkened gold that passes AA for text on ivory. */
export const themes = {
  light: { bg: palette.ivory, surface: palette.white, sunken: "#F0ECE5", ink: palette.charcoal, muted: "#65605A", line: "#DDD5CA", gold: palette.gold, goldInk: "#7D5F28", sage: palette.sage, sageInk: "#4C5E43", rose: palette.rose, roseInk: "#8A4A40", panel: palette.sand },
  dark: { bg: "#151413", surface: "#1E1C1A", sunken: "#100F0E", ink: "#F3EFE8", muted: "#A8A097", line: "#35312C", gold: palette.gold, goldInk: "#D9BC87", sage: "#7F8F77", sageInk: "#B7C6AE", rose: "#A87D75", roseInk: "#E5B9B0", panel: "#2A2622" },
} as const;
export type Theme = Record<keyof (typeof themes)["light"], string>;
export const motion = { quick: 0.18, base: 0.36, slow: 0.7, drape: [0.22, 0.9, 0.24, 1] as [number, number, number, number] };
