import { loadMicroPython } from "@micropython/micropython-webassembly-pyscript/micropython.mjs";
import wasm from "@micropython/micropython-webassembly-pyscript/micropython-ulab.wasm?url";
import { SETUP, probe } from "./harness";
import type { Ask, Told } from "./run";

/** A real Python (MicroPython) in a worker of its own. If someone writes a loop that never ends, the page simply closes this worker and starts another. */
const tell = (m: Told) => postMessage(m);
onmessage = async ({ data }: MessageEvent<Ask>) => {
  let out = ""; const say = (s: string) => { if (out.length < 20_000) { out += `${s}\n`; tell({ t: "out", text: `${s}\n` }); } };
  try {
    const py = await loadMicroPython({ url: wasm, stdout: say, stderr: say, linebuffer: true, heapsize: 16 * 1024 * 1024 }); tell({ t: "ready" }); py.runPython(SETUP); py.globals.set("_raw", data.inputs.join("\n")); py.runPython("_feed = _raw.split('\\n') if _raw else []");
    py.runPython(data.code); const got: Told & { t: "done" } = { t: "done", tests: [] };
    for (const [call, want] of data.tests) { py.runPython(probe(call, want)); const [ok, mine, theirs, err] = JSON.parse(py.globals.get("_json") as string) as [boolean, string, string, string]; got.tests.push({ call, ok, mine, theirs, err }); } tell(got);
  } catch (e) { tell({ t: "fail", raw: String((e as Error).message ?? e) }); }
};
