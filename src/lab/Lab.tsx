import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check } from "../components/Icons";
import { buzz, isCalm, play } from "../lib/juice";
import { dayKey } from "../store";
import { useLab, type SimId } from "./store";
import { OptionsLab } from "./Options";
import { MonteCarlo } from "./Monte";
import { Backtest } from "./Backtest";
import { KellyLab } from "./Kelly";
import { MarketMaker } from "./MarketMaker";
import { Portfolio } from "./Portfolio";
import { Arena } from "./Arena";
import { AlphaLab } from "../alpha/AlphaLab";
import { CodeLab } from "../code/CodeLab";
import { Founder } from "../founder/Founder";
import { SharpCard } from "../sharp/SharpCard";
import { FilmShelf } from "../film/Shelf";
import { useNav } from "../nav";
import "./lab.css";

const S = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;
const SIMS: { id: SimId; name: string; say: string; tag: string; tone: string; art: ReactNode; Body: () => ReactNode }[] = [
  { id: "alpha", name: "Alpha lab", say: "Write a trading signal. Test it on four years in a blink.", tag: "Write code", tone: "lilac", Body: AlphaLab, art: <g {...S} stroke="var(--art)" strokeWidth="6"><path d="M96 22C74 22 74 62 50 62C32 62 26 50 26 40S32 18 50 18C74 18 74 58 98 58" /></g> },
  { id: "python", name: "Python lab", say: "Real Python, with 26 challenges.", tag: "Write code", tone: "butter", Body: CodeLab, art: <g {...S} stroke="var(--art)" strokeWidth="6"><path d="M40 20L18 40L40 60M80 20L102 40L80 60" /><path d="M68 14L52 66" opacity=".5" /></g> },
  { id: "founder", name: "Founder", say: "Run a startup for 24 months. Don't run out of cash.", tag: "Game", tone: "mint", Body: Founder, art: <g {...S} stroke="var(--art)" strokeWidth="6"><path d="M60 8C74 20 76 36 72 52H48C44 36 46 20 60 8Z" /><path d="M48 44L34 58V66L49 60M72 44L86 58V66L71 60" /><path d="M56 64V72M64 64V72" opacity=".5" /></g> },
  { id: "options", name: "Options lab", say: "Build a trade and watch time eat it.", tag: "Real prices", tone: "blue", Body: OptionsLab, art: <g {...S} strokeWidth="5"><path d="M4 52H116" stroke="var(--art)" strokeWidth="2.5" opacity=".35" /><path d="M6 68H52L112 14" stroke="var(--art)" /><path d="M6 65C44 63 62 46 112 10" stroke="var(--art)" strokeDasharray="1 9" opacity=".7" /><circle cx="69" cy="52" r="7" fill="var(--card)" stroke="var(--art)" strokeWidth="4" /></g> },
  { id: "monte", name: "Monte Carlo", say: "See 5,000 futures for one plan.", tag: "Simulated", tone: "pink", Body: MonteCarlo, art: <g {...S} strokeWidth="3.5" stroke="var(--art)"><path d="M6 60C34 52 40 30 62 34S92 8 114 6" opacity=".45" /><path d="M6 60C30 58 48 44 66 46S96 26 114 28" strokeWidth="6" /><path d="M6 60C28 66 44 52 64 58S96 48 114 50" opacity=".55" /><path d="M6 60C28 62 46 68 66 68S96 72 114 70" opacity=".35" /></g> },
  { id: "backtest", name: "Backtester", say: "Try a trading rule on real history.", tag: "Real prices", tone: "lilac", Body: Backtest, art: <g {...S} stroke="var(--art)"><rect x="80" y="4" width="36" height="70" rx="8" fill="var(--art)" stroke="none" opacity=".16" /><path d="M6 62L24 54L38 58L56 40L72 44L90 26L114 30" strokeWidth="3" opacity=".45" /><path d="M6 62L24 50L38 48L56 28L72 24L90 30L114 12" strokeWidth="6" /></g> },
  { id: "kelly", name: "Bet sizer", say: "You have an edge. Don't go broke.", tag: "Game", tone: "butter", Body: KellyLab, art: <g {...S} stroke="var(--art)"><path d="M8 70C24 8 52 8 66 30S92 68 112 72" strokeWidth="6" /><path d="M44 16V70" strokeWidth="3" strokeDasharray="2 8" opacity=".6" /><circle cx="44" cy="15" r="8" fill="var(--card)" strokeWidth="5" /></g> },
  { id: "maker", name: "Market maker", say: "Quote both sides for 60 seconds.", tag: "Game", tone: "mint", Body: MarketMaker, art: <g {...S} stroke="var(--art)"><path d="M6 34C30 14 46 50 68 30S98 18 114 26" strokeWidth="4" /><path d="M6 54C30 34 46 70 68 50S98 38 114 46" strokeWidth="4" /><circle cx="34" cy="27" r="6" fill="var(--card)" strokeWidth="4" /><circle cx="84" cy="43" r="6" fill="var(--art)" strokeWidth="4" /></g> },
  { id: "portfolio", name: "Portfolio mixer", say: "Find the mix with the least risk.", tag: "Real prices", tone: "navy", Body: Portfolio, art: <g {...S} stroke="var(--art)"><path d="M112 10C50 14 20 30 24 46S50 66 70 70" strokeWidth="6" />{[[60, 40], [76, 34], [70, 52], [92, 44], [88, 26], [100, 58], [52, 54]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4" fill="var(--art)" stroke="none" opacity=".45" />)}</g> },
  { id: "arena", name: "Probability arena", say: "A minute of odds and expected value, like a trading interview.", tag: "Timed", tone: "pink", Body: Arena, art: <g {...S} stroke="var(--art)" strokeWidth="5"><rect x="14" y="16" width="44" height="44" rx="12" fill="var(--card)" transform="rotate(-10 36 38)" /><rect x="62" y="20" width="44" height="44" rx="12" fill="var(--card)" transform="rotate(9 84 42)" />{[[27, 30], [45, 46], [36, 38], [75, 32], [93, 52], [73, 50], [95, 34]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="3.6" fill="var(--art)" stroke="none" />)}</g> },
];

export function Lab() {
  const [open, setOpen] = useState<SimId | null>(null);
  const { paid, best } = useLab(), sim = SIMS.find((s) => s.id === open), done = SIMS.filter((s) => paid[s.id] === dayKey()).length;
  useEffect(() => { window.scrollTo({ top: 0 }); }, [open]);
  const go = (id: SimId | null) => { play("tap"); buzz(8); setOpen(id); };
  const move = isCalm() ? { initial: false as const } : { initial: { opacity: 0, y: 18, scale: 0.985 }, animate: { opacity: 1, y: 0, scale: 1 }, transition: { type: "spring" as const, stiffness: 420, damping: 34 } };
  const high: Partial<Record<SimId, string>> = { maker: best.maker === undefined ? undefined : `Best $${best.maker.toFixed(2)}`, arena: best.arena === undefined ? undefined : `Best ${best.arena}`, kelly: best.kelly === undefined ? undefined : `Best $${best.kelly.toLocaleString("en-US")}` };
  return (
    <AnimatePresence mode="wait" initial={false}>
      {sim ? (
        <motion.div key={sim.id} className="page lab" {...move}>
          <header className="lab-back"><button data-back aria-label="Back to the lab" onClick={() => go(null)}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg></button><div><h1>{sim.name}</h1><p>{sim.say}</p></div></header>
          <sim.Body />
        </motion.div>
      ) : (
        <motion.div key="hub" className="page lab" {...move}>
          <header className="page-head"><div><h1>Lab</h1><p>Train your skills, run companies and break things safely.</p></div><div className="lab-count" aria-label={`${done} of ${SIMS.length} done today`}><b className="num">{done}/{SIMS.length}</b><small>today</small></div></header>
          <SharpCard onGraphs={() => useNav.getState().open({ gym: "graphs" })} onFocus={() => useNav.getState().open({ gym: "focus" })} />
          <div className="lab-hub">{SIMS.map((s) => (
            <motion.button key={s.id} className={`lab-tile ${s.tone}`} whileHover={{ y: -4 }} whileTap={{ scale: 0.97 }} onClick={() => go(s.id)}>
              <svg className="lab-art" viewBox="0 0 120 78" aria-hidden="true">{s.art}</svg>
              <span className="lab-tile-text"><b>{s.name}</b><small>{s.say}</small></span>
              <span className="lab-tags"><i>{s.tag}</i>{high[s.id] && <i>{high[s.id]}</i>}{paid[s.id] === dayKey() && <i className="ok"><Check size={13} /> Done</i>}</span>
            </motion.button>))}</div>
          <FilmShelf />
          <p className="muted center">Finish a simulator to earn XP and cheddar, once a day each. For learning only, not advice.</p>
        </motion.div>)}
    </AnimatePresence>
  );
}
