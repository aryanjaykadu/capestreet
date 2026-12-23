import { useEffect, useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { create } from "zustand";
import { useGame } from "../store";
import { useNav, type Tab } from "../nav";
import { useHero } from "../hero/store";
import { Hero } from "../hero/Hero";
import { Cast } from "../components/Cast";
import { Pip } from "../components/Pip";
import { Btn, IconBtn, glide, hueVars, pop } from "../components/ui";
import { growth } from "../components/Fly";
import { Close, Play as PlayIcon } from "../components/Icons";
import { Painted } from "../anime/Painted";
import { confetti, play } from "../lib/juice";
import { AD_SECONDS, PAYS, adsLeft, networkAd, payFor, useful, type Reward } from "./engine";
import type { Hue } from "../data/course";
import "./ads.css";

const useAd = create<{ on: Reward | null; then?: () => void }>()(() => ({ on: null }));
/** Plays an ad, then pays. `then` runs only if it was watched to the end. */
export async function watchAd(what: Reward, then?: () => void) {
  if (!adsLeft(useGame.getState()) || !useful(what)) return;
  const r = await networkAd();
  if (r === "skipped") { useNav.getState().open({ toast: "You left early, so there's no reward this time." }); return; }
  if (r === "watched") { payFor(what); cheer(what); then?.(); return; }
  useAd.setState({ on: what, then });
}
const cheer = (what: Reward) => { play("win"); confetti(0.7); useNav.getState().open({ toast: `${PAYS[what].line}. Thanks for watching.` }); };

/** The button that offers it. Hidden when there's nothing left to watch today. */
export function WatchBtn({ what, then, full }: { what: Reward; then?: () => void; full?: boolean }) {
  const left = useGame(adsLeft); if (!left || !useful(what)) return null;
  return <Btn full={full} tone="blue" onClick={() => void watchAd(what, then)}><PlayIcon size={20} /> <span>{what === "hearts" ? "Watch an ad, fill hearts" : what === "orders" ? "Watch an ad, get 5 orders" : what === "boost" ? "Watch an ad, double XP" : "Watch an ad, get 25"}</span></Btn>;
}

interface Promo { id: string; hue: Hue; head: string; lines: [string, string, string]; go: string; tab: Tab; then?: () => void; art: (n: number) => ReactNode; }
/** Our own spots. Each one shows a real part of the app, so nothing here is a trick. */
const PROMOS: Promo[] = [
  { id: "cases", hue: "navy", head: "The books were perfect. The company was fake.", lines: ["Satyam, 2009. ₹5,000 crore that never existed.", "You get the evidence. You make the call.", "Would you have caught it?"], go: "Open the case", tab: "arcade", then: () => useNav.getState().open({ play: "cases" }), art: (n) => <motion.div className="ad-stack">{[0, 1, 2].map((i) => <motion.i key={i} initial={{ y: 200, rotate: 0 }} animate={{ y: n >= i ? 0 : 200, rotate: (i - 1) * 11 }} transition={glide}><b>{["Cash", "Sales", "Audit"][i]}</b><u /><u /><u />{n === 2 && i === 1 && <motion.em initial={{ scale: 3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={pop}>Fake</motion.em>}</motion.i>)}</motion.div> },
  { id: "trade", hue: "mint", head: "₹10 lakh. Zero risk.", lines: ["Real prices from NSE, New York and London.", "Real taxes and fees too, so nothing surprises you later.", "Practice money. Real lessons."], go: "Open my account", tab: "trade", art: (n) => <svg viewBox="0 0 300 200" className="ad-chart">{[60, 90, 74, 120, 104, 150].map((h, i) => <motion.rect key={i} x={20 + i * 46} width="30" rx="8" initial={{ height: 0, y: 190 }} animate={{ height: i / 2 <= n + 0.5 ? h : 6, y: 190 - (i / 2 <= n + 0.5 ? h : 6) }} transition={glide} fill={i % 3 === 2 ? "#FF6B6B" : "#fff"} />)}</svg> },
  { id: "teach", hue: "pink", head: "Teach a mouse. Find out what you know.", lines: ["Pip believes anything you tell him.", "Then he sits an exam, using your words.", "If he fails, guess whose fault it is."], go: "Teach Pip", tab: "mind", then: () => useNav.getState().open({ teach: true }), art: (n) => <Pip size={230} mood={(["idle", "think", "happy"] as const)[n]} gaze={false} /> },
  { id: "act", hue: "violet", head: "Can you bluff a bear?", lines: ["Pitch a stock to Grizz. He has read everything.", "A coach marks every line you made up.", "Leave knowing what to learn next."], go: "Enter the Role play", tab: "act", art: (n) => <div className="ad-cast"><motion.div animate={{ x: n ? 0 : -160 }} transition={glide}><Cast who="grizz" size={150} mad={n === 2} /></motion.div><motion.div animate={{ x: n > 1 ? 0 : 160 }} transition={glide}><Cast who="vix" size={130} /></motion.div></div> },
  { id: "street", hue: "ember", head: "Twelve buildings. Every window is a level.", lines: ["Rupees, crypto, startups, charts and more.", "Clear a level and a light comes on.", "Which one will you light first?"], go: "Walk the Street", tab: "learn", art: (n) => <div className="ad-blocks">{(["india", "startups", "crypto"] as const).map((b, i) => <motion.div key={b} style={hueVars((["ember", "teal", "violet"] as const)[i])} initial={{ y: 260 }} animate={{ y: n >= i ? 0 : 260 }} transition={glide}><Painted id={b} hue={(["ember", "teal", "violet"] as const)[i]} lit={n * 8 + 4} size={118} /></motion.div>)}</div> },
];

function Spot({ what, then }: { what: Reward; then?: () => void }) {
  const [grow] = useState(growth), promo = useMemo(() => PROMOS[Math.floor(Math.random() * PROMOS.length)], []), [t, setT] = useState(0), done = t >= AD_SECONDS, scene = Math.min(2, Math.floor(t / (AD_SECONDS / 3))), look = useHero((h) => h.look), close = () => useAd.setState({ on: null, then: undefined });
  // The clock only runs while someone is actually looking.
  useEffect(() => { const id = setInterval(() => { if (!document.hidden) setT((x) => Math.min(AD_SECONDS, x + 0.25)); }, 250); return () => clearInterval(id); }, []);
  useEffect(() => { play(scene ? "whoosh" : "open"); }, [scene]); useEffect(() => { if (done) play("bell"); }, [done]);
  const claim = (go: boolean) => { if (payFor(what)) cheer(what); close(); then?.(); if (go) { const nav = useNav.getState(); if (nav.run) nav.end(); nav.go(promo.tab); setTimeout(() => promo.then?.(), 350); } };
  return (
    <motion.div className="ad" role="dialog" aria-modal="true" aria-label="Advertisement" style={hueVars(promo.hue)} {...grow}>
      <header><span className="ad-tag">Ad by Cape Street</span>{done ? <IconBtn label="Close" onClick={() => claim(false)}><Close size={20} /></IconBtn> : <span className="ad-ring" style={{ "--p": t / AD_SECONDS } as never} role="timer" aria-label={`${Math.ceil(AD_SECONDS - t)} seconds left`}><b className="num">{Math.ceil(AD_SECONDS - t)}</b></span>}</header>
      <div className="ad-art">{promo.art(scene)}{promo.id === "trade" && <div className="ad-hero"><Hero look={look} size={130} mood="happy" /></div>}</div>
      <div className="ad-words"><h1>{promo.head}</h1><motion.p key={scene} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={glide}>{promo.lines[scene]}</motion.p></div>
      <footer>{done ? <><Btn full big onClick={() => claim(false)}>{PAYS[what].line}. Take it</Btn><Btn full tone="ghost" onClick={() => claim(true)}>{promo.go}</Btn></> : <button className="ad-skip" onClick={close}>Leave without the reward</button>}</footer>
    </motion.div>
  );
}
export function AdLayer() { const a = useAd(); return a.on ? createPortal(<Spot what={a.on} then={a.then} />, document.body) : null; }
