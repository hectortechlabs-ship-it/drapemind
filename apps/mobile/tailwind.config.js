const v = (n) => `rgb(var(--${n}) / <alpha-value>)`;
/** The colours themselves live in @drapemind/design-tokens and reach these variables in src/theme.tsx. */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"], presets: [require("nativewind/preset")],
  theme: { extend: {
    colors: Object.fromEntries(["bg", "surface", "sunken", "ink", "muted", "line", "gold", "goldInk", "sage", "sageInk", "rose", "roseInk", "panel"].map((n) => [n.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase()), v(n)])),
    fontFamily: { serif: ["BodoniModa_500Medium"], sans: ["InstrumentSans_400Regular"], medium: ["InstrumentSans_600SemiBold"] },
  } },
};
