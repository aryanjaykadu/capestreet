import { Suspense, lazy, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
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
import { Safe } from "../components/Safe";
import { Shape } from "../m3/shapes";
import { confetti, play } from "../lib/juice";
import { AD_SECONDS, PAYS, adsLeft, networkAd, payFor, useful, type Reward } from "./engine";
import { pick } from "./pick";
import { Picture } from "./Sponsor";
import { loadSponsors, noteView, openAdvertise, sendViews, useAds, useShow, viewer, visitLink } from "./store";
import type { Campaign } from "./rules";
import type { Hue } from "../data/course";
import "./ads.css";

// Ad blockers stop files with "advertise" in their name, and this page isn't an ad.
const Booking = lazy(() => import("./Booking").then((m) => ({ default: m.Advertise })));
/** Plays an ad, then pays. `then` runs only if it was watched to the end. A company that booked the spot comes first, then Google, then ours. */
export async function watchAd(what: Reward, then?: () => void) {
  if (!adsLeft(useGame.getState()) || !useful(what)) return;
  const c = pick(useAds.getState().file, "reward", viewer(), String(Math.random())); if (c) { useShow.setState({ on: what, then, c }); return; }
  const r = await networkAd();
  if (r === "skipped") { useNav.getState().open({ toast: "You left early, so there's no reward this time." }); return; }
  if (r === "watched") { payFor(what); cheer(what); then?.(); return; }
  useShow.setState({ on: what, then, c: null });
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
  { id: "street", hue: "ember", head: "Sixteen buildings. Every window is a level.", lines: ["Rupees, crypto, startups, charts and more.", "Clear a level and a light comes on.", "Which one will you light first?"], go: "Walk the Street", tab: "learn", art: (n) => <div className="ad-blocks">{(["india", "startups", "crypto"] as const).map((b, i) => <motion.div key={b} style={hueVars((["ember", "teal", "violet"] as const)[i])} initial={{ y: 260 }} animate={{ y: n >= i ? 0 : 260 }} transition={glide}><Painted id={b} hue={(["ember", "teal", "violet"] as const)[i]} lit={n * 8 + 4} size={118} /></motion.div>)}</div> },
];

/** The full-screen look of a spot, shared by the real one and the preview for companies. `left` is in seconds. */
export function SpotView({ tag, art, head, line, law, scene, left, onClose, children }: { tag: ReactNode; art: ReactNode; head: ReactNode; line: ReactNode; law?: string; style?: CSSProperties; scene: number; left: number; onClose?: () => void; children?: ReactNode }) {
  return <>
    <header><span className="ad-tag">{tag}</span>{!left && onClose ? <IconBtn label="Close" onClick={onClose}><Close size={20} /></IconBtn> : <span className="ad-ring" style={{ "--p": 1 - left / AD_SECONDS } as never} role="timer" aria-label={`${Math.ceil(left)} seconds left`}><b className="num">{Math.ceil(left)}</b></span>}</header>
    <div className="ad-art">{art}</div>
    <div className="ad-words">{head}<motion.div key={scene} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={glide}>{line}</motion.div>{law && <p className="ad-law" translate="no">{law}</p>}</div>
    <footer>{children}</footer>
  </>;
}
const FORMS = ["cookie9", "clover4", "sunny"] as const;
/** What a company's spot is made of: its picture or its first letter, its headline, and its lines one after another. */
export const sponsorSpot = (c: Campaign, scene: number) => ({
  tag: <>Ad from <b translate="no">{c.company}</b></>, law: [c.warning, c.licence].filter(Boolean).join(" "), style: { "--b": c.colours.back, "--bt": c.colours.text } as CSSProperties,
  head: <h1 translate="no">{c.headline}</h1>, line: <p translate="no">{c.lines[Math.min(scene, c.lines.length - 1)]}</p>,
  art: <motion.div animate={{ scale: [1, 1.08, 1][scene], rotate: [0, -3, 0][scene] }} transition={glide}>{c.picture ? <Picture c={c} className="ad-pic" /> : <Shape is={FORMS[scene]} size={210} className="ad-mono"><span translate="no" aria-hidden="true">{[...c.company][0]}</span></Shape>}</motion.div>,
});

function Spot({ what, then, c }: { what: Reward; then?: () => void; c: Campaign | null }) {
  const [grow] = useState(growth), promo = useMemo(() => PROMOS[Math.floor(Math.random() * PROMOS.length)], []), [t, setT] = useState(0), done = t >= AD_SECONDS, scene = Math.min(2, Math.floor(t / (AD_SECONDS / 3))), look = useHero((h) => h.look), close = () => useShow.setState({ on: null, then: undefined, c: null });
  // The clock only runs while someone is actually looking.
  useEffect(() => { const id = setInterval(() => { if (!document.hidden) setT((x) => Math.min(AD_SECONDS, x + 0.25)); }, 250); return () => clearInterval(id); }, []);
  useEffect(() => { play(scene ? "whoosh" : "open"); }, [scene]); useEffect(() => { if (done) { play("star"); if (c) noteView(c.id, "reward"); } }, [done]);
  const claim = (go: boolean) => { if (payFor(what)) cheer(what); close(); then?.(); if (go) { const nav = useNav.getState(); if (nav.run) nav.end(); nav.go(promo.tab); setTimeout(() => promo.then?.(), 350); } };
  const show = c ? sponsorSpot(c, scene) : { tag: "Ad by Cape Street", style: hueVars(promo.hue), head: <h1>{promo.head}</h1>, line: <p>{promo.lines[scene]}</p>, art: <>{promo.art(scene)}{promo.id === "trade" && <div className="ad-hero"><Hero look={look} size={130} mood="happy" /></div>}</> };
  return (
    <motion.div className="ad" role="dialog" aria-modal="true" aria-label="Advertisement" style={show.style} {...grow}>
      <SpotView {...show} scene={scene} left={AD_SECONDS - t} onClose={() => claim(false)}>{!done ? <button className="ad-skip" onClick={close}>Leave without the reward</button> : <><Btn full big onClick={() => claim(false)}>{PAYS[what].line}. Take it</Btn>
        {c ? <a className="btn btn-text btn-md btn-full ripple focus-ring-outer ad-visit" href={visitLink(c.id, "reward")} target="_blank" rel="sponsored noopener noreferrer" translate="no" onClick={() => claim(false)}>{c.button}</a> : <Btn full tone="ghost" onClick={() => claim(true)}>{promo.go}</Btn>}</>}</SpotView>
    </motion.div>
  );
}
/** Sits at the top of the app. It plays reward spots, opens the page for companies (also from a link ending in #advertise), and keeps the campaigns and the counts up to date. */
export function AdLayer() {
  const a = useShow(), ready = useGame((g) => g.onboarded && !g.kid);
  useEffect(() => { if (ready) { void loadSponsors(); sendViews(); } }, [ready]);
  useEffect(() => {
    const link = () => { if (location.hash === "#advertise") openAdvertise(); }, away = () => { if (document.hidden) sendViews(); else void loadSponsors(); }, bye = () => sendViews();
    link(); addEventListener("hashchange", link); document.addEventListener("visibilitychange", away); addEventListener("pagehide", bye);
    return () => { removeEventListener("hashchange", link); document.removeEventListener("visibilitychange", away); removeEventListener("pagehide", bye); };
  }, []);
  const shut = () => { if (location.hash === "#advertise") history.replaceState(null, "", `#${useNav.getState().tab}`); useShow.setState({ page: false }); };
  return createPortal(<>{a.on && <Spot what={a.on} then={a.then} c={a.c} />}<Safe of={String(a.page)} onFail={(toast) => { shut(); useNav.getState().open({ toast }); }}><Suspense fallback={null}><AnimatePresence>{a.page && <Booking key="page" onClose={shut} />}</AnimatePresence></Suspense></Safe></>, document.body);
}
