import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { dayKey } from "../store";
import { useNav } from "../nav";
import { TRACKS } from "../tracks";
import { Btn, Chips, glide } from "../components/ui";
import { play } from "../lib/juice";
import { GAMES, gameById } from "./index";
import { GameArt, artVars } from "./art";
import type { GameId } from "./ids";
import { dailyGame, stars, usePlay } from "./store";
import { Stage, Star, Stars } from "./Stage";
import { Carousel } from "../m3/kit";
import { CASES, caseById } from "./cases/data";
import { CaseFile, openCase } from "./cases/CaseFile";
import { Clash, ClashCard } from "../clash/Clash";
import "./games.css";

export function Arcade() {
  const nav = useNav(), s = usePlay(), [track, setTrack] = useState("all"), [seed, setSeed] = useState<string>(), day = dailyGame(), done = s.daily[dayKey()], open = gameById(nav.play);
  const list = GAMES.filter((g) => track === "all" || g.track === track), total = Object.values(s.best).reduce((n, v) => n + stars(v), 0);
  const file = nav.play.startsWith("case:") ? caseById(nav.play.slice(5)) : undefined;
  useEffect(() => { if (nav.play !== "cases") return; const t = setTimeout(() => { document.getElementById("cases")?.scrollIntoView({ behavior: "smooth" }); nav.open({ play: "" }); }, 350); return () => clearTimeout(t); }, [nav.play]);
  useEffect(() => { if (nav.play === "daily") { setSeed(day.seed); nav.open({ play: day.game.id }); } }, [nav.play]);
  const go = (id: GameId, sd?: string) => { play("whoosh"); setSeed(sd); nav.open({ play: id }); };
  return (
    <div className="page arcade">
      <header className="page-head"><div><h1>Play</h1><p>Every game teaches one real idea with your hands.</p></div><div className="star-sum"><Star size={24} /><b className="num">{total}</b><small>of {GAMES.length * 3}</small></div></header>
      <ClashCard onOpen={() => { play("whoosh"); nav.open({ play: "clash" }); }} />
      <section className="daily" style={artVars(day.game.hue)}>
        <div><small>{done === undefined ? "Today's challenge. Double pay." : "Today's challenge"}</small><h2>{day.game.name}</h2><p>{done === undefined ? day.game.line : `You scored ${Math.round(done * 100)}. A new one lands at midnight.`}</p><Btn onClick={() => go(day.game.id, day.seed)}>{done === undefined ? "Take it on" : "Play it again"}</Btn></div>
        <motion.div initial={{ scale: 0.8, rotate: 6 }} animate={{ scale: 1, rotate: 0 }} transition={glide}><GameArt id={day.game.id} /></motion.div>
      </section>
      <section className="page cases" id="cases" style={{ padding: 0 }}><div><h2>Case files</h2><p className="muted">Real collapses. Read the evidence, then make the call.</p></div>
        <Carousel label="Case files">{CASES.map((c) => <button key={c.id} style={artVars(c.hue)} onClick={() => { play("whoosh"); openCase(c.id); }}><strong className="num">{c.year}</strong><span><b>{c.title}</b><small>{c.place}</small>{s.cases[c.id] !== undefined && <Stars n={stars(s.cases[c.id])} size={16} />}</span></button>)}</Carousel></section>
      <h2>Mini games</h2>
      <Chips roll value={track} onChange={setTrack} label="Track" options={[{ id: "all", label: "All games" }, ...TRACKS.map((t) => ({ id: t.id, label: t.name }))]} />
      <motion.div layout className="games">
        <AnimatePresence mode="popLayout">{list.map((g, i) => (
          <motion.button layout key={g.id} className="game-tile" style={artVars(g.hue)} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ ...glide, delay: Math.min(i, 8) * 0.02 }} onClick={() => go(g.id)}>
            <GameArt id={g.id} /><span><h3>{g.name}</h3><p>{g.learn}</p>{s.best[g.id] !== undefined && <Stars n={stars(s.best[g.id])} size={16} />}</span>
          </motion.button>))}</AnimatePresence>
      </motion.div>
      {createPortal(<AnimatePresence>{nav.play === "clash" && <Clash key="clash" onClose={() => nav.open({ play: "" })} />}{open && <Stage key={open.id} id={open.id} seed={seed} onClose={() => { setSeed(undefined); nav.open({ play: "" }); }} />}{file && <CaseFile key={file.id} c={file} onClose={() => nav.open({ play: "" })} />}</AnimatePresence>, document.body)}
    </div>
  );
}
