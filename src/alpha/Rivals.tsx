import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { Cast, CAST, type Who } from "../components/Cast";
import { Btn, glide, pop } from "../components/ui";
import { Bolt, Check, Cheddar, Play } from "../components/Icons";
import { Hero } from "../hero/Hero";
import { useHero } from "../hero/store";
import { useWidth } from "../lab/kit";
import { buzz, confetti, isCalm, play } from "../lib/juice";
import { AlphaBox } from "./AlphaBox";
import { FOES, foeOf, race, type Race } from "./foes";
import { Oops } from "./lang";
import { problem } from "./help";
import { reportOf } from "./runs";
import { endRace, useAlpha, type Pay } from "./store";
import "./school.css";

const num = (n: number) => n.toFixed(2).replace("-", "−"), H = 210, PAD = 26, SECS = 4.2;
/** Both lines run through the hidden year together. A cover slides off the chart, so nothing is redrawn while it plays. */
function Track({ r, who, onEnd }: { r: Race; who: Who; onEnd: () => void }) {
  const [ref, W] = useWidth(), look = useHero((h) => h.look), cover = useRef<HTMLElement>(null), me = useRef<HTMLSpanElement>(null), foe = useRef<HTMLSpanElement>(null), end = useRef(onEnd), ran = useRef<Race | null>(null), n = r.mine.length - 1, all = [...r.mine, ...r.theirs], lo = Math.min(...all), hi = Math.max(...all), wide = Math.max(60, W - 44), X = (i: number) => (i / n) * wide, Y = (v: number) => PAD + (1 - (v - lo) / (hi - lo || 1)) * (H - PAD * 2), path = (l: number[]) => `M${l.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join("L")}`; end.current = onEnd;
  useEffect(() => {
    let id = 0, month = 0, over = false; const t0 = performance.now(), put = (k: number) => { const f = k * n, i = Math.min(n, Math.floor(f)), at = (l: number[]) => l[i] + ((l[i + 1] ?? l[i]) - l[i]) * (f - i), x = X(f); if (cover.current) cover.current.style.transform = `translateX(${x}px)`; for (const [el, l] of [[me, r.mine], [foe, r.theirs]] as const) if (el.current) el.current.style.transform = `translate(${x - 4}px, ${Y(at(l)) - 19}px)`; };
    const finish = () => { if (over) return; over = true; ran.current = r; put(1); end.current(); }; if (isCalm() || ran.current === r) { finish(); return; } const go = (t: number) => { const k = Math.min(1, (t - t0) / (SECS * 1000)); put(k); const m = Math.floor(k * 12); if (m > month && m < 12) { month = m; play("tick", Math.min(7, m >> 1)); } if (k < 1) id = requestAnimationFrame(go); else finish(); }; id = requestAnimationFrame(go); return () => cancelAnimationFrame(id);
  }, [r, W]);
  return <div className="tp-track" ref={ref} role="img" aria-label={`The hidden year. Your line ends at ${num(r.mine[n])} and ${CAST[who].name}'s at ${num(r.theirs[n])}, both starting from 1.`}><svg width={W} height={H} aria-hidden="true"><line x1={0} x2={wide} y1={Y(1)} y2={Y(1)} className="al-one" /><path d={path(r.theirs)} className="al-line exam" /><path d={path(r.mine)} className="al-line" /></svg><i ref={cover} /><span ref={foe} className="foe"><Cast who={who} size={38} /></span><span ref={me}><Hero look={look} size={38} bust still /></span></div>;
}

export function Rivals() {
  const st = useAlpha(), [who, setWho] = useState<Who>(() => (FOES.find((f) => !st.beat[f.who]) ?? FOES[0]).who), [src, setSrc] = useState(st.raceSrc || "rank(value)"), [r, setR] = useState<Race | null>(null), [over, setOver] = useState(false), [pay, setPay] = useState<Pay | null>(null), [err, setErr] = useState<Oops | null>(null), [warm, setWarm] = useState<{ src: string; sharpe: number } | null>(null), f = foeOf(who), name = CAST[who].name, met = !!st.met[who], n = Object.keys(st.beat).length, ready = useMemo(() => !!src.trim() && !problem(src), [src]);
  const attempt = (go: () => void) => { setErr(null); try { go(); } catch (e) { if (!(e instanceof Oops)) throw e; setErr(e); play("wrong"); } }, clear = () => { setR(null); setOver(false); setPay(null); };
  const start = () => attempt(() => { const x = race(src, who); clear(); if (x.empty) throw new Oops("That gives every company the same score, so it never buys anything", 0, src.length); buzz("press"); play("go"); setR(x); });
  const done = () => { if (!r || over) return; setOver(true); setPay(endRace(who, f.level, r.won, src, r.mySharpe)); play(r.won ? "win" : r.tie ? "pop" : "wrong"); if (r.won) confetti(1); };
  return <><div className="tp-foes" role="radiogroup" aria-label="Pick a rival">{FOES.map((x) => <button key={x.who} role="radio" aria-checked={x.who === who} className={x.who === who ? "on" : ""} onClick={() => { play("tick"); setWho(x.who); clear(); }}><Cast who={x.who} size={62} /><b>{CAST[x.who].name}</b><small>{st.beat[x.who] ? <><Check size={14} /> Beaten</> : `Level ${x.level}`}</small></button>)}</div>
    <section className="card al-mission tp-card"><div className="tp-say"><Cast who={who} size={74} mad={over && !!r?.won} /><div><h2>{name}</h2><p>{f.idea}</p></div></div>{met && <div><small className="tp-small">What {name} runs</small><p className="al-hint tp-peek" translate="no">{f.src}</p></div>}
      <AlphaBox label="Your signal for the race" value={src} onChange={(v) => { setSrc(v); setErr(null); }} err={err} keys={["rank(", "value", "profit", "sector_neutral(", "delay(", "ts_mean(", "returns"]} onRun={start} />
      <div className="al-go"><Btn big full disabled={!ready || (!!r && !over)} onClick={start}><Play size={20} /> {r && !over ? "Racing" : "Race"}</Btn><button className="al-help ripple" disabled={!ready} onClick={() => attempt(() => { const x = reportOf(src).train.sharpe; setWarm({ src, sharpe: x }); play("pop"); })}>Warm up</button></div>
      {warm?.src === src && <p className="al-words" role="status">In the three practice years, your line has a Sharpe of {num(warm.sharpe)}. That's what it earned for each unit of wobble. The race uses a different year.</p>}
      {r && <><Track r={r} who={who} onEnd={done} /><p className="tp-legend"><span><i /> You</span><span><i className="foe" /> {name}</span><small>The hidden year, after trading costs</small></p></>}
      {r && over && <motion.div className={`al-say ${r.won ? "ok" : ""}`} role="status" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={pop}><b>{r.won ? `You beat ${name}` : r.tie ? "A dead heat" : `${name} wins this one`}</b><p className="num">Your Sharpe {num(r.mySharpe)}, theirs {num(r.theirSharpe)}.{r.mySharpe < 0 && r.won ? " You both lost money. You lost it more slowly." : ""}{r.tie ? " That's the same result. Try something of your own." : ""}</p><p>{f.lesson}</p>{pay && <p className="tp-pay num"><Bolt size={16} />+{pay.xp} <Cheddar size={16} />+{pay.cheddar}</p>}</motion.div>}
      {r && over && r.won && f.level < FOES.length && <Btn full tone="good" onClick={() => { play("go"); setWho(FOES[f.level].who); clear(); }}>Next rival</Btn>}</section>
    {st.races > 0 && <motion.p className="tp-intro" initial={false} transition={glide}>{n} of {FOES.length} beaten. You've looked at the hidden year {st.races === 1 ? "once" : `${st.races} times`}. {st.races > 5 ? "Try enough lines on the same year and one will win by luck, so trust a late win less." : "Each look makes it a little less hidden. Real teams try to look once."}</motion.p>}</>;
}
