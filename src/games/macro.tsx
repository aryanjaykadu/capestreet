import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Btn, Segments, glide } from "../components/ui";
import { Slider } from "../m3/Slider";
import { buzz, play } from "../lib/juice";
import { After, Board, Dock, Grip, Hud, cash, path, scale, staged, tall, useDrag, useRun, type GameProps, type Rounds } from "./kit";
import { cool, hit } from "./heat";
import { bond, clamp, dcf, duration, econScore, mean, quarter, type Econ } from "./logic";
import { MESSAGES } from "./messages";

/* ---- Rate seesaw: rates go up, bond prices go down, and long planks swing further ---- */
export const Seesaw = staged(SeesawRound, 2, 5);
function SeesawRound({ r, lv, brief, g }: GameProps & { g: Rounds }) {
  const H = useMemo(() => tall(480, brief, 262, 380), []), q = useMemo(() => { const years = r.of(g.i % 2 ? [20, 30] : lv > 8 ? [3, 7, 10] : [2, 5, 10]), was = r.int(3, 6), now = clamp(was + r.of([-2, -1, 1, 2]), 1, 9), price = bond(was, years, now); return { years, was, now, price, dur: duration(was, years, was) }; }, []);
  const [guess, setGuess] = useState(100), [go, setGo] = useState(false), t = useRun(go, 1.1, () => g.mark(clamp(1 - (Math.abs(guess - q.price) - 2) / 14), `It lands at ${cash(q.price, 0)}. This bond's duration is about ${q.dur.toFixed(1)}, so a 1% rate move shifts its price roughly ${q.dur.toFixed(0)}% the other way. New bonds pay ${q.now}%, so yours at ${q.was}% ${q.now > q.was ? "is worth less" : "is worth more"}.`));
  const Y = scale(50, 150, H - 26, 30), I = scale(H - 26, 30, 50, 150), mid = Y(100), len = 70 + Math.min(30, q.years) * 2.6, px = 146, ex = px + len, at = go ? 100 + (q.price - 100) * (1 - Math.cos(t * Math.PI)) / 2 : guess, rate = go ? q.was + (q.now - q.was) * t : q.was, ry = mid + ((mid - Y(at))) * (76 / len);
  const drag = useDrag((_, y) => setGuess(Math.round(clamp(I(y), 52, 148))), () => play("tick"), !go);
  return (
    <Board>
      <div className="gm-brief"><b>You own a {q.years}-year bond paying {q.was}%, worth $100. Rates go from {q.was}% to {q.now}%. Where does its price land?</b></div>
      <svg className="gm-art" viewBox={`0 0 360 ${H}`} {...drag}>
        {[60, 80, 100, 120, 140].map((v) => <g key={v}><path d={`M${px + 20} ${Y(v)}H352`} stroke="var(--line)" strokeWidth="1.500" strokeDasharray={v === 100 ? "0" : "3 6"} /><text x="352" y={Y(v) - 5} textAnchor="end" className="gm-t s">${v}</text></g>)}
        <path d={`M${px} ${mid + 2}L${px - 34} ${H - 12}H${px + 34}Z`} fill="var(--b)" /><path d={`M${px - 76} ${ry}L${ex} ${Y(at)}`} stroke="var(--h)" strokeWidth="13" strokeLinecap="round" />
        <g transform={`translate(${px - 76} ${ry})`}><circle r="29" cy="-34" fill="var(--butter-b)" /><text textAnchor="middle" y="-29" className="gm-t" style={{ fill: "var(--butter-bt)", fontSize: 15 }}>{rate.toFixed(1)}%</text></g><text x={px - 76} y={Math.min(H - 6, ry + 28)} textAnchor="middle" className="gm-t s">Rates</text>
        <g transform={`translate(${ex} ${Y(at)})`}><rect x="-30" y="-52" width="60" height="42" rx="13" fill="var(--b)" /><text textAnchor="middle" y="-25" className="gm-t" style={{ fill: "var(--bt)", fontSize: 15 }}>${Math.round(at)}</text></g>
        {go && <path d={`M${ex - 22} ${Y(guess)}h44`} stroke="var(--ink)" strokeWidth="3" strokeDasharray="4 4" />}<Grip x={ex} y={Y(guess)} label="Bond price" value={cash(guess)} nudge={(d) => setGuess(clamp(guess + d, 52, 148))} off={go} />
      </svg>
      {!go && <Dock>{g.pips()}<div className="gm-line"><span>Drag the plank. Longer bonds have longer planks.</span><b className="num">{cash(guess)}</b></div><Btn full tone="hue" onClick={() => { play("go"); setGo(true); }}>Move rates to {q.now}%</Btn></Dock>}
      <After rounds={g} />
    </Board>
  );
}

/* ---- Run the central bank: one lever, slow effects ---- */
const NEWS = [
  { t: "Oil jumps 40% after a pipeline blast.", price: 1.7, demand: -0.3 }, { t: "The government mails everyone a cheque.", price: 0.2, demand: 1.7 }, { t: "A big bank wobbles. Lending freezes.", price: -0.2, demand: -2 },
  { t: "A bumper harvest. Food gets cheaper.", price: -0.9, demand: 0.2 }, { t: "The currency slides, so imports cost more.", price: 1.1, demand: 0.2 }, { t: "Tech firms announce mass layoffs.", price: -0.1, demand: -1.4 },
  { t: "House prices are up 20% in a year.", price: 0.4, demand: 1.2 }, { t: "A quiet month. Nobody calls.", price: 0, demand: 0 }, { t: "Shipping snarls at every major port.", price: 1.4, demand: -0.2 }, { t: "Confidence is at a ten-year high.", price: 0.2, demand: 1 },
];
export function Banker({ r, lv, brief, onEnd }: GameProps) {
  const H = useMemo(() => tall(560, brief, 206), []), n = brief ? 6 : 12, news = useMemo(() => r.mix([...NEWS, ...NEWS]).slice(0, n), []), first = useMemo<Econ>(() => ({ inflation: r.of([2.4, 4.5, 6]) + (lv > 10 ? 1 : 0), jobs: 4.4, gap: r.of([0.4, 1, -0.6]), rate: 3 }), []);
  const [log, setLog] = useState<Econ[]>([first]), [rate, setRate] = useState(3), i = log.length - 1, e = log[i], over = i >= n, X = scale(0, n, 14, 330), Y = scale(-1, 11, H - 10, 12), marks = log.slice(1).map(econScore);
  const meet = () => { const s = quarter(e, rate, news[i]); setLog([...log, s]); if (econScore(s) > 0.6) hit(econScore(s)); else cool(); play(econScore(s) > 0.7 ? "coin" : "tick"); buzz(10); if (i + 1 >= n) play("time"); };
  const line = (k: "inflation" | "jobs" | "rate", c: string, w: number, dash = "") => <path d={path(log.map((x, a) => [X(a), Y(clamp(x[k], -1, 11))]))} fill="none" stroke={c} strokeWidth={w} strokeDasharray={dash} strokeLinejoin="round" strokeLinecap="round" />;
  const end = () => { const s = mean(marks), hot = e.inflation > 3.5, cold = e.jobs > 6; onEnd(clamp(s * 1.12), `Inflation ended at ${e.inflation.toFixed(1)}% and unemployment at ${e.jobs.toFixed(1)}%. ${hot ? "Prices are still running. Raising earlier costs fewer jobs than raising late." : cold ? "You beat inflation by breaking the job market. Rates bite months after you set them, so it's easy to go too far." : "A soft landing. You moved before the numbers forced you to, which is most of the job."}`); };
  return (
    <Board>
      <Hud items={[["Inflation", `${e.inflation.toFixed(1)}%`, Math.abs(e.inflation - 2) < 1 ? "up" : "down"], ["Unemployment", `${e.jobs.toFixed(1)}%`, e.jobs < 5.5 ? "up" : "down"], ["Meeting", `${Math.min(n, i + 1)} of ${n}`]]} />
      <svg className="gm-art" viewBox={`0 0 360 ${H}`}>
        <rect x="14" width="316" y={Y(3)} height={Y(1) - Y(3)} fill="var(--up)" opacity=".14" rx="6" />{[0, 2, 5, 10].map((v) => <text key={v} x="356" y={Y(v) + 4} textAnchor="end" className="gm-t s">{v}%</text>)}<text x="18" y={Y(2) + 4} className="gm-t s">Goal: 2%</text>
        {line("rate", "var(--mute)", 2, "2 6")}{line("jobs", "var(--butter-h)", 3.5)}{line("inflation", "var(--h)", 4.5)}<circle cx={X(i)} cy={Y(clamp(e.inflation, -1, 11))} r="7" fill="var(--h)" /><circle cx={X(i)} cy={Y(clamp(e.jobs, -1, 11))} r="6" fill="var(--butter-h)" />
      </svg>
      <div className="gm-key"><span style={{ "--k": "var(--h)" } as never}>Inflation</span><span style={{ "--k": "var(--butter-h)" } as never}>Unemployment</span><span style={{ "--k": "var(--mute)" } as never}>Your rate</span></div>
      <AnimatePresence mode="wait">{!over && <motion.div key={i} className="slip" initial={{ x: 50, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -50, opacity: 0 }} transition={glide}><div><small>This quarter's news</small><h3>{news[i].t}</h3></div></motion.div>}</AnimatePresence>
      <Dock>{over ? <Btn full tone="hue" onClick={end}>Face the press</Btn> : <><div className="gm-line"><span>{rate > e.rate ? "Raise the rate to" : rate < e.rate ? "Cut the rate to" : "Hold the rate at"}</span><b className="num">{rate.toFixed(2)}%</b></div><Slider size="l" aria-label="Interest rate" value={rate} min={0} max={14} step={0.25} onChange={(_, v) => setRate(v)} bubble={(v) => `${v.toFixed(2)}%`} color="var(--h)" /><Btn full tone="hue" onClick={meet}>Announce it</Btn></>}</Dock>
    </Board>
  );
}

/* ---- What's priced in: find the growth a share price already believes ---- */
export const Belief = staged(BeliefRound, 2, 4);
function BeliefRound({ r, lv, brief, g }: GameProps & { g: Rounds }) {
  const H = useMemo(() => tall(540, brief, 226), []), F = H - 36, q = useMemo(() => { const cashNow = r.int(2, 8), rate = r.int(8, 11), hidden = r.int(2, 18), price = Math.round(dcf(cashNow, hidden, rate).total), gap = r.of([-7, -6, 0, 6, 8]), past = clamp(hidden + gap, 0, 24); return { cashNow, rate, hidden, price, past, verdict: hidden - past > 3 ? "high" : past - hidden > 3 ? "low" : "fair", name: r.of(["Orbit Chips", "Kite Foods", "Lotus Pharma", "Peak Motors", "Mango Media"]) }; }, []);
  const [grow, setGrow] = useState(1), [locked, setLocked] = useState(false), [say, setSay] = useState<"" | "low" | "fair" | "high">(""), v = dcf(q.cashNow, grow, q.rate), hide = lv > 12 && !locked, top = Math.max(v.end, ...v.bars, q.price * 0.2), Y = scale(0, top * 1.05, 0, F - 18), off = v.total / q.price - 1;
  const finish = () => { const err = Math.abs(grow - q.hidden), s = clamp(1 - (err - 1) / 6) * 0.5 + (say === q.verdict ? 0.5 : 0); g.mark(s, `At ${cash(q.price)}, the market is betting on about ${q.hidden}% growth a year for ten years. ${q.name} has managed ${q.past}%. ${q.verdict === "high" ? "That's a lot to live up to, so good news may already be in the price." : q.verdict === "low" ? "Expectations are low, so it only has to keep doing what it does." : "The price and the record agree."} Instead of asking what it's worth, ask what you'd have to believe.`); };
  return (
    <Board>
      <Hud items={[["Share price", cash(q.price)], ["Cash per share", cash(q.cashNow)], ["Your return", `${q.rate}%`]]} />
      <svg className="gm-art" viewBox={`0 0 360 ${H}`}>
        {v.bars.map((b, i) => <g key={i}><motion.rect initial={false} animate={{ y: F - Y(b), height: Math.max(3, Y(b)) }} transition={glide} x={12 + i * 25} width="20" rx="6" fill="var(--h)" /><text x={22 + i * 25} y={F + 16} textAnchor="middle" className="gm-t s">{i + 1}</text></g>)}
        <motion.rect initial={false} animate={{ y: F - Y(v.end), height: Math.max(3, Y(v.end)) }} transition={glide} x="270" width="78" rx="14" fill="var(--butter-b)" /><text x="309" y={F + 16} textAnchor="middle" className="gm-t s">After year 10</text><text x="12" y={F + 31} className="gm-t s">Each year's cash, in today's money</text>
      </svg>
      {!hide && <div className="tank"><motion.i animate={{ scaleX: clamp(v.total / (q.price * 1.6)) }} transition={glide} style={{ background: Math.abs(off) < 0.06 ? "var(--up-soft)" : undefined }} /><s style={{ left: `${100 / 1.6}%` }} /><span>Adds up to</span><b className="num">{cash(v.total)}</b></div>}
      {!g.last && <Dock>{g.pips()}{!locked ? <><div className="gm-line"><span>Growth each year, for ten years</span><b className="num">{grow}%</b></div><Slider size="m" aria-label="Growth a year" value={grow} min={0} max={24} onChange={(_, n) => setGrow(n)} bubble={(n) => `${n}%`} color="var(--h)" /><p className="gm-tip">Find the growth that makes the total match the price</p><Btn full tone="hue" onClick={() => { play("tap"); setLocked(true); }}>That's what the price believes</Btn></>
        : <><p className="gm-tip"><b>{q.name} has grown {q.past}% a year so far.</b> The price needs about {q.hidden}%. What do you make of it?</p><Segments value={say} onChange={setSay} label="Your verdict" options={[{ id: "low", label: "Too gloomy" }, { id: "fair", label: "About right" }, { id: "high", label: "Too hopeful" }]} /><Btn full tone="hue" disabled={!say} onClick={finish}>Make the call</Btn></>}</Dock>}
      <After rounds={g} />
    </Board>
  );
}

/* ---- Scam inbox: tap what's wrong, then decide ---- */
export const Inbox = staged(InboxRound, 2, 5);
let dealt: number[] = [];
function InboxRound({ r, g }: GameProps & { g: Rounds }) {
  const q = useMemo(() => { if (g.i === 0 || !dealt.length) { const bad = r.mix(MESSAGES.map((_, i) => i).filter((i) => MESSAGES[i].scam)), good = r.mix(MESSAGES.map((_, i) => i).filter((i) => !MESSAGES[i].scam)); dealt = [...r.mix([bad[0], bad[1], good[0]]).slice(0, 2), ...r.mix([bad[2], bad[3], good[1]])]; } return MESSAGES[dealt[g.i % dealt.length]]; }, []);
  const [on, setOn] = useState<number[]>([]), done = !!g.last, flags = q.parts.map((p, i) => (typeof p === "string" ? -1 : p[1] ? i : -1)).filter((i) => i >= 0);
  const call = (scam: boolean) => { const hits = on.filter((i) => flags.includes(i)).length, wrong = on.length - hits, right = scam === q.scam, s = right ? (q.scam ? 0.5 + 0.5 * clamp((hits - wrong * 0.5) / flags.length) : clamp(1 - on.length * 0.25)) : 0; g.mark(s, `${q.scam ? "It's a scam." : "It's genuine."} ${q.why}`); };
  return (
    <Board>
      <div className="phone"><header><span>{q.from.slice(0, 1)}</span><div><b>{q.from}</b><small>{q.via}</small></div></header>
        <motion.div className="msg" initial={{ scale: 0.86, y: 20, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} transition={glide}>{q.parts.map((p, i) => typeof p === "string" ? <span key={i}>{p}</span>
          : <button key={i} disabled={done} aria-pressed={on.includes(i)} className={`${on.includes(i) ? "on" : ""} ${done ? (p[1] ? "flag" : on.includes(i) ? "miss" : "") : ""}`} onClick={() => { play("tick"); buzz(6); setOn(on.includes(i) ? on.filter((x) => x !== i) : [...on, i]); }}>{p[0]}</button>)}</motion.div></div>
      {!done && <Dock>{g.pips()}<p className="gm-tip">Tap every part that worries you, then decide</p><div className="two"><Btn tone="bad" quiet onClick={() => call(true)}>It's a scam</Btn><Btn tone="good" quiet onClick={() => call(false)}>It's genuine</Btn></div></Dock>}
      <After rounds={g} />
    </Board>
  );
}
