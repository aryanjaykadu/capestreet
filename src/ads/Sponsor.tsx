import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { motion } from "motion/react";
import { create } from "zustand";
import { isPlus, useGame } from "../store";
import { useNav } from "../nav";
import { play } from "../lib/juice";
import { Btn, Sheet, glide } from "../components/ui";
import { DISPLAY, fillDisplay, hasDisplay } from "./engine";
import { decide, turn, type Choice, type Slot } from "./pick";
import { KINDS, type Campaign, type Place } from "./rules";
import { hideAd, noteView, openAdvertise, site, useAds, useShow, viewer, visitLink } from "./store";
import "./sponsor.css";

const useSlots = create<{ list: Slot[] }>()(() => ({ list: [] }));
let last = 0;
/** Our own card, for days when no company has the space. */
const HOUSE: Campaign = { id: "house", company: "Cape Street", headline: "Your company could be here", lines: ["Reach people who are learning how money works."], button: "See how it works", url: "", colours: { back: "#17122B", text: "#FFD25E" }, places: ["learn"], start: "", end: "", countries: [], weight: 1, perDay: 1, category: "causes" };

export function Picture({ c, className }: { c: Campaign; className: string }) {
  const [bad, setBad] = useState(false);
  return c.picture && !bad ? <img className={className} src={site() + c.picture} alt="" loading="lazy" onError={() => setBad(true)} /> : <i className={`${className} sp-mono`} aria-hidden="true" translate="no">{[...c.company][0]}</i>;
}

/** The card itself. Every place has its own shape, and all of them share one frame: a thin outline, the word "Ad" and the company's name, so an ad never passes for a lesson. */
export function SponsorCard({ c, at, go, onWhy, onHide, box }: { c: Campaign; at: Place; /** A link, or something to do for cards that don't leave the app. */ go: string | (() => void); onWhy: () => void; onHide: () => void; box?: RefObject<HTMLElement | null> }) {
  const id = useId(), look = `sp-go btn btn-filled btn-md ripple focus-ring-outer`, law = [c.warning, c.licence].filter(Boolean).join(" ");
  return (
    <motion.aside ref={box} className={`sp sp-${at}`} aria-labelledby={id} style={{ "--sp": c.colours.back, "--spt": c.colours.text } as CSSProperties} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={glide}>
      <header id={id}><span className="sp-tag">Ad</span><b translate="no">{c.company}</b></header>
      <div className="sp-board"><Picture c={c} className="sp-pic" />
        <div className="sp-say"><p className="sp-head" translate={c.id === "house" ? undefined : "no"}>{c.headline}</p>{c.lines.map((l) => <p key={l} className="sp-line" translate={c.id === "house" ? undefined : "no"}>{l}</p>)}</div>
        {typeof go === "string" ? <a className={look} href={go} target="_blank" rel="sponsored noopener noreferrer" translate="no" onClick={() => play("go")}>{c.button}</a> : <button className={look} onClick={() => { play("open"); go(); }}>{c.button}</button>}
      </div>
      {law && <p className="sp-law" translate="no">{law}</p>}
      <footer><button onClick={() => { play("open"); onWhy(); }}>Why am I seeing this?</button><button onClick={() => { play("close"); onHide(); }}>Hide this ad</button></footer>
    </motion.aside>
  );
}

const HERE: Record<Place, string> = { learn: "You're on the Learn page.", results: "You've just finished a level or a game.", arcade: "You're on the Play page.", trade: "You're on the Trade page.", feed: "You're reading the feed." };
const named = (code: string) => { try { return new Intl.DisplayNames(undefined, { type: "region" }).of(code) ?? code; } catch { return code; } };
export function Why({ c, at, open, onClose, onHide, country }: { c: Campaign; at: Place; open: boolean; onClose: () => void; onHide: () => void; country: string }) {
  const ours = c.id === "house";
  return <Sheet open={open} onClose={onClose} title="Why am I seeing this?"><div className="sp-why">
    <ul>{ours ? <li>No company has booked this space today, so we used it ourselves.</li> : <li><b translate="no">{c.company}</b> paid for this space.</li>}<li>{HERE[at]}</li>
      {c.countries.length > 0 && country && <li>Your device's clock is set to a time zone in <b translate="no">{named(country)}</b>.</li>}{KINDS[c.category].money && <li>You told us you're 18 or over. Ads for financial products only go to adults.</li>}</ul>
    {!ours && <p>That's all we used. The company isn't told anything about you. We count how often an ad is shown, not who saw it. If you visit, their site can see that you came from Cape Street.</p>}
    <p>Anyone with a cape never sees ads.</p>
    <Btn full tone="white" onClick={() => { onClose(); onHide(); }}>Hide this ad</Btn><Btn full tone="ghost" onClick={onClose}>Close</Btn>
  </div></Sheet>;
}

/** Counts a view once half the card has been on screen for a full second without a break, which is the usual rule for display ads. */
function useView(box: RefObject<HTMLElement | null>, on: boolean, count: () => void) {
  const done = useRef(false);
  useEffect(() => {
    const el = box.current; if (!on || done.current || !el || typeof IntersectionObserver === "undefined") return;
    let timer = 0, ms = 0; const stop = () => { clearInterval(timer); timer = 0; ms = 0; };
    const see = new IntersectionObserver((l) => { if (l.at(-1)!.intersectionRatio < 0.5) return stop(); timer ||= window.setInterval(() => { ms = document.hidden ? 0 : ms + 250; if (ms >= 1000) { stop(); see.disconnect(); done.current = true; count(); } }, 250); }, { threshold: [0, 0.5, 0.75] });
    see.observe(el); return () => { stop(); see.disconnect(); };
  }, [on]);
}

/** One small ad from Google, for when no company has the space. The label is one of the two Google allows. */
function Google({ on }: { on: boolean }) {
  const box = useRef<HTMLElement>(null), asked = useRef(false), [bad, setBad] = useState(false), grown = useRef(viewer().grown).current;
  useEffect(() => { if (asked.current) return; asked.current = true; void fillDisplay().then((ok) => { if (!ok) setBad(true); }); }, []);
  useView(box, on && !bad, () => noteView("google", "feed"));
  return bad ? null : <aside ref={box} className="sp sp-net"><header><b>Advertisements</b></header><ins className="adsbygoogle" data-ad-client={DISPLAY.client} data-ad-slot={DISPLAY.slot} data-tag-for-age-treatment={grown ? "0" : "2"} /></aside>;
}

/** A space for one ad. It draws nothing at all when there's no ad to show, for under-13s and for members. */
export function SponsorSlot({ place }: { place: Place }) {
  const [key] = useState(() => ++last), born = useRef(Date.now()), tried = useRef(false), box = useRef<HTMLElement>(null);
  const off = useGame((g) => g.kid || isPlus(g)), file = useAds((s) => s.file), mine = useSlots((s) => turn(s.list) === key);
  // Lessons, games and pop-ups open on top of the page. An ad never starts under one or inside one, and isn't counted while it's covered.
  const under = useNav((n) => n.hearts || n.paywall || n.settings || n.quests || (place !== "results" && (!!n.run || !!n.play || n.teach || n.bell || n.calls || !!n.place || !!n.ask))), spot = useShow((s) => !!s.on || s.page), clear = mine && !under && !spot;
  const [what, set] = useState<Choice | null>(null), [why, setWhy] = useState(false), v = viewer();
  useLayoutEffect(() => { useSlots.setState((s) => ({ list: [...s.list, { key, at: place }] })); return () => useSlots.setState((s) => ({ list: s.list.filter((x) => x.key !== key) })); }, []);
  // A list that arrives late may only fill the space while the page is still settling, so nothing jumps under a finger.
  useEffect(() => { if (!clear || off || what || (tried.current && Date.now() - born.current > 2500)) return; tried.current = true; const now = viewer(); set(decide(file, place, now, String(Math.random()), hasDisplay(now.country))); }, [clear, off, file]);
  const c = what?.kind === "sponsor" ? what.c : what?.kind === "house" ? HOUSE : null;
  useView(box, clear && !off && !!c, () => { if (c) noteView(c.id, place); });
  if (off || !what) return null;
  if (!c) return <div className="sp-wrap" style={mine ? undefined : { visibility: "hidden" }}><Google on={clear} /></div>;
  const hide = () => { hideAd(c.id); born.current = 0; set(null); useNav.getState().open({ toast: "Hidden. That one won't come back." }); };
  return <div className="sp-wrap" style={mine ? undefined : { visibility: "hidden" }}><SponsorCard c={c} at={place} box={box} go={c === HOUSE ? openAdvertise : visitLink(c.id, place)} onWhy={() => setWhy(true)} onHide={hide} /><Why c={c} at={place} open={why} onClose={() => setWhy(false)} onHide={hide} country={v.country} /></div>;
}
