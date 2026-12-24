import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Btn, glide, pop } from "../components/ui";
import { Slider } from "../m3/Slider";
import { buzz, isCalm, play } from "../lib/juice";
import { hit as score, slip } from "./heat";
import { After, Board, Dock, Grip, Hud, cash, path, scale, staged, tall, useDrag, useLoop, useRun, type GameProps, type Rounds } from "./kit";
import { avalanche, clamp, clearAll, makePile, makePour, near, payQuarter, pour, snowball, type Debt, type PileMode } from "./logic";

/* ---- Pile up: drag the bar to where you think the money ends ---- */
const PILES: Record<string, PileMode[]> = { compound: ["grow", "monthly"], inflation: ["melt", "melt"], fees: ["fee", "grow"], retire: ["monthly", "fee"], index: ["monthly", "grow"], loans: ["debt", "debt"], debt: ["debt", "melt"], drawdown: ["recover", "recover"], cape: ["grow", "melt"], dividends: ["grow", "monthly"], crises: ["recover", "grow"], leverage: ["recover", "debt"] };
export const Pile = staged(PileRound, 2, 5);
function PileRound({ r, lv, tag, brief, g }: GameProps & { g: Rounds }) {
  const H = useMemo(() => tall(430, brief), []), F = H - 16, q = useMemo(() => { const m = PILES[tag] ?? ["grow", "monthly", "melt", "fee", "debt", "recover"]; return makePile(r, lv, m[g.i % m.length]); }, []), pct = q.mode === "recover", f = (v: number) => (pct ? `${Math.round(v)}%` : cash(v));
  const end = q.path[q.path.length - 1], [guess, setGuess] = useState(q.mode === "melt" ? q.from : q.max * 0.2), [go, setGo] = useState(false);
  const t = useRun(go, pct ? 0.9 : 2.2, () => g.mark(near(guess, end, 0.12, 0.7), q.note)), Y = scale(0, q.max, F, 26), I = scale(F, 26, 0, q.max), at = t * (q.path.length - 1), k = Math.floor(at), now = go ? q.path[k] + ((q.path[k + 1] ?? q.path[k]) - q.path[k]) * (at - k) : 0, X = scale(0, q.path.length - 1, 16, 190);
  const drag = useDrag((_, y) => setGuess(clamp(I(y), 0, q.max)), () => play("tick"), !go);
  return (
    <Board>
      <div className="gm-brief"><b>{q.ask}</b></div>
      <svg className="gm-art" viewBox={`0 0 360 ${H}`} {...drag}>
        <rect x="212" y="14" width="140" height={F - 12} rx="24" fill="var(--card2)" />
        {go && <path d={path([...q.path.slice(0, k + 1).map((v, i) => [X(i), Y(v)] as [number, number]), [X(at), Y(now)]])} fill="none" stroke="var(--h)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />}
        {!go && q.from > 0 && <g><rect x="60" y={Y(q.from)} width="64" height={F - Y(q.from)} rx="10" fill="var(--h)" opacity=".45" /><text x="92" y={Y(q.from) - 8} textAnchor="middle" className="gm-t">Today {f(q.from)}</text></g>}
        <rect x="236" y={Y(guess)} width="92" height={Math.max(2, F - Y(guess))} rx="16" fill="var(--butter-b)" opacity={go ? 0.55 : 1} />{go && <rect x="250" y={Y(now)} width="64" height={Math.max(2, F - Y(now))} rx="12" fill="var(--h)" />}
        <path d={`M218 ${Y(guess)}H346`} stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" /><Grip x={282} y={Y(guess)} label="Your guess" value={f(guess)} nudge={(d) => setGuess(clamp(guess + (d * q.max) / 50, 0, q.max))} off={go} />
        <text x="16" y="30" className="gm-t">{go && !pct ? `Year ${Math.round(at)}` : ""}</text>
      </svg>
      {!go && <Dock>{g.pips()}<div className="gm-line"><span>Drag the bar to your guess</span><b className="num big">{f(guess)}</b></div><Btn full tone="hue" onClick={() => { play("go"); setGo(true); }}>{pct ? "Check it" : `Run ${q.years} years`}</Btn></Dock>}
      <After rounds={g} />
    </Board>
  );
}

/* ---- Who gets paid: pour money down the layers ---- */
export const Pour = staged(PourRound, 2, 4);
function PourRound({ r, tag, g }: GameProps & { g: Rounds }) {
  const q = useMemo(() => makePour(r, tag === "tax" || (tag !== "credit" && tag !== "crises" && r.n() < 0.5) ? "tax" : "claims"), []), right = useMemo(() => pour(q.layers, q.total), []), [got, setGot] = useState(() => q.layers.map(() => 0)), done = !!g.last, left = q.total - got.reduce((a, b) => a + b, 0), tax = q.layers[0].rate !== undefined;
  const set = (i: number, v: number) => setGot((o) => { const free = q.total - o.reduce((a, b, k) => a + (k === i ? 0 : b), 0); return o.map((x, k) => (k === i ? Math.min(v, free) : x)); });
  const check = () => { const off = got.reduce((n, v, i) => n + Math.abs(v - right[i]), 0) / (2 * q.total); g.mark(clamp(1 - off * 1.8), q.note); if (off > 0.01) setGot(right); };
  return (
    <Board>
      <div className="gm-brief"><b>{q.ask}</b></div>
      <div className="tank"><motion.i animate={{ scaleX: clamp(left / q.total) }} transition={glide} /><span>Left to pour</span><b className="num">${left}{tax ? "k" : "m"}</b></div>
      <div className="vats">{q.layers.map((l, i) => (
        <div key={l.name} className="vat"><div className="gm-line"><span><b>{l.name}</b> <small>{tax ? `taxed at ${l.rate}%` : i === 3 ? "keep what's left" : `owed $${l.cap}m`}</small></span><b className="num">${got[i]}{tax ? "k" : "m"}</b></div>
          <Slider size="m" stops={false} aria-label={l.name} value={got[i]} min={0} max={l.cap} step={5} disabled={done} onChange={(_, v) => set(i, v)} color={["var(--blue-b)", "var(--mint-b)", "var(--butter-b)", "var(--pink-b)"][i]} bubble={(v) => `$${v}${tax ? "k" : "m"}`} /></div>))}</div>
      {!done && <Dock>{g.pips()}<Btn full tone="hue" disabled={left > 0} onClick={check}>{left > 0 ? "Pour it all first" : "Pay them out"}</Btn></Dock>}
      <After rounds={g} />
    </Board>
  );
}

/* ---- Make rent: twenty coins, five jars, six months ---- */
const JARS = [{ id: "rent", name: "Rent and food", hue: "blue", need: 10 }, { id: "safe", name: "Rainy day", hue: "mint", need: 0 }, { id: "debt", name: "Pay off card", hue: "pink", need: 0 }, { id: "grow", name: "Invest", hue: "navy", need: 0 }, { id: "fun", name: "Fun", hue: "butter", need: 0 }] as const;
const SHOCKS = [["Your phone screen shatters", 3], ["The boiler gives up", 5], ["Dentist, no choice", 4], ["A quiet month", 0], ["A friend's wedding abroad", 4], ["Hours cut at work", 6], ["Nothing goes wrong", 0], ["The car needs a clutch", 6], ["The cat eats a sock", 3]] as const;
export function Paycheck({ r, brief, onEnd }: GameProps) {
  const months = brief ? 4 : 6, shocks = useMemo(() => { const x = r.mix(SHOCKS).slice(0, months); if (!x.some(([, n]) => n >= 5)) x[1] = SHOCKS[1]; return x; }, []), pay = 20;
  const [m, setM] = useState(0), [jar, setJar] = useState<Record<string, number>>({ rent: 0, safe: 0, debt: 0, grow: 0, fun: 0 }), [have, setHave] = useState({ safe: 2, debt: 12, grow: 0, joy: 3, late: 0 }), [news, setNews] = useState<{ what: string; line: string; bad: boolean } | null>(null), left = pay - Object.values(jar).reduce((a, b) => a + b, 0);
  const drop = (id: string, d: number) => { if (d > 0 ? left <= 0 : jar[id] <= 0) return; setJar({ ...jar, [id]: jar[id] + d }); play(d > 0 ? "coin" : "tick"); buzz(6); };
  const live = () => {
    const [what, cost] = shocks[m], short = Math.max(0, 10 - jar.rent), pot = have.safe + jar.safe, paid = Math.min(pot, cost + short), card = cost + short - paid;
    const owed = Math.max(0, have.debt - jar.debt) * 1.06 + card;
    setHave({ safe: pot - paid, debt: owed, grow: have.grow * 1.01 + jar.grow, joy: clamp(have.joy + (jar.fun >= 2 ? 1 : jar.fun === 1 ? 0 : -1.5), 0, 5), late: have.late + (short ? 1 : 0) });
    setNews({ what, bad: card > 0, line: cost + short === 0 ? "Everything you set aside stays yours." : card > 0 ? `${short ? "Rent came up short too. " : ""}Your rainy day jar covered ${paid}. The other ${card} went on the card at 6% a month.` : `The rainy day jar covered all ${cost + short}. No new debt.` }); if (card > 0) slip(); else score(1); play(card > 0 ? "wrong" : "right");
  };
  const next = () => { setNews(null); setJar({ rent: 0, safe: 0, debt: 0, grow: 0, fun: 0 }); if (m + 1 < months) setM(m + 1); else {
    const s = clamp(0.3 * clamp(1 - have.debt / 12) + 0.25 * clamp(have.safe / 6) + 0.2 * clamp(have.grow / (months * 1.5)) + 0.15 * (have.joy / 5) + 0.1 * (have.late ? 0 : 1) + 0.16);
    onEnd(s, `${have.debt < 1 ? "The card is clear" : `You still owe ${Math.round(have.debt)} coins on the card`}, with ${Math.round(have.safe)} in the rainy day jar and ${Math.round(have.grow)} invested. A small cushion first, then the 6%-a-month card, then investing usually beats any other order. A plan with no fun in it never lasts.`); } };
  return (
    <Board>
      <Hud items={[["Card debt", Math.round(have.debt), have.debt > 12 ? "down" : have.debt < 6 ? "up" : ""], ["Rainy day", Math.round(have.safe)], ["Invested", Math.round(have.grow)], ["Mood", "●".repeat(Math.round(have.joy)) || "Low"]]} />
      <div className="purse"><small>Month {m + 1} of {months}. Pay day.</small><div className="coins" aria-label={`${left} coins left`}>{Array.from({ length: pay }, (_, i) => <motion.i key={i} animate={{ scale: i < left ? 1 : 0.35, opacity: i < left ? 1 : 0.3 }} transition={pop} />)}</div></div>
      <div className="jars">{JARS.map((j) => (
        <div key={j.id} className={`jar ${jar[j.id] > 6 ? "high" : ""}`} style={{ "--j": `var(--${j.hue}-b)`, "--jt": `var(--${j.hue}-bt)` } as never}><button onClick={() => drop(j.id, 1)} disabled={!!news} aria-label={`Add a coin to ${j.name}`}><motion.i animate={{ height: `${Math.min(100, (jar[j.id] / 11) * 100)}%` }} transition={glide} /><b className="num">{jar[j.id]}</b></button><small>{j.name}</small><button className="take" disabled={!jar[j.id] || !!news} onClick={() => drop(j.id, -1)} aria-label={`Take a coin from ${j.name}`}>−</button></div>))}</div>
      <AnimatePresence mode="wait">{news ? <motion.div key="n" className={`gm-after ${news.bad ? "no" : "ok"}`} initial={{ y: 26, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={glide}><div><b>{news.what}</b><p>{news.line}</p></div><Btn full quiet tone={news.bad ? "bad" : "good"} onClick={next}>{m + 1 < months ? "Next month" : "See how you did"}</Btn></motion.div>
        : <Dock key="d"><p className="gm-tip">{jar.rent < 10 ? `Tap a jar to drop a coin in. Rent and food need 10, you have ${jar.rent} there.` : left ? `${left} coins still to place` : "Every coin has a job."}</p><Btn full tone="hue" disabled={left > 0} onClick={live}>Live the month</Btn></Dock>}</AnimatePresence>
    </Board>
  );
}

/* ---- Kill the debt: throw spare cash at one block at a time ---- */
export function Avalanche({ r, brief, onEnd }: GameProps) {
  const start = useMemo<Debt[]>(() => { const x = r.mix([{ name: "Credit card", owed: r.int(12, 20) * 100, rate: 36 }, { name: "Student loan", owed: r.int(22, 32) * 100, rate: 8 }, { name: "Phone plan", owed: r.int(4, 7) * 100, rate: 14 }, { name: "Car loan", owed: r.int(18, 26) * 100, rate: 11 }]); return brief ? [...x.filter((d) => d.rate === 36), ...x.filter((d) => d.rate !== 36).slice(0, 2)].sort((a, b) => a.owed - b.owed) : x; }, []);
  const extra = brief ? 900 : 1000, best = useMemo(() => clearAll(start, extra, avalanche), []), ball = useMemo(() => clearAll(start, extra, snowball), []), [d, setD] = useState(start), [paid, setPaid] = useState(0), [q, setQ] = useState(0), [hit, setHit] = useState(-1), clear = d.every((x) => x.owed <= 0.5), top = Math.max(...start.map((x) => x.owed)) * 1.05;
  const pay = (i: number) => { if (d[i].owed <= 0.5) return; const s = payQuarter(d, extra, i); setD(s.debts); setPaid(paid + s.interest); setQ(q + 1); setHit(i); if (s.debts[i].owed <= 0.5) score(1); play(s.debts[i].owed <= 0.5 ? "pow" : "coin"); buzz(s.debts[i].owed <= 0.5 ? [10, 20, 40] : 10); };
  return (
    <Board>
      <Hud items={[["Interest so far", cash(paid), "down"], ["Still owed", cash(d.reduce((n, x) => n + x.owed, 0))], ["Months", q * 3]]} />
      <div className="debts">{d.map((x, i) => { const gone = x.owed <= 0.5; return (
        <button key={x.name} className={gone ? "gone" : ""} disabled={gone} onClick={() => pay(i)} aria-label={`Pay ${x.name}, ${cash(x.owed)} at ${x.rate}%`}>
          <motion.i animate={{ height: `${Math.max(gone ? 0 : 6, (x.owed / top) * 100)}%`, x: hit === i ? [0, -5, 5, 0] : 0 }} transition={{ height: glide, x: { duration: 0.25 } }} /><b>{x.name}</b><strong className="num">{gone ? "Gone" : cash(x.owed)}</strong><small className="num">{x.rate}% rate</small></button>); })}</div>
      <Dock>{clear ? <Btn full tone="hue" onClick={() => onEnd(clamp(1.02 - ((paid - best.interest) / Math.max(20, best.interest)) * 1.6), `You paid ${cash(paid)} in interest over ${q * 3} months. Highest rate first costs ${cash(best.interest)}. Smallest balance first costs ${cash(ball.interest)}, and some people stick to it better because early wins feel good.`)}>You're debt free</Btn>
        : <p className="gm-tip">You have {cash(extra)} spare every three months. Tap a debt to throw it all at that one. Everything you leave keeps growing.</p>}</Dock>
    </Board>
  );
}

/* ---- Balance the books: catch each item on the right side ---- */
const ITEMS: [string, "own" | "owe" | "no", string][] = [["Cash in the bank", "own", ""], ["Unsold stock", "own", ""], ["Delivery vans", "own", ""], ["Money customers owe", "own", "Customers owe you, so it's an asset."], ["The factory", "own", ""], ["A patent", "own", ""], ["Bank loan", "owe", ""], ["Bills from suppliers", "owe", ""], ["Tax to pay", "owe", ""], ["Wages owed to staff", "owe", ""], ["Bonds you issued", "owe", "Selling a bond is borrowing."], ["Cash customers paid early", "owe", "You still owe them the goods."], ["This year's sales", "no", "Sales are on the income statement."], ["Yearly rent paid", "no", "Rent paid is an expense, on the income statement."], ["Rent paid ahead", "own", "You've bought future months, so it's an asset."]];
export function Books({ r, lv, brief, onEnd }: GameProps) {
  const n = brief ? 6 : 12, q = useMemo(() => { const x = r.mix(ITEMS.filter(([, s]) => lv > 6 || s !== "no")).slice(0, n); if (!x.some((i) => i[1] === "own")) x[0] = ITEMS[0]; return x.map(([name, side, why]) => ({ name, side, why, v: r.int(2, 12) * (side === "own" ? 10 : 5) })); }, []), secs = Math.max(3, 6 - lv * 0.12);
  const [i, setI] = useState(0), [on, setOn] = useState(false), [pan, setPan] = useState({ own: 0, owe: 0 }), [ok, setOk] = useState(0), [say, setSay] = useState(""), [fall, setFall] = useState(0), [equity, setEquity] = useState(0), clock = useRef(0), x = q[i], sorted = i >= n, need = Math.max(0, pan.own - pan.owe), done = useRef(false);
  const put = (side: "own" | "owe" | "no" | "") => { if (!x || !on) return; const good = side === x.side; setSay(good ? "" : `${x.name}: ${x.why || (x.side === "own" ? "the company owns it." : x.side === "owe" ? "the company owes it." : "not on this sheet.")}`); if (good) { setOk(ok + 1); score(1); } else slip(); play(good ? "coin" : "wrong"); buzz(good ? 8 : [20, 30, 20]); if (x.side !== "no") { const s = x.side; setPan((p) => ({ ...p, [s]: p[s] + x.v })); } clock.current = 0; setFall(0); setI(i + 1); };
  useLoop((dt) => { clock.current += dt / secs; setFall(clock.current); if (clock.current >= 1) put(""); }, on && !sorted);
  const tilt = clamp((pan.owe + (sorted ? equity : 0) - pan.own) / 160, -1, 1) * 9, big = Math.max(40, Math.ceil((need * 1.6) / 10) * 10);
  const end = () => { if (done.current) return; done.current = true; const off = Math.abs(equity - need) / Math.max(10, need); onEnd(clamp((ok / n) * 0.75 + (off < 0.03 ? 0.25 : off < 0.2 ? 0.12 : 0)), `${ok} of ${n} on the right side. The company owns ${cash(pan.own)}k and owes ${cash(pan.owe)}k, so ${cash(need)}k belongs to its owners. That's equity, and it's why the two sides always balance.`); };
  return (
    <Board>
      <Hud items={[["Owns", `${cash(pan.own)}k`], ["Owes", `${cash(pan.owe)}k`], ["Right", `${ok} of ${Math.min(i, n)}`]]} />
      <div className="shaft">{on && !sorted && x && <motion.div key={i} className="crate" drag dragSnapToOrigin dragElastic={0.8} dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }} onDragEnd={(_, e) => { if (e.offset.x < -60) put("own"); else if (e.offset.x > 60) put("owe"); else if (e.offset.y < -60) put("no"); }} style={{ top: `${isCalm() ? 20 : fall * 62}%` }} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={pop}><b>{x.name}</b><small className="num">{x.side === "no" ? `$${x.v}k` : `$${x.v}k`}</small></motion.div>}
        {!on && <p className="gm-tip">Things fall from the sky. Swipe left if the company owns it, right if it owes it{lv > 6 ? ", up if it doesn't belong on a balance sheet" : ""}.</p>}{say && <p className="gm-tip bad">{say}</p>}
        <motion.div className="beam" animate={{ rotate: tilt }} transition={glide}><i>Owns</i><i>Owes{sorted ? " + owners" : ""}</i></motion.div></div>
      <Dock>{!on ? <Btn full tone="hue" onClick={() => { play("go"); setOn(true); }}>Open the gates</Btn> : sorted ? <><div className="gm-line"><span>Set the owners' share so it balances</span><b className="num">{cash(equity)}k</b></div><Slider size="m" aria-label="Owners' equity" value={equity} min={0} max={big} step={5} onChange={(_, v) => setEquity(v)} color="var(--h)" /><Btn full tone="hue" onClick={end}>Sign the accounts</Btn></>
        : <div className="swipe-btns"><button className="opt opt-side" onClick={() => put("own")}>Owns</button><button className="opt opt-side" onClick={() => put("owe")}>Owes</button>{lv > 6 && <button className="opt opt-side both" onClick={() => put("no")}>Not on this sheet</button>}</div>}</Dock>
    </Board>
  );
}
