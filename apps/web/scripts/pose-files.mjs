// Serves the pose detector's code from our own site instead of a third party. Copied at build time because it is 14 MB.
import { cpSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const at = (p) => fileURLToPath(new URL(p, import.meta.url));
mkdirSync(at("../public/mediapipe"), { recursive: true });
for (const f of ["vision_wasm_internal.js", "vision_wasm_internal.wasm"]) cpSync(at(`../node_modules/@mediapipe/tasks-vision/wasm/${f}`), at(`../public/mediapipe/${f}`), { dereference: true });
