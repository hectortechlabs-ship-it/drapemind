// On-device models, fetched from Hugging Face on first use and cached by the browser. Nothing is uploaded.
import type { Category, Pattern } from "@drapemind/shared-types";
import { CLIP_LABELS, CLIP_PATTERNS } from "@drapemind/ai";

type Progress = (percent: number) => void;
const lib = () => import("@huggingface/transformers");
const tracker = (p?: Progress) => { const files: Record<string, [number, number]> = {}; return (e: any) => { if (e.status === "progress" && e.total) { files[e.file] = [e.loaded, e.total]; const v = Object.values(files); p?.(Math.round((v.reduce((s, x) => s + x[0], 0) / v.reduce((s, x) => s + x[1], 0)) * 100)); } }; };
export const hasWebGpu = () => typeof navigator !== "undefined" && "gpu" in navigator;

let matte: Promise<any> | null = null;
/** BiRefNet lite (MIT). Returns a mask at the source size. About 115 MB, so it only runs when asked for. */
export async function modelMask(blob: Blob, w: number, h: number, progress?: Progress): Promise<Uint8Array> {
  const { AutoModel, AutoProcessor, RawImage } = await lib(), id = "onnx-community/BiRefNet_lite-ONNX";
  matte ??= Promise.all([AutoModel.from_pretrained(id, { dtype: "fp16", device: hasWebGpu() ? "webgpu" : "wasm", progress_callback: tracker(progress) }), AutoProcessor.from_pretrained(id, {})]).catch((e) => { matte = null; throw e; });
  const [model, processor] = await matte, image = await RawImage.fromBlob(blob), { pixel_values } = await processor(image);
  const { output_image } = await model({ input_image: pixel_values });
  const mask = await RawImage.fromTensor(output_image[0].sigmoid().mul(255).to("uint8")).resize(w, h);
  return new Uint8Array(mask.data);
}
let clip: Promise<any> | null = null;
const loadClip = (p?: Progress) => (clip ??= lib().then(async (t) => {
  const id = "Xenova/clip-vit-base-patch32", o = { dtype: "q8" as const, progress_callback: tracker(p) };
  const [tokenizer, text, processor, vision] = await Promise.all([t.AutoTokenizer.from_pretrained(id), t.CLIPTextModelWithProjection.from_pretrained(id, o), t.AutoProcessor.from_pretrained(id, {}), t.CLIPVisionModelWithProjection.from_pretrained(id, o)]);
  const embed = async (labels: string[]) => { const { text_embeds } = await text(tokenizer(labels.map((l) => `a product photo of ${l}`), { padding: true, truncation: true })); return text_embeds.normalize().tolist() as number[][]; };
  return { t, processor, vision, categories: Object.keys(CLIP_LABELS) as Category[], cat: await embed(Object.values(CLIP_LABELS) as string[]), patterns: Object.keys(CLIP_PATTERNS) as Pattern[], pat: await embed(Object.values(CLIP_PATTERNS)) };
}).catch((e) => { clip = null; throw e; }));
const best = (v: number[], labels: number[][]) => { const s = labels.map((l) => Math.exp(100 * l.reduce((a, x, i) => a + x * v[i], 0) - 25)), sum = s.reduce((a, b) => a + b, 0), i = s.indexOf(Math.max(...s)); return { i, p: s[i] / sum }; };
/** CLIP ViT-B/32 (MIT): a likely category and pattern, plus the 512-number fingerprint used for duplicates. */
export async function recognise(blob: Blob, progress?: Progress) {
  const c = await loadClip(progress), image = await c.t.RawImage.fromBlob(blob), { image_embeds } = await c.vision(await c.processor(image));
  const embedding = image_embeds.normalize().tolist()[0] as number[], a = best(embedding, c.cat), b = best(embedding, c.pat);
  return { embedding, category: c.categories[a.i] as Category, confidence: a.p, pattern: c.patterns[b.i] as Pattern };
}
