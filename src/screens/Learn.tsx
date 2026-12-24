import { Suspense, lazy, useMemo, useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import { STOPS } from "../data/course";

import { TRACKS, parseLevelId, trackOf, type Track } from "../tracks";
import { nextStop, useGame } from "../store";
import { useNav } from "../nav";
import { buzz, play } from "../lib/juice";
import { Bar, Btn, glide, hueVars, pop } from "../components/ui";
import { Back, Bolt, Book, Brain, Bulb, Check, Joystick, Mic, Next, Search, Star, Target } from "../components/Icons";
import { FabMenu } from "../m3/kit";
import { Glyph, SHAPE } from "./Glyph";
import { startLevel } from "./start";
import { dueCount } from "../mind/review";
import { Cast, type Who } from "../components/Cast";
import { Board } from "../widgets/Board";
import { Street, type Lot } from "../street/Street";
import { Painted } from "../anime/Painted";
import { Tower } from "./Tower";
import { BellCard } from "../bell/BellCard";
import { Day } from "../day/Day";
import { useCardsToday } from "../feed/store";
import { SponsorSlot } from "../ads/Sponsor";
import { PathCards, PathPage } from "../paths/Paths";

const FeedCard = lazy(() => import("../feed/FeedCard").then((m) => ({ default: m.FeedCard })));
const Finder = lazy(() => import("./Finder").then((m) => ({ default: m.Finder })));
type View = { at: "hub" } | { at: "tower" } | { at: "track"; id: string } | { at: "path"; id: string };
let kept: View = { at: "hub" };

const doneIn = (t: Track, done: Record<string, number>) => t.skills.reduce((n, s) => n + Array.from({ length: s.levels }, (_, i) => `${s.id}:${i + 1}` in done).filter(Boolean).length, 0);
const totalIn = (t: Track) => t.skills.reduce((n, s) => n + s.levels, 0);
const nextIn = (skillId: string, levels: number, done: Record<string, number>) => { for (let i = 1; i <= levels; i++) if (!(`${skillId}:${i}` in done)) return i; return null; };

export function Learn() {
  const [view, set] = useState<View>(kept);
  const go = (v: View) => { kept = v; play("nav"); set(v); scrollTo(0, 0); };
  if (view.at === "tower") return <><button className="back tower-back" onClick={() => go({ at: "hub" })}><Back size={20} /> All tracks</button><Tower /></>;
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={view.at === "track" || view.at === "path" ? view.id : "hub"} className="page" initial={{ opacity: 0, y: 26, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -14 }} transition={{ type: "spring", stiffness: 420, damping: 36 }}>
        {view.at === "path" ? <PathPage id={view.id} back={() => go({ at: "hub" })} /> : view.at === "track" ? <TrackPage t={TRACKS.find((t) => t.id === view.id)!} back={() => go({ at: "hub" })} /> : <Hub go={go} />}
      </motion.div>
    </AnimatePresence>
  );
}

const QUICK = [
  { id: "daily", label: "Today's challenge", icon: <Joystick size={24} /> }, { id: "review", label: "Quick review", icon: <Brain size={24} /> },
  { id: "ask", label: "Ask Pip", icon: <Mic size={24} /> }, { id: "teach", label: "Teach Pip", icon: <Bulb size={24} /> }, { id: "call", label: "Make a call", icon: <Target size={24} /> }, { id: "find", label: "Search", icon: <Search size={24} /> },
];

function Hub({ go }: { go: (v: View) => void }) {
  const g = useGame(), nav = useNav(), [find, setFind] = useState(false), cards = useCardsToday();
  const last = Object.keys(g.done).reverse().map(parseLevelId).find(Boolean);
  const skill = last?.skillId ?? TRACKS[0].skills[0].id, track = trackOf(skill)!;
  const lots = useMemo((): Lot[] => TRACKS.map((t) => {
    // Carry on with the last skill played here, or the first one that isn't finished.
    const mine = Object.keys(g.done).reverse().map(parseLevelId).find((p) => p && t.skills.some((s) => s.id === p.skillId))?.skillId;
    const s = [...t.skills].sort((a, b) => +(b.id === mine) - +(a.id === mine)).find((x) => nextIn(x.id, x.levels, g.done) !== null) ?? t.skills[0], level = nextIn(s.id, s.levels, g.done) ?? 1;
    return { t, done: doneIn(t, g.done), total: totalIn(t), next: `${s.id}:${level}`, level };
  }), [g.done]);
  const stop = nextStop(g.done, g.chests), due = dueCount(g, Date.now()), fresh = Object.keys(g.done).length < 3, now = lots.find((l) => l.t.id === track.id) ?? lots[0];
  return (
    <>
      <Street lots={lots} start={track.id} onPlay={(l) => startLevel(l.next)} onEnter={(id) => go({ at: "track", id })} />
      <Day next={now.next} cards={cards} onCards={() => nav.open({ feed: true })} />
      <Suspense fallback={<div style={{ minHeight: 180 }} />}><FeedCard onOpen={() => nav.open({ feed: true })} /></Suspense>

      {/* Newcomers get the street, today's plan and the courses. The rest joins in once they've found their feet. */}
      {!fresh && <><BellCard onOpen={() => nav.open({ bell: true })} /><PathCards onOpen={(id) => go({ at: "path", id })} /><Board /></>}
      <SponsorSlot place="learn" />

      <button className="search-bar ripple" onClick={() => { play("open"); setFind(true); }}><Search size={24} /><span>Search lessons, words and games</span></button>
      <Suspense fallback={null}><AnimatePresence>{find && <Finder onClose={() => setFind(false)} />}</AnimatePresence></Suspense>
      <FabMenu icon={<Bolt size={26} />} label="Quick play" items={QUICK} onPick={(id) => { if (id === "review") { if (due) nav.start({ mode: "practice" }); else nav.go("mind"); } else if (id === "daily") { nav.go("arcade"); nav.open({ play: "daily" }); } else if (id === "ask") nav.open({ ask: " " }); else if (id === "teach") { nav.go("mind"); nav.open({ teach: true }); } else if (id === "call") nav.open({ calls: true }); else setFind(true); }} />

      <section className="page" style={{ padding: 0 }}>
        <h2>Every course</h2>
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
        <Stop who="cat" title="Case files" line="Real collapses. Read the evidence, then make the call." onClick={() => { nav.open({ play: "cases" }); nav.go("arcade"); }} />
        <Stop who="vix" title="Role play" line="Bluff your way through a pitch, an interview or an earnings call. Find out what you really know." onClick={() => nav.go("act")} />
        <Stop who="grizz" title="The Tower" line={stop === -1 ? "You reached the top. Fight any boss again." : `The story mode. Climb seven floors and beat Grizz. Stop ${stop + 1} of ${STOPS.length}.`} onClick={() => go({ at: "tower" })} />
        <Stop who="hog" title="The Lab" line="Pull the levers yourself: options, compounding, risk and more, with every number live." onClick={() => nav.go("lab")} />
        <Stop who="nana" title="The Call" line="Say how likely a real market move is. Tomorrow's prices tell you how good your judgement was." onClick={() => nav.open({ calls: true })} />
        <Stop who="duck" title="Today's market" line="A short lesson built from real prices, fetched right now." onClick={() => void today()} />
        <Stop who="sigma" title="Find my lesson" line="Say what you want to stop faking, in your own words. The AI on your device finds the level." onClick={() => { nav.open({ forgeTopic: " " }); nav.go("act"); }} />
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
      <section className="track-hero" style={hueVars(t.hue)}><span className="track-b"><Painted id={t.id} hue={t.hue} lit={d ? Math.max(1, Math.round((d / n) * 20)) : 0} size={176} /></span><h1>{t.name}</h1><p>{t.line}</p><Bar big value={d / n} label="Track progress" /><p style={{ margin: "9px 0 0" }}><b className="num">{d}</b> of <b className="num">{n}</b> levels cleared</p></section>
      {t.skills.some((s) => !(`${s.id}:10` in done)) && <section className="card place-row"><div><h2>Know some of this?</h2><p>Answer up to {t.skills.length * 2} questions and skip what you've already got.</p></div><Btn small tone="blue" onClick={() => { play("whoosh"); useNav.getState().open({ place: t.id }); }}>Find my level</Btn></section>}
      {t.skills.map((s, k) => { const now = nextIn(s.id, s.levels, done); return (
        <motion.section key={s.id} className={`card skill floor ${now === null ? "topped" : ""}`} style={hueVars(t.hue)} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ ...pop, delay: Math.min(0.3, k * 0.04) }}>
          <header><div><h2>{s.name}</h2><p>{s.line}</p></div>{now && <Btn small tone={jump?.id === s.id ? "hue" : "white"} onClick={() => startLevel(`${s.id}:${now}`)}>{now === 1 ? "Start" : `Level ${now}`}</Btn>}</header>
          <div className="levels windows">{Array.from({ length: s.levels }, (_, i) => { const id = `${s.id}:${i + 1}`, best = done[id], open = best !== undefined || i + 1 === now; return <button key={id} disabled={!open} aria-label={`${s.name} level ${i + 1}${best !== undefined ? ", done" : open ? "" : ", locked"}`} className={best === 1 ? "ok perfect" : best !== undefined ? "ok" : i + 1 === now ? "now" : ""} onClick={() => startLevel(id)}>{best === 1 ? <Star size={15} /> : best !== undefined ? <Check size={15} /> : <span className="num">{i + 1}</span>}</button>; })}</div>
          {s.real && <p className="muted"><Book size={16} style={{ display: "inline", verticalAlign: -3, marginRight: 6 } as CSSProperties} />{s.real}</p>}
        </motion.section>); })}
    </>
  );
}

