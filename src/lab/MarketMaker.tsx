import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Btn, usd } from "../components/ui";
import { buzz, confetti, play } from "../lib/juice";
import { gauss, makerPnl, newMaker, type Maker } from "./math";
import { LIMIT, STEPS, cents as r2, makerStep, quote, type Print } from "./makerGame";
import { Dial, Notes, Stat, line, useWidth } from "./kit";
import { claim, record, useLab } from "./store";

const SECS = 60, DT = 100, WINDOW = 200;
interface Fill extends Print { i: number; }
interface Sim { m: Maker; i: number; seen: number[]; truth: number[]; bids: number[]; asks: number[]; fills: Fill[]; peak: number; }
const fresh = (): Sim => ({ m: newMaker(100), i: 0, seen: [100], truth: [100], bids: [], asks: [], fills: [], peak: 0 });

export function MarketMaker() {
  const [half, setHalf] = useState(0.12), [lean, setLean] = useState(0), [on, setOn] = useState(false), [, draw] = useState(0);
  const sim = useRef(fresh()), q = useRef({ half, lean }); q.current = { half, lean };
  const best = useLab((s) => s.best.maker), old = useRef<number | undefined>(undefined);
  const s = sim.current, m = s.m, pnl = makerPnl(m), over = s.i >= STEPS, left = Math.max(0, SECS - Math.floor((s.i * DT) / 1000));

  useEffect(() => {
    if (!on) return;
    const z = gauss(Math.random);
    const step = () => {
      const x = sim.current; if (x.i >= STEPS) return;
      const { m, bid, ask, fills } = makerStep(x.m, q.current.half, q.current.lean, Math.random, z);
      for (const f of fills) { x.fills.push({ i: x.i + 1, ...f }); play("tick"); buzz(6); }
      x.m = m; x.i++; x.seen.push(m.seen); x.truth.push(m.truth); x.bids.push(bid); x.asks.push(ask); x.peak = Math.max(x.peak, Math.abs(m.inv));
      if (x.i >= STEPS) {
        setOn(false); const p = makerPnl(m), top = record("maker", r2(p)); play(p > 0 ? "win" : "growl"); if (p > 0) confetti(top ? 1 : 0.5);
        if (x.fills.length >= 5) claim("maker", 20, 12);
      }
    };
    // Follow the clock, so a slow phone still gets sixty seconds. A hidden tab pauses the game.
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now(), n = Math.floor((now - last) / DT);
      if (document.hidden || n > 20) { last = now; return; }
      last += n * DT; for (let k = 0; k < n; k++) step();
      if (n) draw((v) => v + 1);
    }, DT / 2);
    return () => clearInterval(timer);
  }, [on]);

  const start = () => { old.current = best; sim.current = fresh(); setLean(0); play("bell"); setOn(true); };
  const { bid, ask } = quote(m.seen, half, lean);
  return (
    <>
      <div className="lab-cols"><div className="lab-col">
      <section className="card lab-stack">
        <div className="lab-now"><div><span>{over ? "Final profit" : "Profit so far"}</span><b className={`num ${pnl >= 0 ? "up" : "down"}`}>{pnl >= 0 ? "+" : ""}{usd(r2(pnl))}</b></div><div className="lab-timer num">{left}s</div></div>
        <Tape s={s} half={half} lean={lean} over={over} />
        <div className="lab-quotes"><div><span>You buy at</span><b className="num">{usd(bid)}</b></div><div><span>You sell at</span><b className="num">{usd(ask)}</b></div></div>
        <div className="lab-inv"><span>Shares held <b className="num">{m.inv > 0 ? "+" : ""}{m.inv}</b></span><div role="meter" aria-label="Shares held" aria-valuenow={m.inv} aria-valuemin={-LIMIT} aria-valuemax={LIMIT}><i className={Math.abs(m.inv) > 8 ? "hot" : ""} style={m.inv >= 0 ? { left: "50%", width: `${(m.inv / LIMIT) * 50}%` } : { right: "50%", width: `${(-m.inv / LIMIT) * 50}%` }} /></div></div>
        <Btn full tone="blue" disabled={on} onClick={start}>{on ? "You're open" : over ? "Trade another minute" : "Open for business"}</Btn>
        {!on && !over && <p className="muted">Quote a price to buy and a price to sell for 60 seconds. Earn the gap, but watch what you're left holding. You can hold up to {LIMIT} shares either way.</p>}
        <Dial label="Distance from middle" value={half} min={0.01} max={0.5} step={0.01} fmt={(v) => `${Math.round(v * 100)}¢`} onChange={setHalf} />
        <Dial label="Lean both prices" value={lean} min={-0.3} max={0.3} step={0.01} fmt={(v) => (Math.abs(v) < 0.005 ? "Centred" : `${Math.round(Math.abs(v) * 100)}¢ ${v > 0 ? "up, buy more" : "down, sell more"}`)} onChange={setLean} />
      </section>
      </div><div className="lab-col">
      <AnimatePresence>{over && <motion.section className="card lab-stack" initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }}><h2>{pnl > 15 ? "The floor knows your name" : pnl > 6 ? "A solid minute" : pnl > 0 ? "You kept the lights on" : m.adverse < m.drift ? "The smart money ate you" : "Your leftovers sank you"}</h2>
        <div className="lab-stats"><Stat k="Earned from the gap" v={usd(m.edge)} tone="up" /><Stat k="Lost to informed traders" v={usd(m.adverse)} tone={m.adverse < 0 ? "down" : "up"} /><Stat k="Price moves on shares held" v={usd(m.drift)} tone={m.drift < 0 ? "down" : "up"} /><Stat k="Trades" v={m.fills} sub={`${s.fills.filter((f) => f.smart).length} knew more than you`} /></div>
        <p>{m.adverse < -m.edge * 0.8 ? "Informed traders took most of your gap. A wider quote makes them pay more." : s.peak >= 10 ? `You held up to ${s.peak} shares at once. Lean your prices sooner to get back to zero.` : m.fills < 40 ? "You traded very little. A tighter quote brings in more customers." : "Good balance. You kept your holdings small and got paid for the risk."} The blue line shows the true value you couldn't see.</p>
        <p className="muted">{old.current === undefined ? "That's your first score to beat." : pnl > old.current ? "That's your best minute yet." : `Your best is ${usd(old.current)}.`}</p></motion.section>}</AnimatePresence>
      <Notes teach="Market makers earn the gap between buying and selling. Their enemies are traders who know more, and stock they can't get rid of." lie="Real markets have rivals, queues and fees, and orders arrive in bursts. Here you're the only quote in town." />
      </div></div>
    </>
  );
}
function Tape({ s, half, lean, over }: { s: Sim; half: number; lean: number; over: boolean }) {
  const [ref, W] = useWidth(), H = 200, a = over ? 0 : Math.max(0, s.seen.length - WINDOW), n = over ? s.seen.length : WINDOW, view = s.seen.slice(a), tr = s.truth.slice(a);
  const all = [...view, ...(over ? tr : [])], now = view[view.length - 1], mid = (Math.min(...all) + Math.max(...all)) / 2, span = Math.max(0.7, (Math.max(...all) - Math.min(...all)) / 2 + 0.35, half + Math.abs(lean) + 0.1);
  const X = (i: number) => (i / (n - 1)) * (W - 14) + 4, Y = (v: number) => H * (1 - (v - mid + span) / (2 * span)), draw = (v: number[]) => line(v.map((y, i) => [X(i), Y(y)]));
  const b = s.bids.slice(a), k = s.asks.slice(a);
  return <div className="lab-chart" ref={ref}><svg width={W} height={H} role="img" aria-label="Price with your quotes">
    {b.length > 1 && <path d={`${draw(b)}L${[...k].reverse().map((y, i) => `${X(k.length - 1 - i).toFixed(1)} ${Y(y).toFixed(1)}`).join("L")}Z`} fill="var(--lab-line)" opacity=".16" />}
    {over && <path d={draw(tr)} fill="none" stroke="var(--lab-blue)" strokeWidth="2" opacity=".9" />}<path d={draw(view)} fill="none" stroke="var(--ink)" strokeWidth="2.5" strokeLinejoin="round" />
    {s.fills.filter((f) => f.i >= a).map((f, i) => <circle key={i} cx={X(f.i - a)} cy={Y(f.px)} r={over ? 3 : 5} fill={f.side > 0 ? "var(--lab-up)" : "var(--lab-pink)"} stroke="var(--card)" strokeWidth={over ? 1 : 2} />)}
    {!over && <><path d={`M${X(view.length - 1)} ${Y(now - half + lean)}H${W}M${X(view.length - 1)} ${Y(now + half + lean)}H${W}`} stroke="var(--lab-line)" strokeWidth="2.5" /><circle cx={X(view.length - 1)} cy={Y(now)} r="6" fill="var(--ink)" stroke="var(--card)" strokeWidth="3" /></>}
  </svg><div className="lab-key"><span><i style={{ background: "var(--lab-up)" }} />You bought</span><span><i style={{ background: "var(--lab-pink)" }} />You sold</span><span className="lab-at">Middle <b className="num">{usd(now)}</b></span></div></div>;
}
