import { useEffect, useRef, useState } from "react";
import { Btn } from "../components/ui";
import { play } from "../lib/juice";
import { gauss, quantile, rng } from "./math";
import { Dial, Notes, Stat, css, money, perc, useWidth } from "./kit";
import { claim } from "./store";

const PATHS = 5000, H = 280, B = 22;
interface Done { p5: number; p25: number; p50: number; p75: number; p95: number; paid: number; hit: number; }

export function MonteCarlo() {
  const [start, setStart] = useState(5000), [add, setAdd] = useState(200), [years, setYears] = useState(20), [mu, setMu] = useState(0.07), [vol, setVol] = useState(0.16), [goal, setGoal] = useState(150_000);
  const [n, setN] = useState(0), [live, setLive] = useState(0), [done, setDone] = useState<Done | null>(null), [stale, setStale] = useState(false);
  const [box, W] = useWidth(), cv = useRef<HTMLCanvasElement>(null), raf = useRef(0);
  const busy = n > 0 && !done;
  const touch = (f: (v: number) => void) => (v: number) => { f(v); setStale(true); };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const run = (quiet = false) => {
    cancelAnimationFrame(raf.current);
    const c = cv.current!, g = c.getContext("2d")!, dpr = Math.min(2, devicePixelRatio || 1);
    c.width = W * dpr; c.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const months = years * 12, z = gauss(rng(Date.now())), drift = (mu - vol * vol / 2) / 12, s = vol / Math.sqrt(12);
    const one = (out: Float64Array) => { let v = start; out[0] = v; for (let i = 1; i <= months; i++) { v = v * Math.exp(drift + s * z()) + add; out[i] = v; } };
    const all = Array.from({ length: PATHS }, () => new Float64Array(0));
    // The first few hundred paths set the scale before anything is drawn.
    for (let i = 0; i < 300; i++) one(all[i] = new Float64Array(months + 1));
    const ends = all.slice(0, 300).map((a) => a[months]).sort((a, b) => a - b), top = Math.max(quantile(ends, 0.96) * 1.12, goal * 1.08, start * 1.2);
    const X = (i: number) => (i / months) * W, Y = (v: number) => (H - B) * (1 - v / top);
    const cols = ["--lab-blue", "--lab-pink", "--lab-lilac", "--lab-mint", "--lab-butter"].map(css), ink = css("--ink"), mute = css("--mute");
    let k = 0, hit = 0;
    setDone(null); setStale(false); setN(1); if (!quiet) play("bell");
    const frame = () => {
      const stop = Math.min(PATHS, k + (quiet ? 250 : 60));
      for (; k < stop; k++) {
        if (!all[k].length) one(all[k] = new Float64Array(months + 1));
        const a = all[k]; if (a[months] >= goal) hit++;
        if (k % 4) continue;
        g.beginPath(); g.globalAlpha = 0.09; g.lineWidth = 1; g.strokeStyle = cols[(k / 4) % cols.length];
        const jump = Math.max(1, Math.round(months / 90)); g.moveTo(0, Y(a[0]));
        for (let i = jump; i <= months; i += jump) g.lineTo(X(i), Y(a[i])); g.stroke();
      }
      setN(k); setLive(hit / k);
      if (k < PATHS) { raf.current = requestAnimationFrame(frame); return; }
      const N = 48, at = Array.from({ length: N + 1 }, (_, i) => Math.round((i / N) * months)), qs = [0.05, 0.25, 0.5, 0.75, 0.95];
      const fan = at.map((i) => { const col = Float64Array.from(all, (a) => a[i]).sort(); return qs.map((q) => quantile(col, q)); });
      const band = (a: number, b: number, alpha: number) => { g.beginPath(); fan.forEach((f, i) => g.lineTo(X(at[i]), Y(f[b]))); for (let i = N; i >= 0; i--) g.lineTo(X(at[i]), Y(fan[i][a])); g.closePath(); g.globalAlpha = alpha; g.fillStyle = css("--lab-line"); g.fill(); };
      band(0, 4, 0.13); band(1, 3, 0.2);
      g.globalAlpha = 1; g.lineWidth = 3; g.lineJoin = "round"; g.strokeStyle = ink; g.beginPath(); fan.forEach((f, i) => g.lineTo(X(at[i]), Y(f[2]))); g.stroke();
      g.setLineDash([7, 6]); g.lineWidth = 2; g.strokeStyle = css("--lab-butter"); g.beginPath(); g.moveTo(0, Y(goal)); g.lineTo(W, Y(goal)); g.stroke(); g.setLineDash([]);
      g.fillStyle = mute; g.font = '600 13px "Google Sans Flex Variable", sans-serif'; g.fillText(`Goal ${money(goal)}`, 6, Y(goal) > 24 ? Y(goal) - 7 : Y(goal) + 17); g.fillText("Now", 4, H - 5); g.textAlign = "right"; g.fillText(`Year ${years}`, W - 4, H - 5); g.textAlign = "left";
      const e = fan[N]; setDone({ p5: e[0], p25: e[1], p50: e[2], p75: e[3], p95: e[4], paid: start + add * months, hit: hit / PATHS });
      if (!quiet) { play("win"); claim("monte"); }
    };
    raf.current = requestAnimationFrame(frame);
  };
  useEffect(() => { run(true); }, [W]);

  return (
    <>
      <div className="lab-cols"><div className="lab-col">
      <section className="card lab-stack">
        <div className="lab-now"><div><span>Chance of reaching {money(goal)}</span><b className="num">{perc(done ? done.hit : live, 0)}</b></div><Btn tone="blue" disabled={busy} onClick={() => run()}>{busy ? `${n.toLocaleString("en-US")} futures` : stale ? "Run again" : "Run 5,000 futures"}</Btn></div>
        <div ref={box} className={`lab-chart ${stale && !busy ? "stale" : ""}`}><canvas ref={cv} style={{ width: "100%", height: H }} role="img" aria-label="Simulated futures for your savings" /></div>
        {stale && !busy && <p className="muted center">Settings changed. Run it again to update the picture.</p>}
        {done && !stale && <div className="lab-stats"><Stat k="Unlucky, 1 in 20" v={money(done.p5)} tone={done.p5 < done.paid ? "down" : ""} /><Stat k="Middle outcome" v={money(done.p50)} /><Stat k="Lucky, 1 in 20" v={money(done.p95)} tone="up" /><Stat k="You put in" v={money(done.paid)} /></div>}
      </section>
      </div><div className="lab-col">
      <section className="card lab-dials"><h2>Your plan</h2>
        <Dial label="Starting amount" value={start} min={0} max={50_000} step={500} fmt={money} onChange={touch(setStart)} disabled={busy} />
        <Dial label="Added every month" value={add} min={0} max={2000} step={25} fmt={money} onChange={touch(setAdd)} disabled={busy} />
        <Dial label="Years" value={years} min={1} max={40} onChange={touch(setYears)} disabled={busy} />
        <Dial label="Goal" value={goal} min={5000} max={1_000_000} step={5000} fmt={money} onChange={touch(setGoal)} disabled={busy} />
      </section>
      <section className="card lab-dials"><h2>The market you imagine</h2>
        <Dial label="Average yearly return" value={mu} min={-0.05} max={0.2} step={0.005} fmt={(v) => perc(v)} onChange={touch(setMu)} disabled={busy} />
        <Dial label="Volatility" value={vol} min={0} max={0.8} step={0.01} fmt={(v) => perc(v, 0)} onChange={touch(setVol)} disabled={busy} />
        <p className="muted">Typical growth is lower than the average: about {perc(mu - vol * vol / 2)} a year here. That gap is the cost of volatility.</p>
      </section>
      </div></div>
      <Notes teach="A plan has a range of outcomes, not one answer. More volatility widens the range and drags down the middle." lie="Every month is drawn from the same bell curve. Real markets have crashes, streaks and slow decades, and this ignores inflation, tax and fees." />
    </>
  );
}
