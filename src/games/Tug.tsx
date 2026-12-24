import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Cast } from "../components/Cast";
import { burst } from "../components/Fx";
import { Hero } from "../hero/Hero";
import { useHero } from "../hero/store";
import { glide, pop } from "../components/ui";
import { play } from "../lib/juice";
import { EASY } from "../tracks/easy";
import { CountDown, useCount } from "./action";
import { Board, Hud, useLoop, type GameProps } from "./kit";
import { hit, slip } from "./heat";
import { rivalOf } from "./ladder";
import { clamp } from "./logic";

export interface Pull { q: string; opts: string[]; a: number; why: string; }
/** Quick questions from the first lessons. A skill's own come first, then its neighbours, then everything else. */
export function makePulls(r: GameProps["r"], skill?: string): Pull[] {
  const all = r.mix(Object.keys(EASY)), near = skill ? [skill, ...all.filter((k) => k !== skill && k.split(".")[0] === skill.split(".")[0])] : all;
  return near.flatMap((k) => EASY[k].ask.map((w) => { const opts = r.mix([w.right, ...w.wrong.slice(0, 1)]); return { q: w.q, opts, a: opts.indexOf(w.right), why: w.why, k: k === skill ? 0 : r.n() + 1 }; })).sort((a, b) => a.k - b.k).map(({ q, opts, a, why }) => ({ q, opts, a, why }));
}

/** Right answers pull the rope your way. The other side never stops pulling. */
export function Tug({ r, lv, brief, skill, onEnd }: GameProps) {
  const qs = useMemo(() => makePulls(r, skill), []), foe = rivalOf(lv), look = useHero((h) => h.look), count = useCount(), secs = brief ? 40 : 70;
  const s = useRef({ at: 0, t: 0, asked: 0, right: 0, over: false, wait: 0 }), [i, setI] = useState(0), [mark, setMark] = useState<{ pick: number; ok: boolean } | null>(null), [, draw] = useState(0), q = qs[i % qs.length];
  const end = () => { const o = s.current; if (o.over) return; o.over = true; const won = o.at >= 1, lost = o.at <= -1, acc = o.right / Math.max(1, o.asked); play(won ? "win" : lost ? "wrong" : "time"); if (won) burst(innerWidth / 2, innerHeight * 0.36, "SPLASH!", 2); setTimeout(() => onEnd(won ? 0.78 + 0.22 * acc : clamp(0.3 + o.at * 0.3 + acc * 0.35, 0, 0.75), `${won ? "Into the mud they go." : lost ? "They dragged you in this time." : "Time's up, and the rope is still tight."} You got ${o.right} of ${o.asked} right. Quick recall like this is what makes the ideas stick.`), won || lost ? 1100 : 600); };
  useLoop((dt) => { const o = s.current; if (o.over) return; o.t += dt; if (o.wait > 0) o.wait -= dt; else o.at -= (0.014 + lv * 0.0035) * dt * (brief ? 1.2 : 1); if (o.at <= -1 || o.at >= 1 || o.t >= secs) end(); draw((n) => n + 1); }, count === 0);
  const answer = (k: number) => {
    const o = s.current; if (count || mark || o.over) return; const ok = k === q.a, quick = o.t - since.current < 4.2 - lv * 0.05; o.asked++;
    if (ok) { o.right++; o.at = Math.min(1, o.at + (quick ? 0.18 : 0.13) * (brief ? 1.5 : 1)); play("right", Math.min(7, o.right)); hit(quick ? 1 : 0.75); } else { o.at = Math.max(-1, o.at - 0.14); play("wrong"); slip(); }
    // Time stands still while a mistake is explained.
    o.wait = ok ? 0.45 : 2.6; setMark({ pick: k, ok }); setTimeout(() => { setMark(null); setI((n) => n + 1); since.current = s.current.t; }, ok ? 420 : 2500);
  }, since = useRef(0);
  useEffect(() => { const k = (e: KeyboardEvent) => { const n = Number(e.key) - 1; if (n >= 0 && n < q.opts.length) answer(n); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); });
  const o = s.current, x = o.at * 21, pull = mark?.ok ? -9 : 5;
  return (
    <Board className="tug">
      <Hud items={[["Right", o.right, o.right ? "up" : ""], ["Rope", o.at > 0.05 ? "Yours" : o.at < -0.05 ? "Theirs" : "Level", o.at > 0.05 ? "up" : o.at < -0.05 ? "down" : ""], ["Time", `${Math.ceil(Math.max(0, secs - o.t))}s`, secs - o.t < 10 ? "down" : ""]]} />
      <div className="tug-yard"><i className="tug-mud" />
        <div className="tug-team" style={{ transform: `translateX(${-x}%)` }}>
          <i className="tug-rope" /><i className="tug-knot" />
          <span className="tug-me" style={{ transform: `rotate(${pull}deg)` }}><Hero look={look} size={104} mood={mark ? (mark.ok ? "happy" : "shock") : o.at < -0.5 ? "shock" : "smug"} still /></span>
          <span className="tug-foe" style={{ transform: `rotate(${mark?.ok ? -8 : 7}deg)` }}><Cast who={foe} size={98} mad={o.at > 0.3} /></span>
        </div><CountDown n={count} />
      </div>
      <AnimatePresence mode="wait"><motion.div key={i} className="tug-q" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14, transition: { duration: 0.1 } }} transition={glide}>
        <b>{q.q}</b>
        <div>{q.opts.map((t, k) => <button key={t} data-still disabled={!!count} className={`opt ${mark ? (k === q.a ? "right" : k === mark.pick ? "wrong" : "") : ""}`} onClick={() => answer(k)}><span>{t}</span></button>)}</div>
        {mark && !mark.ok && <motion.p initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={pop}>{q.why}</motion.p>}
      </motion.div></AnimatePresence>
    </Board>
  );
}
