import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Btn } from "../components/ui";
import { buzz, confetti, play } from "../lib/juice";
import { useNow } from "../components/ui";
import { Notes, Stat } from "./kit";
import { claim, record, useLab } from "./store";
import { makeQuestion, type Q } from "./drills";

const SECS = 60;
export function Arena() {
  const [until, setUntil] = useState(0), [q, setQ] = useState<Q | null>(null), [score, setScore] = useState(0), [run, setRun] = useState(0), [seen, setSeen] = useState(0), [flash, setFlash] = useState<{ ok: boolean; why: string } | null>(null), [over, setOver] = useState(false);
  const now = useNow(100), left = Math.max(0, (until - now) / 1000), best = useLab((s) => s.best.arena), live = until > 0 && !over, tally = useRef(0); tally.current = score;
  useEffect(() => { if (live && left <= 0) { setOver(true); const top = record("arena", tally.current); play(tally.current ? "win" : "wrong"); if (top && tally.current) confetti(0.8); if (tally.current >= 5) claim("arena", 15, 10); } }, [live, left]);
  const start = () => { setScore(0); setRun(0); setSeen(0); setFlash(null); setOver(false); setQ(makeQuestion(0)); setUntil(Date.now() + SECS * 1000); play("bell"); };
  const answer = (i: number) => {
    if (!q || !live) return;
    const ok = i === q.a; setFlash({ ok, why: q.why }); setSeen((n) => n + 1); play(ok ? "right" : "wrong"); buzz(ok ? 10 : [20, 30, 20]);
    if (ok) { setScore((s) => s + 1 + Math.min(2, Math.floor(run / 4))); setRun((r) => r + 1); } else { setRun(0); setUntil((u) => u - 3000); }
    setQ(makeQuestion(seen + 1));
  };
  return (
    <>
      <div className="lab-cols"><div className="lab-col">
      <section className="card lab-stack">
        <div className="lab-now"><div><span>{over ? "Final score" : "Score"}</span><b className="num">{score}</b></div><div className={`lab-timer num ${live && left < 10 ? "hot" : ""}`}>{live ? Math.ceil(left) : over ? 0 : SECS}s</div></div>
        <div className="lab-timebar"><i style={{ width: `${live ? (left / SECS) * 100 : over ? 0 : 100}%` }} /></div>
        {live && q ? <motion.div key={seen} className="lab-stack" initial={{ x: 30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.16 }}><p className="lab-q">{q.q}</p><div className="lab-answers">{q.opts.map((o, i) => <button key={o} className="num" onClick={() => answer(i)}>{o}</button>)}</div></motion.div>
          : <><p>{over ? (score >= 20 ? "That's trading desk speed." : score >= 10 ? "Quick and careful. Go again to beat it." : "It gets faster with practice. Skip the exact answer and look for the only one that fits.") : "Sixty seconds of odds, percentages and expected value. Four right in a row starts earning bonus points. A wrong answer costs three seconds."}</p><Btn full tone="blue" onClick={start}>{over ? "Go again" : "Start the clock"}</Btn></>}
        {flash && <p className={`lab-flash ${flash.ok ? "up" : "down"}`} role="status"><b>{flash.ok ? "Right." : "No."}</b> {flash.why}</p>}
        <div className="lab-stats"><Stat k="In a row" v={run} /><Stat k="Best score" v={best ?? "None yet"} /></div>
      </section>
      </div><div className="lab-col">
      <Notes teach="Quant interviews test whether you can price a bet quickly. Expected value is every outcome times its chance, added up." lie="These bets come with exact odds. In real life, working out the odds is the hard part." />
      </div></div>
    </>
  );
}
