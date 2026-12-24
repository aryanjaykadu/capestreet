import { loadMicroPython, type Py } from "@micropython/micropython-webassembly-pyscript/micropython.mjs";
import wasm from "@micropython/micropython-webassembly-pyscript/micropython-ulab.wasm?url";
import { perform, pipe } from "./engine";
import type { Ask, Told } from "./run";

/** A real Python (MicroPython) in a worker of its own. If someone writes a loop that never ends, the page simply closes this worker and starts another. */
const tell = (m: Told) => postMessage(m), p = pipe(tell); let py: Promise<Py> | undefined;
const load = () => (py ??= loadMicroPython({ url: wasm, stdout: p.hear, stderr: p.hear, linebuffer: true, heapsize: 16 * 1024 * 1024 }));
/** "warm" only gets Python ready, so the next run starts at once. */
onmessage = async ({ data }: MessageEvent<Ask | "warm">) => { try { const x = await load(); if (data === "warm") return; tell({ t: "ready" }); perform(x, data, p, tell); } catch (e) { if (data !== "warm") tell({ t: "fail", raw: String((e as Error).message ?? e) }); } };
