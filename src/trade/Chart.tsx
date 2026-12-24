import { useEffect, useRef, useState } from "react";
import { AreaSeries, CandlestickSeries, ColorType, CrosshairMode, HistogramSeries, LineStyle, createChart, type IChartApi, type IPriceLine, type ISeriesApi, type UTCTimestamp } from "lightweight-charts";
import { getHistory, isCrypto, type PriceBar, type Quote, type Range } from "./feed";
import { money } from "./format";
import { buzz, play } from "../lib/juice";
import { useShelf } from "./shelf";
import { useDesk } from "./parts";

export const RANGES: { id: Range; label: string }[] = [{ id: "1d", label: "1D" }, { id: "5d", label: "5D" }, { id: "1mo", label: "1M" }, { id: "6mo", label: "6M" }, { id: "1y", label: "1Y" }, { id: "5y", label: "5Y" }];
const COIN_STEP: Record<Range, number> = { "1d": 900, "5d": 3600, "1mo": 21600, "6mo": 86400, "1y": 86400, "5y": 604800 };
/** Half-hour candles on a phone, so they keep their bodies. */
const stepOf = (r: Range, el: HTMLElement | null) => (r === "1d" && (el?.clientWidth ?? 0) < 500 ? 1800 : COIN_STEP[r]);
const css = (v: string, or: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || or;
const colours = () => { const dark = document.documentElement.dataset.dark === "true"; return { up: css("--up", dark ? "#7FD0B1" : "#4FA585"), down: css("--down", dark ? "#F09AAA" : "#CC6A86"), ink: css("--mute", "#766983"), line: dark ? "rgba(255,255,255,.08)" : "rgba(60,40,80,.09)", accent: css("--accent", "#B5527F") }; };
const fade = (c: string, a: number) => { const m = /^#([0-9a-f]{6})$/i.exec(c); if (!m) return c; const n = parseInt(m[1], 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
/** Merges small candles into bigger ones so a day of crypto stays readable on a phone. */
const group = (b: PriceBar[], step: number) => b.reduce<PriceBar[]>((out, x) => {
  const t = Math.floor(x.t / step) * step, last = out[out.length - 1];
  if (last?.t === t) { last.h = Math.max(last.h, x.h); last.l = Math.min(last.l, x.l); last.c = x.c; last.v += x.v; } else out.push({ ...x, t });
  return out;
}, []);
const T = (t: number) => t as UTCTimestamp;

export function Chart({ quote, symbol, lines }: { quote?: Quote; symbol: string; lines: { price: number; label: string; tone: "avg" | "buy" | "sell" }[] }) {
  const el = useRef<HTMLDivElement>(null), chart = useRef<IChartApi>(null), candles = useRef<ISeriesApi<"Candlestick">>(null), vol = useRef<ISeriesApi<"Histogram">>(null), area = useRef<ISeriesApi<"Area">>(null);
  const [look, setLook] = useState<"line" | "candles">(() => (localStorage.getItem("capestreet-chart") === "candles" ? "candles" : "line"));
  const bars = useRef<PriceBar[]>([]), drawn = useRef<[ISeriesApi<"Area"> | ISeriesApi<"Candlestick">, IPriceLine][]>([]);
  // Longer ranges are shared with the company list and Quick analysis. Opened from the list, the chart starts on the period chosen there.
  const period = useShelf((s) => s.period), [today, setToday] = useState(() => useDesk.getState().room !== "names"), was = useRef(period), range: Range = today ? "1d" : period;
  useEffect(() => { if (was.current !== period) { was.current = period; setToday(false); } }, [period]);
  const setRange = (r: Range) => { setToday(r === "1d"); if (r !== "1d") useShelf.setState({ period: r }); };
  const [state, setState] = useState<"loading" | "ready" | "empty">("loading");
  const [hover, setHover] = useState<PriceBar | null>(null);
  const [skin, setSkin] = useState(0);
  const cur = quote?.currency ?? "USD", index = symbol.startsWith("^");

  useEffect(() => {
    const c = createChart(el.current!, { autoSize: true, handleScale: { mouseWheel: false }, handleScroll: { mouseWheel: false, vertTouchDrag: false }, layout: { attributionLogo: true, background: { type: ColorType.Solid, color: "transparent" }, fontFamily: getComputedStyle(document.body).fontFamily, fontSize: 11 }, crosshair: { mode: CrosshairMode.Magnet }, rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.08, bottom: 0.24 } }, timeScale: { borderVisible: false, timeVisible: true, secondsVisible: false, rightOffset: 2 } });
    candles.current = c.addSeries(CandlestickSeries, { borderVisible: false });
    area.current = c.addSeries(AreaSeries, { lineWidth: 3, priceLineVisible: false, lastValueVisible: false });
    vol.current = c.addSeries(HistogramSeries, { priceFormat: { type: "volume" }, priceScaleId: "v", lastValueVisible: false, priceLineVisible: false });
    c.priceScale("v").applyOptions({ scaleMargins: { top: 0.84, bottom: 0 } });
    c.subscribeCrosshairMove((p) => { const b = p.time === undefined ? undefined : bars.current.find((x) => x.t === (p.time as number)); setHover(b ?? null); });
    chart.current = c;
    const watch = new MutationObserver(() => setSkin((n) => n + 1));
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-dark", "style"] });
    return () => { watch.disconnect(); c.remove(); };
  }, []);

  // Today's line is green above the last close and red below it. Longer ones compare with where they start.
  const rising = () => { const b = bars.current, from = range === "1d" && quote?.symbol === symbol && !quote.split ? quote.prevClose : b[0]?.o ?? 0; return (b[b.length - 1]?.c ?? 0) >= from; }, painted = useRef<boolean | null>(null);
  const paintLine = () => { const k = colours(), up = (painted.current = rising()), c = up ? k.up : k.down; area.current?.applyOptions({ lineColor: c, topColor: fade(c, 0.28), bottomColor: fade(c, 0.02) }); };
  useEffect(() => { candles.current?.applyOptions({ visible: look === "candles" }); area.current?.applyOptions({ visible: look === "line" }); localStorage.setItem("capestreet-chart", look); }, [look]);
  const paintVol = () => { const k = colours(); vol.current?.setData(bars.current.map((b) => ({ time: T(b.t), value: b.v, color: fade(b.c >= b.o ? k.up : k.down, 0.32) }))); };
  useEffect(() => {
    const k = colours();
    chart.current?.applyOptions({ layout: { textColor: k.ink }, grid: { vertLines: { visible: false }, horzLines: { color: k.line } }, crosshair: { vertLine: { color: k.accent, width: 1, style: LineStyle.Dashed, labelBackgroundColor: k.accent }, horzLine: { color: k.accent, width: 1, style: LineStyle.Dashed, labelBackgroundColor: k.accent } } });
    candles.current?.applyOptions({ upColor: k.up, downColor: k.down, wickUpColor: k.up, wickDownColor: k.down });
    paintVol(); paintLine();
  }, [skin]);

  useEffect(() => {
    let dead = false;
    const load = (first: boolean) => getHistory(symbol, range).then((raw) => {
      const b = isCrypto(symbol) && range === "1d" ? group(raw, stepOf(range, el.current)) : raw;
      if (dead || (!b.length && !first)) return;
      bars.current = b.map((x) => ({ ...x })); setHover(null); setState(b.length ? "ready" : "empty");
      const p = b[b.length - 1]?.c ?? 1, precision = p >= 1 ? 2 : p >= 0.01 ? 4 : 6, long = range === "6mo" || range === "1y" || range === "5y";
      chart.current?.applyOptions({
        localization: { priceFormatter: (v: number) => (v < 0 ? "" : money(v, cur, index)), timeFormatter: (t: number) => new Date(t * 1000).toLocaleString([], long ? { day: "numeric", month: "short", year: "numeric" } : { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) },
        timeScale: { tickMarkFormatter: (t: number) => new Date(t * 1000).toLocaleString([], range === "1d" ? { hour: "numeric", minute: "2-digit" } : range === "5y" ? { month: "short", year: "2-digit" } : { day: "numeric", month: "short" }) },
      });
      for (const x of [candles, area]) x.current?.applyOptions({ priceFormat: { type: "price", precision, minMove: 10 ** -precision } });
      candles.current?.setData(b.map((x) => ({ time: T(x.t), open: x.o, high: x.h, low: x.l, close: x.c }))); area.current?.setData(b.map((x) => ({ time: T(x.t), value: x.c }))); paintVol(); paintLine();
      if (first) chart.current?.timeScale().fitContent();
    });
    setState("loading"); void load(true);
    const t = setInterval(() => { if (!document.hidden && range === "1d") void load(false); }, 60_000);
    return () => { dead = true; clearInterval(t); };
  }, [symbol, range, cur]);

  // The newest candle follows the real price between history refreshes.
  useEffect(() => {
    const b = bars.current, last = b[b.length - 1];
    if (!quote || quote.symbol !== symbol || state !== "ready" || !last) return;
    const at = quote.at / 1000, step = stepOf(range, el.current), slot = (quote.live && range !== "5y") || (quote.flow && range === "1d") ? Math.floor(at / step) * step : last.t;
    if (at < last.t) return;
    if (slot > last.t) b.push({ t: slot, o: last.c, h: quote.price, l: quote.price, c: quote.price, v: 0 });
    else { last.c = quote.price; last.h = Math.max(last.h, quote.price); last.l = Math.min(last.l, quote.price); }
    const n = b[b.length - 1]; candles.current?.update({ time: T(n.t), open: n.o, high: n.h, low: n.l, close: n.c }); area.current?.update({ time: T(n.t), value: n.c }); if (painted.current !== rising()) paintLine();
  }, [quote?.price, quote?.at, state]);

  const sig = lines.map((l) => `${l.label}${l.price}`).join("|");
  useEffect(() => {
    const k = colours();
    const host = look === "line" ? area.current! : candles.current!;
    for (const [on, l] of drawn.current) on.removePriceLine(l);
    drawn.current = lines.map((l) => [host, host.createPriceLine({ price: l.price, title: l.label, color: l.tone === "avg" ? k.accent : l.tone === "buy" ? k.up : k.down, lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: false })]);
  }, [sig, skin, look]);

  const b = hover ?? bars.current[bars.current.length - 1];
  return (
    <div className="tr-chart">
      {look === "candles" && <div className="tr-ohlc num" aria-live="off">{state === "ready" && b ? (["o", "h", "l", "c"] as const).map((x) => <span key={x}><i>{{ o: "Open", h: "High", l: "Low", c: "Close" }[x]}</i>{b[x] >= 10_000 ? money(Math.round(b[x]), cur, index).replace(/\.00$/, "") : money(b[x], cur, index)}</span>) : <span>&nbsp;</span>}</div>}
      <div className="tr-canvas"><div ref={el} className="tr-plot" />{look === "line" && hover && <span className="tr-hover num"><b>{money(hover.c, cur, index)}</b>{new Date(hover.t * 1000).toLocaleString([], range === "1d" ? { hour: "numeric", minute: "2-digit" } : { day: "numeric", month: "short", year: "numeric" })}</span>}{state !== "ready" && <p className="tr-veil">{state === "loading" ? "Loading real prices" : "No chart data came back for this one. Try another range."}</p>}</div>
      <div className="tr-ranges"><div role="tablist" aria-label="Chart range">{RANGES.map((r) => <button key={r.id} role="tab" aria-selected={range === r.id} onClick={() => { play("tick"); buzz(5); setRange(r.id); }}>{r.label}</button>)}</div>
        <button className="tr-look" aria-pressed={look === "candles"} aria-label="Show candles" onClick={() => { play("tick"); buzz(5); setLook(look === "line" ? "candles" : "line"); }}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 3v3m0 10v5M17 3v5m0 8v4" /><rect x="4.500" y="6" width="5" height="10" rx="1.500" /><rect x="14.500" y="8" width="5" height="8" rx="1.500" fill="currentColor" /></svg></button></div>
    </div>
  );
}
