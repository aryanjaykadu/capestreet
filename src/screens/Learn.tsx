import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { STOPS } from "../data/course";
import { levelOf, titleFor } from "../data/items";
import { LEVEL_COUNT, TRACKS, levelTitle, parseLevelId, trackOf, type Track } from "../tracks";
import { useHero } from "../hero/store";
import { Hero } from "../hero/Hero";
import { heartsNow, isPlus, nextStop, useGame } from "../store";
import { useNav } from "../nav";
import { buzz, play } from "../lib/juice";
import { Bar, Btn, glide, hueVars, pop } from "../components/ui";
import { Back, Book, Bolt, Brain, Case, Check, Joystick, Next, Star } from "../components/Icons";
import { Shape, type ShapeId } from "../m3/shapes";
import { dueCount } from "../mind/review";
import { Cast, type Who } from "../components/Cast";
import { Board } from "../widgets/Board";
import { Tower } from "./Tower";

type View = { at: "hub" } | { at: "tower" } | { at: "track"; id: string };
let kept: View = { at: "hub" };

export function startLevel(id: string) {
  const g = useGame.getState(), nav = useNav.getState();
  if (!isPlus(g) && heartsNow(g).hearts <= 0) { play("growl"); nav.open({ hearts: true }); } else { play("whoosh"); nav.start({ mode: "lesson", id }); }
}
const doneIn = (t: Track, done: Record<string, number>) => t.skills.reduce((n, s) => n + Array.from({ length: s.levels }, (_, i) => `${s.id}:${i + 1}` in done).filter(Boolean).length, 0);
const totalIn = (t: Track) => t.skills.reduce((n, s) => n + s.levels, 0);
const nextIn = (skillId: string, levels: number, done: Record<string, number>) => { for (let i = 1; i <= levels; i++) if (!(`${skillId}:${i}` in done)) return i; return null; };

export function Learn() {
  const [view, set] = useState<View>(kept);
  const go = (v: View) => { kept = v; play("whoosh"); buzz(); set(v); scrollTo(0, 0); };
  if (view.at === "tower") return <><button className="back tower-back" onClick={() => go({ at: "hub" })}><Back size={20} /> All tracks</button><Tower /></>;
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={view.at === "track" ? view.id : "hub"} className="page" initial={{ opacity: 0, y: 26, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -14 }} transition={{ type: "spring", stiffness: 420, damping: 36 }}>
        {view.at === "track" ? <TrackPage t={TRACKS.find((t) => t.id === view.id)!} back={() => go({ at: "hub" })} /> : <Hub go={go} />}
      </motion.div>
    </AnimatePresence>
  );
}

function Hub({ go }: { go: (v: View) => void }) {
  const g = useGame(), nav = useNav(), hero = useHero();
  const last = Object.keys(g.done).reverse().map(parseLevelId).find(Boolean);
  const skill = last?.skillId ?? TRACKS[0].skills[0].id, track = trackOf(skill)!;
  const level = nextIn(skill, 20, g.done) ?? 1;
  const total = Object.keys(g.done).filter((id) => parseLevelId(id)).length;
  const stop = nextStop(g.done, g.chests), due = dueCount(g, Date.now());
  return (
    <>
      <header className="hi"><div><h1>{hero.name}</h1><p>{titleFor(levelOf(g.xp).level)}. {total ? `${total} of ${LEVEL_COUNT.toLocaleString("en-US")} levels cleared.` : `${LEVEL_COUNT.toLocaleString("en-US")} levels to go.`}</p></div></header>
      <section className="next-up" style={hueVars(track.hue)}>
        <Shape is="cookie9" size={330} className="back-shape" />
        <div><small>{last ? "Pick up where you left off" : "Start here"}</small><h2>{levelTitle(skill, level)}</h2><Btn onClick={() => startLevel(`${skill}:${level}`)}>{last ? "Continue" : "Suit up"} <span className="price"><Bolt size={18} />+15</span></Btn></div>
        <div className="hero-slot"><Hero look={hero.look} size={196} mood="happy" /></div>
      </section>
      <div className="trio">
        <button className="t1" onClick={() => { play("whoosh"); if (due) nav.start({ mode: "practice" }); else nav.go("mind"); }}><Brain size={28} /><span><b>{due ? `Review ${due}` : "Memory"}</b><small>{due ? (due === 1 ? "skill is fading" : "skills are fading") : "Nothing fading yet"}</small></span></button>
        <button className="t2" onClick={() => { play("whoosh"); nav.go("arcade"); }}><Joystick size={28} /><span><b>Play</b><small>Mini games you learn from</small></span></button>
        <button className="t3" onClick={() => { play("whoosh"); nav.open({ play: "cases" }); nav.go("arcade"); }}><Case size={28} /><span><b>Case files</b><small>Real collapses, your call</small></span></button>
      </div>

      <Board />

      <section className="page" style={{ padding: 0 }}>
        <h2>Choose your track</h2>
        <div className="covers">{TRACKS.map((t, i) => { const d = doneIn(t, g.done), n = totalIn(t); return (
          <motion.button key={t.id} className="cover" style={hueVars(t.hue)} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ ...glide, delay: 0.03 * i }} onClick={() => go({ at: "track", id: t.id })}>
            <span className="glyph" style={{ clipPath: `var(--shape-${SHAPE[t.id]})` }}><Glyph id={t.id} size={50} /></span>
            <span className="cover-top num">{d ? `${d} of ${n}` : `${n} levels`}</span>
            <span><h3>{t.name}</h3><p>{t.line}</p><Bar value={d / n} label={`${t.name} progress`} /></span>
          </motion.button>); })}
        </div>
      </section>

      <h2 className="sect">Around the Street</h2>
      <section className="rows">
        <Stop who="vix" title="LARP Room" line="Bluff your way through a pitch, an interview or an earnings call. Find out what you really know." onClick={() => nav.go("larp")} />
        <Stop who="grizz" title="The Tower" line={stop === -1 ? "You reached the top. Fight any boss again." : `The story mode. Climb seven floors and beat Grizz. Stop ${stop + 1} of ${STOPS.length}.`} onClick={() => go({ at: "tower" })} />
        <Stop who="hog" title="The Lab" line="Pull the levers yourself: options, compounding, risk and more, with every number live." onClick={() => nav.go("lab")} />
        <Stop who="nana" title="The Call" line="Say how likely a real market move is. Tomorrow's prices tell you how good your judgement was." onClick={() => nav.open({ calls: true })} />
        <Stop who="duck" title="Today's market" line="A short lesson built from real prices, fetched right now." onClick={() => void today()} />
        <Stop who="sigma" title="Find my lesson" line="Say what you want to stop faking, in your own words. The AI on your device finds the level." onClick={() => { nav.open({ forgeTopic: " " }); nav.go("larp"); }} />
      </section>
    </>
  );
}

let fetching = false;
async function today() {
  const nav = useNav.getState();
  if (fetching) return;
  fetching = true; nav.open({ toast: "Fetching real prices" });
  try {
    const [{ getQuotes }, { liveLevel }] = await Promise.all([import("../trade/feed"), import("../tracks")]);
    const quotes = await getQuotes(["AAPL", "NVDA", "TSLA", "MSFT", "SPY", "RELIANCE.NS", "BTC-USD", "ETH-USD"]);
    if (quotes.filter((q) => q.price > 0).length < 3) throw new Error("none");
    const l = liveLevel(quotes);
    useGame.setState((s) => ({ forged: [{ ...l, id: "today" }, ...s.forged.filter((f) => f.id !== "today")].slice(0, 12) }));
    nav.open({ toast: "" }); nav.start({ mode: "forged", id: "today" });
  } catch { nav.open({ toast: "Couldn't reach the market just now. Try again in a minute." }); }
  fetching = false;
}

function Stop({ who, title, line, onClick }: { who: Who; title: string; line: string; onClick: () => void }) {
  return <button className="row" onClick={() => { play("tap"); buzz(); onClick(); }}><Cast who={who} size={52} /><div><h3>{title}</h3><p>{line}</p></div><Next size={20} className="go" /></button>;
}

function TrackPage({ t, back }: { t: Track; back: () => void }) {
  const done = useGame((g) => g.done);
  const d = doneIn(t, done), n = totalIn(t);
  const jump = useMemo(() => t.skills.find((s) => nextIn(s.id, s.levels, done) !== null), [t, done]);
  return (
    <>
      <button className="back" onClick={back}><Back size={20} /> All tracks</button>
      <section className="track-hero" style={hueVars(t.hue)}><span className="glyph" style={{ clipPath: `var(--shape-${SHAPE[t.id]})` }}><Glyph id={t.id} size={84} /></span><h1>{t.name}</h1><p>{t.line}</p><Bar big value={d / n} label="Track progress" /><p style={{ margin: "9px 0 0" }}><b className="num">{d}</b> of <b className="num">{n}</b> levels cleared</p></section>
      {t.skills.some((s) => !(`${s.id}:10` in done)) && <section className="card place-row"><div><h2>Know some of this?</h2><p>Answer up to {t.skills.length * 2} questions and skip what you've already got.</p></div><Btn small tone="blue" onClick={() => { play("whoosh"); useNav.getState().open({ place: t.id }); }}>Find my level</Btn></section>}
      {t.skills.map((s, k) => { const now = nextIn(s.id, s.levels, done); return (
        <motion.section key={s.id} className="card skill" style={hueVars(t.hue)} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ ...pop, delay: Math.min(0.3, k * 0.04) }}>
          <header><div><h2>{s.name}</h2><p>{s.line}</p></div>{now && <Btn small tone={jump?.id === s.id ? "hue" : "white"} onClick={() => startLevel(`${s.id}:${now}`)}>{now === 1 ? "Start" : `Level ${now}`}</Btn>}</header>
          <div className="levels">{Array.from({ length: s.levels }, (_, i) => { const id = `${s.id}:${i + 1}`, best = done[id], open = best !== undefined || i + 1 === now; return <button key={id} disabled={!open} aria-label={`${s.name} level ${i + 1}${best !== undefined ? ", done" : open ? "" : ", locked"}`} className={best === 1 ? "ok perfect" : best !== undefined ? "ok" : i + 1 === now ? "now" : ""} onClick={() => startLevel(id)}>{best === 1 ? <Star size={15} /> : best !== undefined ? <Check size={15} /> : <span className="num">{i + 1}</span>}</button>; })}</div>
          {s.real && <p className="muted"><Book size={16} style={{ display: "inline", verticalAlign: -3, marginRight: 6 } as CSSProperties} />{s.real}</p>}
        </motion.section>); })}
    </>
  );
}

const SHAPE: Record<string, ShapeId> = { money: "cookie9", stocks: "square", options: "gem", quant: "clover4", economy: "sunny", risk: "cookie6" };
/** Flat emblems for the tracks. */
export function Glyph({ id, size = 100 }: { id: string; size?: number }) {
  const w = { stroke: "currentColor", strokeWidth: 7, strokeLinecap: "round", strokeLinejoin: "round", fill: "none" } as const, soft = "color-mix(in srgb, currentColor 40%, transparent)";
  const art: Record<string, ReactNode> = {
    money: <><ellipse cx="50" cy="74" rx="32" ry="13" fill={soft} /><path d="M18 74V62M82 74V62" {...w} /><ellipse cx="50" cy="60" rx="32" ry="13" fill="currentColor" /><ellipse cx="50" cy="44" rx="32" ry="13" fill={soft} /><ellipse cx="50" cy="30" rx="32" ry="13" fill="currentColor" /></>,
    stocks: <><path d="M28 14v72M52 26v62M76 8v66" {...w} strokeWidth="5" /><rect x="19" y="34" width="18" height="36" rx="5" fill="currentColor" /><rect x="43" y="42" width="18" height="30" rx="5" fill={soft} /><rect x="67" y="20" width="18" height="36" rx="5" fill="currentColor" /></>,
    options: <><path d="M10 88h80" {...w} strokeWidth="4" opacity=".6" /><path d="M10 70h34l40-50" {...w} strokeWidth="9" /><path d="M10 24l34 46" {...w} opacity=".5" strokeDasharray="2 13" /><circle cx="44" cy="70" r="9" fill="currentColor" /></>,
    quant: <><path d="M6 84C30 84 32 18 50 18s20 66 44 66Z" fill={soft} /><path d="M6 84C30 84 32 18 50 18s20 66 44 66" {...w} /><path d="M50 18v66M32 60v24M68 60v24" {...w} strokeWidth="4" /></>,
    economy: <><path d="M50 10 88 32H12Z" fill="currentColor" /><path d="M22 42v32M41 42v32M59 42v32M78 42v32" {...w} strokeWidth="9" /><path d="M12 86h76" {...w} strokeWidth="9" /></>,
    risk: <><path d="M50 8 84 20v28c0 22-14 36-34 44C30 84 16 70 16 48V20Z" fill={soft} /><path d="M50 8 84 20v28c0 22-14 36-34 44C30 84 16 70 16 48V20Z" {...w} /><path d="m30 44 12 14 10-10 18 20" {...w} /></>,
  };
  return <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">{art[id] ?? art.stocks}</svg>;
}
