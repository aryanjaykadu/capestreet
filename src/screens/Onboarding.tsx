import { useState } from "react";
import Slider from "@mui/material/Slider";
import { AnimatePresence, motion } from "motion/react";
import { useGame } from "../store";
import { useNav } from "../nav";
import { Pip, type Mood } from "../components/Pip";
import { Bar, Btn, pop } from "../components/ui";
import { confetti, play } from "../lib/juice";
import { Bolt } from "../components/Icons";

const WHY = [
  { id: "nod", text: "I nod when people say “yield curve”", hint: "We'll start at street level." },
  { id: "pay", text: "I want to invest my first paycheck", hint: "Good instinct. Basics first." },
  { id: "quant", text: "I want to break into quant", hint: "The penthouse is on floor 7. You can jump ahead." },
  { id: "fun", text: "I just like the mouse", hint: "Pip likes you too." },
];
const PACE = ["Sleepy", "Casual", "Serious", "Feral"];

export function Onboarding() {
  const g = useGame();
  const [step, setStep] = useState(0);
  const [why, setWhy] = useState("");
  const [fund, setFund] = useState("");
  const [goal, setGoal] = useState(30);
  const pace = goal < 20 ? 0 : goal < 45 ? 1 : goal < 75 ? 2 : 3;
  const moods: Mood[][] = [["idle"], [why ? "happy" : "think"], ["smug"], [["sleep", "idle", "smug", "shock"][pace] as Mood]];
  const next = () => {
    if (step < 3) return setStep(step + 1);
    g.set({ onboarded: true, why, fund: fund.trim() || "Pipsqueak" });
    g.tune({ goal });
    play("bell"); confetti(1.2);
    useNav.getState().open({ toast: "The market is open. Good luck in there." });
  };
  return (
    <div className="onboard">
      <div className="onboard-bar"><Bar value={(step + 1) / 4} label="Setup progress" color="var(--accent)" /></div>
      <motion.div className="onboard-pip" key={step === 3 ? `p${pace}` : step} initial={{ y: 40, scale: 0.8 }} animate={{ y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 14 }} onClick={() => play("squeak")}><Pip size={step ? 190 : 260} mood={moods[step][0]} /></motion.div>
      <AnimatePresence mode="wait">
        <motion.form key={step} className="onboard-step" onSubmit={(e) => { e.preventDefault(); if (step !== 1 || why) { play("tap"); next(); } }} initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} transition={{ duration: 0.2 }}>
          {step === 0 && <><h1>Hi, I'm Pip. I'm a bull.</h1><p>Okay, I'm a mouse in cardboard horns. I faked my way into a hedge fund, and now I have to learn finance before anyone notices. Come with me?</p></>}
          {step === 1 && <><h1>What brings you to the tower?</h1><div className="ex-stack">{WHY.map((w, i) => <motion.button type="button" key={w.id} className={`opt ${why === w.id ? "on" : ""}`} aria-pressed={why === w.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...pop, delay: i * 0.05 }} onClick={() => { play("tick"); setWhy(w.id); }}><span>{w.text}{why === w.id && <small>{w.hint}</small>}</span></motion.button>)}</div></>}
          {step === 2 && <><h1>Name your fund</h1><p>Every serious fund is one confident noun followed by “Capital”.</p><label className="fund-input"><input autoFocus value={fund} maxLength={16} placeholder="Pipsqueak" aria-label="Fund name" onChange={(e) => setFund(e.target.value.replace(/[^\p{L}\p{N} '&-]/gu, ""))} /><b>Capital</b></label></>}
          {step === 3 && <><h1>How hard do you want to go?</h1><div className="pace"><strong>{PACE[pace]}</strong><span className="price"><Bolt size={22} /><span className="num">{goal}</span> XP a day</span></div><Slider aria-label="Daily XP goal" value={goal} min={10} max={100} step={5} onChange={(_, v) => { play("tick"); setGoal(v as number); }} /><p>About {Math.max(1, Math.round(goal / 18))} {Math.round(goal / 18) > 1 ? "lessons" : "lesson"} a day. You can change it any time.</p></>}
          <Btn full type="submit" quiet disabled={step === 1 && !why}>{["Let's fake it", "That's me", "Print the cards", "Ring the bell"][step]}</Btn>
        </motion.form>
      </AnimatePresence>
    </div>
  );
}
