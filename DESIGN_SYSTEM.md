# Design system

The wardrobe itself is the interface: a gold rail, pieces that hang from it, a swing tag for scores. Flat pages and thin rules, no floating cards.

| Token | Light | Use |
|---|---|---|
| Ivory | `#F8F7F4` | Page |
| White | `#FFFFFF` | Inputs and panels |
| Charcoal | `#191919` | Text, main button |
| Sand | `#E8DFD5` | Behind garments |
| Gold | `#C7A66B` | The rail, progress, one accent on a page |
| Sage, Rose | `#A9B5A2`, `#D8B6AF` | Good and warning, with darker inks for text |

Dark mode has its own values, not an inversion. They are in `apps/web/app/globals.css` and `apps/mobile/src/theme.tsx`.

**Type.** Bodoni Moda for headings, Instrument Sans for text, Noto Sans for Hindi and Gujarati. Fonts are served by the app.

**Shape.** Corners 2 to 3 px. Targets at least 44 px. Labels in sentence case.

**Motion.** It shows something real: pieces assemble because an outfit was chosen, steps light up because that step ran, a photo wipes to its cut-out. Entrances settle on one curve (`.22 .9 .24 1`). With reduced motion on, everything appears in place.

**Pictures.** Garments are drawings made in code (`packages/design-tokens/src/garments.ts`), coloured from real colour values. There is no stock photography, so nothing is licensed or faked. Real photos appear when people add their own.

**Words.** Plain, short and calm. A button says what happens. An error says what to do next. Nothing claims success before the database answers.
