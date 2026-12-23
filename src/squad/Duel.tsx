import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { useGame } from "../store";
import { buzz, confetti, play } from "../lib/juice";
import { Bolt, Cheddar, Check, Close } from "../components/Icons";
import { Btn, Count, pop } from "../components/ui";
import { BOT_PAY, DUEL_PAY, ROUNDS, ROUND_MS, duelQuestions, outcome, points } from "./protocol";
import { answerDuel, challenge, patchDuel, pushMark, quitDuel } from "./net";
import { nameOf, useSquad, type Duel, type Side } from "./store";
import { Face, MyFace, Swords } from "./bits";
import type { Mood } from "./protocol";
import "./squad.css";

/** Duel invites and the arena itself. Drawn on top of the whole page, so a duel survives switching tabs. */
export function DuelLayer() {
  const duel = useSquad((s) => s.duel);
  return createPortal(
    <AnimatePresence>
      {duel?.phase === "incoming" && <Invite key="in" d={duel} />}
      {duel?.phase === "inviting" && <Waiting key="wait" d={duel} />}
      {(duel?.phase === "count" || duel?.phase === "play") && <Arena key={duel.id} d={duel} />}
    </AnimatePresence>, document.body);
}

function Foe({ foe, size, mood }: { foe: string; size: number; mood?: Mood }) {
  const card = useSquad((s) => s.friends[foe]?.card);
  return card ? <Face look={card.look} size={size} mood={mood} /> : <Bot size={size} />;
}
export const Bot = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label="Practice bot"><path d="M50 22V11" stroke="#574D77" strokeWidth="4" strokeLinecap="round" /><circle cx="50" cy="9" r="5" fill="#F489B6" /><rect x="8" y="42" width="10" height="22" rx="5" fill="#B3ADD1" /><rect x="82" y="42" width="10" height="22" rx="5" fill="#B3ADD1" /><rect x="16" y="20" width="68" height="62" rx="20" fill="#D1CDE7" stroke="#574D77" strokeWidth="4" /><rect x="25" y="34" width="50" height="26" rx="13" fill="#372D5C" /><circle cx="39" cy="47" r="5" fill="#83E0C4" /><circle cx="61" cy="47" r="5" fill="#83E0C4" /><path d="M38 70h24" stroke="#574D77" strokeWidth="4" strokeLinecap="round" strokeDasharray="4 6" /></svg>
);

const pane = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } };
function Invite({ d }: { d: Duel }) {
  return <motion.div className="sq-veil" role="dialog" aria-label="Duel challenge" {...pane}><motion.div className="card sq-invite" initial={{ y: 60, scale: 0.8 }} animate={{ y: 0, scale: 1 }} exit={{ y: 40, scale: 0.9 }} transition={pop}>
    <motion.div animate={{ rotate: [0, -5, 5, 0] }} transition={{ repeat: Infinity, duration: 1.4 }}><Foe foe={d.foe} size={140} mood="smug" /></motion.div>
    <h2>{nameOf(d.foe)} wants a duel</h2><p>Same {ROUNDS} questions. {ROUND_MS / 1000} seconds each. Quick answers score more.</p>
    <Btn full onClick={() => answerDuel(true)}><Swords /> Accept</Btn><Btn full tone="ghost" onClick={() => answerDuel(false)}>Not now</Btn>
  </motion.div></motion.div>;
}
function Waiting({ d }: { d: Duel }) {
  return <motion.div className="sq-veil" role="dialog" aria-label="Waiting for an answer" {...pane}><motion.div className="card sq-invite" initial={{ y: 60, scale: 0.8 }} animate={{ y: 0, scale: 1 }} exit={{ y: 40, scale: 0.9 }} transition={pop}>
    <motion.div animate={{ y: [0, -9, 0] }} transition={{ repeat: Infinity, duration: 1.2 }}><Foe foe={d.foe} size={140} mood="think" /></motion.div>
    <h2>Waiting for {nameOf(d.foe)}</h2><p>They have 45 seconds to pick up the challenge.</p><Btn full tone="white" onClick={quitDuel}>Call it off</Btn>
  </motion.div></motion.div>;
}

function Arena({ d }: { d: Duel }) {
  const [n, setN] = useState(3);
  useEffect(() => {
    if (d.phase !== "count") return;
    if (n === 0) { play("bell"); buzz(40); patchDuel({ phase: "play" }); return; }
    play("tick"); buzz(12);
    const t = setTimeout(() => setN(n - 1), 850); return () => clearTimeout(t);
  }, [n, d.phase]);
  useEffect(() => { document.body.classList.add("locked"); return () => { if (!useSquad.getState().open) document.body.classList.remove("locked"); }; }, []);
  const done = d.me.marks.length >= ROUNDS;
  const [seen, setSeen] = useState(done);
  useBot(d);
  return (
    <motion.div className="sq-arena" initial={{ clipPath: "circle(0% at 50% 60%)" }} animate={{ clipPath: "circle(150% at 50% 60%)" }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}>
      <header className="sq-versus">
        <Fighter side={d.me} name="You" me mood={d.phase === "count" ? "smug" : d.me.marks.at(-1) === 0 ? "shock" : "idle"}><MyFace size={74} mood={d.me.marks.at(-1) === 0 ? "shock" : "smug"} /></Fighter>
        <b className="sq-vs display">VS</b>
        <Fighter side={d.them} name={nameOf(d.foe)} mood="idle"><Foe foe={d.foe} size={74} mood={d.them.marks.at(-1) === 0 ? "shock" : "smug"} /></Fighter>
      </header>
      {d.phase === "count" ? <div className="sq-count"><AnimatePresence mode="popLayout"><motion.b key={n} className="display" initial={{ scale: 2.6, opacity: 0, rotate: -12 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} exit={{ scale: 0.3, opacity: 0 }} transition={pop}>{n || "Go"}</motion.b></AnimatePresence><p>Quick and right beats slow and right.</p></div>
        : seen ? <Result d={d} /> : <Rounds key={d.id} d={d} onDone={() => setSeen(true)} />}
      {!seen && <footer className="sq-arena-foot"><Btn small tone="ghost" onClick={quitDuel}>{d.foe === "bot" ? "Leave practice" : "Give up the duel"}</Btn></footer>}
    </motion.div>
  );
}

function Fighter({ side, name, me, children }: { side: Side; name: string; me?: boolean; mood: Mood; children: React.ReactNode }) {
  return <div className={`sq-fighter ${me ? "me" : ""}`}>{children}<div><b>{name}</b><strong className="num"><Count to={side.score} time={0.5} /></strong>
    <span className="sq-pips" role="img" aria-label={`${side.marks.length} of ${ROUNDS} answered`}>{Array.from({ length: ROUNDS }, (_, i) => <i key={i} className={side.marks[i] === 1 ? "ok" : side.marks[i] === 0 ? "no" : ""} />)}</span></div></div>;
}

function Rounds({ d, onDone }: { d: Duel; onDone: () => void }) {
  const qs = useMemo(() => duelQuestions(d.seed), [d.seed]);
  const [i, setI] = useState(d.me.marks.length);
  const [pick, setPick] = useState<number | null>(null);
  const started = useRef(performance.now()), bar = useRef<HTMLElement>(null), locked = useRef(false);
  const q = qs[i];
  const answer = (k: number) => {
    if (locked.current) return;
    locked.current = true;
    const right = k === q.a, pts = points(right, ROUND_MS - (performance.now() - started.current));
    setPick(k); pushMark(right ? 1 : 0, pts); play(right ? "right" : "wrong"); buzz(right ? 14 : [30, 50, 30]);
  };
  useEffect(() => {
    locked.current = false; started.current = performance.now(); setPick(null);
    let raf = 0, lastSec = 99;
    const tick = () => {
      const left = Math.max(0, ROUND_MS - (performance.now() - started.current)), sec = Math.ceil(left / 1000);
      if (locked.current) return;
      if (bar.current) { bar.current.style.transform = `scaleX(${left / ROUND_MS})`; bar.current.dataset.hot = String(sec <= 4); }
      if (sec !== lastSec) { lastSec = sec; if (sec <= 3 && sec > 0) play("tick"); }
      if (left <= 0) return answer(-1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    // A hidden tab stops drawing, but the clock still runs out.
    const t = setTimeout(() => answer(-1), ROUND_MS + 60);
    return () => { cancelAnimationFrame(raf); clearTimeout(t); };
  }, [i]);
  useEffect(() => {
    if (pick === null) return;
    const t = setTimeout(() => (i + 1 >= ROUNDS ? onDone() : setI(i + 1)), pick === q.a ? 1000 : 2100);
    return () => clearTimeout(t);
  }, [pick]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { const v = Number(e.key) - 1; if (v >= 0 && v < q.opts.length) answer(v); };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  });
  return (
    <main className="sq-round">
      <div className="sq-timer"><i ref={bar as never} /></div>
      <AnimatePresence mode="wait"><motion.section key={i} initial={{ x: 80, opacity: 0, rotate: 2 }} animate={{ x: 0, opacity: 1, rotate: 0 }} exit={{ x: -80, opacity: 0, rotate: -2 }} transition={{ duration: 0.2 }}>
        <small>Question {i + 1} of {ROUNDS}</small><h2>{q.q}</h2>
        <div className={`sq-opts ${q.opts.length === 2 ? "two" : ""}`}>{q.opts.map((o, k) => <button key={k} disabled={pick !== null} className={pick === null ? "" : k === q.a ? "ok" : k === pick ? "no" : "dim"} onClick={() => answer(k)}><i>{pick !== null && k === q.a ? <Check size={15} /> : pick === k ? <Close size={13} /> : k + 1}</i><span>{o}</span></button>)}</div>
        <div className="sq-why" aria-live="polite">{pick !== null && <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}><b>{pick === q.a ? "Right." : pick === -1 ? "Time's up." : "Not this one."}</b> {q.why}</motion.p>}</div>
      </motion.section></AnimatePresence>
    </main>
  );
}

function Result({ d }: { d: Duel }) {
  const over = d.them.marks.length >= ROUNDS || !!d.them.left;
  const res = d.them.left && d.them.marks.length < ROUNDS ? "win" : outcome(d.me.score, d.them.score);
  const pay = (d.foe === "bot" ? BOT_PAY : DUEL_PAY)[res];
  useEffect(() => {
    if (!over || useSquad.getState().duel?.paid !== undefined) return;
    patchDuel({ paid: true });
    useGame.getState().reward({ xp: pay.xp, cheddar: pay.cheddar });
    if (d.foe !== "bot") useSquad.setState((s) => (s.friends[d.foe] ? { friends: { ...s.friends, [d.foe]: { ...s.friends[d.foe], won: s.friends[d.foe].won + (res === "win" ? 1 : 0), lost: s.friends[d.foe].lost + (res === "lose" ? 1 : 0) } } } : s));
    if (res === "win") { play("win"); confetti(1.2); buzz([20, 40, 20, 40, 60]); } else play(res === "draw" ? "coin" : "wrong");
  }, [over]);
  const foe = nameOf(d.foe);
  if (!over) return <div className="sq-result"><motion.div animate={{ y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 1.1 }}><Foe foe={d.foe} size={150} mood="think" /></motion.div><h1>You're done first</h1><p>{foe} is on question {Math.min(ROUNDS, d.them.marks.length + 1)}.</p><Btn small tone="ghost" onClick={quitDuel}>Leave without a result</Btn></div>;
  return (
    <motion.div className="sq-result" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={pop}>
      <div className={`sq-medal ${res}`}>{res === "lose" ? <Foe foe={d.foe} size={168} mood="happy" /> : <MyFace size={168} mood={res === "win" ? "happy" : "think"} />}</div>
      <h1>{res === "win" ? "You won the duel" : res === "lose" ? `${foe} takes it` : "Dead even"}</h1>
      <p>{d.them.left && d.them.marks.length < ROUNDS ? `${foe} left the duel, so the win is yours.` : `${d.me.score.toLocaleString("en-US")} to ${d.them.score.toLocaleString("en-US")}. You got ${d.me.marks.filter(Boolean).length} of ${ROUNDS} right.`}</p>
      <div className="sq-pay"><span><Bolt size={22} /> +{pay.xp} XP</span><span><Cheddar size={22} /> +{pay.cheddar}</span></div>
      {d.again && <p className="sq-note">{foe} wants a rematch.</p>}{d.note && <p className="sq-note">{d.note}</p>}
      <Btn full disabled={!!d.asked || (d.foe !== "bot" && !!d.them.left)} onClick={() => challenge(d.foe)}><Swords /> {d.asked ? `Asking ${foe}` : d.again ? "Accept rematch" : "Rematch"}</Btn>
      <Btn full tone="white" onClick={quitDuel}>Done</Btn>
    </motion.div>
  );
}

/** The practice opponent: right about two times in three, and never pretends to be a person. */
function useBot(d: Duel) {
  const on = d.foe === "bot" && d.phase === "play";
  useEffect(() => {
    if (!on) return;
    let t: ReturnType<typeof setTimeout>;
    const next = () => {
      const wait = 2600 + Math.random() * 5200;
      t = setTimeout(() => {
        const now = useSquad.getState().duel; if (!now || now.id !== d.id || now.them.marks.length >= ROUNDS) return;
        const right = Math.random() < 0.66;
        patchDuel({ them: { marks: [...now.them.marks, right ? 1 : 0], score: now.them.score + points(right, ROUND_MS - wait) } });
        next();
      }, wait + 600);
    };
    next(); return () => clearTimeout(t);
  }, [on, d.id]);
}

