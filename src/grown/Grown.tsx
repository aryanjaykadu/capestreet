import { useEffect, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { create } from "zustand";
import { dayKey, useGame } from "../store";
import { edit, useMe, type Age } from "../people/people";
import { Btn, Segments, Toggle, pop } from "../components/ui";
import { Item, List, TextField } from "../m3/kit";
import { useHero } from "../hero/store";
import { Chibi } from "../hero/Chibi";
import { play } from "../lib/juice";

/** A sum most children under ten can't do in their head. It keeps small fingers out; it isn't a lock. */
const sum = () => [12 + Math.floor(Math.random() * 8), 6 + Math.floor(Math.random() * 4)] as const;
const useOpen = create<{ until: number }>()(() => ({ until: 0 }));
export function Gate({ children, why }: { children: ReactNode; why: string }) {
  const until = useOpen((s) => s.until), [[a, b], roll] = useState(sum), [v, setV] = useState(""), [bad, setBad] = useState(false);
  if (until > Date.now()) return <>{children}</>;
  const go = () => { if (Number(v) === a * b) { play("on"); useOpen.setState({ until: Date.now() + 10 * 60_000 }); } else { play("wrong"); setBad(true); setV(""); roll(sum()); } };
  return <form className="gate" onSubmit={(e) => { e.preventDefault(); go(); }}><h3>Grown-ups only</h3><p>{why}</p><TextField label={`What is ${a} × ${b}?`} type="tel" value={v} onChange={(x) => { setBad(false); setV(x.replace(/\D/g, "").slice(0, 3)); }} error={bad ? "Not quite. Here's another one." : undefined} /><Btn full type="submit" disabled={!v}>Open</Btn></form>;
}

/** Settings for whoever looks after the player. */
export function GrownPage() {
  const g = useGame(), who = useMe(), today = g.used.day === dayKey() ? Math.round(g.used.n) : 0;
  return <Gate why="Set a daily limit and choose what a younger player can use."><section className="card"><h3>Time each day</h3><Segments value={String(g.cap)} onChange={(v) => { play("tick"); g.set({ cap: Number(v) }); }} options={[{ id: "0", label: "Off" }, { id: "15", label: "15" }, { id: "30", label: "30" }, { id: "60", label: "60 min" }]} /><p className="muted">Played today: {today} {today === 1 ? "minute" : "minutes"}. When time is up, the hero goes home until tomorrow.</p></section>
    <section className="card"><h3>Player's age</h3><Segments value={who?.age === "u10" ? "u10" : g.kid ? "10" : "13"} onChange={(age) => { play("tick"); edit({ age: age as Age }); g.set({ kid: age !== "13" }); }} options={[{ id: "u10", label: "Under 10" }, { id: "10", label: "10 to 12" }, { id: "13", label: "13 or older" }]} /><p className="muted">Under 13 there are no ads, no buying and no chat, and hearts never run out.</p></section>
    {g.kid && <List><Item label="Let Pip listen" line="In Chrome and Edge, speech is turned into text by the browser maker's servers. Off means typing and tapping only. Pip can still talk." end={<Toggle label="Let Pip listen" checked={g.ears} onChange={(ears) => g.set({ ears })} />} /></List>}</Gate>;
}

/** Counts minutes while the app is really being used, and lands the hero when a grown-up's limit is reached. */
export function Landing() {
  const g = useGame(), look = useHero((h) => h.look), [asking, ask] = useState(false), today = dayKey();
  useEffect(() => { const t = setInterval(() => { if (document.hidden) return; const s = useGame.getState(), d = dayKey(); s.set({ used: { day: d, n: (s.used.day === d ? s.used.n : 0) + 0.25 } }); }, 15_000); return () => clearInterval(t); }, []);
  const over = g.cap > 0 && g.used.day === today && g.used.n >= g.cap + (g.more.day === today ? g.more.n : 0); useEffect(() => { if (over) { play("time"); ask(false); } }, [over]);
  if (!over) return null;
  return <motion.div className="landing" role="dialog" aria-modal="true" aria-label="Time to land" initial={{ opacity: 0 }} animate={{ opacity: 1 }}><motion.div initial={{ y: -260 }} animate={{ y: 0 }} transition={{ ...pop, stiffness: 160 }}><Chibi look={look} pose="land" size={230} /></motion.div><h1>Time to land</h1><p>That's {g.cap} minutes for today. Your street will be here tomorrow.</p>
    {asking ? <Gate why="Give 10 more minutes."><Btn full onClick={() => { g.set({ more: { day: today, n: (g.more.day === today ? g.more.n : 0) + 10 } }); play("on"); }}>10 more minutes</Btn></Gate> : <Btn tone="white" onClick={() => ask(true)}>Ask a grown-up</Btn>}</motion.div>;
}
