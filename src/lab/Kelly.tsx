import { useRef, useState } from "react";
import { motion } from "motion/react";
import { Btn, Segments, usd } from "../components/ui";
import { buzz, confetti, play } from "../lib/juice";
import { growth, kelly } from "./math";
import { Dial, Notes, Stat, line, money, perc, ticks, useAlive, useWidth } from "./kit";
import { claim, record, useLab } from "./store";

const FLIPS = 50;
const TABLES = { fair: { label: "60% to win", p: 0.6, b: 1, pays: "1 to 1" }, long: { label: "35% to win", p: 0.35, b: 3, pays: "3 to 1" }, sharp: { label: "53% to win", p: 0.53, b: 1, pays: "1 to 1" } } as const;
type TableId = keyof typeof TABLES;
interface Game { you: number[]; full: number[]; half: number[]; stakes: number[]; last: boolean | null; }
const fresh = (): Game => ({ you: [100], full: [100], half: [100], stakes: [], last: null });

export function KellyLab() {
  const [t, setT] = useState<TableId>("fair"), [f, setF] = useState(0.25), [g, setG] = useState(fresh), [peek, setPeek] = useState(false), [busy, setBusy] = useState(false);
  const alive = useAlive(), bet = useRef(f); bet.current = f;
  const best = useLab((s) => s.best.kelly);
  const { p, b, pays } = TABLES[t], k = kelly(p, b), n = g.stakes.length, bank = g.you[n], bust = bank < 1, over = n >= FLIPS || bust;
  const restart = (id = t) => { setT(id); setG(fresh()); setPeek(false); };
  const flip = async (times: number) => {
    setBusy(true); let x = g;
    for (let i = 0; i < times && x.stakes.length < FLIPS && x.you[x.stakes.length] >= 1; i++) {
      const win = Math.random() < p, stake = bet.current, go = (a: number[], q: number) => [...a, a[a.length - 1] * (win ? 1 + q * b : 1 - q)];
      x = { you: go(x.you, stake), full: go(x.full, k), half: go(x.half, k / 2), stakes: [...x.stakes, stake], last: win };
      setG(x); play(win ? "coin" : "tick"); buzz(win ? 10 : 24);
      await new Promise((r) => setTimeout(r, times > 1 ? 130 : 260));
      if (!alive.current) return;
    }
    setBusy(false);
    const m = x.stakes.length, end = x.you[m];
    if (m >= FLIPS || end < 1) { setPeek(true); record("kelly", Math.round(end)); if (end > x.full[m]) { play("win"); confetti(0.7); } else play(end < 1 ? "growl" : "right"); claim("kelly", 15, 10); }
  };
  const avg = n ? g.stakes.reduce((a, c) => a + c, 0) / n : 0;
  return (
    <>
      <div className="lab-cols"><div className="lab-col">
      <section className="card lab-stack">
        <Segments id="kelly" value={t} onChange={(v) => restart(v)} options={(Object.keys(TABLES) as TableId[]).map((id) => ({ id, label: TABLES[id].label }))} />
        <div className="lab-coinrow"><motion.div key={n} className={`lab-coin ${g.last === null ? "" : g.last ? "win" : "lose"}`} initial={n ? { rotateY: 0, y: 0 } : false} animate={{ rotateY: 720, y: [0, -26, 0] }} transition={{ duration: 0.32 }}>{g.last === null ? "?" : g.last ? "Win" : "Lose"}</motion.div>
          <div><span className="muted">Your bankroll</span><strong className="num">{usd(bank)}</strong><small>Flip {n} of {FLIPS}. Pays {pays}, and you win {Math.round(p * 100)}% of the time.</small></div></div>
        <Bank g={g} peek={peek} />
        {!over && <><Dial label="Bet this much of your bankroll" value={f} min={0} max={1} step={0.01} fmt={(v) => `${Math.round(v * 100)}%, ${usd(v * bank)}`} onChange={setF} />
          <div className="two"><Btn full tone="blue" disabled={busy} onClick={() => void flip(1)}>Flip</Btn><Btn full tone="white" disabled={busy} onClick={() => void flip(10)}>Flip 10 times</Btn></div></>}
        {over && <><p>{bust ? `You went bust on flip ${n}. The odds were on your side, but the bets were too big to survive a bad run.` : bank > g.full[n] ? "You beat full Kelly this time. Over many games that takes luck." : `You finished with ${usd(bank)}. Full Kelly made ${usd(g.full[n])} on the very same flips.`} Your average bet was {perc(avg, 0)}. Kelly says {perc(k, 0)}.</p><Btn full onClick={() => restart()}>Play again</Btn></>}
        <div className="lab-stats"><Stat k="Full Kelly bot" v={peek ? money(g.full[n]) : "Hidden"} /><Stat k="Half Kelly bot" v={peek ? money(g.half[n]) : "Hidden"} /><Stat k="Your best finish" v={best === undefined ? "None yet" : money(best)} />{!peek ? <button className="lab-peek" onClick={() => { play("tap"); setPeek(true); }}>Show the bots</button> : <Stat k="Kelly bet" v={perc(k, 1)} />}</div>
      </section>
      </div><div className="lab-col">
      {peek && <Curve p={p} b={b} f={f} k={k} />}
      <Notes teach="Having an edge isn't enough. Bet too little and you crawl, bet too much and you go broke even though you're winning." lie="You know the exact odds here. In real markets you're guessing them, and guessing high makes you overbet. That's why many people use half Kelly or less." />
      </div></div>
    </>
  );
}
function Bank({ g, peek }: { g: Game; peek: boolean }) {
  const [ref, W] = useWidth(), H = 190, all = [...g.you, ...(peek ? [...g.full, ...g.half] : [])].map((v) => Math.max(0.5, v));
  const lo = Math.log10(Math.min(50, ...all) * 0.8), hi = Math.log10(Math.max(200, ...all) * 1.25), X = (i: number) => 4 + (i / FLIPS) * (W - 12), Y = (v: number) => (H - 6) * (1 - (Math.log10(Math.max(0.5, v)) - lo) / (hi - lo));
  const marks = [1, 5, 10, 50, 100, 500, 1000, 5000, 10_000, 100_000, 1e6].filter((v) => Math.log10(v) > lo && Math.log10(v) < hi);
  const draw = (a: number[]) => line(a.map((v, i) => [X(i), Y(v)])), end = g.you.length - 1;
  return <div className="lab-chart" ref={ref}><svg width={W} height={H} role="img" aria-label="Bankroll by flip">
    {marks.filter((v, i) => marks.length < 6 || i % 2 === 0).map((v) => <g key={v}><path d={`M0 ${Y(v)}H${W}`} stroke="var(--line)" strokeWidth={v === 100 ? 2.5 : 1.5} /><text x="2" y={Y(v) - 4}>{money(v)}</text></g>)}
    {peek && <><path d={draw(g.full)} fill="none" stroke="var(--lab-blue)" strokeWidth="2.5" /><path d={draw(g.half)} fill="none" stroke="var(--lab-mint)" strokeWidth="2.5" /></>}
    <path d={draw(g.you)} fill="none" stroke="var(--accent)" strokeWidth="3.5" strokeLinejoin="round" /><circle cx={X(end)} cy={Y(g.you[end])} r="6" fill="var(--accent)" stroke="var(--card)" strokeWidth="3" /></svg>
    <div className="lab-key"><span><i style={{ background: "var(--accent)" }} />You</span>{peek && <><span><i style={{ background: "var(--lab-blue)" }} />Full Kelly</span><span><i style={{ background: "var(--lab-mint)" }} />Half Kelly</span></>}<span className="lab-at">Log scale</span></div></div>;
}
function Curve({ p, b, f, k }: { p: number; b: number; f: number; k: number }) {
  const [ref, W] = useWidth(), H = 180, B = 20, xs = Array.from({ length: 100 }, (_, i) => i / 100), top = growth(k, p, b), hi = top * 1.35, lo = -top * 2.2;
  const X = (x: number) => x * W, Y = (y: number) => Math.min(H - B, Math.max(0, (H - B) * (1 - (y - lo) / (hi - lo)))), v = growth(Math.min(f, 0.999), p, b);
  return <section className="card lab-stack"><h2>Growth for each bet size</h2><div className="lab-chart" ref={ref}><svg width={W} height={H} role="img" aria-label="Long-run growth by bet size">
    <path d={`M0 ${Y(0)}H${W}`} stroke="var(--mute)" strokeWidth="1.5" opacity=".6" /><path d={line(xs.filter((x) => growth(x, p, b) > lo).map((x) => [X(x), Y(growth(x, p, b))]))} fill="none" stroke="var(--lab-lilac)" strokeWidth="4" strokeLinejoin="round" />
    <path d={`M${X(k)} ${Y(top)}V${H - B}`} stroke="var(--lab-blue)" strokeWidth="2" strokeDasharray="4 5" /><circle cx={X(k)} cy={Y(top)} r="6" fill="var(--lab-blue)" stroke="var(--card)" strokeWidth="3" /><circle cx={Math.min(W - 9, Math.max(9, X(f)))} cy={Y(v)} r="8" fill="var(--accent)" stroke="var(--card)" strokeWidth="3" />
    {ticks(0, 1, 4).map((x) => <text key={x} x={Math.min(W - 18, Math.max(10, X(x)))} y={H - 4} textAnchor="middle">{perc(x, 0)}</text>)}</svg></div>
    <p>{v > 0 ? `Betting ${perc(f, 0)} grows your money about ${perc(Math.exp(v) - 1, 2)} per flip in the long run.` : f > 0 ? `Betting ${perc(f, 0)} shrinks your money over time, even though every flip favours you.` : "Betting nothing grows nothing."} The peak is at {perc(k, 1)}.</p></section>;
}
