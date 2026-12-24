import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { IDEAS, TRACKS, SKILL_NAMES, trackOf } from "../tracks";
import { GAMES } from "../games";
import { CASES } from "../games/cases/data";
import { openCase } from "../games/cases/CaseFile";
import { TABS, useNav, type Tab } from "../nav";
import { useGame } from "../store";
import { hueVars } from "../components/ui";
import { growth } from "../components/Fly";
import { Back, Book, Case, Close, Gear, Joystick, Next, People } from "../components/Icons";
import { play } from "../lib/juice";
import { startLevel } from "./start";
import { Glyph } from "./Glyph";

interface Hit { id: string; label: string; line: string; icon: ReactNode; hue?: string; go: () => void; words: string; }
const PLACES: Partial<Record<Tab, [string, string]>> = { trade: ["Trade", "Markets, portfolio and paper trading stocks"], mind: ["Mind", "Memory, reviews and gut check"], act: ["Role play", "Pitch, interview and bluff scenes"], lab: ["Quant lab", "Options, Monte Carlo and backtests"], squad: ["Squad", "Friends, chat and duels"], hero: ["Your hero", "Photo, suit, cape and hair"], shop: ["Shop", "Hats, supplies and cheddar"], me: ["Profile", "Stats, badges and account"] };

/** Google's search view: one box that finds lessons, words, games, cases and pages. */
export function Finder({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState(""), [motionIn] = useState(growth), done = useGame((g) => g.done), box = useRef<HTMLInputElement>(null), nav = useNav.getState();
  useEffect(() => { box.current?.focus(); document.body.classList.add("locked"); const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; addEventListener("keydown", k); return () => { document.body.classList.remove("locked"); removeEventListener("keydown", k); }; }, []);
  const level = (skill: string) => { for (let i = 1; i <= 20; i++) if (!(`${skill}:${i}` in done)) return i; return 1; };
  const all = useMemo((): Hit[] => [
    ...TRACKS.flatMap((t) => t.skills.map((s) => ({ id: s.id, label: s.name, line: `${t.name}. ${s.line}`, icon: <Glyph id={t.id} size={24} />, hue: t.hue, words: `${s.name} ${t.name}`, go: () => startLevel(`${s.id}:${level(s.id)}`) }))),
    ...GAMES.map((g) => ({ id: g.id, label: g.name, line: `Game. ${g.learn}`, icon: <Joystick size={22} />, hue: g.hue, words: `${g.name} ${g.learn} game`, go: () => { nav.go("arcade"); nav.open({ play: g.id }); } })),
    ...CASES.map((c) => ({ id: c.id, label: c.title, line: `Case file, ${c.year}. ${c.place}`, icon: <Case size={22} />, hue: c.hue, words: `${c.title} ${c.place} ${c.year} case`, go: () => { nav.go("arcade"); openCase(c.id); } })),
    ...(Object.entries(PLACES) as [Tab, [string, string]][]).filter(([t]) => TABS.includes(t)).map(([t, [a, b]]) => ({ id: `tab-${t}`, label: a, line: b, icon: <Next size={22} />, words: `${a} ${b}`, go: () => nav.go(t) })),
    { id: "crash", label: "Crash Night", line: "A market that only moves when people buy and sell", icon: <People size={22} />, words: "crash night bubble market multiplayer shadow sunday class live", go: () => { nav.go("arcade"); nav.open({ play: "crash" }); } },
    { id: "settings", label: "Settings", line: "Language, sound, haptics, colours and backup", icon: <Gear size={22} />, words: "settings language sound haptics colours dark mode backup icon", go: () => nav.open({ settings: true }) },
    ...IDEAS.map((i) => ({ id: `idea-${i.id}`, label: i.term, line: `${i.meaning}. In ${SKILL_NAMES[i.skillId]}.`, icon: <Book size={22} />, hue: trackOf(i.skillId)?.hue, words: `${i.term} ${i.meaning}`, go: () => startLevel(`${i.skillId}:${level(i.skillId)}`) })),
  ], []);
  const hits = useMemo(() => {
    const want = q.toLowerCase().trim(); if (want.length < 2) return [];
    const parts = want.split(/\s+/);
    return all.map((h) => { const l = h.label.toLowerCase(), w = h.words.toLowerCase(); return { h, s: l === want ? 9 : l.startsWith(want) ? 6 : l.includes(want) ? 4 : parts.every((p) => w.includes(p)) ? 2 : 0 }; }).filter((x) => x.s).sort((a, b) => b.s - a.s).slice(0, 24).map((x) => x.h);
  }, [q]);
  const pick = (h: Hit) => { play("whoosh"); onClose(); setTimeout(h.go, 60); };
  const row = (h: Hit) => <button key={h.id} className="m-item ripple" style={h.hue ? hueVars(h.hue as never) : undefined} onClick={() => pick(h)}><span className="m-lead" style={h.hue ? { background: "var(--b)", color: "var(--bt)" } : undefined}>{h.icon}</span><span className="m-item-text"><b>{h.label}</b><small>{h.line}</small></span></button>;
  return createPortal(
    <motion.div className="finder" role="dialog" aria-modal="true" aria-label="Search" {...motionIn}>
      <form className="finder-box" onSubmit={(e) => { e.preventDefault(); if (hits[0]) pick(hits[0]); }}><button type="button" data-back aria-label="Close search" onClick={onClose}><Back size={24} /></button><input ref={box} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Lessons, words, games, pages" aria-label="Search Cape Street" enterKeyHint="search" />{q && <button type="button" aria-label="Clear" onClick={() => { setQ(""); box.current?.focus(); }}><Close size={18} /></button>}</form>
      <div className="finder-list">
        {q.trim().length < 2 ? <><h2>Try one of these</h2><div className="chips">{["Inflation", "P/E", "Candles", "SIP", "Kelly", "Scam", "Bankruptcy", "Dark mode"].map((t) => <button key={t} onClick={() => { play("tick"); setQ(t); }}>{t}</button>)}</div></>
          : hits.length ? <div className="list m-list" role="group" aria-label="Results">{hits.map(row)}</div>
          : <p className="muted finder-none">Nothing called “{q}”. Try a shorter word, or ask in Role play under Find my lesson.</p>}
      </div>
    </motion.div>, document.body);
}
