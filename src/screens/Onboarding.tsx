import { useMemo, useState } from "react";
import { Slider } from "../m3/Slider";
import { AnimatePresence, motion } from "motion/react";
import { useGame } from "../store";
import { useNav, type Tab } from "../nav";
import { Bar, Btn, hueVars, pop } from "../components/ui";
import { Mark } from "../components/Logo";
import { Tilt } from "../components/Fx";
import { burst } from "../components/Fx";
import { buzz, confetti, play } from "../lib/juice";
import { Bolt } from "../components/Icons";
import { Hero } from "../hero/Hero";
import { useHero } from "../hero/store";
import { DEFAULT_LOOK, randomLook } from "../hero/types";
import { LEVEL_COUNT, TRACKS } from "../tracks";
import { Glyph } from "./Learn";

const PACE = ["Sleepy", "Casual", "Serious", "Feral"];

export function Onboarding() {
  const g = useGame(), hero = useHero();
  const [step, setStep] = useState(0);
  const [roll, setRoll] = useState(0);
  const [track, setTrack] = useState("stocks");
  const [goal, setGoal] = useState(30);
  const pace = goal < 20 ? 0 : goal < 45 ? 1 : goal < 75 ? 2 : 3;
  const looks = useMemo(() => [roll ? randomLook() : DEFAULT_LOOK, ...Array.from({ length: 5 }, () => randomLook())], [roll]);

  const finish = (tab: Tab, place = false) => {
    const first = TRACKS.find((t) => t.id === track)?.skills[0].id ?? TRACKS[0].skills[0].id;
    if (!hero.name.trim()) hero.rename("Captain Compound");
    g.set({ onboarded: true, why: track, fund: hero.name.slice(0, 16) }); g.tune({ goal });
    play("bell"); if (!place) { confetti(1.2); burst(innerWidth / 2, innerHeight / 2, "SUIT UP!", 2); }
    const nav = useNav.getState();
    nav.go(tab);
    if (place) setTimeout(() => nav.open({ place: track }), 500);
    else if (tab === "learn") setTimeout(() => nav.start({ mode: "lesson", id: `${first}:1` }), 500);
  };
  const next = () => { play("whoosh"); if (step < 2) setStep(step + 1); else finish("learn"); };

  return (
    <div className="onboard">
      {step > 0 && <div className="onboard-bar"><Bar value={(step + 1) / 3} label="Setup progress" color="var(--accent)" /></div>}
      <AnimatePresence mode="wait">
        <motion.form key={step} className="onboard-step" onSubmit={(e) => { e.preventDefault(); next(); }} initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -60 }} transition={{ type: "spring", stiffness: 380, damping: 32 }}>
          {step === 0 && <div className="splash">
            <div className="splash-fan">{[looks[1], looks[0], looks[2]].map((l, i) => <motion.div key={i} className="splash-card" style={{ background: ["var(--pink-b)", "var(--blue-b)", "var(--butter-b)"][i], zIndex: i === 1 ? 2 : 1 }} initial={{ y: 180, rotate: 0, x: 0, opacity: 0 }} animate={{ y: i === 1 ? 0 : 26, x: (i - 1) * 104, rotate: (i - 1) * 11, opacity: 1 }} transition={{ type: "spring", stiffness: 170, damping: 15, delay: 0.12 + i * 0.09 }}><Tilt max={12}><div className="splash-in"><Hero look={l} size={196} mood={i === 1 ? "happy" : "smug"} /></div></Tilt></motion.div>)}</div>
            <div className="splash-brand"><Mark size={58} /><h1>Cape Street</h1></div>
            <p>Everyone in finance is wearing a costume. Earn yours. Learn the real thing, trade live prices with practice money, and find out where you're bluffing.</p>
          </div>}
          {step === 1 && <>
            <h1>Pick your hero</h1>
            <div className="starter">{looks.map((l, i) => { const on = JSON.stringify(l) === JSON.stringify(hero.look); return <motion.button type="button" key={`${roll}${i}`} aria-label={`Starter hero ${i + 1}`} aria-pressed={on} className={on ? "on" : ""} style={{ background: l.bg }} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} whileTap={{ scale: 0.9 }} transition={{ ...pop, delay: i * 0.03 }} onClick={() => { play("coin"); hero.set(l); }}><Hero look={l} size={108} mood={on ? "happy" : "idle"} /></motion.button>; })}</div>
            <div className="two"><Btn tone="white" quiet type="button" onClick={() => { play("whoosh"); setRoll(roll + 1); }}>Shuffle</Btn><Btn tone="white" quiet type="button" onClick={() => finish("hero")}>Use my photo</Btn></div>
            <label className="fund-input"><input value={hero.name} maxLength={22} placeholder="Captain Compound" aria-label="Hero name" onChange={(e) => hero.rename(e.target.value)} /></label>
          </>}
          {step === 2 && <>
            <h1>Where do you want to start?</h1>
            <div className="starter-tracks">{TRACKS.map((t) => <motion.button type="button" key={t.id} whileTap={{ scale: 0.94 }} style={hueVars(t.hue)} aria-pressed={track === t.id} className={track === t.id ? "on" : ""} onClick={() => { play("tick"); setTrack(t.id); }}><Glyph id={t.id} size={34} /><b>{t.name}</b></motion.button>)}</div>
            <div className="pace"><strong>{PACE[pace]}</strong><span className="price"><Bolt size={22} /><span className="num">{goal}</span> XP a day</span></div>
            <Slider aria-label="Daily XP goal" value={goal} min={10} max={100} step={5} onChange={(_, v) => { if (v !== goal) { play("tick"); buzz(5); } setGoal(v as number); }} />
            <p>{LEVEL_COUNT.toLocaleString("en-US")} levels across six tracks. You can switch any time.</p>
          </>}
          <Btn full type="submit" quiet>{["Suit up", "This is me", "Start level 1"][step]}</Btn>
          {step === 2 && <Btn full tone="white" quiet type="button" onClick={() => finish("learn", true)}>I know some of this already</Btn>}
          {step === 0 && <p className="muted">Practice money only. It teaches ideas and isn't financial advice.</p>}
        </motion.form>
      </AnimatePresence>
    </div>
  );
}
