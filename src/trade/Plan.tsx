import { useEffect, useMemo, useState } from "react";
import { Slider } from "../m3/Slider";
import { buzz, confetti, play } from "../lib/juice";
import { Btn, Segments, Sheet } from "../components/ui";
import { getHistory, type PriceBar } from "./feed";
import { brief, cash, currency } from "./format";
import { listing, lotOf, short } from "./symbols";
import { later, type Plan as P } from "./engine";
import { useAccount, useTrade } from "./store";
import { useDesk } from "./parts";

/** What putting in the same amount every month would have done, on real past prices. */
export function replay(bars: PriceBar[], amount: number, every: P["every"]) {
  let units = 0, put = 0, next = 0; const line: { t: number; put: number; v: number }[] = [];
  for (const b of bars) { const t = b.t * 1000; if (t >= next) { units += amount / b.c; put += amount; next = later(t, every) - 2 * 86_400_000; } line.push({ t, put, v: units * b.c }); }
  return line;
}
export function PlanSheet() {
  const sym = useDesk((d) => d.plan), [last, setLast] = useState(sym);
  useEffect(() => { if (sym) setLast(sym); }, [sym]);
  const close = () => useDesk.setState({ plan: "" });
  return <Sheet open={!!sym} onClose={close} title={`Buy ${last ? listing(last)?.n ?? short(last) : ""} regularly`}>{last && <Form key={last} sym={last} onClose={close} />}</Sheet>;
}
function Form({ sym, onClose }: { sym: string; onClose: () => void }) {
  const { cur, marks } = useAccount(), plan = useTrade((s) => s.plan), k = currency(cur).scale, [every, setEvery] = useState<P["every"]>("month"), [step, setStep] = useState(4), [bars, setBars] = useState<PriceBar[] | null>(null);
  const SIZES = [5, 10, 20, 30, 50, 75, 100, 150, 200, 300, 500, 1000].map((x) => x * k), amount = SIZES[step], px = marks[sym]?.px, tooSmall = lotOf(sym) >= 1 && px !== undefined && amount < px;
  useEffect(() => { let dead = false; void getHistory(sym, "5y").then((b) => { if (!dead) setBars(b); }); return () => { dead = true; }; }, [sym]);
  const line = useMemo(() => (bars && bars.length > 20 ? replay(bars, amount, every) : null), [bars, amount, every]), end = line?.[line.length - 1], years = line ? (line[line.length - 1].t - line[0].t) / 31_557_600_000 : 0;
  const W = 320, H = 130, hi = line ? Math.max(...line.map((p) => Math.max(p.v, p.put))) : 1, path = (f: "v" | "put") => line!.map((p, i) => `${i ? "L" : "M"}${((i / (line!.length - 1)) * W).toFixed(1)} ${(H - (p[f] / hi) * (H - 8)).toFixed(1)}`).join("");
  return (
    <div className="tr-ticket">
      <Segments value={every} onChange={setEvery} label="How often" options={[{ id: "week", label: "Every week" }, { id: "month", label: "Every month" }]} />
      <p className="tr-big num">{cash(amount, cur, 0)}</p>
      <Slider size="m" aria-label="Amount each time" value={step} min={0} max={SIZES.length - 1} onChange={(_, v) => setStep(v)} getAriaValueText={() => cash(amount, cur, 0)} />
      {line && end ? <figure className="tr-replay"><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Putting in ${cash(end.put, cur, 0)} over ${years.toFixed(0)} years would now be worth ${cash(end.v, cur, 0)}`}><path d={`${path("v")}L${W} ${H}L0 ${H}Z`} fill="var(--soft)" /><path d={path("put")} fill="none" stroke="var(--mute)" strokeWidth="2" strokeDasharray="4 5" /><path d={path("v")} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinejoin="round" /></svg>
        <figcaption>If you'd done this for the last {years < 1.5 ? "year" : `${Math.round(years)} years`}, you'd have put in <b className="num">{brief(end.put, cur)}</b> and have <b className={`num ${end.v >= end.put ? "tr-up" : "tr-down"}`}>{brief(end.v, cur)}</b> now. That's from real past prices, before dividends and charges. The next few years will be different.</figcaption></figure> : <p className="tr-src">{bars ? "There isn't enough price history to replay this one." : "Replaying it on real past prices"}</p>}
      {tooSmall && <p className="tr-tip">One share costs {cash(px, cur)}, so {cash(amount, cur, 0)} won't buy any. Raise the amount, or pick a cheaper fund.</p>}
      <Btn full big disabled={tooSmall} onClick={() => { plan({ sym, amount, every, next: Date.now() }); play("bell"); buzz([20, 40, 20]); confetti(0.4); onClose(); }}>Start today</Btn>
      <p className="tr-src">Buys happen when Cape Street is open on or after the due date, at the price then. Stop any time from your portfolio.</p>
    </div>);
}
