import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { STOPS, type Hue } from "../data/course";
import { levelOf, titleFor } from "../data/items";
import { LEVEL_COUNT, TRACKS, levelTitle, parseLevelId, trackOf, type Track } from "../tracks";
import { useHero } from "../hero/store";
import { Hero } from "../hero/Hero";
import { heartsNow, isPlus, nextStop, useGame } from "../store";
import { useNav } from "../nav";
import { buzz, play } from "../lib/juice";
import { Tilt } from "../components/Fx";
import { Bar, Btn, hueVars, pop } from "../components/ui";
import { Book, Bolt, Check, Dumbbell, Hammer, Mask, Spark, Star } from "../components/Icons";
import { Cast } from "../components/Cast";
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
  if (view.at === "tower") return <><button className="back tower-back" onClick={() => go({ at: "hub" })}>← All tracks</button><Tower /></>;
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
  const hour = new Date().getHours();
  const last = Object.keys(g.done).reverse().map(parseLevelId).find(Boolean);
  const skill = last?.skillId ?? TRACKS[0].skills[0].id, track = trackOf(skill)!;
  const level = nextIn(skill, 20, g.done) ?? 1;
  const total = Object.keys(g.done).filter((id) => parseLevelId(id)).length;
  const stop = nextStop(g.done, g.chests);
  return (
    <>
      <header className="hi"><div><h1>{hour < 5 ? "Night shift" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"},<br />{hero.name}</h1><p>{titleFor(levelOf(g.xp).level)}. {total ? `${total} of ${LEVEL_COUNT.toLocaleString("en-US")} levels cleared.` : `${LEVEL_COUNT.toLocaleString("en-US")} levels to go.`}</p></div></header>
      <Tilt max={4}>
        <section className="next-up" style={hueVars(track.hue)}>
          <div><small>{last ? "Pick up where you left off" : "Start here"}</small><h2>{levelTitle(skill, level)}</h2><Btn tone="white" onClick={() => startLevel(`${skill}:${level}`)}>{last ? "Continue" : "Suit up"} <span className="price"><Bolt size={18} />+15</span></Btn></div>
          <div className="hero-slot"><Hero look={hero.look} size={188} mood="happy" /></div>
        </section>
      </Tilt>

      <section className="page" style={{ padding: 0 }}>
        <h2>Choose your track</h2>
        <div className="covers">{TRACKS.map((t, i) => { const d = doneIn(t, g.done), n = totalIn(t); return (
          <motion.div key={t.id} initial={{ opacity: 0, y: 34, rotate: i % 2 ? 2.5 : -2.5 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ ...pop, delay: 0.04 * i }}>
            <Tilt max={11} foil><button className="cover" style={hueVars(t.hue)} onClick={() => go({ at: "track", id: t.id })}>
              <span className="cover-top"><span>No. {i + 1}</span><span className="num">{n} levels</span></span>
              <span className="glyph"><Glyph id={t.id} size={92} /></span>
              <span><h3>{t.name}</h3><p>{t.line}</p><Bar value={d / n} color="#fff" label={`${t.name} progress`} /></span>
            </button></Tilt>
          </motion.div>); })}
        </div>
      </section>

      <Feature hue="lilac" icon={<Mask size={34} />} title="LARP Room" line="Bluff your way through a pitch, an interview or an earnings call. Find out what you really know." onClick={() => nav.go("larp")} />
      <Feature hue="mint" icon={<Cast who="grizz" size={64} />} title="The Tower" line={stop === -1 ? "You reached the top. Fight any boss again." : `The story mode. Climb seven floors and beat Grizz. Stop ${stop + 1} of ${STOPS.length}.`} onClick={() => go({ at: "tower" })} />
      <Feature hue="pink" icon={<Dumbbell size={34} />} title="Practice drill" line={g.mistakes.length ? `Six questions built from your last ${g.mistakes.length} mistakes. Earns a heart back.` : "Six mixed questions. Earns a heart back."} onClick={() => { play("whoosh"); nav.start({ mode: "practice" }); }} />
      <Feature hue="butter" icon={<Spark size={34} />} title="Today's market" line="A short lesson built from real prices, fetched right now." onClick={() => void today()} />
      <Feature hue="blue" icon={<Hammer size={34} />} title="Find my lesson" line="Say what you want to stop faking, in your own words. The AI on your device finds the level." onClick={() => { nav.open({ forgeTopic: " " }); nav.go("larp"); }} />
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

function Feature({ hue, icon, title, line, onClick }: { hue: Hue; icon: ReactNode; title: string; line: string; onClick: () => void }) {
  return <motion.button className="card feature" style={hueVars(hue)} whileTap={{ scale: 0.97 }} whileHover={{ y: -3 }} transition={pop} onClick={() => { play("tap"); buzz(); onClick(); }}><span className="glyphbox">{icon}</span><div><h2>{title}</h2><p>{line}</p></div></motion.button>;
}

function TrackPage({ t, back }: { t: Track; back: () => void }) {
  const done = useGame((g) => g.done);
  const d = doneIn(t, done), n = totalIn(t);
  const jump = useMemo(() => t.skills.find((s) => nextIn(s.id, s.levels, done) !== null), [t, done]);
  return (
    <>
      <button className="back" onClick={back}>← All tracks</button>
      <section className="track-hero" style={hueVars(t.hue)}><span className="glyph"><Glyph id={t.id} size={128} /></span><h1>{t.name}</h1><p>{t.line}</p><Bar value={d / n} color="#fff" label="Track progress" /><p style={{ margin: "9px 0 0" }}><b className="num">{d}</b> of <b className="num">{n}</b> levels cleared</p></section>
      {t.skills.map((s, k) => { const now = nextIn(s.id, s.levels, done); return (
        <motion.section key={s.id} className="card skill" style={hueVars(t.hue)} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ ...pop, delay: Math.min(0.3, k * 0.04) }}>
          <header><div><h2>{s.name}</h2><p>{s.line}</p></div>{now && <Btn small tone={jump?.id === s.id ? "hue" : "white"} onClick={() => startLevel(`${s.id}:${now}`)}>{now === 1 ? "Start" : `Level ${now}`}</Btn>}</header>
          <div className="levels">{Array.from({ length: s.levels }, (_, i) => { const id = `${s.id}:${i + 1}`, best = done[id], open = best !== undefined || i + 1 === now; return <button key={id} disabled={!open} aria-label={`${s.name} level ${i + 1}${best !== undefined ? ", done" : open ? "" : ", locked"}`} className={best === 1 ? "ok perfect" : best !== undefined ? "ok" : i + 1 === now ? "now" : ""} onClick={() => startLevel(id)}>{best === 1 ? <Star size={15} /> : best !== undefined ? <Check size={15} /> : <span className="num">{i + 1}</span>}</button>; })}</div>
          {s.real && <p className="muted"><Book size={16} style={{ display: "inline", verticalAlign: -3, marginRight: 6 } as CSSProperties} />{s.real}</p>}
        </motion.section>); })}
    </>
  );
}

/** Big flat emblems for the comic covers. */
export function Glyph({ id, size = 100 }: { id: string; size?: number }) {
  const w = { stroke: "#fff", strokeWidth: 7, strokeLinecap: "round", strokeLinejoin: "round", fill: "none" } as const, soft = "rgba(255,255,255,.42)";
  const art: Record<string, ReactNode> = {
    money: <><ellipse cx="50" cy="74" rx="32" ry="13" fill={soft} /><path d="M18 74V62M82 74V62" {...w} /><ellipse cx="50" cy="60" rx="32" ry="13" fill="#fff" /><ellipse cx="50" cy="44" rx="32" ry="13" fill={soft} /><ellipse cx="50" cy="30" rx="32" ry="13" fill="#fff" /></>,
    stocks: <><path d="M28 14v72M52 26v62M76 8v66" {...w} strokeWidth="5" /><rect x="19" y="34" width="18" height="36" rx="5" fill="#fff" /><rect x="43" y="42" width="18" height="30" rx="5" fill={soft} /><rect x="67" y="20" width="18" height="36" rx="5" fill="#fff" /></>,
    options: <><path d="M10 88h80" {...w} strokeWidth="4" opacity=".6" /><path d="M10 70h34l40-50" {...w} strokeWidth="9" /><path d="M10 24l34 46" {...w} opacity=".5" strokeDasharray="2 13" /><circle cx="44" cy="70" r="9" fill="#fff" /></>,
    quant: <><path d="M6 84C30 84 32 18 50 18s20 66 44 66Z" fill={soft} /><path d="M6 84C30 84 32 18 50 18s20 66 44 66" {...w} /><path d="M50 18v66M32 60v24M68 60v24" {...w} strokeWidth="4" /></>,
    economy: <><path d="M50 10 88 32H12Z" fill="#fff" /><path d="M22 42v32M41 42v32M59 42v32M78 42v32" {...w} strokeWidth="9" /><path d="M12 86h76" {...w} strokeWidth="9" /></>,
    risk: <><path d="M50 8 84 20v28c0 22-14 36-34 44C30 84 16 70 16 48V20Z" fill={soft} /><path d="M50 8 84 20v28c0 22-14 36-34 44C30 84 16 70 16 48V20Z" {...w} /><path d="m30 44 12 14 10-10 18 20" {...w} /></>,
  };
  return <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">{art[id] ?? art.stocks}</svg>;
}
