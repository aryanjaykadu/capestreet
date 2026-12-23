import { useEffect } from "react";
import { createPortal } from "react-dom";
import { create } from "zustand";
import { useGame } from "../store";
import { useNav } from "../nav";
import { Ask } from "./Ask";

interface Pip { requestWindow: (o: { width: number; height: number }) => Promise<Window>; }
const pip = () => (window as unknown as { documentPictureInPicture?: Pip }).documentPictureInPicture;
/** A small always-on-top window. Chrome and Edge on a computer have it. */
export const canFloat = () => typeof window !== "undefined" && !!pip();
export const useFloat = create<{ win: Window | null }>(() => ({ win: null }));

const dress = (w: Window) => { const a = document.documentElement, b = w.document.documentElement; b.style.cssText = a.style.cssText; for (const [k, v] of Object.entries(a.dataset)) b.dataset[k] = v; };
export async function float() {
  const open = useFloat.getState().win;
  if (open) return open.focus();
  try {
    const w = await pip()!.requestWindow({ width: 380, height: 420 });
    for (const n of document.querySelectorAll("style, link[rel=stylesheet]")) w.document.head.append(n.cloneNode(true));
    w.document.title = "Cape Street"; w.document.body.className = "float-body"; dress(w);
    w.addEventListener("pagehide", () => useFloat.setState({ win: null }));
    useFloat.setState({ win: w });
  } catch { useNav.getState().open({ toast: "Your browser wouldn't open the floating window." }); }
}
export function Floater() {
  const win = useFloat((f) => f.win), look = useGame((g) => g.settings);
  useEffect(() => { if (win) dress(win); }, [win, look]);
  return win && createPortal(<main className="float-in"><Ask /></main>, win.document.body);
}
