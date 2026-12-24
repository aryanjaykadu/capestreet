import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { Btn, Count, Segments, Toggle, clock, glide, pop } from "../components/ui";
import { Bolt, Check } from "../components/Icons";
import { Pip } from "../components/Pip";
import { buzz, confetti, isCalm, play } from "../lib/juice";
import { useNav } from "../nav";
import { dayKey } from "../store";
import { Dashes, Shell } from "./Shell";
import { FocusTask, type Result } from "./FocusTasks";
import { DAILY_ROUNDS, GAMES, INFO, START, TOP, dailyGames, round, secs, speed, type Game } from "./focus";
import { DAILY_XP, endTimer, finishDaily, played, startTimer, useSharp } from "./store";
import { useLeft } from "./timer";

interface Session { daily: boolean; list: Game[]; key: number }

/** Short attention exercises, plus a quiet timer for doing one thing at a time. */
export function FocusGym({ onClose }: { onClose: () => void }) {
  const [set, setSet] = useState<Session | null>(null), [got, setGot] = useState<boolean[]>([]), [xp, setXp] = useState<number | null>(null), [timer, setTimer] = useState(false);
  const begin = (list: Game[], daily: boolean) => { play("go"); setGot([]); setXp(null); setSet({ list, daily, key: Date.now() }); }, home = () => { setSet(null); setXp(null); setTimer(false); };
  const over = (list: boolean[]) => { const pay = set?.daily ? finishDaily() : 0; setXp(pay); play("win"); if (set?.daily) confetti(0.7); setGot(list); };
  return <Shell name="Focus gym" hue="mint" onClose={onClose} onBack={set || timer ? home : undefined} middle={set && xp === null ? <Dashes of={set.list.length} got={got} /> : undefined}>
    {timer ? <Timer onClose={onClose} /> : !set ? <Home begin={begin} openTimer={() => { play("open"); setTimer(true); }} /> : xp !== null ? <Done set={set} got={got} xp={xp} home={home} again={() => begin(set.list, false)} /> : <Play key={set.key} set={set} onRound={(ok) => setGot((g) => [...g, ok])} onOver={over} got={got} />}</Shell>;
}

const Speed = ({ g }: { g: Game }) => { const v = speed(useSharp((s) => s.ease[g])?.ms ?? []); return v ? <small className="num">Usually {secs(v.mid)}. Half are between {secs(v.lo)} and {secs(v.hi)}</small> : null; };
function Home({ begin, openTimer }: { begin: (l: Game[], daily: boolean) => void; openTimer: () => void }) {
  const s = useSharp(), day = dayKey(), done = s.focusDay >= day, today = dailyGames(day), left = useLeft();
  return <main className="sharp-home"><div className="sharp-hello"><div><h1>Focus gym</h1><p>Practise paying attention to money, a few minutes at a time.</p></div><Pip mood="idle" size={112} gaze={false} /></div>
    <section className="focus-day"><h2>{done ? "Today's set is done" : "Today's three minutes"}</h2><ul>{today.map((g) => <li key={g}>{done && <Check size={18} />}{INFO[g].name}</li>)}</ul><Btn big full tone="hue" onClick={() => begin(today.flatMap((g) => Array<Game>(DAILY_ROUNDS).fill(g)), true)}>{done ? "Play it again for practice" : "Start today's set"}</Btn><p>{done ? "XP comes back tomorrow." : `Worth ${DAILY_XP} XP, once a day, however well it goes.`}</p></section>
    <p className="sharp-honest">This is practice for these tasks. It isn't a proven way to make your brain better in general, so we won't give you a brain score.</p>
    <label className="focus-slow"><span><b>No clocks</b><small>Everything waits for you. Good with a screen reader, or on a tired day.</small></span><Toggle checked={s.slow} label="No clocks" onChange={(v) => useSharp.setState({ slow: v })} /></label>
    <section><h2>Pick one</h2><ul className="sharp-map">{GAMES.map((g) => { const e = s.ease[g] ?? START; return <li key={g}><button className="ripple" onClick={() => begin([g, g, g], false)}><b>{INFO[g].name}</b><small>{INFO[g].line}</small><small className="num">Difficulty {e.lv} of {TOP}</small><Speed g={g} /></button></li>; })}</ul><p className="muted">It gets harder after two good rounds in a row, and easier after a bad one. Times include the delay of your screen and your finger, so compare them only with your own.</p></section>
    <button className="focus-calm ripple" onClick={openTimer}><b>{left === null ? "Calm timer" : left ? `${clock(left)} left` : "Time's up"}</b><small>One lesson, one timer, nothing else.</small></button></main>;
}

function Play({ set, got, onRound, onOver }: { set: Session; got: boolean[]; onRound: (ok: boolean) => void; onOver: (l: boolean[]) => void }) {
  const [i, setI] = useState(0), [phase, setPhase] = useState<"how" | "go" | "end">("how"), [res, setRes] = useState<Result | null>(null), [tries, setTries] = useState(0), [away, setAway] = useState(false), g = set.list[i], slow = useSharp((s) => s.slow), info = INFO[g], bar = useRef<HTMLDivElement>(null), first = set.list.indexOf(g) === i;
  const q = useMemo(() => round(g, useSharp.getState().ease[g]?.lv ?? 1, `${set.key}:${i}:${tries}`), [g, i, tries, set.key]);
  // Leaving the page in the middle of a timed round isn't a mistake. That round starts again with new numbers.
  useEffect(() => { if (phase !== "go") return; const gone = () => { if (document.hidden && !slow) { setAway(true); setPhase("how"); setTries((n) => n + 1); } }; document.addEventListener("visibilitychange", gone); return () => document.removeEventListener("visibilitychange", gone); }, [phase, slow]);
  useEffect(() => { if (phase !== "go") bar.current?.querySelector<HTMLElement>(".btn")?.focus({ preventScroll: true }); }, [phase, i]);
  const end = (r: Result) => { played(g, r.ok, r.ms); play(r.ok ? "right" : "wrong"); buzz(r.ok ? "right" : "wrong"); setRes(r); onRound(r.ok); setPhase("end"); };
  const next = () => { if (i + 1 >= set.list.length) return onOver(got); setI(i + 1); setRes(null); setAway(false); setPhase("how"); };
  return <main className={`sharp-play focus-play ${isCalm() ? "calm" : ""}`}>
    {phase === "how" && <motion.div key={`h${i}`} className="focus-how" ref={bar} initial={isCalm() ? false : { opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={glide}><small>Difficulty {q.lv} of {TOP}</small><h1>{info.name}</h1><p>{away ? "You were away, so that round didn't count. Here's a fresh one." : first ? info.how : "Once more, with new numbers."}</p><Btn big full tone="hue" onClick={() => setPhase("go")}>{first ? "I'm ready" : "Go"}</Btn></motion.div>}
    {phase === "go" && <><h2 className="focus-title">{info.name}</h2><FocusTask key={`${i}:${tries}`} q={q} slow={slow} onEnd={end} /></>}
    {phase === "end" && res && <motion.div className={`focus-res ${res.ok ? "ok" : "no"}`} ref={bar} initial={isCalm() ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={pop}><div role="status"><h1>{res.ok ? "Right" : "Not this time"}</h1><p>{res.note}</p></div><Btn big full tone="hue" onClick={next}>{i + 1 < set.list.length ? "Next" : "Finish"}</Btn></motion.div>}</main>;
}

function Done({ set, got, xp, home, again }: { set: Session; got: boolean[]; xp: number; home: () => void; again: () => void }) {
  const right = got.filter(Boolean).length, games = [...new Set(set.list)];
  return <main className="sharp-end"><Pip mood={right * 2 >= got.length ? "happy" : "think"} size={150} gaze={false} /><h1>{set.daily ? "That's your set" : INFO[set.list[0]].name}</h1><p><b className="num">{right}</b> of <b className="num">{got.length}</b> rounds right.</p>{xp > 0 ? <p className="sharp-xp"><Bolt size={24} /><Count to={xp} pre="+" /> XP</p> : <p className="muted">Extra rounds are for practice, so they don't pay XP.</p>}
    <ul className="focus-times">{games.map((g) => <li key={g}><b>{INFO[g].name}</b><Speed g={g} /></li>)}</ul><Btn big full tone="hue" onClick={home}>Done</Btn><Btn full tone="ghost" onClick={again}>Play these again</Btn></main>;
}

function Timer({ onClose }: { onClose: () => void }) {
  const s = useSharp(), left = useLeft(), [mins, setMins] = useState(String([5, 10, 15].includes(s.mins) ? s.mins : 10));
  const start = (lesson: boolean) => { startTimer(Number(mins)); play("go"); if (lesson) { onClose(); useNav.getState().go("learn"); } };
  if (left !== null) return <main className="sharp-end focus-sit"><h1>{left ? "One thing at a time" : "Time's up"}</h1>{left > 0 && <b className="focus-clock num" role="timer">{clock(left)}</b>}<p>{left ? "Stay with the one thing you picked. If your mind wanders, just come back to it." : `${s.mins} minutes went by. How was it?`}</p>{left ? <><Btn big full tone="hue" onClick={() => { onClose(); useNav.getState().go("learn"); }}>Go to a lesson</Btn><Btn full tone="ghost" onClick={() => endTimer()}>Stop the timer</Btn></> : <Btn big full tone="hue" onClick={() => { endTimer(); play("star"); }}>Finish</Btn>}</main>;
  return <main className="sharp-end focus-sit"><Pip mood="sleep" size={140} gaze={false} /><h1>Calm timer</h1><p>Pick one lesson. Put other screens away. The timer rings once when it's over.</p><Segments label="Minutes" value={mins} onChange={setMins} options={["5", "10", "15"].map((m) => ({ id: m, label: `${m} min` }))} /><Btn big full tone="hue" onClick={() => start(true)}>Start with a lesson</Btn><Btn full tone="white" onClick={() => start(false)}>Just start the timer</Btn>{s.sat > 0 && <p className="muted">{s.sat} minutes finished so far.</p>}</main>;
}
