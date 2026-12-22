import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { CUSTOM, SCENES, SCENE_TURNS, type Scene } from "../data/scenes";
import type { Hue } from "../data/course";
import { useGame } from "../store";
import { useNav } from "../nav";
import { buzz, confetti, isCalm, play } from "../lib/juice";
import { burst } from "../components/Fx";
import { CAST, Cast } from "../components/Cast";
import { Bolt, Cheddar, Check, Close, Dumbbell, Send, Target } from "../components/Icons";
import { Btn, IconBtn, Segments, Sheet, hueVars, pop } from "../components/ui";
import { Hero, type Mood as Face } from "../hero/Hero";
import { useHero } from "../hero/store";
import { useBrain } from "../ai";
import { BrainCard } from "../ai/BrainCard";
import { CHAT_MODEL } from "../ai/models";
import { byWords, findLessons, type Found } from "../ai/search";
import { parseLevelId, trackOf } from "../tracks";
import { coachTurn, coachVerdict, swing, type CoachTurn, type CoachVerdict, type Mood, type Near } from "../larp/coach";
import { customTurn, customVerdict, improvise, nearness, warmUp } from "../larp/improv";
import { canHear, canSpeak, hush, listen, setVoices, speak, useVoices } from "../larp/voice";
import "../larp/larp.css";

type Line = { who: "user" | "npc"; text: string; near?: Near; note?: CoachTurn["note"]; bluff?: number };
type Live = { scene: Scene; custom: string };

function ModeLine() {
  const chat = useBrain((b) => b.chat);
  return <p className="lr-mode"><i />Coach: on this device{chat === "ready" && <span>. Characters improvise with {CHAT_MODEL.name} on this device</span>}</p>;
}

export function Larp() {
  const nav = useNav();
  const [view, setView] = useState<"rooms" | "find">(nav.forgeTopic ? "find" : "rooms");
  const [live, setLive] = useState<Live | null>(null);
  return (
    <div className="page">
      <header className="page-head"><div><h1>LARP Room</h1><p>Every hero has a day job. Talk your way through one, and find out where you're bluffing.</p></div></header>
      <ModeLine />
      <Segments id="larp" value={view} onChange={setView} options={[{ id: "rooms", label: "Scenes" }, { id: "find", label: "Find my lesson" }]} />
      {view === "rooms" ? <Rooms onPlay={setLive} /> : <Find />}
      {createPortal(<AnimatePresence>{live && <Stage key={live.scene.id} {...live} onClose={() => setLive(null)} />}</AnimatePresence>, document.body)}
    </div>
  );
}

function Rooms({ onPlay }: { onPlay: (l: Live) => void }) {
  const larps = useGame((g) => g.larps), chat = useBrain((b) => b.chat);
  const [custom, setCustom] = useState("");
  const begin = (scene: Scene, text = "") => { play("bell"); buzz(14); onPlay({ scene, custom: text }); };
  return (
    <div className="lr-rooms">
      {SCENES.map((s, i) => {
        const best = larps.filter((l) => l.scene === s.id).reduce((n, l) => Math.min(n, l.bluff), 101);
        return (
          <motion.button key={s.id} className="lr-room" style={hueVars(s.hue as Hue)} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ ...pop, delay: i * 0.05 }} whileTap={{ scale: 0.97 }} onClick={() => begin(s)}>
            <span className="lr-poster"><Cast who={s.who} size={112} /></span>
            <span className="lr-bill"><small>{s.you}</small><b>{s.title}</b><em>{s.pitch}</em></span>
            {best < 101 && <i className="lr-best">Best {best}%</i>}
          </motion.button>
        );
      })}
      <div className="lr-room lr-own" style={hueVars(CUSTOM.hue as Hue)}>
        <span className="lr-poster"><Cast who={CUSTOM.who} size={96} /></span>
        <div className="lr-bill"><b>Write your own scene</b>
          {chat === "ready" ? (
            <form className="write" onSubmit={(e) => { e.preventDefault(); if (custom.trim().length >= 8) begin(CUSTOM, custom.trim()); }}>
              <textarea value={custom} onChange={(e) => setCustom(e.target.value)} maxLength={300} rows={3} aria-label="Describe the scene" placeholder="I'm asking my boss for equity instead of a raise, and she wants to know why." />
              <Btn full type="submit" disabled={custom.trim().length < 8}>Raise the curtain</Btn>
            </form>
          ) : <><em>Any money situation, played by a language model that runs in your browser. It needs a one-time download first.</em><BrainCard /></>}
        </div>
      </div>
    </div>
  );
}

const TAG = { solid: "Solid", shaky: "Shaky", wrong: "Wrong", dodge: "Dodged it" };
const FACE: Record<string, Face> = { solid: "happy", shaky: "think", wrong: "shock", dodge: "smug" };
const REACT: Record<Mood, Record<string, number[]>> = {
  calm: { rotate: [0, -2, 0] }, skeptical: { rotate: [0, -7, -7, 0], y: [0, 3, 3, 0] }, angry: { x: [0, -9, 9, -6, 6, 0], scale: [1, 1.07, 1] },
  impressed: { y: [0, -20, 0, -8, 0] }, amused: { rotate: [0, 6, -6, 4, 0], y: [0, -8, 0] },
};
const meterWord = (n: number) => (n < 25 ? "You know this" : n < 50 ? "Mostly real" : n < 75 ? "Winging it" : "Pure LARP");
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));

function Gauge({ n, live }: { n: number; live: boolean }) {
  return (
    <div className="lr-gauge" role="meter" aria-label="Bluff meter" aria-valuenow={n} aria-valuemin={0} aria-valuemax={100}>
      <svg viewBox="0 0 120 66" aria-hidden><defs><linearGradient id="lrArc"><stop stopColor="#6DBB9D" /><stop offset=".45" stopColor="#F0D28C" /><stop offset=".74" stopColor="#DE7FA2" /><stop offset="1" stopColor="#B5527F" /></linearGradient></defs>
        <path d="M12 60a48 48 0 0 1 96 0" fill="none" stroke="rgba(255,255,255,.24)" strokeWidth="18" strokeLinecap="round" /><path d="M12 60a48 48 0 0 1 96 0" fill="none" stroke="url(#lrArc)" strokeWidth="12" strokeLinecap="round" /></svg>
      <motion.i animate={{ rotate: (n - 50) * 1.7 }} transition={{ type: "spring", stiffness: 90, damping: 6 }} />
      <b className="num">{live ? `${n}%` : "?"}</b><small>{live ? meterWord(n) : "Bluff meter"}</small>
    </div>
  );
}

const Speaker = ({ on }: { on: boolean }) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 9.500h3.500L12 5.500v13L7.500 14.500H4Z" fill="currentColor" />{on ? <path d="M15.500 9.500q2 2.500 0 5M18 7q4 5 0 10" /> : <path d="m16 9.500 5 5M21 9.500l-5 5" />}</svg>;
const Mic = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" /><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3" /></svg>;

function Stage({ scene, custom, onClose }: Live & { onClose: () => void }) {
  const g = useGame(), nav = useNav(), look = useHero((h) => h.look), hero = useHero((h) => h.name), voices = useVoices();
  const [lines, setLines] = useState<Line[]>(scene.open ? [{ who: "npc", text: scene.open }] : []);
  const [bluff, setBluff] = useState(50);
  const [mood, setMood] = useState<Mood>("calm");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [verdict, setVerdict] = useState<CoachVerdict | null>(null);
  const [sure, setSure] = useState(false);
  const [mic, setMic] = useState(false);
  const [curtain, setCurtain] = useState(!isCalm());
  const end = useRef<HTMLDivElement>(null), review = useRef<HTMLDivElement>(null), box = useRef<HTMLTextAreaElement>(null), set = useRef<HTMLDivElement>(null), alive = useRef(true), stopMic = useRef<(() => void) | null>(null);
  const said = lines.filter((l) => l.who === "user").length, judged = lines.filter((l) => l.note).length, last = [...lines].reverse().find((l) => l.note)?.note?.verdict;

  const cue = (r: CoachTurn) => {
    const v = r.note?.verdict, at = set.current?.querySelector(v === "solid" ? ".lr-you" : ".lr-gauge")?.getBoundingClientRect();
    play(v === "solid" ? "right" : v === "shaky" ? "tick" : "wrong"); buzz(v === "solid" ? [12, 40, 12] : v === "shaky" ? 10 : [30, 30, 50]);
    if (at && v !== "shaky") burst(at.x + at.width / 2, at.y + at.height / 2, v === "solid" ? "NAILED IT!" : v === "dodge" ? "DODGED!" : "BLUFF!", v === "solid" ? 1.1 : 1.3);
    if ((v === "wrong" || v === "dodge") && !isCalm()) set.current?.animate([0, -10, 9, -7, 5, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 380, easing: "ease-out" });
  };
  const run = async (all: Line[], score = bluff) => {
    setBusy(true); setError("");
    const n = all.filter((l) => l.who === "user").length, seen = all.filter((l) => l.note).length, mine = scene.id === "custom";
    try {
      let now = all, meter = score;
      if (n > seen || !all.length) {
        let r: CoachTurn, line: string;
        if (mine) { r = await customTurn(custom, all, n >= SCENE_TURNS); line = r.line; }
        else {
          const you = all[all.length - 1], near = await nearness(scene.id, all.slice(0, -1), you.text);
          all = [...all.slice(0, -1), { ...you, near }];
          r = coachTurn({ scene: scene.id, turns: all });
          [line] = await Promise.all([improvise(scene.who, you.text, r), rest(550)]);
        }
        if (!alive.current) return;
        meter = all.length ? swing(score, r.bluff) : 50;
        now = [...all.map((l, i) => (i === all.length - 1 && r.note ? { ...l, note: r.note, bluff: r.bluff } : l)), { who: "npc", text: line }];
        setLines(now); setBluff(meter); setMood(r.mood); speak(scene.who, line);
        if (r.note) cue(r);
      }
      if (n >= SCENE_TURNS) {
        const v = mine ? await customVerdict(custom, now) : coachVerdict({ scene: scene.id, turns: now });
        if (mine && v.drill) { const [hit] = await findLessons(v.drill); if (hit) v.drillLevel = `${hit.skillId}:1`; }
        await rest(900);
        if (!alive.current) return;
        const badges = g.addLarp({ scene: scene.id, title: scene.title, bluff: meter, at: Date.now() });
        setVerdict(v); play("win"); confetti(meter < 50 ? 1.2 : 0.4);
        if (badges.length) nav.open({ toast: "New badge earned. It's on your profile." });
      }
    } catch (e) { if (alive.current) setError((e as Error).message); }
    if (alive.current) setBusy(false);
  };
  useEffect(() => {
    alive.current = true; document.body.classList.add("locked"); warmUp(scene.id);
    const up = setTimeout(() => setCurtain(false), 1200), talk = setTimeout(() => scene.open && speak(scene.who, scene.open), 1900);
    if (!scene.open) void run([]);
    return () => { alive.current = false; clearTimeout(up); clearTimeout(talk); stopMic.current?.(); hush(); document.body.classList.remove("locked"); };
  }, []);
  useEffect(() => { const el = box.current; if (el) { el.style.height = "auto"; el.style.height = `${Math.min(130, el.scrollHeight + 4)}px`; } }, [text]);
  useEffect(() => { if (verdict) review.current?.scrollIntoView({ behavior: "smooth", block: "start" }); else end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [lines, busy, verdict]);

  const send = (e?: FormEvent) => { e?.preventDefault(); const t = text.trim(); if (!t || busy) return; stopMic.current?.(); hush(); setText(""); play("tap"); const all: Line[] = [...lines, { who: "user", text: t }]; setLines(all); void run(all); };
  const talk = () => {
    if (mic) return stopMic.current?.();
    hush(); play("tick"); buzz();
    const had = text.trim();
    try { stopMic.current = listen((t) => setText(`${had} ${t}`.trim().slice(0, 800)), (problem) => { setMic(false); stopMic.current = null; if (problem) nav.open({ toast: problem }); }); setMic(true); } catch { nav.open({ toast: "The microphone didn't start. You can still type." }); }
  };
  const drill = () => { const id = verdict?.drillLevel; onClose(); if (id) nav.start({ mode: "lesson", id }); };
  const lv = verdict?.drillLevel ? parseLevelId(verdict.drillLevel) : null;
  const skill = lv && trackOf(lv.skillId)?.skills.find((s) => s.id === lv.skillId)?.name;
  const done = said >= SCENE_TURNS;
  return (
    <motion.div className="stage lr-stage" style={hueVars(scene.hue as Hue)} initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 260, damping: 30 }}>
      <header className="stage-top lr-top">
        <IconBtn label="Leave scene" onClick={() => (judged && !verdict ? setSure(true) : onClose())}><Close size={20} /></IconBtn>
        <div className="lr-title"><b>{scene.title}</b><span className="lr-acts" aria-label={`Line ${Math.min(said, SCENE_TURNS)} of ${SCENE_TURNS}`}>{Array.from({ length: SCENE_TURNS }, (_, i) => <i key={i} className={lines.filter((l) => l.note)[i]?.note?.verdict ?? (i === said && !done ? "now" : "")} />)}</span></div>
        {canSpeak && <IconBtn label={voices ? "Turn character voices off" : "Turn character voices on"} onClick={() => { const v = !voices; setVoices(v); if (v) speak(scene.who, [...lines].reverse().find((l) => l.who === "npc")?.text ?? ""); }}><Speaker on={voices} /></IconBtn>}
      </header>
      <div className="lr-set" ref={set}>
        <div className="lr-beam lr-beam-l" /><div className="lr-beam lr-beam-r" /><div className="lr-floor" />
        <div className="lr-actor"><motion.div key={`${mood}${judged}`} animate={isCalm() ? {} : REACT[mood]} transition={{ duration: 0.65 }}><Cast who={scene.who} size={112} mad={mood === "angry" || mood === "skeptical"} /></motion.div><small>{CAST[scene.who].name}</small></div>
        <Gauge n={bluff} live={judged > 0} />
        <div className="lr-actor lr-you"><motion.div key={judged} animate={isCalm() || !judged ? {} : last === "solid" ? { y: [0, -22, 0, -8, 0] } : last === "shaky" ? { rotate: [0, 4, 0] } : { x: [0, 8, -8, 5, 0], rotate: [0, 5, 0] }} transition={{ duration: 0.65 }}><Hero look={look} size={122} mood={busy ? "think" : (last && FACE[last]) || "idle"} /></motion.div><small>{hero}</small></div>
      </div>
      <main className="stage-main lr-main">
        {scene.facts && <ul className="lr-facts" aria-label="Your cue card">{scene.facts.map((f) => <li key={f}>{f}</li>)}</ul>}
        {lines.map((l, i) => (
          <motion.div key={i} className={`lr-line ${l.who === "user" ? "mine" : ""}`} initial={{ opacity: 0, y: 16, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={pop}>
            <p className="lr-say">{l.text}</p>
            {l.note && <motion.div className={`lr-note ${l.note.verdict}`} initial={{ opacity: 0, y: -8, rotate: 2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ ...pop, delay: 0.15 }}><b>{TAG[l.note.verdict]}<span className="num">{l.bluff}% bluff</span></b>{l.note.quote && <q>{l.note.quote}</q>}<span>{l.note.fix}</span></motion.div>}
          </motion.div>
        ))}
        {busy && <div className="lr-line"><p className="lr-say"><span className="dots" aria-label="Thinking"><i /><i /><i /></span></p></div>}
        {error && <div className="note-bad"><p>{error}</p><button onClick={() => void run(lines)}>Try again</button></div>}
        {verdict && <div ref={review} className="lr-mark" />}
        {verdict && (
          <motion.section className="card verdict lr-verdict" initial={{ scale: 0.8, opacity: 0, rotateX: 40 }} animate={{ scale: 1, opacity: 1, rotateX: 0 }} transition={pop}>
            <small>Review by {CAST[scene.who].name}</small><h2>{bluff}% bluff</h2><p className="verdict-head">“{verdict.headline}”</p>
            <div className="results-extra"><span><Bolt size={22} /> +25 XP</span><span><Cheddar size={22} /> +15</span></div>
            {verdict.nailed.length > 0 && <><h3>You really know</h3><ul>{verdict.nailed.map((n) => <li key={n}><Check size={20} color="#5BAF90" /> {n}</li>)}</ul></>}
            {verdict.gaps.length > 0 && <><h3>You were bluffing on</h3><ul>{verdict.gaps.map((x) => <li key={x.topic}><Close size={18} color="#C2587F" /><span><b>{x.topic}.</b> {x.why}</span></li>)}</ul></>}
            {lv && <Btn full onClick={drill}><Dumbbell size={22} /> Drill this: {skill}</Btn>}
            <Btn full tone="ghost" onClick={onClose}>Take a bow</Btn>
            {scene.id === "custom" && <p className="muted center">Reviewed by {CHAT_MODEL.name}, a small model on this device. It can be wrong.</p>}
          </motion.section>
        )}
        <div ref={end} />
      </main>
      {!verdict && <form className="composer stage-composer lr-composer" onSubmit={send}>
        {canHear && <button type="button" className={`lr-mic ${mic ? "on" : ""}`} aria-label={mic ? "Stop listening" : "Speak your line"} aria-pressed={mic} title="Your browser turns speech into text and may use its own online service" disabled={done || busy} onClick={talk}><Mic /></button>}
        <textarea ref={box} rows={1} value={text} maxLength={800} disabled={done || !lines.length} placeholder={done ? "That's a wrap" : mic ? "Listening" : "Say your line"} aria-label="Say your line" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} />
        <IconBtn label="Send" submit><Send size={22} /></IconBtn></form>}
      <AnimatePresence>{curtain && <motion.div key="c" className="lr-curtains" exit={{ opacity: 1 }} transition={{ duration: 1 }} aria-hidden>
        <motion.i exit={{ x: "-102%", skewX: 4 }} transition={{ duration: 0.95, ease: [0.7, 0, 0.2, 1] }} /><motion.i exit={{ x: "102%", skewX: -4 }} transition={{ duration: 0.95, ease: [0.7, 0, 0.2, 1] }} />
        <motion.span initial={{ scale: 0.8 }} animate={{ scale: 1 }} exit={{ scale: 1.25, opacity: 0 }} transition={{ duration: 0.35 }}><small>{scene.you}</small><b>{scene.title}</b></motion.span></motion.div>}</AnimatePresence>
      <Sheet open={sure} onClose={() => setSure(false)}><div className="center-sheet"><h2>Walk off mid-scene?</h2><p>You won't get a review or any XP.</p><Btn full onClick={() => setSure(false)}>Stay in character</Btn><Btn full tone="ghost" onClick={onClose}>Walk off</Btn></div></Sheet>
    </motion.div>
  );
}

const IDEAS = ["Going broke slowly", "Betting that a stock falls", "Why do rates move prices?", "Is my backtest lying?", "What a fund charges me"];

function Find() {
  const nav = useNav(), done = useGame((g) => g.done), sense = useBrain((b) => b.sense);
  const [topic, setTopic] = useState(nav.forgeTopic);
  const [found, setFound] = useState<Found[] | null>(null);
  const [busy, setBusy] = useState(false);
  const turn = useRef(0);
  const go = async (t: string) => {
    if (t.trim().length < 2) return;
    const n = ++turn.current; setBusy(true); play("tick");
    // Word matches show at once. Matches by meaning replace them when the model answers.
    setFound(byWords(t));
    const r = await findLessons(t.trim()).catch(() => [] as Found[]);
    if (n !== turn.current) return;
    setFound(r); setBusy(false);
  };
  useEffect(() => { if (nav.forgeTopic) { void go(nav.forgeTopic); nav.open({ forgeTopic: "" }); } return () => { turn.current++; }; }, []);
  /** The first level of the skill that isn't finished yet. */
  const next = (skill: string) => { let n = 1; while (n < 20 && `${skill}:${n}` in done) n++; return `${skill}:${n}`; };
  return (
    <div className="lr-find">
      <form className="card lr-ask" onSubmit={(e) => { e.preventDefault(); void go(topic); }}>
        <div><h2>What do you want to stop faking?</h2><p className="muted">Say it however you like. You'll get the closest levels.</p></div>
        <div className="lr-ask-row"><input value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={160} placeholder="Losing money while I sleep" aria-label="Topic" /><Btn type="submit" disabled={topic.trim().length < 2 || busy}><Target size={20} /> Find</Btn></div>
        <div className="chips">{IDEAS.map((t) => <button type="button" key={t} onClick={() => { setTopic(t); void go(t); }}>{t}</button>)}</div>
        {busy && sense !== "ready" && <p className="muted" role="status">Loading the meaning model to look deeper. Only the first search is slow.</p>}
      </form>
      {found?.length === 0 && !busy && <p className="muted center">Nothing close to that. Try naming a product, a feeling or a number.</p>}
      <div className="lr-hits">{found?.slice(0, 5).map((f, i) => {
        const id = next(f.skillId), t = trackOf(f.skillId), lv = parseLevelId(id);
        return lv && t && <motion.div key={f.skillId} className={`card lr-hit ${i ? "" : "best"}`} style={hueVars(t.hue)} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ ...pop, delay: i * 0.06 }}><span><small>{t.name}</small><b>{f.name}</b><em>{t.skills.find((s) => s.id === f.skillId)?.line}</em></span><Btn small={!!i} onClick={() => nav.start({ mode: "lesson", id })}>Level {lv.level}</Btn></motion.div>;
      })}</div>
    </div>
  );
}
