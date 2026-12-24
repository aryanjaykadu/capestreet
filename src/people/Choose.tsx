import { useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { motion } from "motion/react";
import { Hero } from "../hero/Hero";
import { pop } from "../components/ui";
import { play } from "../lib/juice";
import { setLanguage } from "../i18n";
import { useGame } from "../store";
import { further, type Sum } from "./merge";
import "./signin.css";

export type Choice = "here" | "there" | "neither";
/** Asks which hero an account should keep, over whatever is on screen. With no heroes to show, it asks if a sign-in nobody here started is really theirs. */
export async function choose(here: Sum | null, there: Sum | null, who?: string): Promise<Choice> {
  try { await setLanguage(useGame.getState().settings.lang); } catch { /* English still works */ }
  const box = document.createElement("div"); box.className = "si-over"; box.setAttribute("data-live", ""); document.body.append(box);
  const root = createRoot(box), was = document.activeElement as HTMLElement | null;
  return new Promise((done) => root.render(<Ask here={here} there={there} who={who} done={(c) => { play(c === "neither" ? "close" : "unlock"); done(c); setTimeout(() => { root.unmount(); box.remove(); was?.focus?.(); }, 0); }} />));
}

function Ask({ here, there, who, done }: { here: Sum | null; there: Sum | null; who?: string; done: (c: Choice) => void }) {
  const box = useRef<HTMLDivElement>(null), best = here && there ? further(here, there) : "here";
  useEffect(() => { play("open"); box.current?.focus(); }, []);
  const key = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { e.stopPropagation(); done("neither"); return; } if (e.key !== "Tab") return;
    const all = [...box.current!.querySelectorAll<HTMLElement>("button")], i = all.indexOf(document.activeElement as HTMLElement); e.preventDefault(); all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
  };
  const card = (side: "here" | "there", s: Sum, where: string) => <button className={side === best ? "on" : ""} onClick={() => done(side)}>
    <span style={{ background: s.look.bg }}><Hero look={s.look} size={96} bust still /></span><b translate="no">{s.name}</b><small>{where}</small>
    <small>Level {s.level}</small><small>{s.done.length} {s.done.length === 1 ? "level" : "levels"} cleared</small>{side === best && <i>Further along</i>}</button>;
  return <motion.div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="si-ask" className="si-ask" onKeyDown={key} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={pop}>
    {here && there ? <><h2 id="si-ask">Which hero do you want to keep?</h2><p>The one you pick goes in your account. The other stays on this device, so nothing is lost.</p>
      <div className="si-heroes">{card("here", here, "On this device")}{card("there", there, "In your account")}</div><button className="ink ink-bare" onClick={() => done("neither")}>Not now</button></>
      : <><h2 id="si-ask">Is this you?</h2><p>A link is signing you in{who ? <> as <b translate="no">{who}</b></> : null}. If you didn't ask for it, say no and nothing changes.</p><button className="ink ink-paper" onClick={() => done("neither")}>No, stop</button><button className="ink ink-sun" onClick={() => done("here")}>Yes, that's me</button></>}
  </motion.div>;
}
