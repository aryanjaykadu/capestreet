import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { IDEAS, SKILL_NAMES, ideasIn, trackOf, type Idea } from "../tracks";
import { useGame, type FinishResult } from "../store";
import { rng } from "../tracks/kit";
import { buzz, confetti, play } from "../lib/juice";
import { canHear, listen } from "../larp/voice";
import { Pip, type Mood } from "../components/Pip";
import { Btn, Count, IconBtn, hueVars, pop } from "../components/ui";
import { Bolt, Check, Cheddar, Close, Send } from "../components/Icons";
import { recall } from "./engine";
import { keyOf } from "./review";
import { judge, warmJudge, waysTo, type Judged } from "./judge";

const ROUNDS = 3;
/** What to teach next: ideas Pip is forgetting, then new ones from skills already started, then the basics. */
export function pickIdeas(g: { done: Record<string, number>; taught: Record<string, { due: number; s: number; d: number; last: number; n: number; lapses: number }> }, now: number, first?: string): Idea[] {
  const r = rng(`teach:${Math.floor(now / 60_000)}`), begun = new Set(Object.keys(g.done).map(keyOf));
  const fading = IDEAS.filter((i) => g.taught[i.id]?.due <= now).sort((a, b) => recall(g.taught[a.id], now) - recall(g.taught[b.id], now));
  const fresh = r.mix(IDEAS.filter((i) => !(i.id in g.taught) && begun.has(i.skillId))), basics = [...ideasIn("money.inflation"), ...ideasIn("stocks.basics"), ...ideasIn("money.compound")].filter((i) => !(i.id in g.taught));
  const pool = [...IDEAS.filter((i) => i.id === first), ...fading.slice(0, 1), ...fresh, ...basics, ...r.mix(IDEAS)], out: Idea[] = [];
  for (const i of pool) if (out.length < ROUNDS && !out.includes(i)) out.push(i);
  return out;
}

/** A term in the middle of a sentence. Names and abbreviations keep their capitals: "half Kelly", "VaR", "Sharpe ratio". */
export const an = (t: string) => (/^(VaR|Treasury|European|Black-|Sharpe|Sortino|Kelly|Ponzi)/.test(t) || !/^[A-Z][a-z]/.test(t) ? t : t[0].toLowerCase() + t.slice(1));
const ASK = [
  (t: string) => `Everyone on the floor keeps saying "${t}". What does it mean?`,
  (t: string) => `Grizz asked me about "${t}" and I just nodded. Help?`,
  (t: string) => `I wrote "${t}" on my hand so I wouldn't forget to ask you. What is it?`,
];
/** Each try gets a new line, so it's clear Pip heard you, and each one asks for something more specific. */
const FUZZY = ["I believe you, but I couldn't use that at work. What does it actually do?", "Give me something I could check. A number, or what goes up and what goes down.", "Let's look at the book together. Now, how would you put it?"];
/** The judge does turn away some right answers, so Pip says what he couldn't follow. He never tells anyone they are wrong. */
const WRONG = ["Hmm, that isn't how I pictured it. Can you walk me through an example?", "It still doesn't match my notes. Try a small one with real numbers in it.", "Let's look at the book together. Which part did we get wrong?"];
interface Mark { idea: Idea; got: boolean; tries: number; twin?: Idea; }

export function Teach({ onClose, first }: { onClose: () => void; first?: string }) {
  const ideas = useMemo(() => pickIdeas(useGame.getState(), Date.now(), first), []);
  const [at, setAt] = useState(0), [text, setText] = useState(""), [busy, setBusy] = useState(false), [tries, setTries] = useState(0);
  const [out, setOut] = useState<Judged | null>(null), [shown, setShown] = useState(false), [stood, setStood] = useState(false), [marks, setMarks] = useState<Mark[]>([]);
  const [pay, setPay] = useState<FinishResult | null>(null), [hearing, setHearing] = useState(false), [note, setNote] = useState("");
  const stop = useRef<(() => void) | null>(null), box = useRef<HTMLTextAreaElement>(null);
  const idea = ideas[at], hue = trackOf(idea?.skillId ?? "")?.hue ?? "blue";
  useEffect(() => { void warmJudge(); document.body.classList.add("locked"); return () => { document.body.classList.remove("locked"); stop.current?.(); }; }, []);
  useEffect(() => { box.current?.focus({ preventScroll: true }); }, [at]);

  if (pay) return <Exam marks={marks} pay={pay} onClose={onClose} />;
  const settled = out?.call === "right" || shown;
  const file = (got: boolean, n: number, twin?: Idea) => {
    useGame.getState().teach(idea.id, got ? (n <= 1 ? 3 : 2) : 1);
    setMarks((m) => [...m, { idea, got, tries: n, twin }]);
  };
  const send = async (e?: FormEvent) => {
    e?.preventDefault(); stop.current?.();
    if (!text.trim() || busy || settled) return;
    setBusy(true); play("whoosh");
    const j = await judge(idea, text, tries >= 2), n = tries + 1;
    setBusy(false); setOut(j); setTries(n);
    if (j.call === "right") { play("right"); buzz([14, 40, 22]); confetti(0.35); file(true, n); } else if (j.call !== "unsure") { play("wrong"); }
  };
  const show = () => { setShown(true); file(false, tries, out?.twin); };
  const next = () => { stop.current?.(); if (at + 1 >= ideas.length) return setPay(settle(marks)); setAt(at + 1); setText(""); setOut(null); setTries(0); setShown(false); setStood(false); setNote(""); };
  const mic = () => {
    if (hearing) return stop.current?.();
    setNote(""); setHearing(true); play("tick");
    stop.current = listen(setText, (problem) => { setHearing(false); setNote(problem); });
  };
  const t = an(idea.term);
  const mood: Mood = busy ? "think" : settled ? (shown && out?.call !== "right" ? "smug" : "happy") : out ? (out.call === "mixed" ? "shock" : "think") : "idle";
  const line = busy ? "" : shown && out?.call !== "right" ? "Ah, so that's it. We both learned something." : !out ? ASK[(at + idea.id.length) % ASK.length](t)
    : out.call === "right" ? (tries === 1 ? "Oh! That makes sense. I'm writing it down exactly like that." : "Now I get it. The second way was much clearer.")
    : out.call === "mixed" && out.twin ? (tries < 2 ? `Hang on, that sounds like "${an(out.twin.term)}". What makes "${t}" different?` : `I still hear "${an(out.twin.term)}". What would you see if it was "${t}" instead?`)
    : out.call === "mixed" ? WRONG[Math.min(tries, 3) - 1]
    : out.call === "copied" ? "That's word for word what my book says. How would you say it to a friend?"
    : stood ? "Fair enough, I'm only a mouse. Read the book and tell me: did you say the same thing?"
    : out.call === "unsure" ? "I can't check this one right now. Have a look at the book and tell me if we agree."
    : FUZZY[Math.min(tries, 3) - 1];
  return (
    <motion.div className="lesson teach-stage" style={hueVars(hue)} initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 260, damping: 30 }}>
      <header className="lesson-top"><IconBtn label="Leave" onClick={onClose}><Close size={20} /></IconBtn>
        <div className="teach-dots" role="img" aria-label={`Idea ${at + 1} of ${ideas.length}`}>{ideas.map((i, k) => <i key={i.id} className={k < marks.length ? (marks[k].got ? "got" : "missed") : k === at ? "now" : ""} />)}</div></header>
      <main className="lesson-main"><div className="teach-in">
        <div className="teach-pip"><Pip mood={mood} size={172} />
          <AnimatePresence mode="wait"><motion.div key={busy ? "busy" : line} className="says" initial={{ opacity: 0, scale: 0.9, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0 }} transition={pop} aria-live="polite">{busy ? <span className="dots"><i /><i /><i /></span> : <p>{line}</p>}</motion.div></AnimatePresence></div>
        <div className="teach-term"><small>{SKILL_NAMES[idea.skillId]}</small><h1>{idea.term}</h1></div>
        {(settled || tries >= 2 || out?.call === "unsure") && <motion.div className="teach-book" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={pop}><small>{settled || out?.call === "unsure" ? "The book says" : "A peek at the book. Now say it your way."}</small><p>{idea.meaning}.</p>{stood && !settled && <p className="plain">You said: {text.trim()}</p>}{(shown || stood) && <p className="plain">In plain words: {waysTo(idea)[0]}.</p>}</motion.div>}
      </div></main>
      <footer className="lesson-foot"><div className="lesson-foot-in">
        {settled ? <Btn full tone="hue" onClick={next}>{at + 1 < ideas.length ? "Next idea" : "Send Pip to his exam"}</Btn>
          : out?.call === "unsure" ? <div className="two"><Btn full tone="white" onClick={show}>Not quite</Btn><Btn full tone="hue" onClick={() => { file(true, 2); setOut({ call: "right", p: 0 }); }}>We agree</Btn></div>
          : <form className="teach-write" onSubmit={send}>
              <textarea ref={box} rows={2} value={text} maxLength={240} placeholder="Explain it like you would to a friend" aria-label={`Explain ${idea.term}`} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }} />
              <div>{canHear && <button type="button" className={`mic ${hearing ? "on" : ""}`} aria-pressed={hearing} onClick={mic}>{hearing ? "Listening" : "Say it"}</button>}{tries > 0 && <><button type="button" className="mic" onClick={() => { setStood(true); setOut({ call: "unsure", p: 0 }); }}>I'm right</button><button type="button" className="mic" onClick={show}>Show me</button></>}<IconBtn label="Send" submit><Send size={20} /></IconBtn></div>
            </form>}
        {note && <p className="foot-hint">{note}</p>}
      </div></footer>
    </motion.div>
  );
}

/** Files what was taught into memory and pays for the session. */
function settle(marks: Mark[]): FinishResult {
  const g = useGame.getState(), got = marks.filter((m) => m.got).length;
  g.study(marks.map((m) => ({ key: m.idea.skillId, right: m.got })));
  const r = g.finish({ id: "teach", mode: "practice", right: got, total: Math.max(1, marks.length), bestCombo: got });
  if (Object.keys(useGame.getState().taught).length >= 10) g.reward({ badge: "teacher" });
  return r;
}

/** Pip answers with what he was taught, right or wrong. His mark is the learner's mark. */
function Exam({ marks, pay, onClose }: { marks: Mark[]; pay: FinishResult; onClose: () => void }) {
  const got = marks.filter((m) => m.got).length, all = got === marks.length;
  useEffect(() => { const t = setTimeout(() => { play(all ? "win" : "coin"); if (all) confetti(1); }, 900); return () => clearTimeout(t); }, []);
  const wrong = (m: Mark) => m.twin?.meaning ?? ideasIn(m.idea.skillId).find((i) => i.id !== m.idea.id)!.meaning;
  return (
    <motion.div className="results" style={hueVars("blue")} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ y: "100%" }}>
      <div className="results-in exam">
        <Pip mood={all ? "happy" : got ? "smug" : "sad"} size={150} />
        <h1>{all ? "Pip passed" : got ? `Pip got ${got} of ${marks.length}` : "Pip needs another lesson"}</h1>
        <p>{all ? "He answered every question with your words." : "He repeated what he was taught. The ones he missed come back tomorrow for another go."}</p>
        <ol className="paper">{marks.map((m, i) => <motion.li key={m.idea.id} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ ...pop, delay: 0.25 + i * 0.22 }}><div><b>{m.idea.term}</b>{m.got ? <p>{m.idea.meaning}.</p> : <><p className="struck"><span className="sr">Pip wrote: </span>{wrong(m)}.</p><p className="really"><span className="sr">The right answer: </span>{m.idea.meaning}.</p></>}</div><i className={m.got ? "tick" : "cross"} style={{ background: m.got ? "var(--up-fill)" : "var(--down-fill)" }}>{m.got ? <Check size={18} /> : <Close size={16} />}<span className="sr">{m.got ? "Right" : "Wrong"}</span></i></motion.li>)}</ol>
        <div className="results-extra"><span><Bolt size={24} /><Count to={pay.xp} pre="+" /> XP</span><span><Cheddar size={24} /><Count to={pay.cheddar} pre="+" /> cheddar</span></div>
      </div>
      <div className="results-foot"><Btn full tone="hue" onClick={onClose}>Done</Btn></div>
    </motion.div>
  );
}
