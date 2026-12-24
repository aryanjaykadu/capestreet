import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { growth } from "../components/Fly";
import { AnimatePresence, motion } from "motion/react";
import { UNITS, questionsOf, unitOf, type Exercise, type Hue } from "../data/course";
import { LEVELS_PER_SKILL, parseLevelId, trackOf } from "../tracks";
import { startLevel } from "./start";
import { SponsorSlot } from "../ads/Sponsor";
import { SURE, whenIs, type Answered, type Sure } from "../mind/engine";
import { dealReview, findLesson, keyName, keyOf } from "../mind/review";
import { BADGES, titleFor } from "../data/items";
import { heartsNow, isPlus, useGame, type FinishResult, type MistakeRef } from "../store";
import { ExerciseView, answerText, givenText, grade, isReady, promptOf, shuffle, stepsOf, type Answer } from "../components/Exercises";
import { guide, nudge } from "../tracks/guide";
import { isGentle } from "../tracks/gentle";
import { PrimeCard } from "../components/Prime";
import { Pip, type Mood } from "../components/Pip";
import { Cast } from "../components/Cast";
import { Bar, Btn, Count, IconBtn, Sheet, hueVars, pop } from "../components/ui";
import { Bolt, Brain, Bulb, Cheddar, Close, Heart, Star, Streak } from "../components/Icons";
import { MarginCall } from "../components/MarginCall";
import { AskPip } from "../components/AskPip";
import { EnglishBtn } from "../i18n/Picker";
import { buzz, confetti, play } from "../lib/juice";
import { burst, shake } from "../components/Fx";
import { Hero } from "../hero/Hero";
import { useHero } from "../hero/store";

export type Run =
  | { mode: "lesson"; id: string } | { mode: "boss"; id: string; skip?: boolean }
  | { mode: "practice"; focus?: string } | { mode: "forged"; id: string };

const hueOf = (id: string): Hue => { const p = parseLevelId(id); return p ? trackOf(p.skillId)!.hue : unitOf(id).hue; };
interface Card { ex: Exercise; key: number; ref?: MistakeRef; retry?: boolean; }

function deal(run: Run): { title: string; hue: Hue; cards: Card[] } {
  const g = useGame.getState();
  const card = (ex: Exercise, i: number, ref?: MistakeRef): Card => ({ ex, key: i, ref });
  if (run.mode === "lesson") {
    const l = findLesson(run.id)!;
    return { title: l.title, hue: hueOf(run.id), cards: guide(l).map(({ ex, i }, k) => card(ex, k, i === null ? undefined : { lesson: l.id, i })) };
  }
  if (run.mode === "forged") {
    const l = g.forged.find((f) => f.id === run.id)!;
    return { title: l.title, hue: "magenta", cards: l.ex.map((ex, i) => card(ex, i)) };
  }
  const pool = (ids: string[]) => ids.flatMap((id) => (findLesson(id)?.ex ?? []).map((ex, i) => ({ ex, ref: { lesson: id, i } }))).filter((c) => c.ex.t !== "teach");
  if (run.mode === "boss") {
    const u = UNITS.find((x) => run.id.startsWith(x.id))!;
    return { title: `Grizz: ${u.title}`, hue: u.hue, cards: shuffle(pool(u.lessons.map((l) => l.id))).slice(0, 10).map((c, i) => card(c.ex, i, c.ref)) };
  }
  return { title: run.focus ? `Review: ${keyName(run.focus)}` : "Review", hue: "mint", cards: dealReview(g, Date.now(), run.focus ? 5 : 8, run.focus).map((c, i) => card(c.ex, i, c.ref)) };
}

const YAY = ["Nice fill!", "Green candle!", "That's alpha.", "Textbook.", "Clean entry.", "Sharp."];
/** Can this be tried again without the second go giving it away? */
const secondChance = (e: Exercise, out: number[]) => (e.t === "pick" ? e.opts.length - out.length > 2 : e.t === "num" || e.t === "slide" || e.t === "build" || e.t === "tap" || e.t === "formula");
/** Which way to go from a wrong number. */
const aim = (e: Exercise, v: Answer) => (e.t === "num" ? (Number(v) > e.a ? "A bit less than that." : "A bit more than that.") : e.t === "slide" && typeof v === "number" ? (v > e.a ? "Too far. Slide back a little." : "Keep sliding to the right.") : "");
const NAY = ["Not quite.", "Red candle.", "Slipped.", "Close, but no."];

export function LessonScreen({ run, onExit, onPaywall }: { run: Run; onExit: () => void; onPaywall: () => void }) {
  const [grow] = useState(growth);
  const { title, hue, cards } = useMemo(() => deal(run), []);
  const total = useMemo(() => questionsOf(cards.map((c) => c.ex)).length, [cards]);
  const [queue, setQueue] = useState(cards);
  const [at, setAt] = useState(0);
  const [value, setValue] = useState<Answer>(null);
  const [ok, setOk] = useState<boolean | null>(null);
  const [cleared, setCleared] = useState(0);
  const [combo, setCombo] = useState(0);
  const [hp, setHp] = useState(100);
  const [hit, setHit] = useState<{ n: number; dmg: number; crit: boolean } | null>(null);
  const [result, setResult] = useState<FinishResult | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [broke, setBroke] = useState(false);
  const [asking, setAsking] = useState(false);
  const stat = useRef({ right: 0, best: 0, asked: 0 });
  /** First tries, for the memory engine. */
  const tries = useRef<Answered[]>([]);
  const [sure, setSure] = useState<Sure | null>(null);
  /** Early levels stay simple. After that, each answer asks how sure you are. */
  const gentle = run.mode === "lesson" && isGentle(run.id);
  const gut = useRef(run.mode !== "boss" && !gentle && useGame.getState().settings.gut && Object.keys(useGame.getState().done).length > 5).current;
  /** Taps into a picture story, and the help used on this question. */
  const [step, setStep] = useState(0), [tried, setTried] = useState(false), [out, setOut] = useState<number[]>([]), [tip, setTip] = useState("");
  const say = useRef("");

  const game = useGame(), look = useHero((h) => h.look);
  const plus = isPlus(game);
  const hearts = heartsNow(game).hearts;
  const risky = (run.mode === "lesson" && !gentle) || run.mode === "boss";
  const boss = run.mode === "boss";
  const card = queue[at];
  const ex = card?.ex;

  const submit = useCallback((v: Answer, sureness?: Sure) => {
    if (!ex || ex.t === "teach") return;
    const good = grade(ex, v), first = !card.retry && !tried, felt = tip || out.length ? 0 : sureness;
    if (first && !(ex.t === "code" && !good)) { stat.current.asked++; if (card.ref) tries.current.push({ key: keyOf(card.ref.lesson), right: good, sure: felt }); }
    if (!good && first && !boss && secondChance(ex, out)) {
      // One slip isn't the end. Rule that answer out, give a nudge and let them try again.
      setTried(true); setCombo(0); setTip([aim(ex, v), nudge(ex, card.ref?.lesson)].filter(Boolean).join(" ") || "One of the others is right.");
      if (ex.t === "pick") setOut((o) => [...o, v as number]);
      if (ex.t !== "slide" && ex.t !== "formula") setValue(null);
      play("drop"); buzz("off"); return;
    }
    setOk(good); setSure(sureness ?? null);
    if (good) {
      const c = combo + 1;
      setCombo(c); setCleared((n) => n + 1);
      stat.current.best = Math.max(stat.current.best, c);
      if (first) stat.current.right++;
      if (card.ref) game.fixed(card.ref);
      if (boss) { const crit = c >= 3; const dmg = crit ? 20 : 13; setHp((h) => Math.max(0, h - dmg)); setHit({ n: Date.now(), dmg, crit }); }
      say.current = YAY[Math.floor(Math.random() * YAY.length)];
      play(c % 5 === 0 ? "pow" : "right", Math.min(7, c - 1)); burst(innerWidth / 2, innerHeight * 0.42, c >= 5 ? "UNSTOPPABLE!" : c === 4 ? "KA-CHING!" : c === 3 ? "POW!" : c === 2 ? "ZAP!" : "", c >= 3 ? 1.7 : 1);
    } else {
      setCombo(0);
      // A game costs no heart and doesn't come back. The memory engine still hears about it.
      if (ex.t === "play" || ex.t === "code") { say.current = ex.t === "code" ? "Saved for later" : NAY[0]; play("tap"); return; }
      if (card.ref) game.miss({ ...card.ref, sure: felt });
      if (risky) game.loseHeart();
      setQueue((q) => [...q, { ...card, key: q.length + 100, retry: true }]);
      say.current = NAY[Math.floor(Math.random() * NAY.length)];
      play(boss ? "growl" : "wrong"); shake();
    }
  }, [ex, card, combo, boss, risky, game, tried, tip, out]);
  const clean = () => { setValue(null); setOk(null); setHit(null); setSure(null); setStep(0); setTried(false); setOut([]); setTip(""); };
  /** Help without giving it away: a nudge when there is one, or fewer answers to choose from. */
  const help = () => {
    if (!ex) return; play("star"); buzz(8);
    const t = nudge(ex, card.ref?.lesson); if (t) { setTip(t); return; }
    if (ex.t === "pick") { const wrong = ex.opts.map((_, i) => i).filter((i) => i !== ex.a && !out.includes(i)), cut = shuffle(wrong).slice(0, Math.max(1, wrong.length - 1)); setOut([...out, ...cut]); if (cut.includes(value as number)) setValue(null); setTip("It isn't the crossed-out ones."); }
  };

  const finish = () => {
    const { right, asked, best } = stat.current;
    const id = run.mode === "practice" ? "practice" : run.id;
    if (run.mode === "boss" && run.skip) {
      // Jumping ahead clears everything below this boss.
      const done = { ...game.done }, chests = { ...game.chests };
      for (const u of UNITS.slice(0, UNITS.findIndex((x) => run.id.startsWith(x.id)) + 1)) { u.lessons.forEach((l) => { done[l.id] ??= 0; }); chests[`${u.id}chest`] = true; if (!run.id.startsWith(u.id)) done[`${u.id}boss`] ??= 0; }
      game.set({ done, chests });
    }
    useGame.getState().study(tries.current);
    setResult(useGame.getState().finish({ id, mode: run.mode, right, total: Math.max(1, asked), bestCombo: best }));
  };

  const next = useCallback(() => {
    if (!ex) return;
    if (ok === false && risky && !plus && heartsNow(useGame.getState()).hearts <= 0) { setBroke(true); play("heart"); return; }
    if ((boss && hp <= 0) || at + 1 >= queue.length) return finish();
    setAt(at + 1); clean();
  }, [ex, ok, at, queue, hp, plus]);

  const ready = !!ex && isReady(ex, ex.t === "slide" && value === null ? ex.start : value) && !(ex.t === "slide" && value === null);
  const asksSure = gut && !!ex && ex.t !== "teach" && ex.t !== "swipe" && ex.t !== "match" && ex.t !== "play" && ex.t !== "code" && ex.t !== "formula" && !card.retry;
  const primary = () => {
    if (!ex) return;
    if (ex.t === "teach" && step + 1 < stepsOf(ex)) { play("flip"); buzz(6); setStep(step + 1); }
    else if (ex.t === "teach" || ok !== null) { if (ex.t === "teach") play("tap"); next(); }
    else if (ready) submit(value, asksSure ? 1 : undefined);
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || result || broke || leaving || asking || ((ex?.t === "play" || ex?.t === "code") && ok === null)) return;
      e.preventDefault(); primary();
    };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  });
  useEffect(() => { document.body.classList.add("locked"); return () => document.body.classList.remove("locked"); }, []);

  if (result) return <Results result={result} run={run} title={title} right={stat.current.right} asked={stat.current.asked} tries={tries.current} hue={hue} onDone={(next) => { onExit(); if (next) startLevel(next); }} />;
  if (!ex) return null;

  const hands = ex.t === "play" || ex.t === "code", auto = ex.t === "swipe" || ex.t === "match" || hands, playing = hands && ok === null, note = value && typeof value === "object" && "note" in value ? value.note : "";
  const mood: Mood = ok === null ? (combo >= 3 ? "smug" : "think") : ok ? "happy" : "shock";
  return (
    <motion.div className="lesson" style={hueVars(hue)} {...grow}>
      <header className="lesson-top">
        <IconBtn label="Leave lesson" onClick={() => (cleared || at ? setLeaving(true) : onExit())}><Close size={20} /></IconBtn>
        {boss
          ? <div className="boss-hp"><span>Grizz</span><Bar big value={hp / 100} color="var(--down)" label="Grizz's health" /></div>
          : <Bar big value={(cleared + queue.slice(0, at).filter((c) => c.ex.t === "teach").length) / Math.max(1, total + cards.filter((c) => c.ex.t === "teach").length)} color="var(--h)" label="Lesson progress" />}
        <EnglishBtn />
        {gentle && <span className="hearts safe">Safe level</span>}
        {risky && <motion.span key={hearts} className="hearts" initial={{ scale: 1.45 }} animate={{ scale: 1 }} transition={pop}><Heart size={26} /><b className="num">{plus ? "∞" : hearts}</b></motion.span>}
      </header>

      <main className="lesson-main">
        <AnimatePresence mode="wait">
          <motion.section key={card.key} className={`ex ex-${ex.t}`} initial={{ x: 70, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -70, opacity: 0 }} transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}>
            {ex.t === "teach" && ex.prime ? <PrimeCard p={ex.prime} title={ex.title} step={step} /> : ex.t === "teach" ? (
              <div className="teach">
                <Pip mood="idle" size={150} />
                <motion.div className="teach-card" initial={{ scale: 0.92, y: 18 }} animate={{ scale: 1, y: 0 }} transition={pop}>
                  {ex.big && <strong>{ex.big}</strong>}
                  <h1>{ex.title}</h1><p>{ex.body}</p>
                </motion.div>
              </div>
            ) : (
              <>
                <div className="ask">
                  {hands ? null : boss
                    ? <motion.div className="boss-face" key={hit?.n ?? "b"} animate={hit ? { x: [0, -12, 12, -7, 7, 0], rotate: [0, -6, 6, 0] } : ok === false ? { scale: [1, 1.2, 1] } : {}} transition={{ duration: 0.45 }}><Cast who="grizz" size={96} mad={ok === false} />{hit && <motion.b className={hit.crit ? "crit" : ""} initial={{ y: 0, opacity: 1, scale: 0.6 }} animate={{ y: -46, opacity: 0, scale: 1.3 }} transition={{ duration: 1 }}>{hit.crit ? "Crit " : ""}−{hit.dmg}</motion.b>}</motion.div>
                    : <div className="ask-hero"><Hero look={look} size={112} bust mood={mood} /></div>}
                  <h1>{card.retry && <em>Once more</em>}{hands && <em>Now try it</em>}{ex.t === "swipe" ? (ex.l === "Myth" ? "Myth or legit?" : "Swipe your answer") : ex.t === "match" ? "Match the pairs" : ex.q}</h1>
                </div>
                <ExerciseView ex={ex} value={value} ok={ok} locked={ok !== null} out={out} set={(v, go) => { setValue(v); if (go) submit(v); }} />
              </>
            )}
          </motion.section>
        </AnimatePresence>
      </main>

      {!playing && <footer className={`lesson-foot ${ok === null ? "" : ok ? "is-right" : "is-wrong"}`}>
        <AnimatePresence>{combo >= 3 && ok && <motion.div className="combo" key={combo} initial={{ scale: 0, rotate: -14 }} animate={{ scale: 1, rotate: -5 }} exit={{ scale: 0 }} transition={pop}>{combo} in a row</motion.div>}</AnimatePresence>
        <div className="lesson-foot-in">
          <AnimatePresence initial={false}>
            {ok !== null && ex.t !== "teach" && (
              <motion.div className="feedback" aria-live="polite" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} transition={{ type: "spring", stiffness: 380, damping: 32 }}>
                <h2>{say.current}</h2>
                {!ok && ex.t !== "match" && !hands && <p className="answer">Answer: <b>{answerText(ex)}</b></p>}
                <p>{note || ex.why}</p>
                {sure === 2 && !ok && <p className="gut-note bad">You said certain. That's a blind spot, so it comes back in your next review.</p>}
                {sure === 0 && ok && <p className="gut-note">Right, but you were guessing. It will come back so you can be sure.</p>}
                {!hands && <button className="asklink" onClick={() => { play("squeak"); setAsking(true); }}><Pip bust size={34} gaze={false} /> {ok ? "Go deeper with Pip" : "Explain my mistake"}</button>}
              </motion.div>
            )}
          </AnimatePresence>
          {ok === null && tip && <motion.div className="lesson-tip" aria-live="polite" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={pop}><Pip bust size={48} mood={tried ? "think" : "happy"} gaze={false} /><div>{tried && <b>Not quite. Have another go.</b>}<p>{tip}</p></div></motion.div>}
          {ok === null && !tip && !boss && !hands && ex.t !== "teach" && ex.t !== "match" && (ex.t !== "pick" || ex.opts.length > 2) && <div className="lesson-help"><button onClick={help}><Bulb size={20} /> Give me a hint</button></div>}
          {ok === null && asksSure && !tried ? (
            <div className="gut" role="group" aria-label="How sure are you?">
              <p>{ready ? "How sure are you?" : "Pick your answer, then say how sure you are"}</p>
              <div>{SURE.map((x) => <button key={x.id} className={`gut-${x.id}`} disabled={!ready} onClick={() => { buzz(8); submit(value, x.id); }}>{x.label}</button>)}</div>
            </div>
          ) : (ok !== null || !auto) && (
            <Btn full quiet tone={ok === null ? "hue" : ok ? "good" : "bad"} disabled={ok === null && ex.t !== "teach" && !ready} onClick={primary}>
              {ex.t === "teach" ? (step + 1 < stepsOf(ex) ? (ex.prime?.k === "watch" && !step ? "Show me" : "Next") : ex.prime?.k === "watch" ? "My turn" : "Got it") : ok === null ? "Check" : boss && hp <= 0 ? "Finish him" : "Continue"}
            </Btn>
          )}
          {auto && ok === null && <p className="foot-hint">{ex.t === "swipe" ? "Drag the card, or use the buttons" : "Tap one on each side"}</p>}
        </div>
      </footer>}

      <Sheet open={leaving} onClose={() => setLeaving(false)}>
        <div className="center-sheet"><Pip mood="sad" size={130} /><h2>Leave this one?</h2><p>You'll lose your progress in “{title}”.</p><Btn full onClick={() => setLeaving(false)}>Keep going</Btn><Btn full tone="ghost" onClick={onExit}>Leave</Btn></div>
      </Sheet>
      <MarginCall open={broke} inLesson onClose={onExit} onPaywall={onPaywall} onFixed={() => { setBroke(false); setAt((a) => a + 1); clean(); }} />
      <AskPip open={asking} onClose={() => setAsking(false)} kind="why"
        context={JSON.stringify({ topic: title, question: promptOf(ex), options: ex.t === "pick" ? ex.opts : undefined, learner_answer: givenText(ex, value), correct_answer: answerText(ex) || "(matching)", learner_was_right: ok, textbook_explanation: ex.t === "teach" ? "" : ex.why, recent_mistakes: game.mistakes.slice(0, 5).flatMap((m) => { const e = findLesson(m.lesson, m.seed)?.ex[m.i]; return e ? [promptOf(e)] : []; }) })}
        opener={ok ? "Take me one level deeper on this." : "Why was my answer wrong?"} />
    </motion.div>
  );
}

/** What just changed in memory, in one or two lines. */
function memoryNotes(tries: Answered[]): string[] {
  const mem = useGame.getState().mem, now = Date.now(), keys = [...new Set(tries.map((t) => t.key))].filter((k) => k in mem), out: string[] = [];
  if (keys.length === 1) out.push(`${keyName(keys[0])} should stick until your next review ${whenIs(mem[keys[0]].due, now)}.`);
  else if (keys.length > 1) out.push(`${keys.length} skills refreshed. The next one is due ${whenIs(Math.min(...keys.map((k) => mem[k].due)), now)}.`);
  const sure = tries.filter((t) => t.sure === 2), hits = sure.filter((t) => t.right).length;
  if (sure.length && !hits) out.push(sure.length === 1 ? "You said certain once, and that one was wrong." : `You said certain ${sure.length} times, and none were right.`);
  else if (sure.length) out.push(hits === sure.length ? `You said certain ${sure.length === 1 ? "once" : `${sure.length} times`} and you were right.` : `You said certain ${sure.length === 1 ? "once" : `${sure.length} times`} and got ${hits} right.`);
  return out;
}

function Results({ result: r, run, title, right, asked, tries, hue, onDone }: { result: FinishResult; run: Run; title: string; right: number; asked: number; tries: Answered[]; hue: Hue; onDone: (next?: string) => void }) {
  const notes = useMemo(() => memoryNotes(tries), []);
  const [page, setPage] = useState<"score" | "level">("score"), look = useHero((h) => h.look), at = run.mode === "lesson" ? parseLevelId(run.id) : null, next = at && at.level < LEVELS_PER_SKILL ? `${at.skillId}:${at.level + 1}` : "", then = useRef("");
  const perfect = right === asked;
  useEffect(() => { play("win"); confetti(perfect ? 1.3 : 0.8); burst(innerWidth / 2, innerHeight * 0.3, perfect ? "FLAWLESS!" : "CLEARED!", 2); const t = setTimeout(() => play("coin"), 900); return () => clearTimeout(t); }, []);
  const go = () => { if (page === "score" && r.levelUp) { setPage("level"); play("level"); confetti(1.4); } else onDone(then.current); }, on = () => { then.current = next; go(); };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Enter") { e.preventDefault(); if (next && page === "score") on(); else go(); } }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); });
  const badges = BADGES.filter((b) => r.badges.includes(b.id));
  return (
    <motion.div className="results" style={hueVars(hue)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ y: "100%" }}>
      <AnimatePresence mode="wait">
        {page === "score" ? (
          <motion.div key="s" className="results-in" exit={{ opacity: 0, scale: 0.9 }}>
            <motion.div className="results-pip" initial={{ y: 80, scale: 0.6 }} animate={{ y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 240, damping: 13 }}><Hero look={look} mood="happy" size={230} /></motion.div>
            <h1>{run.mode === "boss" ? "Grizz is out of excuses" : perfect ? "Not a single slip" : run.mode !== "practice" ? "Lesson closed" : right / Math.max(1, asked) >= 0.5 ? "Sharper already" : "Good thing you checked"}</h1>
            <p>{run.mode === "boss" ? "You just argued a bear off his own trading floor." : title}</p>
            <div className="results-stats">
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...pop, delay: 0.25 }}><small>XP</small><b><Bolt size={26} /><Count to={r.xp} pre="+" /></b></motion.div>
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...pop, delay: 0.37 }}><small>Cheddar</small><b><Cheddar size={26} /><Count to={r.cheddar} pre="+" /></b></motion.div>
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...pop, delay: 0.49 }}><small>First try</small><b><Star size={24} color="var(--ter)" /><Count to={Math.round((right / Math.max(1, asked)) * 100)} post="%" /></b></motion.div>
            </div>
            {notes.length > 0 && <motion.div className="results-mind" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.62 }}><Brain size={26} /><div>{notes.map((n) => <p key={n}>{n}</p>)}</div></motion.div>}
            <div className="results-extra">
              {r.streakUp && <motion.span initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}><Streak size={26} /> {r.streak}-day streak</motion.span>}
              {r.heart && <motion.span initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}><Heart size={24} /> You earned a heart back</motion.span>}
              {badges.map((b, i) => <motion.span key={b.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.85 + i * 0.1 }}><Star size={22} color="var(--accent)" /> New badge: {b.name}</motion.span>)}
            </div>
            <SponsorSlot place="results" />
          </motion.div>
        ) : (
          <motion.div key="l" className="results-in level-up" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={pop}>
            
            <Hero look={look} mood="smug" size={240} />
            <h1>Level {r.levelUp}</h1><p>Your card now says</p><strong className="titlecard">{titleFor(r.levelUp!)}</strong>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="results-foot">{next && page === "score" ? <><Btn full tone="hue" onClick={on}>Next level</Btn><Btn full tone="ghost" onClick={go}>That's enough for now</Btn></> : <Btn full tone="hue" onClick={go}>Continue</Btn>}</div>
    </motion.div>
  );
}
