import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { growth } from "../components/Fly";
import { Btn, IconBtn, Sheet, hueVars, pop } from "../components/ui";
import { Back, Bolt, Cheddar, Close, Next } from "../components/Icons";
import { EnglishBtn } from "../i18n/Picker";
import { Hero } from "../hero/Hero";
import { useHero } from "../hero/store";
import { confetti, play } from "../lib/juice";
import type { Answered } from "../mind/engine";
import { startLevel } from "../screens/start";
import { useGame } from "../store";
import type { Mark } from "./cards";
import { SITTING, filed, hueOf, isWhole, lessonFor, lineOf, nameOf, sponsorAfter, type Card } from "./deck";
import { GAP, PAY } from "./day";
import { dealNow, personNow } from "./now";
import { Reel, type ReelHandle } from "./Reel";
import { Between, Flag, Slide } from "./Slide";
import { endSitting, finished, useFeed } from "./store";
import "./feed.css";

type Stop = { t: "card"; c: Card; no: number } | { t: "ad"; n: number; node: ReactNode } | { t: "bye"; n: number };
const keyOf = (s: Stop) => (s.t === "card" ? s.c.id : `${s.t}${s.n}`);

/** Scroll to learn: one small thing on each screen.
 *  `between` is OPTIONAL and for sponsors. It's asked once after every 12th card, with how many cards have gone by, and never for under-13s. If it gives nothing back, no card is added. */
export function Feed({ onClose, between }: { onClose: () => void; between?: (n: number) => ReactNode }) {
  const [grow] = useState(growth), [who] = useState(personNow), [cards, setCards] = useState(() => dealNow(SITTING, [], who)), [slots, setSlots] = useState<Record<number, ReactNode>>({}), [marks, setMarks] = useState<Record<string, Mark>>({}), [at, setAt] = useState(0);
  const [list, setList] = useState(false), [look, setLook] = useState<{ cards: Card[]; from: number } | null>(null), [lookAt, setLookAt] = useState(0), [paid, setPaid] = useState(0), kept = useFeed((s) => s.saved), saved = useMemo(() => kept.filter(isWhole), [kept]), swiped = useFeed((s) => s.swiped), face = useHero((h) => h.look);
  const reel = useRef<ReelHandle>(null), tries = useRef<Answered[]>([]), seen = useRef(new Set<string>()), got = useRef(marks), cheered = useRef(new Set<number>()), close = useRef(onClose); close.current = onClose;
  const stops = useMemo(() => cards.flatMap((c, i): Stop[] => { const n = i + 1; return [{ t: "card", c, no: n }, ...(slots[n] ? [{ t: "ad", n, node: slots[n] } as Stop] : []), ...(n % SITTING === 0 || n === cards.length ? [{ t: "bye", n } as Stop] : [])]; }), [cards, slots]);
  const here = look ? { t: "card" as const, c: look.cards[Math.min(lookAt, look.cards.length - 1)], no: lookAt + 1 } : stops[Math.min(at, stops.length - 1)], no = here.t === "card" ? here.no : here.n;

  /** Hands the answers to the memory engine in one go, so three cards on a topic count as one sitting and not three. */
  const file = () => { const a = tries.current; tries.current = []; if (a.length) useGame.getState().study(a); };
  useEffect(() => {
    document.body.classList.add("locked"); const away = () => { if (document.hidden) file(); }; document.addEventListener("visibilitychange", away);
    return () => { document.body.classList.remove("locked"); document.removeEventListener("visibilitychange", away); file(); const ids = [...seen.current]; seen.current.clear(); if (ids.length > 1 || Object.keys(got.current).length) endSitting(ids); };
  }, []);
  useEffect(() => {
    if (look || !stops[at]) return; const s = stops[at];
    if (s.t === "card") { seen.current.add(s.c.id); if (s.no > 1 && !swiped) useFeed.setState({ swiped: true }); }
    if (s.t === "bye" && !cheered.current.has(s.n)) { cheered.current.add(s.n); file(); play("win"); confetti(0.7); }
    // The spot is asked for two cards early, below anything that's on screen, so nothing ever jumps.
    if (between && s.t === "card") { const n = Math.ceil((s.no + 1) / GAP) * GAP; if (n - s.no <= 2 && !(n in slots) && n <= cards.length && sponsorAfter(n, who.kid)) setSlots((x) => ({ ...x, [n]: between(n) || null })); }
  }, [at, stops, look]);
  useEffect(() => { if (!paid) return; const t = setTimeout(() => setPaid(0), 2400); return () => clearTimeout(t); }, [paid]);

  const mark = (c: Card, right: boolean | null, pick = 0) => {
    const id = look ? `again:${c.id}` : c.id; if (got.current[id]) return; got.current = { ...got.current, [id]: { right, pick } }; setMarks(got.current);
    // Going back over a saved card is practice. It doesn't pay or count.
    if (look) return; const a = filed(c, right, useGame.getState()); if (a) tries.current.push(a);
    if (finished()) { setPaid(Date.now()); setTimeout(() => play("coin"), 420); }
  };
  const more = () => { play("whoosh"); setCards((x) => [...x, ...dealNow(SITTING, x, who)]); }, had = useRef(cards.length);
  useEffect(() => { if (cards.length > had.current) { had.current = cards.length; reel.current?.move(1); } }, [cards.length]);
  const learn = (c: Card) => { const id = lessonFor(c.skill, useGame.getState().done); if (!id) return; close.current(); setTimeout(() => startLevel(id), 340); };
  const leave = () => { if (look) { play("close"); setLook(null); } else close.current(); };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || document.querySelector(".modal")) return; const el = e.target as Element, busy = !!el.closest?.("button, a, input, textarea");
      if (e.key === "Escape") { e.preventDefault(); leave(); } else if (e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey && !busy)) { e.preventDefault(); reel.current?.move(1); } else if (e.key === "ArrowUp" || e.key === "PageUp" || (e.key === " " && !busy)) { e.preventDefault(); reel.current?.move(-1); }
    };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  });

  const mine = Object.entries(marks).filter(([id]) => !id.startsWith("again:")), asked = mine.filter(([, m]) => m.right !== null), of = cards.length, part = (no - 1) % SITTING;
  const bye = (n: number) => { const next = cards.find((c) => marks[c.id]?.right === false && c.tag !== undefined) ?? cards[0]; return <div className="fd-in" style={hueVars("mint")}><div className="fd-body"><div className="fd-card fd-bye"><Hero look={face} size={170} mood="happy" /><h1>{n > SITTING ? "That's plenty for one day" : "That's a good session"}</h1>
    <p>You finished <b className="num">{mine.length}</b> {mine.length === 1 ? "card" : "cards"}{asked.length ? <> and got <b className="num">{asked.filter(([, m]) => m.right).length} of {asked.length}</b> questions right</> : null}. A break helps it stick.</p>
    <Btn full big tone="white" onClick={() => close.current()}>I'm done</Btn><button className="fd-link" onClick={() => learn(next)}>Learn {nameOf(next.skill)} properly</button><button className="fd-link" onClick={more}>A few more</button></div></div></div>; };
  const draw = (s: Stop, on: boolean, again = false) => s.t === "card" ? <Slide c={s.c} on={on && !list} mark={marks[again ? `again:${s.c.id}` : s.c.id]} done={(r, p) => mark(s.c, r, p)} onLearn={() => learn(s.c)} onNext={() => reel.current?.move(1)} hint={!again && s.no === 1 && !swiped} />
    : s.t === "ad" ? <Between node={s.node} onNext={() => reel.current?.move(1)} onEmpty={() => { if (stops.indexOf(s) >= at) setSlots((x) => ({ ...x, [s.n]: null })); }} /> : bye(s.n);
  const name = (s: Stop) => (s.t === "card" ? `${nameOf(s.c.skill)}, card ${s.no}` : s.t === "ad" ? "Sponsor" : "The end of this session"), again = look?.cards.map((c, i): Stop => ({ t: "card", c, no: i + 1 }));

  return <motion.div className="feed" role="dialog" aria-modal="true" aria-label="Scroll to learn" style={hueVars(here.t === "card" ? hueOf(here.c.skill) : here.t === "bye" ? "mint" : "navy")} {...grow}>
    <header className="fd-top">{look ? <IconBtn label="Back to the cards" tone="standard" onClick={leave}><Back size={24} /></IconBtn> : <IconBtn label="Close" tone="standard" onClick={() => close.current()}><Close size={24} /></IconBtn>}
      {look ? <b className="fd-name">Saved</b> : <div className="fd-bar" role="progressbar" aria-label="This session" aria-valuemin={0} aria-valuemax={SITTING} aria-valuenow={here.t === "bye" ? SITTING : part + 1}><i style={{ transform: `scaleX(${here.t === "bye" ? 1 : (part + 1) / SITTING})` }} /></div>}
      <AnimatePresence>{!!paid && <motion.span key={paid} className="fd-paid" role="status" initial={{ y: -40, opacity: 0, scale: 0.7 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -30, opacity: 0 }} transition={pop}><Bolt size={18} />+{PAY.xp}<Cheddar size={18} />+{PAY.cheddar}</motion.span>}</AnimatePresence>
      <EnglishBtn /><button className="fd-savedbtn ripple" aria-label={`Saved cards, ${saved.length}`} onClick={() => { play("open"); setList(true); }}><Flag on={saved.length > 0} size={22} /><b className="num">{saved.length}</b></button></header>
    {again ? <Reel key="saved" handle={reel} keys={again.map(keyOf)} names={again.map(name)} start={look!.from} onAt={setLookAt} draw={(i, on) => again[i] && draw(again[i], on, true)} />
      : <Reel key="feed" handle={reel} keys={stops.map(keyOf)} names={stops.map(name)} start={at} onAt={setAt} draw={(i, on) => stops[i] && draw(stops[i], on)} />}
    <Sheet open={list} onClose={() => setList(false)} title="Saved">{saved.length ? <div className="fd-saved">{saved.map((c, i) => <button key={c.id} style={hueVars(hueOf(c.skill))} onClick={() => { play("whoosh"); setMarks(got.current = Object.fromEntries(Object.entries(got.current).filter(([id]) => !id.startsWith("again:")))); setLook({ cards: saved, from: i }); setLookAt(i); setList(false); }}><span><small>{nameOf(c.skill)}</small><b>{lineOf(c)}</b></span><Next size={20} /></button>)}</div> : <p>Nothing here yet. Tap a card twice, or press the bookmark, and it waits for you here.</p>}</Sheet>
    <span className="sr" role="status">{here.t === "card" ? `Card ${no}${look ? "" : ` of ${Math.max(of, SITTING)}`}` : ""}</span>
  </motion.div>;
}
