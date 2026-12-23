// Finds the person in a photo, and puts their own face back on the finished picture. Runs in the browser; nothing is uploaded from here.
import type { NormalizedLandmark, PoseLandmarker } from "@mediapipe/tasks-vision";

type Point = { x: number; y: number };
const MODEL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task";
const make = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); return c; };
const pen = (c: HTMLCanvasElement) => c.getContext("2d", { willReadFrequently: true })!;

let loading: Promise<PoseLandmarker> | null = null;
/** BlazePose (Apache 2.0). The code is served by this site and the model by Google; both are cached by the browser. */
export const loadPose = () => (loading ??= import("@mediapipe/tasks-vision").then(({ PoseLandmarker }) =>
  PoseLandmarker.createFromOptions({ wasmLoaderPath: "/mediapipe/vision_wasm_internal.js", wasmBinaryPath: "/mediapipe/vision_wasm_internal.wasm" }, { baseOptions: { modelAssetPath: MODEL, delegate: "CPU" }, runningMode: "IMAGE", numPoses: 2 }))
  .catch((e) => { loading = null; throw e; }));
const poses = async (c: HTMLCanvasElement) => { const r = (await loadPose()).detect(c), out = r.landmarks.map((l) => l.map((p: NormalizedLandmark) => ({ x: p.x * c.width, y: p.y * c.height, sure: p.visibility ?? 1 }))); r.close(); return out; };
const mid = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const height = (p: Point[]) => Math.max(...p.map((q) => q.y)) - Math.min(...p.map((q) => q.y));

/** Crops to the one person in the photo, so that their face and clothes get as many pixels as possible. */
export async function framePerson(photo: HTMLCanvasElement): Promise<HTMLCanvasElement> {
  const found = (await poses(photo)).sort((a, b) => height(b) - height(a)), p = found[0];
  if (!p) throw new Error("We could not see a person in this photo. Stand facing the camera in good light.");
  if (found[1] && height(found[1]) > height(p) * 0.6) throw new Error("There is more than one person in this photo. Use one with only you in it.");
  const knee = Math.max(p[25].y, p[26].y);
  if (p[0].y < 0 || knee > photo.height || Math.max(p[25].sure, p[26].sure) < 0.4) throw new Error("We need to see you from head to knee at least. Step back a little and try again.");
  const xs = p.map((q) => q.x), tall = height(p), top = Math.max(0, Math.min(...p.map((q) => q.y)) - tall * 0.14), bottom = Math.min(photo.height, Math.max(...p.map((q) => q.y)) + tall * 0.06), h = bottom - top;
  const wide = Math.min(photo.width, Math.max(h * 0.62, (Math.max(...xs) - Math.min(...xs)) * 1.3)), left = Math.min(Math.max(0, (Math.max(...xs) + Math.min(...xs)) / 2 - wide / 2), photo.width - wide);
  const k = Math.min(1, 1400 / Math.max(h, wide)), out = make(wide * k, h * k);
  pen(out).drawImage(photo, left, top, wide, h, 0, 0, out.width, out.height);
  return out;
}
/** The size the picture is made at: the photo's own shape, in steps the model accepts. */
export const sizeFor = (w: number, h: number): [number, number] => { const k = 1024 / Math.max(w, h), s = (v: number) => Math.max(384, Math.min(1024, Math.round((v * k) / 16) * 16)); return [s(w), s(h)]; };

type Face = { eyes: Point; mouth: Point; size: number };
const faceOf = (p: Point[] | undefined): Face | null => { if (!p) return null; const eyes = mid(p[2], p[5]), mouth = mid(p[9], p[10]), size = Math.hypot(eyes.x - mouth.x, eyes.y - mouth.y); return size > 3 ? { eyes, mouth, size } : null; };
/**
 * The model redraws the whole picture, and small faces come out as somebody similar. This lays the real head over the drawn one:
 * matched on eyes and mouth, nudged until it fits best, toned to the new light and faded out at the edges.
 */
export async function restoreFace(photo: HTMLCanvasElement, made: HTMLCanvasElement): Promise<HTMLCanvasElement> {
  const out = make(made.width, made.height), o = pen(out); o.drawImage(made, 0, 0);
  const [a, b] = [faceOf((await poses(photo))[0]), faceOf((await poses(made))[0])], k = made.height / photo.height;
  if (!a || !b) return out;
  // The model keeps the framing, so the head may move or change size only a little. Anything else means a wrong match.
  const scale = k * Math.min(1.08, Math.max(0.92, b.size / (a.size * k))), at = mid(b.eyes, b.mouth), from = mid(a.eyes, a.mouth);
  if (Math.hypot(at.x - from.x * k, at.y - from.y * k) > b.size * 2) return out;
  const r = Math.ceil(a.size * scale * 2.6), patch = make(r * 2, r * 2), x0 = Math.round(at.x) - r, y0 = Math.round(at.y) - r;
  const draw = () => { const c = pen(patch); c.clearRect(0, 0, r * 2, r * 2); c.imageSmoothingQuality = "high"; c.setTransform(scale, 0, 0, scale, r - from.x * scale, r - from.y * scale); c.drawImage(photo, 0, 0); c.setTransform(1, 0, 0, 1, 0, 0); };
  draw();
  const src = pen(patch).getImageData(0, 0, r * 2, r * 2), dst = o.getImageData(x0, y0, r * 2, r * 2), n = r * 2, s = a.size * scale;
  // An egg around the face: up to the hairline, down to just under the chin.
  const weight = (x: number, y: number) => { const dy = (y - r) / s, d = Math.hypot((x - r) / (s * 1.55), dy < 0 ? dy / 1.95 : dy / 1.35); return d <= 0.72 ? 1 : d >= 1 ? 0 : 0.5 + 0.5 * Math.cos(((d - 0.72) / 0.28) * Math.PI); };
  const lum = (d: Uint8ClampedArray, i: number) => d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11, reach = Math.max(2, Math.round(s * 0.35)), step = Math.max(1, Math.round(s / 12));
  let best = [0, 0], low = Infinity;
  for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) {
    let sum = 0, m = 0, sq = 0;
    for (let y = reach; y < n - reach; y += step) for (let x = reach; x < n - reach; x += step) { if (weight(x, y) < 0.3) continue; const e = lum(dst.data, (y * n + x) * 4) - lum(src.data, ((y - dy) * n + x - dx) * 4); sum += e; sq += e * e; m++; }
    const v = sq / m - (sum / m) ** 2; if (v < low) { low = v; best = [dx, dy]; }
  }
  const [dx, dy] = best, tone = [0, 1, 2].map((c) => { let sum = 0, m = 0; for (let y = reach; y < n - reach; y++) for (let x = reach; x < n - reach; x++) if (weight(x, y) === 1) { sum += dst.data[(y * n + x) * 4 + c] - src.data[((y - dy) * n + x - dx) * 4 + c]; m++; } return Math.max(-18, Math.min(18, sum / Math.max(1, m))); });
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const w = weight(x, y), sx = x - dx, sy = y - dy; if (!w || sx < 0 || sy < 0 || sx >= n || sy >= n) continue;
    const i = (y * n + x) * 4, j = (sy * n + sx) * 4; if (src.data[j + 3] < 250) continue;
    for (let c = 0; c < 3; c++) dst.data[i + c] = dst.data[i + c] * (1 - w) + (src.data[j + c] + tone[c]) * w;
  }
  o.putImageData(dst, x0, y0);
  return out;
}
