import { toHex } from "./art";
import { toLook, type Traits } from "./traits";
import type { HeroLook } from "./types";

/** Pinned to the installed package. A test checks that they match. */
export const VISION_VERSION = "1.5.0";
const WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VISION_VERSION}/wasm`;
const MODELS = "https://storage.googleapis.com/mediapipe-models";

export class PhotoError extends Error {}
export type Step = "load" | "face" | "hair" | "draw";
export interface PhotoResult { look: Partial<HeroLook>; saw: string[]; dots: [number, number][]; traits: Traits; }

let ready: Promise<{ face: import("@mediapipe/tasks-vision").FaceLandmarker; seg: import("@mediapipe/tasks-vision").ImageSegmenter }> | null = null;
const load = () => (ready ??= (async () => {
  const { FilesetResolver, FaceLandmarker, ImageSegmenter } = await import("@mediapipe/tasks-vision");
  const files = await FilesetResolver.forVisionTasks(WASM);
  const [face, seg] = await Promise.all([
    FaceLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: `${MODELS}/face_landmarker/face_landmarker/float16/1/face_landmarker.task`, delegate: "CPU" }, runningMode: "IMAGE", numFaces: 4, outputFaceBlendshapes: true }),
    ImageSegmenter.createFromOptions(files, { baseOptions: { modelAssetPath: `${MODELS}/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite`, delegate: "CPU" }, runningMode: "IMAGE", outputCategoryMask: true, outputConfidenceMasks: false }),
  ]);
  return { face, seg };
})().catch((e) => { ready = null; console.error(e); throw new PhotoError("Couldn't load the face model. Check your connection and try again."); }));
/** Starts the download early, while the player is still choosing a photo. */
export const warmUp = () => void load().catch(() => {});

/** Any image file, shrunk to at most 1024 pixels. */
export async function toCanvas(src: Blob): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(src).catch(() => { throw new PhotoError("That file isn't a photo we can open. Try a JPG or PNG."); });
  const k = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c;
}

const paint = () => new Promise((r) => setTimeout(r, 60));
const median = (a: number[]) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const at = (a: number[], q: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * q))] ?? 0; };

/** Reads a photo on this device and suggests a hero. Nothing is uploaded. */
export async function heroFromPhoto(photo: HTMLCanvasElement, onStep: (s: Step) => void = () => {}): Promise<PhotoResult> {
  onStep("load");
  const { face, seg } = await load();
  onStep("face"); await paint();
  const found = face.detect(photo);
  const W = photo.width;
  const wide = (p: { x: number }[]) => Math.abs(p[454].x - p[234].x) * W;
  const faces = found.faceLandmarks.map((p, i) => ({ p, i, w: wide(p) })).sort((a, b) => b.w - a.w);
  if (!faces.length) throw new PhotoError("We couldn't find a face. Use a bright, front-facing photo.");
  if (faces[1] && faces[1].w > faces[0].w * 0.5) throw new PhotoError("There's more than one face here. Use a photo of just one person.");
  if (faces[0].w < 60) throw new PhotoError("The face is too small to read. Move closer or crop the photo.");
  const { p, i } = faces[0];
  if (crowd(photo, p, faces[0].w, (c) => face.detect(c).faceLandmarks)) throw new PhotoError("There's more than one face here. Use a photo of just one person.");
  const shapes = Object.fromEntries((found.faceBlendshapes[i]?.categories ?? []).map((c) => [c.categoryName, c.score]));
  onStep("hair"); await paint();
  const zoom = headCrop(photo, p);
  const res = seg.segment(zoom.canvas), mask = res.categoryMask!;
  const cls = mask.getAsUint8Array().slice(), mw = mask.width, mh = mask.height;
  res.close();
  const traits = measure(zoom.canvas, zoom.points, cls, mw, mh, shapes);
  onStep("draw"); await paint();
  return { ...toLook(traits), traits, dots: p.filter((_, k) => k % 6 === 0).map((q) => [q.x, q.y]) };
}

type Pt = { x: number; y: number };
/** Small faces beside the main one can slip past a full-photo search, so each side gets its own look. */
function crowd(photo: HTMLCanvasElement, p: Pt[], w: number, find: (c: HTMLCanvasElement) => Pt[][]): boolean {
  const W = photo.width, H = photo.height, a = Math.min(p[454].x, p[234].x) * W - w * 0.25, b = Math.max(p[454].x, p[234].x) * W + w * 0.25;
  return [[0, a], [b, W]].some(([l, r]) => {
    const cw = r - l;
    if (cw < w * 0.9) return false;
    const c = document.createElement("canvas"), side = Math.min(H, cw * 1.5), y = Math.max(0, Math.min(H - side, p[10].y * H - side * 0.4)), k = 480 / Math.max(cw, side);
    c.width = Math.round(cw * k); c.height = Math.round(side * k);
    c.getContext("2d")!.drawImage(photo, l, y, cw, side, 0, 0, c.width, c.height);
    return find(c).some((q) => (Math.abs(q[454].x - q[234].x) * c.width) / k > w * 0.5);
  });
}
/** Cuts out the head and shoulders. The hair model only sees 256 pixels, so a tight crop makes its mask far sharper. */
function headCrop(photo: HTMLCanvasElement, p: Pt[]): { canvas: HTMLCanvasElement; points: Pt[] } {
  const W = photo.width, H = photo.height, fw = Math.abs(p[454].x - p[234].x) * W, fh = Math.abs(p[152].y - p[10].y) * H, cx = ((p[454].x + p[234].x) / 2) * W, top = p[10].y * H;
  const x = Math.max(0, cx - fw * 1.6), y = Math.max(0, top - fh * 1.05), w = Math.min(W, cx + fw * 1.6) - x, h = Math.min(H, top + fh * 2.4) - y;
  const k = 640 / Math.max(w, h), c = document.createElement("canvas");
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  c.getContext("2d", { willReadFrequently: true })!.drawImage(photo, x, y, w, h, 0, 0, c.width, c.height);
  return { canvas: c, points: p.map((q) => ({ x: (q.x * W - x) / w, y: (q.y * H - y) / h })) };
}
function measure(photo: HTMLCanvasElement, p: Pt[], cls: Uint8Array, mw: number, mh: number, sh: Record<string, number>): Traits {
  const W = photo.width, H = photo.height, px = photo.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, W, H).data;
  const kind = (x: number, y: number) => { const a = Math.floor((x / W) * mw), b = Math.floor((y / H) * mh); return a < 0 || b < 0 || a >= mw || b >= mh ? 0 : cls[b * mw + a]; };
  const col = (x: number, y: number) => { const k = (Math.round(Math.max(0, Math.min(H - 1, y))) * W + Math.round(Math.max(0, Math.min(W - 1, x)))) * 4; return [px[k], px[k + 1], px[k + 2]]; };
  const lum = (c: number[]) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
  const L = (n: number) => ({ x: p[n].x * W, y: p[n].y * H });
  const top = L(10), chin = L(152), lf = L(234), rt = L(454);
  const fw = Math.abs(rt.x - lf.x), fh = Math.abs(chin.y - top.y), x0 = Math.min(lf.x, rt.x), cx = (lf.x + rt.x) / 2;
  const patch = (c: Pt, r: number) => { const out: number[][] = []; for (let y = -r; y <= r; y += 1) for (let x = -r; x <= r; x += 1) out.push(col(c.x + x, c.y + y)); return out; };
  const tone = (list: number[][], q = 0.5) => { const s = [...list].sort((a, b) => lum(a) - lum(b)); const mid = s.slice(Math.floor(s.length * Math.max(0, q - 0.15)), Math.ceil(s.length * Math.min(1, q + 0.15))); return [0, 1, 2].map((k) => median(mid.map((c) => c[k]))); };
  const r = Math.max(2, Math.round(fw * 0.045));
  // Eye whites are close to neutral, so their tint is the tint of the light. Correct part of it.
  const whites: number[][] = [];
  for (const [a, b, up, low] of [[33, 133, 159, 145], [362, 263, 386, 374]]) {
    const A = L(a), B = L(b), U = L(up), D = L(low), open = D.y - U.y;
    for (let t = 0.12; t < 0.9; t += 0.03) for (let v = 0.3; v < 0.75; v += 0.12) whites.push(col(A.x + (B.x - A.x) * t, U.y + open * v));
  }
  whites.sort((a, b) => lum(b) - lum(a));
  const lit = whites.slice(Math.floor(whites.length * 0.04), Math.floor(whites.length * 0.22)), w3 = [0, 1, 2].map((k) => median(lit.map((c) => c[k]))), grey = (w3[0] + w3[1] + w3[2]) / 3;
  const fixed = (c: number[]) => c.map((v, k) => Math.min(255, v * gain[k]));

  // Skin: both cheeks and the bridge of the nose, leaning to the lit side.
  const cheeks = [50, 280, 205, 425, 4].flatMap((n) => patch(L(n), r));
  const facePx: number[][] = [];
  for (let y = top.y; y < chin.y; y += 3) for (let x = x0; x < x0 + fw; x += 3) if (kind(x, y) === 3) facePx.push(col(x, y));
  const ck = tone(cheeks, 0.62), all = facePx.length > 60 ? tone(facePx, 0.6) : ck;
  const skin = ck.map((v, k) => (v + all[k]) / 2), skinL = lum(ck);
  const gain = grey > 70 && grey > skinL * 0.85 ? w3.map((v) => Math.max(0.87, Math.min(1.16, 1 + (grey / Math.max(1, v) - 1) * 0.55))) : [1, 1, 1];

  // Hair: only what sits near this face, so someone behind them doesn't count.
  const box = { l: x0 - fw * 0.85, r: x0 + fw * 1.85, t: top.y - fh * 0.95, b: chin.y + fh * 1.3 };
  const hx: number[] = [], hy: number[] = [], hc: number[][] = [];
  let edge = 0, n = 0;
  const st = W / mw, sv = H / mh;
  for (let y = Math.max(0, box.t); y < Math.min(H, box.b); y += sv) for (let x = Math.max(0, box.l); x < Math.min(W, box.r); x += st) {
    if (kind(x, y) !== 1) continue;
    n++; hx.push(x); hy.push(y); if (n % 3 === 0) hc.push(col(x, y));
    if (kind(x + st, y) !== 1 || kind(x - st, y) !== 1 || kind(x, y + sv) !== 1 || kind(x, y - sv) !== 1) edge++;
  }
  const cell = st * sv, has = n * cell > fw * fh * 0.03;
  const browY = (L(105).y + L(334).y) / 2;
  let fore = 0, covered = 0;
  for (let y = top.y + (browY - top.y) * 0.1; y < browY - fh * 0.02; y += 2) for (let x = cx - fw * 0.32; x < cx + fw * 0.32; x += 2) { fore++; if (kind(x, y) === 1) covered++; }
  // A hat: the accessory or clothes class sitting right above the forehead.
  let above = 0, hatN = 0;
  for (let y = top.y - fh * 0.32; y < top.y - fh * 0.04; y += 3) for (let x = cx - fw * 0.36; x < cx + fw * 0.36; x += 3) { above++; if (kind(x, y) >= 4) hatN++; }
  // Parting: where the hairline climbs highest across the forehead.
  const cols: { u: number; y: number }[] = [];
  for (let u = -0.36; u <= 0.36; u += 0.04) { let y = browY; while (y > top.y - fh * 0.5 && kind(cx + u * fw, y) !== 1) y -= 2; cols.push({ u, y }); }
  const high = Math.min(...cols.map((c) => c.y)), peak = cols.filter((c) => c.y <= high + fh * 0.03), part = peak.reduce((s, c) => s + c.u, 0) / peak.length / 0.36;

  // Glasses: the segmenter's "accessory" class, and hard horizontal edges across the nose bridge.
  let eyeN = 0, acc = 0;
  const eyeY = (L(159).y + L(386).y) / 2;
  for (let y = eyeY - fh * 0.12; y < eyeY + fh * 0.16; y += 2) for (let x = x0 + fw * 0.08; x < x0 + fw * 0.92; x += 2) { eyeN++; if (kind(x, y) === 5) acc++; }
  const bridge: number[] = [], a = L(9), b = L(195);
  for (const off of [-0.02, 0, 0.02]) { let prev = -1, best = 0; for (let k = 0; k <= 40; k++) { const v = lum(col(a.x + off * fw + ((b.x - a.x) * k) / 40, a.y + ((b.y - a.y) * k) / 40)); if (prev >= 0) best = Math.max(best, Math.abs(v - prev)); prev = v; } bridge.push(best / Math.max(40, skinL)); }
  const glasses = Math.min(1, (acc / Math.max(1, eyeN)) * 4 + Math.min(0.42, Math.max(0, median(bridge) - 0.1) * 3.2));

  const shade = (ids: number[]) => { const v = median(ids.map((q) => median(patch(L(q), r).map(lum)))); return Math.max(0, 1 - v / Math.max(1, skinL)); };
  const brow = [105, 66, 334, 296].map((q) => at(patch(L(q), r).map(lum), 0.25)), fhL = median([151, 108, 337].map((q) => median(patch(L(q), r).map(lum))));
  const avg = (x: string, y: string) => ((sh[x] ?? 0) + (sh[y] ?? 0)) / 2;
  return {
    skin: toHex(fixed(skin)), hair: has ? toHex(fixed(tone(hc, 0.5))) : null,
    hairAmount: (n * cell) / (fw * fh), hairDrop: has ? (at(hy, 0.97) - chin.y) / fh : -1, hairTop: has ? (top.y - at(hy, 0.02)) / fh : 0, hairWide: has ? (at(hx, 0.98) - at(hx, 0.02)) / fw : 0,
    fringe: covered / Math.max(1, fore), part, rough: n ? edge / Math.sqrt(n) : 0,
    faceRatio: fw / fh, smile: avg("mouthSmileLeft", "mouthSmileRight"), open: Math.max(sh.jawOpen ?? 0, avg("mouthUpperUpLeft", "mouthUpperUpRight") * 0.5), blink: avg("eyeSquintLeft", "eyeSquintRight") > 0.75 ? 0.7 : avg("eyeBlinkLeft", "eyeBlinkRight"),
    browLift: sh.browInnerUp ?? 0, browDrop: avg("browDownLeft", "browDownRight"), browDark: Math.max(0, 1 - median(brow) / Math.max(1, fhL)),
    hat: hatN / Math.max(1, above), glasses, dark: Math.min(shade([230, 450]), shade([229, 449]), shade([223, 443])), lipDark: shade([164, 167, 393]), chinDark: shade([200, 199, 201, 421]), jawDark: shade([214, 434, 210, 430]),
  };
}
