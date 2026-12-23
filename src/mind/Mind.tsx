import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { motion } from "motion/react";
import { IDEAS, TRACKS } from "../tracks";
import { useGame } from "../store";
import { useNav } from "../nav";
import { buzz, play } from "../lib/juice";
import { Btn, Count, pop, useNow } from "../components/ui";
import { Brain } from "../components/Icons";
import { promptOf } from "../components/Exercises";
import { Pip } from "../components/Pip";
import { Hero } from "../hero/Hero";
import { useHero } from "../hero/store";
import { canShare, shareGut } from "./card";
import { GROWTH, RECENT, calibration, forecast, growth, recall, verdict, whenIs } from "./engine";
import { dueCount, findLesson, keyName, keyOf } from "./review";
import { startReview } from "./start";
import { AskCard } from "../ask/Ask";

export function Mind() {
  const g = useGame(), nav = useNav(), now = useNow(60_000);
  const keys = Object.keys(g.mem), due = dueCount(g, now), started = new Set(Object.keys(g.done).map(keyOf)).size;
  const mean = keys.length ? keys.reduce((n, k) => n + recall(g.mem[k], now), 0) / keys.length : 0;
  const cal = useMemo(() => calibration(g.gut), [g.gut]), read = verdict(cal);
  const blind = g.mistakes.filter((m) => m.sure === 2), slips = blind.length ? blind : g.mistakes;
  const taught = Object.keys(g.taught).length;
  return (
    <div className="page mind">
      <header className="page-head"><div><h1>Your mind</h1><p>Ask anything, and see what's sticking.</p></div></header>

      <AskCard />
      {keys.length ? (
        <section className="card recall-card">
          <div className="recall-top">
            <div><b className="recall-n"><Count to={Math.round(mean * 100)} post="%" /></b><p>of what you've learned would come back to you right now</p></div>
            <Btn onClick={() => startReview()}>{due ? `Review ${due === 1 ? "1 skill" : `${due} skills`}` : "Review early"}</Btn>
          </div>
          <Forecast mems={g.mem} now={now} />
        </section>
      ) : (
        <section className="card empty-mind"><Brain size={44} /><div><h2>{started ? "Let's measure what stuck" : "Nothing to remember yet"}</h2><p>{started ? `You've started ${started === 1 ? "one skill" : `${started} skills`}. One review and this page can tell you how long each will last.` : "Finish a level and this page starts tracking how long it lasts."}</p><Btn small onClick={() => (started ? startReview() : nav.go("learn"))}>{started ? "Take the first review" : "Pick a level"}</Btn></div></section>
      )}

      <section className="card">
        <h2>Gut check</h2><p className="muted">How sure you said you were, against how often you were right.{g.gut.length > RECENT && ` From your latest ${RECENT} answers.`}</p>
        <div className="gut-rows">{cal.rows.map((r) => <GutRow key={r.id} {...r} />)}</div>
        <div className="gut-key"><span><i className="said" />What each button should mean</span><span><i className="got" />What happened</span></div>
        <div className="gut-read">{cal.score !== null && <div className="gut-score"><b className="num">{cal.score}</b><small>out of 100</small></div>}<div><h3>{read.title}</h3><p>{read.line}</p></div></div>
        {cal.score !== null && <Growth />}
        {canShare(cal) && <ShareGut cal={cal} />}
      </section>

      <section className="card teach-promo">
        <Pip bust size={104} gaze={false} mood={taught ? "happy" : "think"} />
        <div><h2>Teach Pip</h2><p>{taught ? `Pip understands ${taught} of ${IDEAS.length} ideas, all in your words.` : "Explain an idea in your own words. If Pip can use it, you know it."}</p><Btn small tone="blue" onClick={() => nav.open({ teach: true })}>{taught ? "Teach another" : "Start teaching"}</Btn></div>
      </section>

      {slips.length > 0 && (
        <section className="card"><h2>{blind.length ? "Blind spots" : "Still to fix"}</h2><p className="muted">{blind.length ? "You were certain, and wrong. These cost the most, so fix them first." : "Questions you missed and haven't got right since."}</p>
          <ul className="slips">{slips.slice(0, 4).map((m) => { const ex = findLesson(m.lesson, m.seed)?.ex[m.i]; return ex && <li key={`${m.lesson}${m.seed}${m.i}`}><b>{promptOf(ex)}</b><small>{keyName(keyOf(m.lesson))}</small></li>; })}</ul>
          <Btn small tone="white" onClick={() => startReview()}>Fix {slips.length === 1 ? "it" : "them"} now</Btn></section>
      )}

      <SkillMap now={now} />
      <p className="muted mind-foot">Review dates come from FSRS, the open-source memory model behind Anki. Everything here is worked out and kept on this device.</p>
    </div>
  );
}

/** First 50 answers against the latest 50. Shorter bars are better. */
function Growth() {
  const log = useGame((g) => g.gut), g = useMemo(() => growth(log), [log]);
  if (g.left) return <p className="gut-wait muted">{g.left} more {g.left === 1 ? "answer" : "answers"} and you'll see if you're getting better at this.</p>;
  const { then, now, change } = g as Extract<typeof g, { left: 0 }>, top = Math.max(then, now, 25);
  return <div className="gut-grow"><h3>{GROWTH[change]}</h3>
    <dl>{([["Your first 50 answers", then], ["Your latest 50", now]] as const).map(([k, v], i) => <div key={k}><dt>{k}</dt><dd><i className={i ? "now" : ""} style={{ width: `${Math.max(2, (v / top) * 100)}%` }} /><b className="num">{v} {v === 1 ? "point" : "points"} off</b></dd></div>)}</dl>
  </div>;
}

function GutRow({ label, said, n, right, got }: ReturnType<typeof calibration>["rows"][number]) {
  const x = got === null ? null : got * 100, s = said * 100;
  return (
    <div className="gut-row" tabIndex={0} title={got === null ? `${label}: no answers yet` : `${label}: right ${right} of ${n}`}>
      <span>{label}<small className="num">{n ? `${right} of ${n} right` : "Not used yet"}</small></span>
      <div className="gut-track">
        {x !== null && <motion.i className="gap" initial={false} animate={{ left: `${Math.min(x, s)}%`, width: `${Math.abs(x - s)}%` }} transition={pop} />}
        <i className="said" style={{ left: `${s}%` }} />
        {x !== null && <motion.i className="got" initial={{ left: `${s}%` }} animate={{ left: `${x}%` }} transition={pop} />}
      </div>
      <b className="num">{x === null ? "" : `${Math.round(x)}%`}</b>
    </div>
  );
}

const DAYS = 30;
/** Two futures: keep reviewing, or stop today. */
function Forecast({ mems, now }: { mems: Parameters<typeof forecast>[0]; now: number }) {
  const box = useRef<HTMLDivElement>(null), [w, setW] = useState(560), [at, setAt] = useState<number | null>(null);
  useEffect(() => { const o = new ResizeObserver(([e]) => setW(Math.max(240, e.contentRect.width))); o.observe(box.current!); return () => o.disconnect(); }, []);
  const day = Math.floor(now / 3_600_000);
  const { left, kept } = useMemo(() => forecast(mems, day * 3_600_000 + 3_600_000, DAYS), [mems, day]);
  const H = 176, T = 12, B = 26, R = 14, L = 38;
  const lo = Math.min(0.5, Math.floor(Math.min(...left) * 4) / 4), x = (d: number) => L + (d / DAYS) * (w - L - R), y = (v: number) => T + ((1 - v) / (1 - lo)) * (H - T - B);
  const line = (v: number[]) => v.map((p, d) => `${d ? "L" : "M"}${x(d).toFixed(1)} ${y(p).toFixed(1)}`).join("");
  const move = (e: PointerEvent) => { const r = box.current!.getBoundingClientRect(); setAt(Math.max(0, Math.min(DAYS, Math.round(((e.clientX - r.left - L) / (w - L - R)) * DAYS)))); };
  const keys = (e: KeyboardEvent) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { e.preventDefault(); setAt((a) => Math.max(0, Math.min(DAYS, (a ?? 0) + d))); } };
  const ticks = [1, (1 + lo) / 2, lo], pc = (v: number) => `${Math.round(v * 100)}%`;
  return (
    <figure className="forecast">
      <figcaption><span><i className="k1" />If you review on time</span><span><i className="k2" />If you stop today</span></figcaption>
      <div ref={box} className="forecast-box" tabIndex={0} role="img" aria-label={`In ${DAYS} days: ${pc(kept[DAYS])} remembered with reviews, ${pc(left[DAYS])} without.`} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)} onKeyDown={keys} onBlur={() => setAt(null)}>
        <svg width={w} height={H} aria-hidden="true">
          {ticks.map((t) => <g key={t}><line x1={L} x2={w - R} y1={y(t)} y2={y(t)} className="grid" /><text x={L - 8} y={y(t) + 4} textAnchor="end">{pc(t)}</text></g>)}
          {[0, 10, 20, 30].map((d) => <text key={d} x={x(d)} y={H - 6} textAnchor={d === 0 ? "start" : d === 30 ? "end" : "middle"}>{d === 0 ? "Today" : `Day ${d}`}</text>)}
          <path d={`${line(kept)}${left.map((_, i) => `L${x(DAYS - i).toFixed(1)} ${y(left[DAYS - i]).toFixed(1)}`).join("")}Z`} className="between" />
          <motion.path d={line(left)} className="l2" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8 }} />
          <motion.path d={line(kept)} className="l1" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8 }} />
          {at !== null && <><line x1={x(at)} x2={x(at)} y1={T} y2={H - B} className="cross" /><circle cx={x(at)} cy={y(left[at])} r="5" className="d2" /><circle cx={x(at)} cy={y(kept[at])} r="5" className="d1" /></>}
        </svg>
        {at !== null && <div className="tip" style={{ left: Math.max(76, Math.min(w - 76, x(at))) }}><small>{at === 0 ? "Today" : `In ${at} ${at === 1 ? "day" : "days"}`}</small><span><i className="k1" /><b className="num">{pc(kept[at])}</b> reviewing</span><span><i className="k2" /><b className="num">{pc(left[at])}</b> stopping</span></div>}
      </div>
      <p>Stop now and about <b className="num">{pc(left[DAYS])}</b> is left in a month. A few minutes on the right days keeps it near <b className="num">{pc(kept[DAYS])}</b>.</p>
    </figure>
  );
}

/** Four steps of one color, so it reads without a color key in your head. */
const step = (r: number) => (r >= 0.9 ? 4 : r >= 0.8 ? 3 : r >= 0.6 ? 2 : 1);
function SkillMap({ now }: { now: number }) {
  const mem = useGame((g) => g.mem), done = useGame((g) => g.done);
  const begun = useMemo(() => new Set(Object.keys(done).map(keyOf)), [done]);
  const [on, setOn] = useState(() => Object.keys(mem).find((k) => k.includes(".")) ?? TRACKS[0].skills[0].id);
  const m = mem[on], r = m && recall(m, now), nav = useNav();
  return (
    <section className="card skillmap">
      <h2>Every skill</h2>
      <div className="map">{TRACKS.map((t) => (
        <div key={t.id} className="map-row"><span><i style={{ background: `var(--${t.hue}-b)` }} />{t.name}</span>
          <div>{t.skills.map((s) => { const k = mem[s.id], v = k && recall(k, now); return <button key={s.id} className={`cell ${k ? `s${step(v!)}` : begun.has(s.id) ? "begun" : ""} ${on === s.id ? "on" : ""}`} aria-pressed={on === s.id} aria-label={`${s.name}: ${k ? `${Math.round(v! * 100)}% recall` : begun.has(s.id) ? "started, not measured" : "not started"}`} title={s.name} onClick={() => { play("tick"); buzz(5); setOn(s.id); }} />; })}</div></div>))}
      </div>
      <div className="map-key"><span>Fading</span><i className="cell s1" /><i className="cell s2" /><i className="cell s3" /><i className="cell s4" /><span>Solid</span></div>
      <div className="map-read"><div><h3>{keyName(on)}</h3><p>{m ? `${Math.round(r! * 100)}% likely to come back today. ${m.due <= now ? "Due for a review now." : `Next review ${whenIs(m.due, now)}.`}` : begun.has(on) ? "Started, but not measured yet." : "Not started."}</p></div>
        {begun.has(on) || m ? <Btn small tone="white" onClick={() => startReview(on)}>Review</Btn> : <Btn small tone="white" onClick={() => { play("whoosh"); nav.start({ mode: "lesson", id: `${on}:1` }); }}>Start</Btn>}</div>
    </section>
  );
}

function ShareGut({ cal }: { cal: ReturnType<typeof calibration> }) {
  const look = useHero((h) => h.look), box = useRef<HTMLDivElement>(null), [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true); play("tap");
    try { if ((await shareGut(cal, box.current?.querySelector("svg") ?? null)) === "saved") useNav.getState().open({ toast: "Saved the picture to your downloads." }); }
    catch { useNav.getState().open({ toast: "Couldn't make the picture in this browser." }); }
    setBusy(false);
  };
  return <div className="gut-share"><div ref={box} hidden><Hero look={look} size={330} mood="smug" still /></div><Btn small tone="white" disabled={busy} onClick={() => void go()}>Share my gut check</Btn></div>;
}
