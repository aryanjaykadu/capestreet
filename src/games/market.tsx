import { useMemo, useRef, useState } from "react";
import { motion, useAnimationControls } from "motion/react";
import { Btn, Segments, pop } from "../components/ui";
import { Slider } from "../m3/Slider";
import { buzz, play } from "../lib/juice";
import { After, Board, Dock, Grip, Hud, cash, path, scale, staged, tall, useDrag, useLoop, useRun, type GameProps, type Rounds } from "./kit";
import { atr, candleName, clamp, judgePlan, makeBars, makeBook, makeDay, makeEra, runPlan, timed, type Bar, type Plan } from "./logic";

/* ---- Fill the order: you are the exchange ---- */
export const Book = staged(BookRound, 3, 5);
function BookRound({ r, lv, g }: GameProps & { g: Rounds }) {
  const book = useMemo(() => makeBook(r, lv + g.i), []);
  const [took, setTook] = useState<number[]>([0, 0, 0, 0]), [slips, setSlips] = useState(0), shakeIt = useAnimationControls();
  const { ticket: t } = book, mine = t.side === "buy" ? book.asks : book.bids;
  const got = took.reduce((a, b) => a + b, 0), left = t.qty - got, best = mine.findIndex((x, i) => took[i] < x.size), blocked = t.limit !== undefined && (best < 0 || (t.side === "buy" ? mine[best].price > t.limit : mine[best].price < t.limit));
  const end = (now: number[], miss: number) => {
    const n = now.reduce((a, b) => a + b, 0), avg = n ? now.reduce((a, v, i) => a + v * mine[i].price, 0) / n : 0, slip = Math.abs(avg - mine[0].price);
    g.mark(clamp(1 - miss * 0.34), `${n ? `Average price ${cash(avg, 3)}. ${slip > 0.0005 ? `The screen said ${cash(mine[0].price, 2)}, so size cost you ${cash(slip, 3)} a share. That's slippage.` : "All at the best price."}` : ""}${t.qty - n > 0 ? ` ${t.qty - n} shares wait in the book at ${cash(t.limit!, 2)}. A limit order never pays more, but it may not fill.` : ""}`);
  };
  const bad = () => { setSlips(slips + 1); play("wrong"); buzz([20, 30, 20]); void shakeIt.start({ x: [0, -8, 8, -5, 0], transition: { duration: 0.3 } }); };
  const tap = (side: "buy" | "sell", i: number) => {
    if (g.last) return;
    if (side !== t.side || i !== best || blocked) return bad();
    const n = Math.min(left, mine[i].size - took[i]), now = took.map((v, k) => (k === i ? v + n : v)); setTook(now); play("coin"); buzz(8);
    if (left - n <= 0) end(now, slips);
  };
  const rest = () => (blocked ? end(took, slips) : bad());
  const row = (side: "buy" | "sell", x: { price: number; size: number }, i: number) => { const used = side === t.side ? took[i] : 0; return (
    <button key={side + i} className={`rung ${side === "buy" ? "ask-side" : "bid-side"}`} aria-label={`${side === "buy" ? "Seller" : "Buyer"} at ${x.price}, ${x.size - used} shares`} onClick={() => tap(side, i)}>
      <motion.i animate={{ scaleX: (x.size - used) / 90 }} transition={pop} /><b className="num">{x.price.toFixed(2)}</b><span className="num">{x.size - used}</span></button>); };
  return (
    <Board>
      <motion.div className="slip" key={g.i} initial={{ y: -30, opacity: 0, rotate: -3 }} animate={{ y: 0, opacity: 1, rotate: 0 }} transition={pop}>
        <div><small>{t.limit === undefined ? "Market order" : `Limit order, ${t.side === "buy" ? "no higher than" : "no lower than"} ${cash(t.limit, 2)}`}</small><h3>{t.side === "buy" ? "Buy" : "Sell"} {t.qty} shares</h3></div>
        <strong className="num">{left}<small>to fill</small></strong>
      </motion.div>
      <motion.div className="ladder" animate={shakeIt}>
        <p>Sellers</p>{[...book.asks].map((x, i) => [x, i] as const).reverse().map(([x, i]) => row("buy", x, i))}
        <div className="spread num">Spread {cash(book.asks[0].price - book.bids[0].price, 2)}</div>
        {book.bids.map((x, i) => row("sell", x, i))}<p>Buyers</p>
      </motion.div>
      {!g.last && <Dock>{g.pips()}<p className="gm-tip">{t.side === "buy" ? "A buyer takes from sellers" : "A seller hits the buyers"}. Best price goes first.</p>{t.limit !== undefined && <Btn full tone="white" onClick={rest}>Leave the rest waiting</Btn>}</Dock>}
      <After rounds={g} />
    </Board>
  );
}

/* ---- Candle forge: turn a day of prices into one candle ---- */
export const Forge = staged(ForgeRound, 2, 4);
function ForgeRound({ r, lv, brief, g }: GameProps & { g: Rounds }) {
  const H = useMemo(() => tall(430, brief), []), day = useMemo(() => makeDay(r), []), [ready, setReady] = useState(false), t = useRun(!ready, 3, () => setReady(true));
  const [v, setV] = useState({ h: 70, a: 60, b: 40, l: 30 }), [green, setGreen] = useState<"up" | "down" | "">(""), hold = useRef<keyof typeof v>("h");
  const X = scale(0, day.tape.length - 1, 14, 214), Y = scale(0, 100, H - 16, 16), I = scale(H - 16, 16, 0, 100), shown = ready ? day.tape.length : Math.max(2, Math.ceil(t * day.tape.length)), hide = lv > 9 && ready && !g.last;
  const put = (k: keyof typeof v, n: number) => setV((o) => { const x = { ...o, [k]: clamp(Math.round(n), 1, 99) }; if (k === "h") x.h = Math.max(x.h, x.a, x.b); if (k === "l") x.l = Math.min(x.l, x.a, x.b); if (k === "a" || k === "b") { x.h = Math.max(x.h, x[k]); x.l = Math.min(x.l, x[k]); } return x; });
  const drag = useDrag((_, y, first) => { const n = I(y); if (first) hold.current = (Object.keys(v) as (keyof typeof v)[]).sort((p, q) => Math.abs(v[p] - n) - Math.abs(v[q] - n))[0]; put(hold.current, n); }, () => play("tick"), ready && !g.last);
  const check = () => {
    const top = Math.max(v.a, v.b), low = Math.min(v.a, v.b), err = (Math.abs(v.h - day.h) + Math.abs(v.l - day.l) + Math.abs(top - Math.max(day.o, day.c)) + Math.abs(low - Math.min(day.o, day.c))) / 4, right = (green === "up") === day.c >= day.o;
    g.mark(clamp(1 - (err - 3) / 14) * (right ? 1 : 0.4), `${right ? "" : `It ${day.c >= day.o ? "closed higher than it opened, so it's green" : "closed lower than it opened, so it's red"}. `}${candleName(day)}`);
  };
  const cx = 288, top = Math.max(v.a, v.b), low = Math.min(v.a, v.b), tone = green === "up" ? "var(--up)" : green === "down" ? "var(--down)" : "var(--mute)", real = day.c >= day.o ? "var(--up)" : "var(--down)";
  return (
    <Board>
      <svg className="gm-art" viewBox={`0 0 360 ${H}`} {...drag}>
        <rect x="226" y="0" width="134" height={H} rx="24" fill="var(--card2)" />
        <motion.g animate={{ opacity: hide ? 0.12 : 1 }}>
          <path d={path(day.tape.slice(0, shown).map((p, i) => [X(i), Y(p)]))} fill="none" stroke="var(--h)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
          <circle cx={X(0)} cy={Y(day.o)} r="6" fill="var(--card)" stroke="var(--h)" strokeWidth="3" /><text x={X(0)} y={Y(day.o) + (day.o > 50 ? -13 : 22)} className="gm-t">Open</text>
          <circle cx={X(shown - 1)} cy={Y(day.tape[shown - 1])} r="6" fill="var(--h)" />{ready && <text x={X(shown - 1)} y={Y(day.c) + (day.c > 50 ? -13 : 22)} textAnchor="end" className="gm-t">Close</text>}
        </motion.g>
        {ready && <g><path d={`M${cx} ${Y(v.h)}V${Y(v.l)}`} stroke={tone} strokeWidth="5" strokeLinecap="round" /><rect x={cx - 27} y={Y(top)} width="54" height={Math.max(4, Y(low) - Y(top))} rx="7" fill={tone} />
          {g.last && <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} fill="none" stroke={real} strokeWidth="3" strokeDasharray="5 5"><path d={`M${cx} ${Y(day.h)}V${Y(Math.max(day.o, day.c))}M${cx} ${Y(Math.min(day.o, day.c))}V${Y(day.l)}`} /><rect x={cx - 34} y={Y(Math.max(day.o, day.c))} width="68" height={Math.max(4, Math.abs(Y(day.o) - Y(day.c)))} rx="9" /></motion.g>}
          {([["h", "Highest price"], ["a", "One end of the body"], ["b", "Other end of the body"], ["l", "Lowest price"]] as const).map(([k, n]) => <Grip key={k} x={k === "h" || k === "l" ? cx : cx + 44} y={Y(v[k])} label={n} value={String(v[k])} nudge={(d) => put(k, v[k] + d)} off={!!g.last} />)}</g>}
      </svg>
      {!g.last && <Dock>{g.pips()}<p className="gm-tip">{ready ? "Drag the wick and the body to match the day" : "Watch the whole day trade"}</p>
        <Segments value={green} onChange={setGreen} label="Candle colour" options={[{ id: "down", label: "Closed lower" }, { id: "up", label: "Closed higher" }]} /><Btn full tone="hue" disabled={!ready || !green} onClick={check}>Forge it</Btn></Dock>}
      <After rounds={g} />
    </Board>
  );
}

function Candles({ bars, X, Y, w }: { bars: Bar[]; X: (i: number) => number; Y: (p: number) => number; w: number }) {
  return <g>{bars.map((b, i) => { const c = b.c >= b.o ? "var(--up)" : "var(--down)"; return <g key={i} fill={c} stroke={c}><path d={`M${X(i)} ${Y(b.h)}V${Y(b.l)}`} strokeWidth="1.6" /><rect x={X(i) - w / 2} y={Y(Math.max(b.o, b.c))} width={w} height={Math.max(1.5, Math.abs(Y(b.o) - Y(b.c)))} rx="1.5" stroke="none" /></g>; })}</g>;
}

/* ---- Plan the trade: drag the stop and the target, then let it run ---- */
export const Stops = staged(StopsRound, 2, 4);
function StopsRound({ r, lv, tag, brief, g }: GameProps & { g: Rounds }) {
  const account = 10000, H = useMemo(() => tall(470, brief), []);
  const s = useMemo(() => { const short = tag === "short" || (lv > 8 && r.n() < 0.4), vol = r.of([0.012, 0.018, 0.026]), past = makeBars(r, 26, r.int(40, 160), short ? -0.003 : 0.003, vol), next = makeBars(r, 22, past[25].c, short ? -0.004 : 0.004, vol); return { short, past, next, entry: past[25].c, atr: atr(past) }; }, []);
  const dir = s.short ? -1 : 1, [stop, setStop] = useState(s.entry - dir * s.atr * 0.5), [target, setTarget] = useState(s.entry + dir * s.atr * 0.7), [shares, setShares] = useState(10), [going, setGoing] = useState(false), hold = useRef<"stop" | "target">("stop");
  const span = Math.max(s.atr * 5, ...s.past.slice(6).map((b) => Math.max(b.h - s.entry, s.entry - b.l))) * 1.06, Y = scale(s.entry - span, s.entry + span, H - 12, 12), I = scale(H - 12, 12, s.entry - span, s.entry + span), X = (i: number) => 8 + i * 7.2;
  const plan: Plan = { entry: s.entry, stop, target, shares, account, atr: s.atr, short: s.short }, j = judgePlan(plan), out = useMemo(() => (going ? runPlan(plan, s.next) : null), [going]);
  const t = useRun(going && !g.last, 0.5 + (out ? out.at + 1 : 20) * 0.11, () => {
    const made = (out!.exit - s.entry) * dir * shares, fix = j.space < 1 ? `Your stop sat inside a normal day's swing of ${cash(s.atr, 2)}, so noise alone could trigger it.` : j.size < 1 ? (j.risk > 0.0105 ? `You risked ${(j.risk * 100).toFixed(1)}% on one idea. Around 1% lets you survive a bad streak.` : "Safe, but so small that being right barely matters.") : j.reward < 0.75 ? `You risked $1 to make ${cash(j.rr, 2)}. Aim for $1.50 or more, so a few wins cover many losses.` : "Risk near 1%, room for noise, and a reward worth waiting for.";
    g.mark(j.score, `${out!.why === "stop" ? "Stopped out" : out!.why === "target" ? "Target hit" : "Time ran out"}, ${made >= 0 ? "made" : "lost"} ${cash(Math.abs(made))}. ${fix} The plan is what's graded, because luck decides any single trade.`);
  });
  const lo = s.entry - span * 0.98, hi = s.entry + span * 0.98, setS = (p: number) => setStop(s.short ? clamp(p, s.entry + s.atr * 0.1, hi) : clamp(p, lo, s.entry - s.atr * 0.1)), setT = (p: number) => setTarget(s.short ? clamp(p, lo, s.entry - s.atr * 0.1) : clamp(p, s.entry + s.atr * 0.1, hi));
  const drag = useDrag((_, y, first) => { const p = I(y); if (first) hold.current = Math.abs(p - stop) < Math.abs(p - target) ? "stop" : "target"; (hold.current === "stop" ? setS : setT)(p); }, () => play("tick"), !going);
  const shown = going ? Math.min(out!.at + 1, Math.ceil(t * (out!.at + 1.5))) : 0, max = Math.floor((account / s.entry) * 1.5);
  return (
    <Board>
      <Hud items={[["At risk", `${cash(Math.abs(s.entry - stop) * shares)}`, j.risk > 0.0105 ? "down" : "up"], ["Of account", `${(j.risk * 100).toFixed(1)}%`, j.risk > 0.0105 ? "down" : "up"], ["Reward per $1", cash(j.rr, 2)]]} />
      <svg className="gm-art" viewBox={`0 0 360 ${H}`} {...drag}>
        <rect x="190" width="170" height={H} y="0" rx="20" fill="var(--card2)" />
        <rect x="190" width="170" y={Math.min(Y(target), Y(s.entry))} height={Math.abs(Y(target) - Y(s.entry))} fill="var(--up)" opacity=".16" /><rect x="190" width="170" y={Math.min(Y(stop), Y(s.entry))} height={Math.abs(Y(stop) - Y(s.entry))} fill="var(--down)" opacity=".16" />
        <Candles bars={s.past} X={X} Y={Y} w={5} /><Candles bars={s.next.slice(0, shown)} X={(i) => X(i + 26)} Y={Y} w={5} />
        <path d={`M0 ${Y(s.entry)}H360`} stroke="var(--ink)" strokeWidth="1.5" strokeDasharray="4 5" /><path d={`M150 ${Y(stop)}H360`} stroke="var(--down)" strokeWidth="3" /><path d={`M150 ${Y(target)}H360`} stroke="var(--up)" strokeWidth="3" />
        <text x="8" y={Y(s.entry) - 7} className="gm-t">{s.short ? "Short" : "Buy"} at {cash(s.entry, 2)}</text><text x="352" y={Y(stop) + (stop < s.entry ? 17 : -8)} textAnchor="end" className="gm-t down">Stop {cash(stop, 2)}</text><text x="352" y={Y(target) + (target > s.entry ? -8 : 17)} textAnchor="end" className="gm-t up">Target {cash(target, 2)}</text>
        <Grip x={214} y={Y(stop)} label="Stop loss" value={cash(stop, 2)} nudge={(d) => setS(stop + d * s.atr * 0.1)} off={going} /><Grip x={214} y={Y(target)} label="Target" value={cash(target, 2)} nudge={(d) => setT(target + d * s.atr * 0.1)} off={going} />
      </svg>
      {!going && <Dock>{g.pips()}<div className="gm-line"><span>Shares</span><b className="num">{shares}</b></div><Slider size="m" aria-label="Shares" value={shares} min={1} max={max} onChange={(_, n) => setShares(n)} color="var(--h)" /><p className="gm-tip">Account {cash(account)}. A normal day moves {cash(s.atr, 2)}.</p><Btn full tone="hue" onClick={() => { play("whoosh"); setGoing(true); }}>Place the trade</Btn></Dock>}
      <After rounds={g} />
    </Board>
  );
}

/* ---- Beat the market: real history, one button ---- */
export function Timing({ r, lv, brief, onEnd }: GameProps) {
  const H = useMemo(() => tall(400, brief), []), era = useMemo(() => makeEra(r, brief ? 8 : lv > 10 ? 15 : 10), []), [on, setOn] = useState(false), [pos, setPos] = useState(0), [inn, setInn] = useState(true), held = useRef<boolean[]>([]), acc = useRef(0), n = era.at.length - 1, over = pos >= n;
  const now = timed(era.at.slice(0, pos + 1), held.current), speed = n / (brief ? 16 : 24);
  useLoop((dt) => { acc.current += dt * speed; while (acc.current >= 1 && held.current.length < n) { acc.current--; held.current.push(inn); } if (held.current.length !== pos) { setPos(held.current.length); if (held.current.length >= n) play("bell"); } }, on && !over);
  const hi = Math.max(...now.line, ...now.base, 1.3), lo = Math.min(...now.line, ...now.base, 0.8), X = scale(0, n, 10, 350), Y = scale(lo, hi, H - 24, 24), k = era.month + pos, date = new Date(era.year, k), out = held.current.filter((x) => !x).length;
  const done = () => { const f = now.you / now.hold; onEnd(clamp((f - 0.7) / 0.28), `That was ${era.name}, from ${new Date(era.year, era.month).toLocaleDateString("en-US", { month: "long", year: "numeric" })}. Staying in turned $1,000 into ${cash(now.hold * 1000)}. You ended with ${cash(now.you * 1000)}${out ? `, after sitting out ${out} months. The best month you missed gained ${(now.bestMissed * 100).toFixed(1)}%` : ""}. Big up months hide inside scary stretches, which is why jumping out usually costs more than it saves.`); };
  return (
    <Board>
      <Hud items={[["Yours", cash(now.you * 1000)], ["Just holding", cash(now.hold * 1000)], [over ? "The end" : "Month", over ? date.toLocaleDateString("en-US", { month: "short", year: "numeric" }) : `${pos} of ${n}`]]} />
      <svg className="gm-art" viewBox={`0 0 360 ${H}`}>
        {held.current.map((h, i) => (h ? null : <rect key={i} x={X(i)} y="0" width={(340 / n) + 0.4} height={H} fill="var(--card2)" />))}
        <path d={`M10 ${Y(1)}H350`} stroke="var(--line)" strokeWidth="2" strokeDasharray="3 6" />
        <path d={path(now.base.map((v, i) => [X(i), Y(v)]))} fill="none" stroke="var(--mute)" strokeWidth="2.5" strokeLinejoin="round" /><path d={path(now.line.map((v, i) => [X(i), Y(v)]))} fill="none" stroke="var(--h)" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={X(pos)} cy={Y(now.line[pos])} r="8" fill={inn ? "var(--h)" : "var(--card)"} stroke="var(--h)" strokeWidth="4" />
      </svg>
      <Dock>
        {over ? <Btn full tone="hue" onClick={done}>See what really happened</Btn> : !on ? <><p className="gm-tip">A real market from a year you don't know. Get out before the drops, get back in for the rises.</p><Btn full tone="hue" onClick={() => { play("bell"); setOn(true); }}>Open the market</Btn></>
          : <><p className="gm-tip">{inn ? "Your money is in the market" : "You're in cash. You miss the falls, and the rises too."}</p><Btn full big tone={inn ? "bad" : "good"} quiet onClick={() => { setInn(!inn); play(inn ? "whoosh" : "coin"); buzz(12); }}>{inn ? "Get out" : "Get back in"}</Btn></>}
      </Dock>
    </Board>
  );
}
