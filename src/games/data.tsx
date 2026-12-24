import { useEffect, useMemo, useRef, useState } from "react";
import { Reorder, motion } from "motion/react";
import { Btn, glide } from "../components/ui";
import { Slider } from "../m3/Slider";
import { buzz, isCalm, play } from "../lib/juice";
import { After, Board, Dock, Grip, Hud, cash, path, scale, staged, tall, useDrag, type GameProps, type Rounds } from "./kit";
import { cool, hit } from "./heat";
import { bond, clamp, cloud, corr, flagged, kelly, order } from "./logic";
import type { Rng } from "../tracks/kit";

/* ---- False alarm: 400 people, one imperfect test ---- */
const TALES = [
  { what: "payments", rare: "fraud", one: "it really is fraud", verb: "flags", who: "A fraud filter" }, { what: "companies", rare: "about to go bust", one: "it really goes bust", verb: "flags", who: "A credit model" },
  { what: "trading days", rare: "real crashes", one: "a crash really comes", verb: "warns about", who: "A crash signal" }, { what: "borrowers", rare: "going to default", one: "they really default", verb: "flags", who: "A loan app" },
];
export const Crowd = staged(CrowdRound, 2, 4);
function CrowdRound({ r, lv, g }: GameProps & { g: Rounds }) {
  const q = useMemo(() => { const t = TALES[(g.i + r.int(0, 3)) % 4], base = r.of(lv > 8 ? [0.02, 0.03, 0.05, 0.1] : [0.05, 0.1, 0.2]), hit = r.of([0.8, 0.9, 0.95]), alarm = r.of([0.05, 0.1, 0.15]); return { ...t, base, hit, alarm, ...flagged(400, base, hit, alarm), mess: r.mix(Array.from({ length: 400 }, (_, i) => i)) }; }, []);
  const [guess, setGuess] = useState(50), [stage, setStage] = useState(0), n = q.real + q.fake;
  const spot = (k: number) => { const i = q.mess[k]; return { x: 14 + (i % 20) * 17.45, y: 14 + Math.floor(i / 20) * 15.6 }; };
  // Real hits come first, then missed ones, then false alarms, then everyone else.
  const kind = (k: number) => (k < q.real ? "hit" : k < q.bad ? "miss" : k < q.bad + q.fake ? "fake" : "calm");
  const pack = (k: number) => { const t = kind(k), j = t === "hit" ? k : q.real + k - q.bad; return { x: 17 + (j % 16) * 21.6, y: 66 + Math.floor(j / 16) * 21.6 }; };
  const show = () => { play("go"); setStage(1); setTimeout(() => { setStage(2); play("pow"); }, isCalm() ? 50 : 900); setTimeout(() => g.mark(clamp(1 - (Math.abs(guess / 100 - q.share) - 0.06) / 0.3), `${q.real} of the ${n} ${q.what} it ${q.verb} are ${q.rare}. That's ${Math.round(q.share * 100)}%. ${q.share < 0.5 ? "Most alarms are false, because the harmless ones outnumber the bad ones so heavily." : "The rarer the thing you're hunting, the worse this number gets."}`), isCalm() ? 100 : 1900); };
  return (
    <Board>
      <div className="gm-brief"><b>{q.who} checks 400 {q.what}. {Math.round(q.base * 100)}% are {q.rare}. It catches {Math.round(q.hit * 100)}% of those, and wrongly {q.verb} {Math.round(q.alarm * 100)}% of the rest.</b></div>
      <svg className="gm-art" viewBox="0 0 360 324" role="img" aria-label={`400 ${q.what}`}>
        {stage === 2 && <text x="10" y="36" className="gm-t">{n} flagged: {q.real} real, {q.fake} false alarms</text>}
        {Array.from({ length: 400 }, (_, k) => { const t = kind(k), f = t === "hit" || t === "fake", p = stage === 2 && f ? pack(k) : spot(k); return <circle key={k} className="dot" r={stage === 2 && f ? 9 : 5.4} style={{ transform: `translate(${p.x}px, ${p.y}px)`, transitionDelay: `${(k % 40) * 8}ms`, opacity: stage === 2 && !f ? 0 : stage === 1 && !f ? 0.25 : 1, fill: stage === 0 ? "var(--mute)" : t === "hit" ? "var(--down)" : t === "fake" ? "var(--butter-b)" : "var(--mute)" }} />; })}
      </svg>
      {stage === 0 && <Dock>{g.pips()}<div className="gm-line"><span>After an alarm, the chance {q.one}</span><b className="num">{guess}%</b></div><Slider size="m" aria-label="Chance a flag is right" value={guess} onChange={(_, v) => setGuess(v)} bubble={(v) => `${v}%`} color="var(--h)" /><Btn full tone="hue" onClick={show}>Round up the flagged</Btn></Dock>}
      <After rounds={g} />
    </Board>
  );
}

/* ---- Read the cloud: guess the link, or drag the line ---- */
/** Two things people compare, and how they really tend to move, so the dots never teach the wrong lesson. */
export const PAIRS: [a: string, b: string, low: number, high: number][] = [["Your stock", "The market", 0.2, 1], ["Oil price", "Airline shares", -0.7, -0.3], ["Fund A", "Fund B", -0.5, 1], ["Rates", "Bond prices", -1, -0.7], ["Gold", "Shares", -0.3, 0.2], ["Bank A", "Bank B", 0.6, 1]];
export const Cloud = staged(CloudRound, 3, 6);
function CloudRound({ r, lv, tag, brief, g }: GameProps & { g: Rounds }) {
  const H = useMemo(() => tall(400, brief, 250, 380), []), line = tag === "beta" || tag === "hedging";
  const q = useMemo(() => { const pair = PAIRS[(g.i + r.int(0, 5)) % 6], rho = line ? 0.82 : r.of([-0.9, -0.7, -0.5, -0.3, 0, 0.2, 0.4, 0.6, 0.8, 0.95].filter((x) => x >= pair[2] && x <= pair[3])), pts = cloud(r, lv > 10 ? 46 : 70, rho), beta = line ? r.of([0.4, 0.7, 1, 1.3, 1.7, 2]) : 1; return { rho, beta, pair, pts: pts.map(([x, y]) => [x, line ? beta * x + (y - rho * x) * 0.9 : y] as [number, number]) }; }, []);
  const [guess, setGuess] = useState(line ? 0.2 : 0), done = !!g.last, X = scale(-3, 3, 14, 346), Y = scale(line ? -5 : -3, line ? 5 : 3, H - 14, 14), real = corr(q.pts), IY = scale(H - 14, 14, -5, 5);
  const drag = useDrag((x, y) => { const dx = (x - 180) / (332 / 6); if (Math.abs(dx) > 0.35) setGuess(Math.round(clamp(IY(y) / dx, -1, 3) * 10) / 10); }, () => play("tick"), line && !done);
  const check = () => { const err = Math.abs(guess - (line ? q.beta : real)); g.mark(clamp(1 - (err - (line ? 0.12 : 0.1)) / (line ? 0.6 : 0.5)), line ? `Beta is ${q.beta.toFixed(1)}. When the market moves 1%, this stock tends to move about ${q.beta.toFixed(1)}%. ${q.beta > 1.1 ? "It swings harder than the crowd." : q.beta < 0.9 ? "It's calmer than the crowd." : "It moves with the crowd."}` : `Correlation is ${real.toFixed(2)}. ${Math.abs(real) < 0.25 ? "No real link, so holding both genuinely spreads your risk." : real > 0 ? "They tend to rise and fall together, so owning both protects you less than it seems." : "When one falls the other tends to rise. That's what a hedge looks like."}`); };
  return (
    <Board>
      <svg className="gm-art" viewBox={`0 0 360 ${H}`} {...drag}>
        <path d={`M14 ${H / 2}H346M180 14V${H - 14}`} stroke="var(--line)" strokeWidth="2" /><text x="346" y={H / 2 - 7} textAnchor="end" className="gm-t">{line ? "Market up" : `${q.pair[0]} up`}</text><text x="188" y="24" className="gm-t">{line ? "Stock up" : `${q.pair[1]} up`}</text>
        {q.pts.map(([x, y], i) => <motion.circle key={i} cx={clamp(X(x), 8, 352)} cy={clamp(Y(y), 8, H - 8)} initial={{ r: 0 }} animate={{ r: 5 }} transition={{ delay: i * 0.012, duration: 0.3 }} fill="var(--h)" opacity=".62" />)}
        {line && <g><path d={`M${X(-2.7)} ${Y(-2.7 * guess)}L${X(2.7)} ${Y(2.7 * guess)}`} stroke="var(--butter-b)" strokeWidth="6" strokeLinecap="round" />{done && <path d={`M${X(-2.7)} ${Y(-2.7 * q.beta)}L${X(2.7)} ${Y(2.7 * q.beta)}`} stroke="var(--ink)" strokeWidth="3" strokeDasharray="2 8" strokeLinecap="round" />}<Grip x={X(2)} y={Y(2 * guess)} label="Slope of the line" value={guess.toFixed(1)} nudge={(d) => setGuess(clamp(Math.round((guess + d / 10) * 10) / 10, -1, 3))} off={done} /></g>}
      </svg>
      {!done && <Dock>{g.pips()}<div className="gm-line"><span>{line ? "Drag the line through the middle of the dots" : "How closely do they move together?"}</span><b className="num">{guess > 0 ? "+" : guess < 0 ? "−" : ""}{Math.abs(guess).toFixed(line ? 1 : 2)}</b></div>
        {!line && <><Slider size="m" centered aria-label="Correlation" value={guess} min={-1} max={1} step={0.05} onChange={(_, v) => setGuess(v)} bubble={(v) => v.toFixed(2)} color="var(--h)" /><div className="gm-ends"><span>Opposites</span><span>No link</span><span>Twins</span></div></>}<Btn full tone="hue" onClick={check}>Lock it in</Btn></Dock>}
      <After rounds={g} />
    </Board>
  );
}

/* ---- Bet to survive: an edge isn't enough ---- */
export function Stakes({ r, lv, brief, onEnd }: GameProps) {
  const H = useMemo(() => tall(430, brief), []), q = useMemo(() => { const p = r.of([0.55, 0.6, 0.65]), odds = lv > 10 ? r.of([1, 1.5]) : 1, n = brief ? 15 : 30; return { p, odds, n, best: kelly(p, odds), flips: Array.from({ length: n }, () => r.n() < p) }; }, []);
  const [bet, setBet] = useState(25), [run, setRun] = useState<{ you: number[]; bets: number[] }>({ you: [100], bets: [] }), [spin, setSpin] = useState(0), i = run.bets.length, over = i >= q.n || run.you[i] < 1;
  const line = (f: number) => q.flips.slice(0, i).reduce((a, win) => [...a, a[a.length - 1] * (win ? 1 + f * q.odds : 1 - f)], [100]);
  const rivals = [["Careful", line(0.02), "var(--mute)"], ["All in", line(0.9), "var(--down)"]] as const, X = scale(0, q.n, 10, 350), Y = scale(0, 3.6, H - 14, 14), log = (v: number) => clamp(Math.log10(Math.max(1, v)), 0, 3.6);
  const flip = (n: number) => { setRun((s) => { let { you, bets } = s; for (let k = 0; k < n && bets.length < q.n && you[you.length - 1] >= 1; k++) { const win = q.flips[bets.length], last = you[you.length - 1]; you = [...you, last * (win ? 1 + (bet / 100) * q.odds : 1 - bet / 100)]; bets = [...bets, bet]; } return { you, bets }; }); setSpin(spin + 1); for (let k = 0; k < n && i + k < q.n; k++) if (q.flips[i + k]) hit(0.3); else cool(); play(q.flips[Math.min(q.n - 1, i + n - 1)] ? "coin" : "wrong"); buzz(8); };
  const end = () => { const avg = run.bets.reduce((a, b) => a + b, 0) / run.bets.length / 100, bust = run.you[run.you.length - 1] < 1; onEnd(bust ? 0 : clamp(1.15 - Math.abs(avg - q.best) / Math.max(0.12, q.best) * 0.9), `${bust ? "Bust. " : `You ended with ${cash(run.you[run.you.length - 1])}. `}You bet ${Math.round(avg * 100)}% a flip on average. The Kelly amount for a ${q.p * 100}% coin paying ${q.odds} to 1 is ${Math.round(q.best * 100)}%. Bet far above it and even a winning coin ruins you. Most professionals bet half of Kelly or less.`); };
  const won = i > 0 && q.flips[i - 1];
  return (
    <Board>
      <Hud items={[["You have", cash(run.you[i]), run.you[i] >= 100 ? "up" : "down"], ["Wins", `${q.p * 100}% of flips`], ["Flip", `${i} of ${q.n}`]]} />
      <svg className="gm-art" viewBox={`0 0 360 ${H}`}>
        {[1, 2, 3].map((v) => <g key={v}><path d={`M10 ${Y(v)}H350`} stroke="var(--line)" strokeDasharray="3 6" strokeWidth="1.500" /><text x="350" y={Y(v) - 5} textAnchor="end" className="gm-t s">{cash(10 ** v)}</text></g>)}
        {rivals.map(([n, l, c]) => <g key={n}><path d={path(l.map((v, k) => [X(k), Y(log(v))]))} fill="none" stroke={c} strokeWidth="2.500" strokeLinejoin="round" />{i > 2 && <text x={X(l.length - 1) + 5} y={Y(log(l[l.length - 1])) + 4} className="gm-t s">{n}</text>}</g>)}
        <path d={path(run.you.map((v, k) => [X(k), Y(log(v))]))} fill="none" stroke="var(--h)" strokeWidth="4.500" strokeLinejoin="round" strokeLinecap="round" /><circle cx={X(i)} cy={Y(log(run.you[i]))} r="7" fill="var(--h)" />
      </svg>
      <Dock>{over ? <Btn full tone="hue" onClick={end}>Count the money</Btn> : <>
        <div className="coin-row"><motion.span key={spin} className={`coin ${i ? (won ? "win" : "lose") : ""}`} initial={{ rotateY: 0 }} animate={{ rotateY: 720 }} transition={{ duration: isCalm() ? 0 : 0.5 }}>{i ? (won ? "Won" : "Lost") : "Flip"}</motion.span><div><div className="gm-line"><span>Bet each flip</span><b className="num">{bet}% <small>{cash((run.you[i] * bet) / 100)}</small></b></div><Slider size="m" aria-label="Share of your money to bet" value={bet} min={1} max={100} onChange={(_, v) => setBet(v)} bubble={(v) => `${v}%`} color="var(--h)" /></div></div>
        <div className="two"><Btn tone="hue" onClick={() => flip(1)}>Flip once</Btn><Btn tone="white" onClick={() => flip(5)}>Flip five times</Btn></div></>}</Dock>
    </Board>
  );
}

/* ---- Line them up: drag cards into order ---- */
interface Item { id: string; name: string; sub: string; v: number; show: string; }
interface Sort { ask: string; top: string; bottom: string; items: Item[]; note: string; }
const NAMES = ["Kite Foods", "Peak Motors", "Lotus Pharma", "Orbit Chips", "Delta Rail", "Mango Media", "Cedar Bank", "Nova Solar"];
const SORTS: Record<string, (r: Rng) => Sort> = {
  basics: (r) => ({ ask: "Biggest company first. Price alone won't tell you.", top: "Biggest", bottom: "Smallest", note: "Market cap is price times shares. A $20 stock can easily be a bigger company than a $900 one.", items: r.mix(NAMES).slice(0, 4).map((n, i) => { const p = r.of([[12, 30], [40, 90], [150, 400], [500, 950]][i]), s = [r.int(60, 90), r.int(18, 30), r.int(4, 7), r.int(1, 2)][i] * r.of([1, 1.1]), v = p * s; return { id: n, name: n, sub: `$${p} a share, ${s.toFixed(0)}00m shares`, v, show: `$${(v / 10).toFixed(0)}bn` }; }) }),
  pe: (r) => ({ ask: "Cheapest first, for what each share earns.", top: "Cheapest", bottom: "Priciest", note: "Divide price by earnings per share. The lowest P/E costs least for each dollar earned. Ask why it's cheap before you buy.", items: r.mix(NAMES).slice(0, 4).map((n, i) => { const pe = [r.int(7, 11), r.int(14, 18), r.int(22, 30), r.int(38, 60)][i], e = r.int(2, 9); return { id: n, name: n, sub: `$${pe * e} a share, earns $${e} a share`, v: -pe, show: `P/E ${pe}` }; }) }),
  duration: (r) => { const now = r.int(3, 5); return { ask: "Rates jump 1%. Which bond gets hurt most? Worst first.", top: "Falls most", bottom: "Falls least", note: "Longer bonds and smaller coupons wait longer for their money, so a rate rise hurts them more. That sensitivity is duration.", items: ([[30, 2], [20, 5], [10, 4], [5, 5], [2, 3]] as const).slice(r.int(0, 1)).slice(0, 4).map(([y, c]) => { const v = 1 - bond(c, y, now + 1) / bond(c, y, now); return { id: `${y}`, name: `${y}-year bond`, sub: `Pays ${c}% a year`, v, show: `−${(v * 100).toFixed(1)}%` }; }) }; },
  sharpe: (r) => ({ ask: "Best pay for the risk first.", top: "Best", bottom: "Worst", note: "Take the return above a 4% safe rate and divide by the swings. That's the Sharpe ratio. The biggest return often isn't the best deal.", items: r.mix([["Index fund", 10, 15], ["Crypto fund", 24, 70], ["Bond fund", 6, 5], ["Hedge fund", 12, 9], ["Single stock", 15, 38]] as [string, number, number][]).slice(0, 4).map(([n, a, b]) => ({ id: n, name: n, sub: `Returns ${a}% a year, swings ${b}%`, v: (a - 4) / b, show: `Sharpe ${((a - 4) / b).toFixed(2)}` })) }),
  dividends: (r) => ({ ask: "Highest dividend yield first.", top: "Highest", bottom: "Lowest", note: "Yield is the yearly dividend divided by the price. A very high yield can be a warning that the price has collapsed.", items: r.mix(NAMES).slice(0, 4).map((n, i) => { const y = [1, 2.5, 4, 8][i], p = r.int(2, 9) * 20; return { id: n, name: n, sub: `$${p} a share, pays $${((p * y) / 100).toFixed(2)} a year`, v: y, show: `${y}%` }; }) }),
  inflation: (r) => { const f = r.int(3, 6); return { ask: `Prices rise ${f}% a year. Who gains the most real buying power?`, top: "Gains most", bottom: "Loses most", note: `Subtract ${f}% inflation, and tax where it applies. A positive number on the statement can still be a loss.`, items: r.mix([["Cash at home", 0, 0], ["Savings account", 3, 0], ["Fixed deposit", 7, 30], ["Index fund", 11, 10], ["Gold", 8, 0]] as [string, number, number][]).slice(0, 4).map(([n, a, t]) => { const v = a * (1 - t / 100) - f; return { id: n, name: n, sub: `Earns ${a}%${t ? `, taxed at ${t}%` : ""}`, v, show: `${v < 0 ? "−" : "+"}${Math.abs(v).toFixed(1)}% real` }; }) }; },
  loans: (r) => ({ ask: "Most expensive debt first.", top: "Costs most", bottom: "Costs least", note: "Turn every offer into a yearly rate. Small weekly fees on short loans hide enormous yearly ones.", items: r.mix([["Credit card", "3% a month", 42.6], ["Payday loan", "$15 per $100 for two weeks", 391], ["Car loan", "9% a year", 9], ["Home loan", "8.500% a year", 8.5], ["Friend's loan", "Pay back $105 in a year", 5], ["Buy now, pay later", "$8 late fee on $100 for a month", 96]] as [string, string, number][]).slice(0, 4).map(([n, s, v]) => ({ id: n, name: n, sub: s.replace("8.500", "8.5"), v, show: `${v}% a year` })) }),
  credit: () => ({ ask: "The company goes bankrupt. Who gets paid first?", top: "First", bottom: "Last", note: "Secured lenders hold collateral, so they're first. Shareholders own what's left, which is often nothing.", items: ([["Secured lender", "Holds the factory as collateral", 5], ["Staff wages", "Protected up to a legal limit in many countries", 4], ["Ordinary bondholders", "Lent money with no collateral", 3], ["Preferred shares", "Fixed dividend, ahead of common", 2], ["Common shares", "Own the leftovers", 1]] as const).map(([n, s, v]) => ({ id: n, name: n, sub: s, v, show: "" })) }),
  crypto: (r) => ({ ask: "Easiest to sell without moving the price first.", top: "Easiest", bottom: "Hardest", note: "Look at how much trades each day. In a thin market the price on the screen vanishes when you actually sell.", items: r.mix([["Bitcoin", "$30bn traded a day", 5], ["Large US stock", "$8bn traded a day", 4], ["Mid-size coin", "$90m traded a day", 3], ["Small company stock", "$2m traded a day", 2], ["New meme coin", "$40k traded a day", 1], ["A house", "Takes months", 0]] as [string, string, number][]).slice(0, 5).map(([n, s, v]) => ({ id: n, name: n, sub: s, v, show: "" })) }),
  curve: (r) => ({ ask: "Which borrower pays the highest rate? Highest first.", top: "Highest", bottom: "Lowest", note: "Lenders want more for a longer wait and for more risk of not being paid. A curve that slopes the other way often means a slowdown is expected.", items: r.mix([["Shaky company, 10 years", "Rated CCC", 14], ["Solid company, 10 years", "Rated A", 5.2], ["US government, 10 years", "Safest borrower", 4.2], ["US government, 3 months", "Safest and soonest", 3.7], ["Risky company, 5 years", "Rated BB", 7]] as [string, string, number][]).slice(0, 4).map(([n, s, v]) => ({ id: n, name: n, sub: s, v, show: `about ${v}%` })) }),
};
const ANY = ["basics", "pe", "sharpe", "duration", "loans", "inflation"];
export const Lineup = staged(LineupRound, 2, 4);
function LineupRound({ r, tag, g }: GameProps & { g: Rounds }) {
  const q = useMemo(() => { const s = SORTS[g.i === 0 && tag in SORTS ? tag : ANY[(g.i + r.int(0, 5)) % ANY.length]](r); let start = r.mix(s.items); if (order(start.map((x) => x.v)) > 0.7) start = [...start].reverse(); return { ...s, start }; }, []);
  const [list, setList] = useState(q.start), done = !!g.last, top = Math.max(...q.items.map((x) => Math.abs(x.v))), timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const check = () => { const s = order(list.map((x) => x.v)); g.mark(s === 1 ? 1 : s * 0.72, q.note); timer.current = window.setTimeout(() => setList([...q.items].sort((a, b) => b.v - a.v)), 650); };
  const swap = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= list.length || done) return; const x = [...list]; [x[i], x[j]] = [x[j], x[i]]; setList(x); play("tick"); };
  return (
    <Board>
      <div className="gm-brief"><b>{q.ask}</b></div>
      <p className="line-end">{q.top}</p>
      <Reorder.Group axis="y" values={list} onReorder={(v) => { if (!done) { setList(v); play("tick"); buzz(5); } }} className="lineup">
        {list.map((x, i) => <Reorder.Item key={x.id} value={x} dragListener={!done} transition={glide} whileDrag={{ scale: 1.04, zIndex: 5 }} tabIndex={0} aria-label={`${x.name}, place ${i + 1}. Use arrow keys to move.`} onKeyDown={(e) => { if (e.key === "ArrowUp") { e.preventDefault(); swap(i, -1); } if (e.key === "ArrowDown") { e.preventDefault(); swap(i, 1); } }}>
          {done && <motion.i className={x.v < 0 && q.items.some((o) => o.v > 0) ? "neg" : ""} initial={{ scaleX: 0 }} animate={{ scaleX: x.show ? Math.max(0.03, Math.abs(x.v) / top) : 0 }} transition={{ duration: 0.6, ease: [0.34, 0.8, 0.34, 1] }} />}<span className="num rank">{i + 1}</span><span><b>{x.name}</b><small>{x.sub}</small></span>{done && x.show ? <strong className="num">{x.show}</strong> : <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7h14M3 13h14" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" /></svg>}
        </Reorder.Item>)}
      </Reorder.Group>
      <p className="line-end">{q.bottom}</p>
      {!done && <Dock>{g.pips()}<Btn full tone="hue" onClick={check}>That's my order</Btn></Dock>}
      <After rounds={g} />
    </Board>
  );
}
