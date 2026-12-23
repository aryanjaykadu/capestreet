import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Bar, Btn, glide, hueVars, pop } from "../components/ui";
import { Back, Check, Lock, Next } from "../components/Icons";
import { Chibi } from "../hero/Chibi";
import { useHero } from "../hero/store";
import { suitById, type HeroLook } from "../hero/types";
import { hueSet } from "../theme";
import { useGame } from "../store";
import { useNav } from "../nav";
import { useAlpha } from "../alpha/store";
import { useCode } from "../code/store";
import { useClash } from "../clash/store";
import { useFounder } from "../founder/store";
import { useLab } from "../lab/store";
import { usePlay } from "../games/store";
import { useTrade } from "../trade/store";
import { startLevel } from "../screens/start";
import { play } from "../lib/juice";
import { PATHS, pathById, progressOf, type Facts, type Path } from "./careers";
import "./paths.css";

/** Everything the paths measure, gathered from where it really happens. */
export function useFacts(): Facts {
  const done = useGame((g) => g.done), acts = useGame((g) => g.acts), code = useCode((s) => s.done), alphas = useAlpha((s) => s.done), signals = useAlpha((s) => s.saved.length), rank = useClash((s) => s.peak), accounts = useTrade((s) => s.accounts), stars = useFounder((s) => s.stars), arena = useLab((s) => s.best.arena ?? 0), cases = usePlay((s) => s.cases);
  return useMemo(() => { const fills = accounts.flatMap((a) => a.fills).filter((x) => !x.dead); return { done, code: Object.keys(code).length, alphas: Object.keys(alphas).length, signals, rank, trades: fills.length, closed: fills.filter((x) => x.gain !== undefined).length, stars, arena, cases: Object.keys(cases).length, acts: acts.map((a) => a.scene) }; }, [done, acts, code, alphas, signals, rank, accounts, stars, arena, cases]);
}
const dress = (look: HeroLook, p: Path): HeroLook => { const s = suitById(p.id === "quant" ? "crystal" : p.id === "founder" ? "solar" : "foil"), c = hueSet(p.hue, false).b; return { ...look, suitColor: s.base, trim: s.trim, capeColor: c, cape: look.cape === "none" ? "long" : look.cape }; };

export function PathCards({ onOpen }: { onOpen: (id: string) => void }) {
  const f = useFacts(), look = useHero((h) => h.look); return <section className="paths"><h2>Become one</h2><div>{PATHS.map((p) => { const g = progressOf(p, f); return <button key={p.id} className="path-card" style={hueVars(p.hue)} onClick={() => { play("whoosh"); onOpen(p.id); }}><Chibi look={dress(look, p)} pose={g.done ? "cheer" : "hover"} size={92} /><span><b>{p.name}</b><small>{g.done ? "Finished" : g.share ? p.stages[g.at].name : p.line}</small><Bar value={g.share} label={`${p.name} progress`} color="var(--h)" /></span></button>; })}</div></section>;
}

export function PathPage({ id, back }: { id: string; back: () => void }) {
  const p = pathById(id)!, f = useFacts(), g = progressOf(p, f), [open, setOpen] = useState(g.at), look = useHero((h) => h.look), hero = useHero((h) => h.name), nav = useNav();
  return <div style={hueVars(p.hue)} className="path"><button className="back" onClick={back}><Back size={20} /> Learn</button>
    <section className="path-hero"><motion.span initial={{ scale: 0.8 }} animate={{ scale: 1 }} transition={pop}><Chibi look={dress(look, p)} pose={g.done ? "cheer" : "hover"} size={150} /></motion.span><div><h1>{p.name}</h1><p>{p.line}</p><Bar big value={g.share} label="Path progress" /><small className="num">{Math.round(g.share * 100)}%</small></div></section>
    <ol className="path-steps">{p.stages.map((s, i) => { const st = g.stages[i], on = open === i, locked = i > g.at && !st.ok; return <li key={s.name} className={`${st.ok ? "ok" : ""} ${i === g.at && !g.done ? "now" : ""}`}><button className="path-head" aria-expanded={on} onClick={() => { play("tick"); setOpen(on ? -1 : i); }}><i>{st.ok ? <Check size={20} /> : locked ? <Lock size={16} /> : i + 1}</i><span><b>{s.name}</b><small>{s.why}</small></span></button>
      {on && <motion.ul initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} transition={glide}>{st.needs.map((n) => <li key={n.say}><button className="ripple" onClick={() => { play("whoosh"); if (n.go.at === "level") startLevel(n.go.id); else nav.go(n.go.tab); }}><span>{n.say}<Bar value={n.have / n.goal} label={n.say} color="var(--h)" /></span>{n.have >= n.goal ? <Check size={20} /> : <><small className="num">{n.goal === 1 ? "" : n.goal >= 100 ? n.have : `${n.have}/${n.goal}`}</small><Next size={18} /></>}</button></li>)}</motion.ul>}</li>; })}</ol>
    {g.done && <section className="card path-cert"><h2>You finished the whole path</h2><p>Save it as a picture. It lists what you did, so anyone can ask you about it.</p><Btn onClick={() => void certificate(p, hero, f)}>Save my certificate</Btn></section>}
    <section className="lab-notes"><p><b>What this means</b>{p.honest}</p></section></div>;
}

/** Draws what was done, in plain numbers. It doesn't claim to be a degree. */
async function certificate(p: Path, hero: string, f: Facts) {
  const c = document.createElement("canvas"), g = c.getContext("2d")!, col = hueSet(p.hue, false).b, font = (w: number, s: number) => `${w} ${s}px "Google Sans Flex Variable", system-ui`; c.width = 1400; c.height = 1000; g.fillStyle = col; g.fillRect(0, 0, 1400, 1000); g.fillStyle = "#fffdf6"; g.strokeStyle = "#1a1230"; g.lineWidth = 8; g.beginPath(); g.roundRect(50, 50, 1300, 900, 50); g.fill(); g.stroke(); g.fillStyle = "#1a1230"; g.textAlign = "center";
  const t = (s: string, y: number, w: number, z: number) => { g.font = font(w, z); g.fillText(s, 700, y, 1160); }; t("Cape Street", 160, 800, 40); t(hero, 320, 860, 96); t(`finished the ${p.name} path`, 400, 560, 44); const facts = p.id === "quant" ? [`${Object.keys(f.done).length} lessons`, `${f.code} Python challenges`, `${f.alphas} alpha missions`] : p.id === "trader" ? [`${Object.keys(f.done).length} lessons`, `${f.trades} practice trades`, `${f.cases} case files`] : [`${Object.keys(f.done).length} lessons`, `${f.stars} stars in Founder`, `${f.code} Python challenges`];
  facts.forEach((s, i) => { g.fillStyle = col; g.beginPath(); g.roundRect(160 + i * 370, 500, 340, 150, 34); g.globalAlpha = 0.18; g.fill(); g.globalAlpha = 1; g.fillStyle = "#1a1230"; const [n, ...r] = s.split(" "); g.font = font(840, 60); g.fillText(n, 330 + i * 370, 575); g.font = font(560, 27); g.fillText(r.join(" "), 330 + i * 370, 622); }); t(new Date().toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }), 760, 560, 34); t("A record of practice in a learning game. Not a licence or a degree.", 860, 480, 28);
  const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/png")); if (!blob) return; const file = new File([blob], `cape-street-${p.id}.png`, { type: "image/png" }); if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: "Cape Street" }); return; } catch { return; } } const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
