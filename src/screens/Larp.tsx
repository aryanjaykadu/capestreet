import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { CUSTOM, SCENES, SCENE_TURNS, type Scene } from "../data/scenes";
import { LESSONS, type Hue } from "../data/course";
import { levelOf, titleFor } from "../data/items";
import { AiError, forge, larpTurn, larpVerdict, type ForgeEvent, type LarpTurn, type LarpVerdict } from "../lib/ai";
import { aiPrice, useGame } from "../store";
import { useNav } from "../nav";
import { buzz, confetti, play } from "../lib/juice";
import { CAST, Cast } from "../components/Cast";
import { Pip } from "../components/Pip";
import { Bolt, Cheddar, Check, Close, Hammer, Send } from "../components/Icons";
import { Btn, IconBtn, Price, Segments, Sheet, hueVars, pop } from "../components/ui";

type Line = { who: "user" | "npc"; text: string; note?: LarpTurn["note"] };
type Live = { scene: Scene; custom: string; paid: boolean };

export function Larp() {
  const nav = useNav();
  const [view, setView] = useState<"rooms" | "forge">(nav.forgeTopic ? "forge" : "rooms");
  const [live, setLive] = useState<Live | null>(null);
  return (
    <div className="page">
      <header className="page-head"><div><h1>LARP Room</h1><p>Play a finance pro. Find out where you're bluffing. Then fix it.</p></div></header>
      {nav.status && !nav.status.ai && <div className="note-bad"><p>The AI isn't connected on this server, so scenes and the forge can't run yet. Lessons, the floor and the shop all work.</p></div>}
      <Segments id="larp" value={view} onChange={setView} options={[{ id: "rooms", label: "Scenes" }, { id: "forge", label: "Lesson forge" }]} />
      {view === "rooms" ? <Rooms onPlay={setLive} /> : <Forge />}
      {createPortal(<AnimatePresence>{live && <Stage key={live.scene.id} {...live} onClose={() => setLive(null)} onDrill={(t) => { setLive(null); nav.open({ forgeTopic: t }); setView("forge"); }} />}</AnimatePresence>, document.body)}
    </div>
  );
}

function Cost({ kind }: { kind: "larp" | "forge" }) {
  const g = useGame(), n = aiPrice(g, kind);
  return n ? <Price n={n} size={17} /> : <span className="free">Free</span>;
}

function Rooms({ onPlay }: { onPlay: (l: Live) => void }) {
  const g = useGame(), nav = useNav();
  const [custom, setCustom] = useState("");
  const [write, setWrite] = useState(false);
  const off = !!nav.status && !nav.status.ai;
  const begin = (scene: Scene, text = "") => {
    const paid = aiPrice(g, "larp") > 0;
    if (!g.spendAi("larp")) return nav.open({ toast: "Not enough cheddar for another scene today.", paywall: true });
    setWrite(false); play("bell"); onPlay({ scene, custom: text, paid });
  };
  return (
    <div className="rooms">
      {[...SCENES, CUSTOM].map((s, i) => (
        <motion.button key={s.id} className="room" style={hueVars(s.hue as Hue)} disabled={off} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ ...pop, delay: i * 0.05 }} whileTap={{ scale: 0.97 }} onClick={() => { play("tap"); buzz(); if (s.id === "custom") setWrite(true); else begin(s); }}>
          <Cast who={s.who} size={118} /><span><small>{s.you}</small><b>{s.title}</b><em>{s.pitch}</em></span><i className="room-cost"><Cost kind="larp" /></i>
        </motion.button>
      ))}
      <Sheet open={write} onClose={() => setWrite(false)} title="Write your own scene">
        <form className="write" onSubmit={(e) => { e.preventDefault(); if (custom.trim().length >= 8) begin(CUSTOM, custom.trim()); }}>
          <textarea value={custom} onChange={(e) => setCustom(e.target.value)} maxLength={300} rows={4} autoFocus aria-label="Describe the scene" placeholder="I'm asking my boss for equity instead of a raise, and she wants to know why." />
          <Btn full type="submit" disabled={custom.trim().length < 8}>Raise the curtain <Cost kind="larp" /></Btn>
        </form>
      </Sheet>
    </div>
  );
}

const TAG = { solid: "Solid", shaky: "Shaky", wrong: "Wrong", dodge: "Dodged it" };
const meterWord = (n: number) => (n < 25 ? "You know this" : n < 50 ? "Mostly real" : n < 75 ? "Winging it" : "Pure LARP");

function Stage({ scene, custom, paid, onClose, onDrill }: Live & { onClose: () => void; onDrill: (topic: string) => void }) {
  const g = useGame(), nav = useNav();
  const [lines, setLines] = useState<Line[]>(scene.open ? [{ who: "npc", text: scene.open }] : []);
  const [bluff, setBluff] = useState(50);
  const [mood, setMood] = useState<LarpTurn["mood"]>("calm");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [verdict, setVerdict] = useState<LarpVerdict | null>(null);
  const [sure, setSure] = useState(false);
  const end = useRef<HTMLDivElement>(null), box = useRef<HTMLTextAreaElement>(null), alive = useRef(true);
  const said = lines.filter((l) => l.who === "user").length;
  const judged = lines.filter((l) => l.note).length;

  const run = async (all: Line[], score = bluff) => {
    setBusy(true); setError("");
    const turns = all.map(({ who, text }) => ({ who, text }));
    const n = all.filter((l) => l.who === "user").length, seen = all.filter((l) => l.note).length;
    try {
      let now = all, meter = score;
      if (n > seen || !all.length) {
        const r = await larpTurn({ scene: scene.id, custom, turns });
        if (!alive.current) return;
        // The meter is a running average, so one lucky or awful line can't decide the scene.
        meter = all.length ? Math.round(score * 0.55 + r.bluff * 0.45) : 50;
        now = [...all.map((l, i) => (i === all.length - 1 && r.note ? { ...l, note: r.note } : l)), { who: "npc", text: r.line }];
        setLines(now); setBluff(meter); setMood(r.mood);
        if (all.length) { play(r.bluff < 40 ? "right" : r.bluff > 65 ? "wrong" : "tick"); buzz(12); }
      }
      if (n >= SCENE_TURNS) {
        const v = await larpVerdict({ scene: scene.id, custom, turns: now.map(({ who, text }) => ({ who, text })) });
        if (!alive.current) return;
        const badges = g.addLarp({ scene: scene.id, title: scene.title, bluff: meter, at: Date.now() });
        setVerdict(v); play("win"); confetti(meter < 50 ? 1.2 : 0.4);
        if (badges.length) nav.open({ toast: "New badge earned. It's on your fund page." });
      }
    } catch (e) { if (alive.current) setError((e as Error).message); }
    if (alive.current) setBusy(false);
  };
  useEffect(() => { alive.current = true; document.body.classList.add("locked"); if (!scene.open) void run([]); return () => { alive.current = false; document.body.classList.remove("locked"); }; }, []);
  useEffect(() => { const el = box.current; if (el) { el.style.height = "auto"; el.style.height = `${Math.min(140, el.scrollHeight + 4)}px`; } }, [text]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [lines, busy, verdict]);

  const send = (e?: FormEvent) => { e?.preventDefault(); const t = text.trim(); if (!t || busy) return; setText(""); play("tap"); const all: Line[] = [...lines, { who: "user", text: t }]; setLines(all); void run(all); };
  const leave = () => {
    // Nobody pays for a scene the AI never managed to answer.
    if (!judged && !verdict) g.refundAi("larp", paid);
    onClose();
  };
  return (
    <motion.div className="stage" style={hueVars(scene.hue as Hue)} initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 260, damping: 30 }}>
      <header className="stage-top">
        <IconBtn label="Leave scene" onClick={() => (judged && !verdict ? setSure(true) : leave())}><Close size={20} /></IconBtn>
        <div className="meter"><div className="meter-label"><span>Bluff meter</span><b>{judged ? `${bluff}%, ${meterWord(bluff).toLowerCase()}` : "Waiting for your first line"}</b></div>
          <div className="meter-bar" role="meter" aria-label="Bluff meter" aria-valuenow={bluff} aria-valuemin={0} aria-valuemax={100}><motion.i animate={{ left: `${bluff}%` }} transition={{ type: "spring", stiffness: 120, damping: 12 }} /></div></div>
        <span className="turns num">{Math.min(said, SCENE_TURNS)}/{SCENE_TURNS}</span>
      </header>
      <motion.div className="stage-npc" key={mood + lines.length} animate={mood === "angry" ? { x: [0, -8, 8, -5, 0] } : mood === "impressed" || mood === "amused" ? { y: [0, -14, 0] } : { rotate: [0, -2, 0] }} transition={{ duration: 0.45 }}><Cast who={scene.who} size={112} mad={mood === "angry" || mood === "skeptical"} /><span><b>{CAST[scene.who].name}</b><small>{scene.you}</small></span></motion.div>
      <main className="stage-main">
        {lines.map((l, i) => (
          <motion.div key={i} className={`line ${l.who === "user" ? "mine" : ""}`} initial={{ opacity: 0, y: 16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={pop}>
            <p>{l.text}</p>
            {l.note && <motion.div className={`callout ${l.note.verdict}`} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}><b>{TAG[l.note.verdict]}</b>{l.note.quote && <q>{l.note.quote}</q>}<span>{l.note.fix}</span></motion.div>}
          </motion.div>
        ))}
        {busy && <div className="line"><p><span className="dots" aria-label="Thinking"><i /><i /><i /></span></p></div>}
        {error && <div className="note-bad"><p>{error}</p><button onClick={() => void run(lines)}>Try again</button></div>}
        {verdict && (
          <motion.section className="card verdict" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={pop}>
            <Pip size={130} mood={bluff < 45 ? "happy" : bluff < 70 ? "think" : "shock"} /><h2>{bluff}% bluff</h2><p className="verdict-head">“{verdict.headline}”</p>
            <div className="results-extra"><span><Bolt size={22} /> +25 XP</span><span><Cheddar size={22} /> +15</span></div>
            {verdict.nailed.length > 0 && <><h3>You really know</h3><ul>{verdict.nailed.map((n) => <li key={n}><Check size={20} color="#5BAF90" /> {n}</li>)}</ul></>}
            {verdict.gaps.length > 0 && <><h3>You were bluffing on</h3><ul>{verdict.gaps.map((x) => <li key={x.topic}><Close size={18} color="#C2587F" /><span><b>{x.topic}.</b> {x.why}</span></li>)}</ul></>}
            <Btn full tone="hue" onClick={() => onDrill(verdict.drill)}><Hammer size={22} /> Forge a lesson on this</Btn><p className="muted center">{verdict.drill}</p><Btn full tone="ghost" onClick={leave}>Take a bow</Btn>
          </motion.section>
        )}
        <div ref={end} />
      </main>
      {!verdict && <form className="composer stage-composer" onSubmit={send}>
        <textarea ref={box} rows={1} value={text} maxLength={800} disabled={said >= SCENE_TURNS || !lines.length} placeholder={said >= SCENE_TURNS ? "That's a wrap. Judging your performance." : "Say your line"} aria-label="Say your line" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} />
        <IconBtn label="Send" submit><Send size={22} /></IconBtn></form>}
      <Sheet open={sure} onClose={() => setSure(false)}><div className="center-sheet"><h2>Walk off mid-scene?</h2><p>You won't get a verdict or any XP.</p><Btn full onClick={() => setSure(false)}>Stay in character</Btn><Btn full tone="ghost" onClick={leave}>Walk off</Btn></div></Sheet>
    </motion.div>
  );
}

const IDEAS = ["How short selling works", "Why rate cuts move tech stocks", "Reading a cash flow statement", "Bayes' theorem for traders", "What a hedge fund charges"];

function Forge() {
  const g = useGame(), nav = useNav();
  const [topic, setTopic] = useState(nav.forgeTopic);
  const [stage, setStage] = useState<ForgeEvent | null>(null);
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const ctl = useRef<AbortController>(null);
  useEffect(() => { nav.open({ forgeTopic: "" }); return () => ctl.current?.abort(); }, []);
  const off = !!nav.status && !nav.status.ai;
  const go = async (e: FormEvent) => {
    e.preventDefault();
    if (working || topic.trim().length < 3) return;
    const paid = aiPrice(g, "forge") > 0;
    if (!g.spendAi("forge")) return nav.open({ toast: "Not enough cheddar for another lesson today.", paywall: true });
    setWorking(true); setError(""); setStage(null); play("bell");
    const c = new AbortController(); ctl.current = c;
    try {
      const level = `${titleFor(levelOf(g.xp).level)}, finished ${Object.keys(g.done).length} of ${LESSONS.length} lessons`;
      await forge(topic.trim(), level, (ev) => {
        setStage(ev);
        if (ev.stage === "done") { g.addForged({ id: `f${Date.now()}`, title: ev.title, ex: ev.ex }); play("win"); confetti(0.8); setTopic(""); }
      }, c.signal);
    } catch (err) {
      g.refundAi("forge", paid);
      if (!c.signal.aborted) { setStage(null); setError(err instanceof AiError ? err.message : "The forge broke. Try again."); }
    }
    setWorking(false);
  };
  const step = stage?.stage === "done" ? 3 : stage?.stage === "checking" ? 2 : working ? 1 : 0;
  return (
    <div className="forge">
      <form className="card forge-box" onSubmit={go}>
        <div className="forge-head"><motion.span animate={working ? { rotate: [0, -28, 8, 0] } : {}} transition={{ repeat: working ? Infinity : 0, duration: 0.7 }}><Hammer size={52} color="var(--accent)" /></motion.span><div><h2>Make a lesson about anything money</h2><p>One AI writes it. A second one sits the test without the answers. Questions they disagree on get binned.</p></div></div>
        <input value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={160} placeholder="What do you want to stop faking?" aria-label="Lesson topic" disabled={working} />
        {!step && <div className="chips">{IDEAS.map((t) => <button type="button" key={t} disabled={working} onClick={() => { play("tick"); setTopic(t); }}>{t}</button>)}</div>}
        {step > 0 && <ol className="forge-steps" aria-live="polite">{["Writing the lesson", stage?.stage === "checking" ? `Second AI is solving ${stage.count} questions blind` : "Checking every answer", stage?.stage === "done" ? (stage.dropped ? `Ready. ${stage.dropped} ${stage.dropped === 1 ? "question" : "questions"} binned` : "Ready. Every question passed") : "Ready to play"].map((t, i) => <li key={i} className={step > i + 1 || step === 3 ? "ok" : step === i + 1 ? "now" : ""}><i>{(step > i + 1 || step === 3) && <Check size={16} color="#fff" />}</i>{t}</li>)}</ol>}
        {error && <div className="note-bad"><p>{error}</p></div>}
        {stage?.stage === "done" && !topic && g.forged[0]
          ? <Btn full tone="good" onClick={() => nav.start({ mode: "forged", id: g.forged[0].id })}>Play it now</Btn>
          : <Btn full type="submit" disabled={off || working || topic.trim().length < 3}>{working ? "Forging" : "Forge it"} {!working && <Cost kind="forge" />}</Btn>}
      </form>
      {g.forged.length > 0 && <section className="card"><h2>Your lessons</h2>{g.forged.map((l) => <div key={l.id} className="quest"><div><b>{l.title}</b><p className="muted">{l.ex.length - l.ex.filter((e) => e.t === "teach").length} questions, no hearts at risk</p></div><Btn small onClick={() => nav.start({ mode: "forged", id: l.id })}>Play</Btn></div>)}</section>}
    </div>
  );
}
