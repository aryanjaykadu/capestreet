import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Btn, IconBtn, Sheet, glide, pop } from "../components/ui";
import { Close, Halt, Mic, Send, Speaker, Star } from "../components/Icons";
import { Pip, type Mood } from "../components/Pip";
import { growth } from "../components/Fly";
import { TRACKS } from "../tracks";
import { startLevel } from "../screens/start";
import { openSettings } from "../screens/Settings";
import { buzz, play } from "../lib/juice";
import { useGame } from "../store";
import { useNav } from "../nav";
import { useBrain } from "../ai";
import { useMe } from "../people/people";
import { WORDS, breaths, fromWord, isHindi, wordOf, type Answer, type Chip, type Past, type Say } from "./think";
import { reply } from "./answer";
import { canHear, canTalk, getPrivateEars, hear, privateEars, quiet, speaks, talk, wakeVoice } from "./voice";
import { collect, sayLang, useAsk } from "./store";
import "./ask.css";

type Phase = "idle" | "listening" | "thinking" | "talking";
export const STARTERS: Record<Say, string[]> = { en: ["What is money?", "Why do prices go up?", "How do I save?", "What is a share?", "What does a bank do?", "How do I spot a scam?"], hi: ["पैसा क्या है?", "दाम क्यों बढ़ते हैं? महंगाई", "बचत कैसे करें?", "शेयर क्या होता है?", "बैंक क्या करता है?", "ठगी कैसे पहचानें?"] };
const GROWN = ["What is an index fund?", "How does compounding work?", "What is a credit score?", "₹5000 a month for 20 years at 10%", "What is inflation?", "Difference between a share and a bond"];
const CHIP: Record<Chip, [string, string]> = { simpler: ["Say it simpler", "आसान करो"], example: ["Give an example", "उदाहरण दो"], more: ["Tell me more", "और बताओ"], play: ["Play the level", "लेवल खेलो"], again: ["Say it again", "फिर से बोलो"], practice: ["Try with practice money", "नकली पैसे से आज़माओ"] };
const T = { tap: ["Tap and talk", "दबाओ और बोलो"], listen: ["I'm listening", "मैं सुन रहा हूँ"], think: ["Let me think", "सोचने दो"], stop: ["Tap to stop", "रोकने के लिए दबाओ"], type: ["Type a question", "सवाल लिखो"], hello: ["Ask me anything about money.", "पैसे के बारे में कुछ भी पूछो।"], none: ["I didn't hear anything. Tap and try again.", "कुछ सुनाई नहीं दिया। फिर से दबाओ।"] } as const;

/** Ask Pip: say it or type it, and Pip says it back. */
export function Ask({ first, onClose }: { first: string; onClose: () => void }) {
  const g = useGame(), nav = useNav(), age = useMe()?.age ?? (g.kid ? "10" : "18"), young = g.kid, s = useAsk(), lang = sayLang(s.lang, g.settings.lang), pick = (k: keyof typeof T) => T[k][lang === "hi" ? 1 : 0], brain = useBrain((b) => b.chat);
  const [phase, setPhase] = useState<Phase>("idle"), [said, setSaid] = useState(""), [q, setQ] = useState(""), [ans, setAns] = useState<Answer | null>(null), [part, setPart] = useState(-1), [note, setNote] = useState(""), [typed, setTyped] = useState(""), [mood, setMood] = useState<Mood>("happy"), [won, setWon] = useState(""), [shelf, setShelf] = useState(false), [local, setLocal] = useState<"ready" | "download" | "no">("no"), [getting, setGetting] = useState(false);
  const past = useRef<Past>({}), turns = useRef<{ q: string; a: string }[]>([]), stopEars = useRef<() => void>(() => {}), job = useRef<AbortController | null>(null), byVoice = useRef(false), alive = useRef(true);
  useEffect(() => { void privateEars(lang).then(setLocal); }, [lang]);
  const ears = canHear && (!young || g.ears || local === "ready"), grow = useMemo(growth, []);
  const hush = () => { quiet(); job.current?.abort(); stopEars.current(); setPart(-1); setPhase("idle"); };
  useEffect(() => { alive.current = true; const begin = setTimeout(() => { if (first === "mic") void listen(); else if (first) void ask(first); }, 30), key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; addEventListener("keydown", key); return () => { alive.current = false; clearTimeout(begin); removeEventListener("keydown", key); quiet(); job.current?.abort(); stopEars.current(); }; }, []);

  const say = (a: Answer) => {
    if (s.mute || !speaks(a.lang)) { setPhase("idle"); setPart(-1); return; }
    setPhase("talking"); talk(a.text, a.lang, { part: setPart, end: () => { if (!alive.current) return; setPart(-1); setPhase("idle"); setMood("idle"); if (byVoice.current && a.kind !== "care") void listen(true); } });
  };
  const ask = async (text: string, heard = false) => {
    const t = text.trim().slice(0, 240); if (!t) return; quiet(); job.current?.abort(); const mine = (job.current = new AbortController()); byVoice.current = heard; setQ(t); setSaid(""); setTyped(""); setNote(""); setWon(""); setAns(null); setPart(-1); setPhase("thinking"); setMood("think"); play("tick");
    try {
      const a = await reply(t, { lang, young, age, past: past.current, turns: turns.current, signal: mine.signal, onText: (x) => { if (!mine.signal.aborted) setAns((o) => ({ ...(o ?? { kind: "lesson", chips: [], lang }), text: x })); } }); if (mine.signal.aborted || !alive.current) return;
      past.current = { word: a.word ?? past.current.word, skill: a.skill ?? past.current.skill }; turns.current = [...turns.current, { q: t, a: a.text }].slice(-6); setAns(a); setMood(a.kind === "care" ? "sad" : a.kind === "chat" ? "happy" : "idle");
      const got = a.kind === "word" ? collect(a.word) : ""; if (got) { play("star"); setWon(got === "paid" ? "New word! +5 XP" : "New word!"); } else play("pop"); say(a);
    } catch { if (!mine.signal.aborted && alive.current) { setPhase("idle"); setNote("Something slipped. Ask me again."); } }
  };
  const listen = async (again = false) => {
    if (!ears) return; quiet(); job.current?.abort(); setPart(-1); setSaid(""); setNote(""); setPhase("listening"); setMood("happy"); if (!again) { play("on"); wakeVoice(); }
    let quick = Date.now(); stopEars.current = hear(lang, local === "ready", { text: setSaid, done: (t, problem) => { if (!alive.current) return; if (!s.told) useAsk.setState({ told: true }); if (t) { buzz("select"); void ask(t, true); } else { setPhase("idle"); setMood("idle"); if (problem) setNote(problem); else if (!again || Date.now() - quick < 400) setNote(pick("none")); } } }); quick = Date.now();
  };
  const next = (c: Chip) => { play("tap"); if (c === "play") { const id = ans?.skill ?? past.current.skill, sk = TRACKS.flatMap((t) => t.skills).find((x) => x.id === id); if (!sk) return; let n = 1; while (n < sk.levels && `${sk.id}:${n}` in g.done) n++; onClose(); startLevel(`${sk.id}:${n}`); } else if (c === "practice") { onClose(); nav.go("trade"); } else void ask(CHIP[c][ans?.lang === "hi" ? 1 : 0]); };
  const big = () => { if (phase === "listening") stopEars.current(); else if (phase === "talking" || phase === "thinking") hush(); else void listen(); };
  const parts = ans ? breaths(ans.text) : [], hi = (ans?.lang ?? lang) === "hi", count = Object.keys(s.words).length, starters = lang === "hi" || young || age === "13" ? STARTERS[lang] : GROWN;
  return createPortal(<motion.div className={`talkpip is-${phase} ${ans ? "has-ans" : ""}`} role="dialog" aria-modal="true" aria-label="Ask Pip" {...grow}>
    <header><IconBtn label="Close" onClick={onClose}><Close size={22} /></IconBtn>
      <div className="ask-lang" role="radiogroup" aria-label="Language to talk in" translate="no">{(["en", "hi"] as const).map((l) => <button key={l} role="radio" aria-checked={lang === l} onClick={() => { play("tick"); hush(); useAsk.setState({ lang: l }); if (ans?.word) setAns(fromWord(wordOf(ans.word)!, l)); else setAns(null); }}>{l === "en" ? "English" : "हिन्दी"}</button>)}</div>
      {canTalk ? <IconBtn label={s.mute ? "Turn Pip's voice on" : "Turn Pip's voice off"} onClick={() => { play("tick"); if (!s.mute) { quiet(); setPart(-1); if (phase === "talking") setPhase("idle"); } useAsk.setState({ mute: !s.mute }); }}><Speaker size={22} off={s.mute} /></IconBtn> : <span />}</header>
    <div className="ask-mid">
      <div className="ask-pip"><Pip size={196} mood={phase === "thinking" ? "think" : phase === "listening" ? "happy" : mood} talking={phase === "talking"} />{phase === "listening" && <i className="ask-ears" aria-hidden="true"><b /><b /><b /><b /><b /></i>}</div>
      <div className="ask-say" aria-live="polite">
        {(said || (q && ans) || phase === "thinking") && <p className="ask-q" translate="no" lang={isHindi(said || q) ? "hi" : "en"}>{said || q}</p>}
        <AnimatePresence mode="wait" initial={false}>{phase === "listening" && (said || !ans) ? <motion.p key="l" className="ask-a soft" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.08 } }}>{!said && pick("listen")}</motion.p>
          : ans ? <motion.p key={q} className="ask-a" translate="no" lang={hi ? "hi" : "en"} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.08 } }} transition={glide}>{parts.map((x, i) => <span key={i} className={part === i ? "now" : ""}>{x} </span>)}</motion.p>
          : phase === "thinking" ? <motion.p key="t" className="ask-a soft" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.08 } }}>{pick("think")}</motion.p> : <motion.p key="h" className="ask-a" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.08 } }}>{note || pick("hello")}</motion.p>}</AnimatePresence>
        {won && <motion.button className="ask-won" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={pop} onClick={() => setShelf(true)}><Star size={18} /> {won}</motion.button>}{note && ans && <p className="muted">{note}</p>}
      </div>
      <div className="ask-chips">{ans ? ans.chips.map((c) => <button key={c} translate="no" className="ripple" onClick={() => next(c)}>{CHIP[c][hi ? 1 : 0]}</button>) : phase === "idle" && starters.map((x) => <button key={x} translate="no" className="ripple" onClick={() => { wakeVoice(); void ask(x); }}>{x.replace(" महंगाई", "")}</button>)}</div>
    </div>
    <footer>
      {ears && <button className="ask-mic" aria-label={phase === "idle" ? pick("tap") : phase === "listening" ? pick("listen") : pick("stop")} onClick={big}>{phase === "idle" || phase === "listening" ? <Mic size={40} /> : <Halt size={36} />}</button>}
      {ears && <p className="ask-hint" translate="no">{pick(phase === "idle" ? "tap" : phase === "listening" ? "listen" : "stop")}</p>}
      <form onSubmit={(e) => { e.preventDefault(); wakeVoice(); void ask(typed); }}><input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={pick("type")} aria-label={pick("type")} maxLength={240} enterKeyHint="send" />{typed.trim() ? <button type="submit" aria-label="Send"><Send size={22} /></button> : <button type="button" className="ask-shelf" aria-label={`Words you've collected: ${count} of ${WORDS.length}`} onClick={() => { play("open"); setShelf(true); }}><Star size={20} /><b className="num">{count}</b></button>}</form>
      {ears && !s.told && local !== "ready" && <p className="ask-fine">Your browser turns speech into text. In Chrome and Edge that uses Google's or Microsoft's servers. {local === "download" && <button onClick={() => { setGetting(true); void getPrivateEars(lang).then((ok) => { setGetting(false); if (ok) setLocal("ready"); }); }}>{getting ? "Getting it" : "Keep it on this device"}</button>}</p>}
      {canHear && !ears && <p className="ask-fine">Talking is off for under-13s until a grown-up turns it on. <button onClick={() => { onClose(); openSettings("grown"); }}>Open settings</button></p>}
      {!young && brain !== "ready" && brain !== "unsupported" && ans?.open && lang === "en" && <p className="ask-fine">Want longer answers? <button onClick={() => { onClose(); openSettings("ai"); }}>Wake the bigger brain</button></p>}
    </footer>
    <Sheet open={shelf} onClose={() => setShelf(false)} title="Your words" wide><p className="muted">{count} of {WORDS.length} collected. Ask about one to add it.</p><div className="ask-words" translate="no">{WORDS.map((w) => { const has = w.id in s.words, name = lang === "hi" ? w.names.find(isHindi) ?? w.names[0] : w.names[0]; return <button key={w.id} className={has ? "got" : ""} onClick={() => { setShelf(false); wakeVoice(); void ask(name); }}>{name.length <= 4 && lang === "en" ? name.toUpperCase() : name.replace(/^./, (c) => c.toUpperCase())}</button>; })}</div></Sheet>
  </motion.div>, document.body);
}

/** The way in, at the top of the Mind page. */
export function AskCard() {
  const nav = useNav(), g = useGame(), chosen = useAsk((s) => s.lang), lang = sayLang(chosen, g.settings.lang), go = (ask: string) => { play("whoosh"); wakeVoice(); nav.open({ ask }); }, mic = canHear && (!g.kid || g.ears);
  return <section className="card ask-card"><Pip size={132} mood="happy" gaze={false} /><div><h2>Ask Pip</h2><p>Any money question, out loud or typed. Pip talks back.</p><Btn onClick={() => go(mic ? "mic" : " ")}><Mic size={22} /> {mic ? "Talk to Pip" : "Ask a question"}</Btn></div>
    <div className="ask-chips" translate="no">{STARTERS[lang].slice(0, 3).map((x) => <button key={x} className="ripple" onClick={() => go(x)}>{x.replace(" महंगाई", "")}</button>)}</div></section>;
}
