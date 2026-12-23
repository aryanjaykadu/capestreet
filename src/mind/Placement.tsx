import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { TRACKS } from "../tracks";
import { useGame } from "../store";
import { useNav } from "../nav";
import { buzz, confetti, play } from "../lib/juice";
import { ExerciseView } from "../components/Exercises";
import { Btn, Count, IconBtn, hueVars, pop } from "../components/ui";
import { Close } from "../components/Icons";
import { Pip } from "../components/Pip";
import { SURE, type Sure } from "./engine";
import { nextProbe, placement, probeQuestion, type Shot } from "./place";

export function Place({ trackId, onClose }: { trackId: string; onClose: () => void }) {
  const track = TRACKS.find((t) => t.id === trackId) ?? TRACKS[0], ids = useMemo(() => track.skills.map((s) => s.id), [track]);
  const [seed] = useState(() => 1 + (Math.floor(Date.now() / 1000) % 1_000_000));
  const [shots, setShots] = useState<Shot[]>([]), [pick, setPick] = useState<number | null>(null), [ok, setOk] = useState<boolean | null>(null);
  const probe = useMemo(() => nextProbe(ids, shots), [ids, shots]), ex = useMemo(() => (probe ? probeQuestion(probe, seed) : null), [probe, seed]);
  useEffect(() => { document.body.classList.add("locked"); return () => document.body.classList.remove("locked"); }, []);
  const answer = (right: boolean, sure: Sure) => {
    if (!probe || ok !== null) return;
    buzz(8); setOk(right); play(right ? "right" : "tick");
    setTimeout(() => {
      const all = [...shots, { ...probe, right, sure }];
      setShots(all); setPick(null); setOk(null);
      if (!nextProbe(ids, all)) { useGame.getState().place(placement(track, all).rows, all); play("win"); }
    }, 480);
  };
  const seen = new Set(shots.map((s) => s.skill));
  return (
    <motion.div className="lesson place" style={hueVars(track.hue)} role="dialog" aria-label={`Find my level in ${track.name}`} initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 260, damping: 30 }}>
      <header className="lesson-top"><IconBtn label="Close" onClick={onClose}><Close size={20} /></IconBtn><div className="teach-dots" role="img" aria-label={`Skill ${Math.max(1, seen.size)} of ${ids.length}`}>{ids.map((s) => <i key={s} className={probe?.skill === s ? "now" : seen.has(s) ? "got" : ""} />)}</div></header>
      {ex && probe ? <>
        <main className="lesson-main"><AnimatePresence mode="wait">
          <motion.section key={`${probe.skill}${probe.hard}`} className="ex ex-pick" initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -60 }} transition={{ duration: 0.2 }}>
            <div className="ask"><div><em>{track.skills.find((s) => s.id === probe.skill)!.name}{probe.hard ? ", harder" : ""}</em><h1>{ex.q}</h1></div></div>
            <ExerciseView ex={ex} value={pick} ok={ok} locked={ok !== null} set={(v) => { play("tap"); setPick(v as number); }} />
          </motion.section>
        </AnimatePresence></main>
        <footer className="lesson-foot"><div className="lesson-foot-in">
          {pick === null && ok === null ? <Btn full tone="white" onClick={() => answer(false, 0)}>I don't know this one</Btn>
            : <div className="gut" role="group" aria-label="How sure are you?"><p>How sure are you?</p><div>{SURE.map((x) => <button key={x.id} className={`gut-${x.id}`} disabled={ok !== null} onClick={() => answer(pick === ex.a, x.id)}>{x.label}</button>)}</div></div>}
        </div></footer>
      </> : <Placed trackId={track.id} shots={shots} onClose={onClose} />}
    </motion.div>
  );
}

function Placed({ trackId, shots, onClose }: { trackId: string; shots: Shot[]; onClose: () => void }) {
  const track = TRACKS.find((t) => t.id === trackId)!, p = useMemo(() => placement(track, shots), [track, shots]), sure = shots.filter((s) => s.sure === 2), hit = sure.filter((s) => s.right).length;
  useEffect(() => { if (p.total) confetti(0.8); }, []);
  const go = () => { onClose(); setTimeout(() => useNav.getState().start({ mode: "lesson", id: `${p.start.id}:${p.start.level}` }), 350); };
  return <>
    <main className="lesson-main"><motion.section className="placed" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={pop}>
      <Pip size={120} gaze={false} mood={p.total ? "smug" : "idle"} />
      <h1>{p.total ? <>You can skip <Count to={p.total} /> levels</> : "You start at the beginning"}</h1>
      <p>{p.total ? "Your next questions start where your knowledge stops." : "Good. Nothing to unlearn, and the first few levels are quick."}{sure.length > 1 ? ` You said certain ${sure.length} times and got ${hit} right.` : ""}</p>
      <ul className="place-rows">{p.rows.map((r, i) => <li key={r.id}><span>{r.name}</span><i><motion.b initial={{ width: 0 }} animate={{ width: `${r.skip * 5}%` }} transition={{ ...pop, delay: 0.1 + i * 0.04 }} /></i><small className="num">{r.skip ? `Level ${r.skip + 1}` : "Level 1"}</small></li>)}</ul>
    </motion.section></main>
    <footer className="lesson-foot"><div className="lesson-foot-in"><Btn full tone="hue" onClick={go}>Start {p.start.name} {p.start.level}</Btn></div></footer>
  </>;
}
