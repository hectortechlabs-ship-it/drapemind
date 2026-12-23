import type { Garment } from "@drapemind/shared-types";
import { slotOf } from "./rules";

export type Spot = { left: number; top: number; width: number; z: number; from: [number, number] };
/** An editorial flat lay: each slot has its own place, and what is there shifts to balance what is not. */
export function flatLay(items: Garment[]): Map<string, Spot> {
  const s = (x: string) => items.filter((g) => slotOf(g) === x), m = new Map<string, Spot>(), layer = s("layer")[0], lone = [...s("onepiece"), ...s("set")][0], drape = s("drape")[0];
  const put = (g: Garment | undefined, left: number, top: number, width: number, z: number, from: [number, number]) => g && m.set(g.id, { left, top, width, z, from });
  if (lone) put(lone, layer ? 26 : 18, 3, 56, 3, [0, -60]);
  if (drape) { put(drape, 10, 4, 58, 3, [-50, 0]); put(s("top")[0], 58, 2, 34, 2, [60, -20]); }
  else put(s("top")[0], layer ? 34 : 9, layer ? 6 : 2, 50, 4, [0, -70]);
  put(layer, lone ? -2 : 2, 1, 46, lone ? 2 : 3, [-80, 0]); put(s("bottom")[0], layer ? 44 : 40, 37, 47, 2, [70, 20]);
  put(s("footwear")[0], lone || drape ? 58 : 8, lone || drape ? 68 : 66, 33, 5, [0, 70]);
  const spots: [number, number, number][] = lone || drape ? [[74, 34, 20], [76, 52, 18], [2, 66, 20], [2, 46, 18]] : [[layer ? 82 : 66, 4, 18], [layer ? 84 : 78, 20, 17], [6, 50, 18], [84, 64, 16]];
  s("accessory").forEach((g, i) => { const [l, t, w] = spots[i % 4]; put(g, l, t, w, 6, [40, -30]); });
  return m;
}
