import { kept } from "../lib/kept";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { motion } from "motion/react";
import { Btn, glide, hueVars, pop } from "../components/ui";
import { Book, Brain, Cheddar, Check, Joystick, Next } from "../components/Icons";
import { buzz, confetti, play } from "../lib/juice";
import { dayKey, useGame } from "../store";
import { useNav } from "../nav";
import { usePlay } from "../games/store";
import { gameById } from "../games";
import { dueCount } from "../mind/review";
import { levelTitle, parseLevelId, trackOf } from "../tracks";
import { startLevel } from "../screens/start";
import { PRIZE, gameToday, nowOf, planOf, type StepId } from "./plan";
import "./day.css";

/** The day today's chest was opened. */
const useDay = create<{ paid: string }>()(persist(() => ({ paid: "" }), { name: "capestreet-day", merge: kept }));
const ICON = { learn: Book, play: Joystick, keep: Brain };

/** Today, in three steps. `next` is the lesson to start with, and `cards` how many quick cards were done today. */
export function Day({ next, cards, onCards }: { next: string; cards: number; onCards: () => void }) {
  const g = useGame(), today = dayKey(), got = g.quest.day === today ? g.quest.got : {}, games = usePlay((s) => Object.values(s.paid).filter((d) => d === today).length), due = dueCount(g, Date.now()), paid = useDay((s) => s.paid) === today, p = parseLevelId(next)!, hue = trackOf(p.skillId)!.hue;
  const steps = planOf({ lessons: got.lesson ?? 0, reviews: got.practice ?? 0, cards, games, due, next, nextName: levelTitle(p.skillId, p.level), gameName: (id) => gameById(id)?.name ?? "a game" }), now = nowOf(steps), n = steps.filter((s) => s.done).length;
  const go = (id: StepId) => { const nav = useNav.getState(); if (id === "learn") startLevel(next); else if (id === "play") { play("go"); nav.go("arcade"); nav.open({ play: gameToday(next) }); } else if (steps[2].title.startsWith("Review")) { play("go"); nav.start({ mode: "practice" }); } else onCards(); };
  const chest = () => { useDay.setState({ paid: today }); g.reward({ cheddar: PRIZE }); play("win"); buzz("level"); confetti(0.9); useNav.getState().open({ toast: `Today is done. ${PRIZE} cheddar for you.` }); };
  return (
    <section className="day" style={hueVars(hue)} aria-label="Today">
      <header><h2>{now ? "Today" : "Done for today"}</h2><span className="day-dots" role="img" aria-label={`${n} of 3 done`}>{steps.map((s) => <i key={s.id} className={s.done ? "on" : ""} />)}</span></header>
      <ol>{steps.map((s, i) => { const on = now?.id === s.id, I = ICON[s.id]; return (
        <li key={s.id}><motion.button className={`${on ? "on" : ""} ${s.done ? "done" : ""}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...glide, delay: i * 0.05 }} onClick={() => go(s.id)}>
          <span className="day-mark">{s.done ? <motion.i initial={{ scale: 0 }} animate={{ scale: 1 }} transition={pop}><Check size={22} /></motion.i> : <I size={24} />}</span>
          <span className="day-say"><b>{s.title}</b><small>{s.line}</small></span>{on ? <em>Go</em> : !s.done && <Next size={20} />}
        </motion.button></li>); })}</ol>
      {!now && !paid && <Btn full tone="hue" onClick={chest}><Cheddar size={22} /> Open today's chest</Btn>}
    </section>
  );
}
