import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { STOPS, UNITS, questionsOf, stopsFor, type Stop, type Unit } from "../data/course";
import { heartsNow, isPlus, nextStop, useGame } from "../store";
import { useNav } from "../nav";
import { PALETTES } from "../theme";
import { confetti, play } from "../lib/juice";
import { Pip, Skyline } from "../components/Pip";
import { Cast } from "../components/Cast";
import { Bolt, Book, Check, Chest, Lock, Star } from "../components/Icons";
import { Btn, Sheet, hueVars, pop } from "../components/ui";

const STEP = 124, HEAD = 128, TOP = 330, FOOT = 170;
const BLOCK = 5 * STEP + HEAD;
/** Sideways offsets, so the path climbs like a price line: up, pullback, up. */
const WAVE = [-52, 40, 92, 28, -34, -88, -24, 58, 96, 14, -66, -96, -18, 50, 84];
const xOf = (i: number) => WAVE[i % WAVE.length];
const HEIGHT = TOP + UNITS.length * BLOCK + FOOT;
const yOf = (i: number) => { const u = Math.floor(i / 5), j = i % 5; return HEIGHT - FOOT - u * BLOCK - HEAD - j * STEP - STEP / 2; };

export function Learn() {
  const done = useGame((g) => g.done), chests = useGame((g) => g.chests);
  const palette = useGame((g) => g.settings.palette);
  const next = nextStop(done, chests);
  const now = next === -1 ? STOPS.length : next;
  const [open, setOpen] = useState<string | null>(null);
  const [guide, setGuide] = useState<Unit | null>(null);
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const y = root.current!.getBoundingClientRect().top + scrollY + yOf(Math.min(now, STOPS.length - 1));
    scrollTo(0, y - innerHeight * 0.52);
  }, []);

  const line = useMemo(() => {
    const p = STOPS.map((_, i) => [200 + xOf(i), yOf(i)]);
    const path = (n: number) => `M200 ${HEIGHT - 40}` + p.slice(0, n).map(([x, y]) => `L${x} ${y}`).join("");
    return { all: path(p.length) + `L200 ${TOP - 90}`, done: path(Math.min(p.length, now + 1)) + (now >= p.length ? `L200 ${TOP - 90}` : "") };
  }, [now]);

  return (
    <div className="climb" ref={root} style={{ height: HEIGHT }} onClick={(e) => { if (!(e.target as Element).closest(".stop")) setOpen(null); }}>
      <div className="sky" aria-hidden="true" style={{ backgroundImage: `linear-gradient(to top, ${PALETTES[palette].sky.join(", ")})` }}>
        <div className="stars" />
        {Array.from({ length: 13 }, (_, i) => <Cloud key={i} i={i} />)}
        <div className="skyline">{[0, 1, 2, 3, 4].map((i) => <svg key={i} viewBox="0 0 400 260"><Skyline tone="soft" /></svg>)}</div>
      </div>
      <svg className="priceline" viewBox={`0 0 400 ${HEIGHT}`} height={HEIGHT} width="400" aria-hidden="true">
        <path d={line.all} stroke="#fff" strokeWidth="18" opacity=".85" /><path d={line.all} stroke="var(--ink)" strokeWidth="4" strokeDasharray="1 14" opacity=".28" />
        <motion.path d={line.done} stroke="var(--accent)" strokeWidth="9" initial={{ pathLength: 0.6 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, ease: "easeOut" }} />
      </svg>
      <div className="summit"><Cast who="sigma" size={110} /><div><b>The top of the tower</b><p>{now >= STOPS.length ? "You made it. Nobody up here is faking it, you included." : "Get here and you can stop pretending."}</p></div></div>
      {[...UNITS].reverse().map((u) => {
        const ui = UNITS.indexOf(u);
        return (
          <section key={u.id} className="unit" style={{ ...hueVars(u.hue), top: TOP + (UNITS.length - 1 - ui) * BLOCK, height: BLOCK, zIndex: open?.startsWith(u.id) ? 5 : 1 }} aria-label={u.title}>
            {stopsFor(u).map((s, j) => <Node key={s.id} s={s} i={ui * 5 + j} now={now} top={yOf(ui * 5 + j) - TOP - (UNITS.length - 1 - ui) * BLOCK} open={open === s.id} setOpen={setOpen} />)}
            <header className="unit-head"><div><small>Floor {ui + 1}</small><h2>{u.title}</h2><p>{u.line}</p></div>
              {ui * 5 > now ? <Btn small tone="white" onClick={() => jump(ui)}>Jump here</Btn> : <Btn small tone="white" label={`Cheat sheet for ${u.title}`} onClick={() => setGuide(u)}><Book size={22} /></Btn>}
            </header>
          </section>
        );
      })}
      <Sheet open={!!guide} onClose={() => setGuide(null)} title={guide ? `Cheat sheet: ${guide.title}` : ""}>
        {guide && <div className="guide" style={hueVars(guide.hue)}><Pip bust size={120} mood="smug" />{guide.key.map((k) => <p key={k}>{k}</p>)}</div>}
      </Sheet>
    </div>
  );
}

function begin(run: Parameters<ReturnType<typeof useNav.getState>["start"]>[0]) {
  const g = useGame.getState(), nav = useNav.getState();
  if (!isPlus(g) && heartsNow(g).hearts <= 0) { play("growl"); nav.open({ hearts: true }); } else nav.start(run);
}
const jump = (unit: number) => { play("growl"); begin({ mode: "boss", id: `${UNITS[unit - 1].id}boss`, skip: true }); };

function Node({ s, i, now, top, open, setOpen }: { s: Stop; i: number; now: number; top: number; open: boolean; setOpen: (id: string | null) => void }) {
  const best = useGame((g) => g.done[s.id]);
  const openChest = useGame((g) => g.openPathChest);
  const isDone = i < now, here = i === now, locked = i > now;
  const x = xOf(i);
  const click = () => {
    if (s.kind === "chest" && here) { const n = openChest(s.id); if (n) { play("coin"); confetti(0.7); useNav.getState().open({ toast: `You found ${n} cheddar.` }); } return; }
    play(locked ? "tap" : "tick"); setOpen(open ? null : s.id);
  };
  const name = s.kind === "lesson" ? s.lesson.title : s.kind === "chest" ? "Cheddar chest" : "Grizz boss fight";
  return (
    <div className="stop" style={{ top, left: `calc(50% + ${x}px)`, zIndex: open ? 9 : here ? 3 : 1 }}>
      {here && <motion.div className="start-tag" animate={{ y: [0, -7, 0] }} transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}>{s.kind === "chest" ? "Open" : s.kind === "boss" ? "Fight" : "Start"}</motion.div>}
      {here && <span className="halo" />}
      <button className={`node node-${s.kind} ${isDone ? "done" : here ? "here" : "locked"}`} aria-label={`${name}${isDone ? ", done" : locked ? ", locked" : ""}`} aria-expanded={open} onClick={click}>
        {s.kind === "boss" ? <Cast who="grizz" size={78} /> : s.kind === "chest" ? <Chest size={38} /> : isDone ? (best === 1 ? <Star size={36} /> : <Check size={36} />) : here ? <Star size={36} /> : <Lock size={28} />}
      </button>
      {here && <div className={`path-pip ${x > 0 ? "at-left" : "at-right"}`}><Pip size={112} mood={s.kind === "boss" ? "shock" : "idle"} /></div>}
      <AnimatePresence>
        {open && (
          <motion.div className="stop-card" style={{ marginLeft: -x * 0.72 }} initial={{ scale: 0.7, opacity: 0, y: -10 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.8, opacity: 0 }} transition={pop}>
            <h3>{name}</h3>
            {s.kind === "lesson" && <p>{questionsOf(s.lesson.ex).length} questions, about 2 minutes</p>}
            {s.kind === "boss" && <p>Knock out Grizz with right answers. Three in a row lands a critical hit.</p>}
            {s.kind === "chest" && <p>{isDone ? "Already emptied." : "Climb to it to open it."}</p>}
            {s.kind !== "chest" && (locked
              ? <Btn full small disabled><Lock size={18} /> Finish the stops below</Btn>
              : <Btn full tone="hue" onClick={() => { setOpen(null); begin(s.kind === "boss" ? { mode: "boss", id: s.id } : { mode: "lesson", id: s.id }); }}>{isDone ? "Play again" : s.kind === "boss" ? "Fight" : "Start"} <span className="price"><Bolt size={18} />+{s.kind === "boss" ? 30 : isDone ? 8 : 15}</span></Btn>)}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Cloud({ i }: { i: number }) {
  const w = 110 + ((i * 47) % 90);
  return <svg className="cloud" viewBox="0 0 120 50" width={w} style={{ top: `${9 + i * 6.4}%`, left: `${(i * 37) % 92}%`, animationDelay: `${-i * 5}s`, animationDuration: `${26 + (i % 5) * 7}s` }}><path d="M22 46a17 17 0 0 1-2-34A26 26 0 0 1 68 9a20 20 0 0 1 32 14 12 12 0 0 1 0 23Z" fill="#fff" /></svg>;
}
