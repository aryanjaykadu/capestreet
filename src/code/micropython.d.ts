declare module "@micropython/micropython-webassembly-pyscript/micropython.mjs" {
  export interface Py { runPython(code: string): unknown; globals: { get(n: string): unknown; set(n: string, v: unknown): void }; }
  export function loadMicroPython(o: { url?: string; stdout?: (s: string) => void; stderr?: (s: string) => void; linebuffer?: boolean; heapsize?: number }): Promise<Py>;
}
