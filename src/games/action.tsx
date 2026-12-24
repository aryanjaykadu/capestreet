import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Hero } from "../hero/Hero";
import { useHero } from "../hero/store";
import { Btn, glide, pop } from "../components/ui";
import { Check } from "../components/Icons";
import { buzz, isCalm, play } from "../lib/juice";
import { burst } from "../components/Fx";
import { Board, Dock, Hud, cash, tall, useLoop, type GameProps } from "./kit";
import { clamp } from "./logic";
import { SPEND, WHACK, hitScore, makeGates, makePairs, pairScore } from "./logic2";
import { cool, extra, hit as score, isFire, slip, useHeat } from "./heat";

/** Three, two, one. Gives people a moment to get their thumbs ready. */
export function useCount(on = true) {
  const [n, set] = useState(on ? 3 : 0);
  useEffect(() => { if (!n) return; play("count"); const t = setTimeout(() => { set(n - 1); if (n === 1) play("go"); }, isCalm() ? 250 : 620); return () => clearTimeout(t); }, [n]);
  return n;
}
export const CountDown = ({ n }: { n: number }) => <AnimatePresence>{n > 0 && <motion.div key={n} className="gx-count" initial={{ scale: 2.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }} transition={pop}>{n}</motion.div>}</AnimatePresence>;

/* ---- Cape run: fly through the right answer ---- */
export function Flight({ r, lv, brief, tag, onEnd }: GameProps) {
  const H = useMemo(() => tall(300, brief, 300, 460), []), n = brief ? 5 : 10, gates = useMemo(() => makeGates(r, lv, tag, n), []), look = useHero((h) => h.look), count = useCount();
  const secs = Math.max(2.9, 5 - lv * 0.1), gap = 360, speed = gap / secs, s = useRef({ y: H / 2, vy: 0, x: 0, at: 0, right: 0, held: false, over: false, run: 0 }), marks = useRef<boolean[]>([]), [, draw] = useState(0), [flash, setFlash] = useState<"ok" | "no" | null>(null), svg = useRef<SVGSVGElement>(null);
  // Coins lead to the right answer at first. Later on they're just as likely to lead you astray, and storm clouds join in.
  const bits = useMemo(() => gates.flatMap((g, i) => { const up = lv < 4 ? g.top : r.n() < 0.5, coins = Array.from({ length: 5 }, (_, k) => ({ x: gap * i + 96 + k * 36, y: H / 2 + (up ? -1 : 1) * H * 0.25 * ((k + 1) / 5), storm: false, got: false })); return lv >= 3 && i && r.n() < 0.7 ? [...coins, { x: gap * i + 40, y: H * (r.n() < 0.5 ? 0.24 : 0.76), storm: true, got: false }] : coins; }), []);
  const spot = (y: number) => { const b = svg.current?.getBoundingClientRect(); return b ? { x: b.left + (X / 360) * b.width, y: b.top + (y / H) * b.height - 26 } : undefined; }, X = 84;
  const push = (on: boolean) => { if (on && !s.current.held) { play("drop"); } s.current.held = on; };
  useEffect(() => { const d = (e: KeyboardEvent) => { if (e.key === " " || e.key === "ArrowUp") { e.preventDefault(); push(true); } }, u = (e: KeyboardEvent) => { if (e.key === " " || e.key === "ArrowUp") push(false); }; addEventListener("keydown", d); addEventListener("keyup", u); return () => { removeEventListener("keydown", d); removeEventListener("keyup", u); }; }, []);
  useLoop((dt) => {
    const o = s.current; if (o.over) return;
    o.vy += (o.held ? -620 : 460) * dt; o.vy = clamp(o.vy, -250, 250); o.y += o.vy * dt;
    if (o.y < 30) { o.y = 30; o.vy = 0; } if (o.y > H - 34) { o.y = H - 34; o.vy = 0; }
    o.x += speed * dt;
    for (const b of bits) { if (b.got || Math.abs(b.x - o.x - 36) > 26 || Math.abs(b.y - o.y) > (b.storm ? 34 : 32)) continue; b.got = true; if (b.storm) { o.vy = o.y < b.y ? -230 : 230; play("slam"); slip(spot(o.y)); setFlash("no"); setTimeout(() => setFlash(null), 200); } else { play("coin", o.run = Math.min(7, o.run + 1)); extra(20, spot(o.y)); } }
    if (o.x >= gap * (o.at + 1) - 60) {
      const g = gates[o.at], ok = (o.y < H / 2) === g.top; marks.current.push(ok); o.at++; o.run = 0; if (ok) { o.right++; score(1, spot(o.y)); } else slip(spot(o.y));
      play(ok ? "coin" : "wrong"); setFlash(ok ? "ok" : "no"); setTimeout(() => setFlash(null), 260);
      if (o.at >= n) { o.over = true; setTimeout(() => onEnd(o.right / n, o.right === n ? "Every gate, at full speed. Those sums are automatic now." : `You made ${o.right} of ${n}. ${missed(gates, marks.current)}`), 700); }
    }
    draw((k) => k + 1);
  }, count === 0);
  const o = s.current, g = gates[Math.min(o.at, n - 1)], fire = isFire(useHeat.getState());
  return (
    <Board className="gx-fly">
      <div className="gx-ask" key={o.at}><small>Gate {Math.min(o.at + 1, n)} of {n}</small><motion.b initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={pop}>{g.q}</motion.b></div>
      <div className={`gx-sky ${flash ?? ""}`} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); push(true); }} onPointerUp={() => push(false)} onPointerCancel={() => push(false)} role="application" aria-label="Hold to fly up, let go to come down">
        <svg ref={svg} viewBox={`0 0 360 ${H}`}>
          {Array.from({ length: 7 }, (_, i) => <ellipse key={i} cx={((i * 97 - o.x * (0.2 + (i % 3) * 0.12)) % 460 + 460) % 460 - 50} cy={36 + ((i * 71) % (H - 80))} rx={24 + (i % 3) * 12} ry="9" fill="#fff" opacity=".42" />)}
          <path d={`M0 ${H}V${H - 26}${Array.from({ length: 20 }, (_, i) => { const x = i * 24 - (o.x * 0.7) % 24, k = Math.floor(o.x * 0.7 / 24) + i; return `H${x.toFixed(1)}V${H - 14 - ((k * 37) % 5) * 7}`; }).join("")}H360V${H}Z`} fill="#1B2560" opacity=".55" />
          {gates.map((q, i) => { const x = gap * (i + 1) + 24 + X - 60 - o.x; if (x < -90 || x > 420) return null; const done = i < o.at, top = q.top ? q.right : q.wrong, low = q.top ? q.wrong : q.right, box = (y: number, t: string, ok: boolean) => <g key={y} opacity={done && !ok ? 0.35 : 1}><rect x={x - 46} y={y - 24} width="92" height="48" rx="16" fill={done ? (ok ? "var(--up-fill)" : "var(--down-fill)") : "#fff"} /><text x={x} y={y + 6} textAnchor="middle" fontSize={t.length > 8 ? 14 : 18} fontWeight="760" fill={done ? "#fff" : "#17122B"}>{t}</text></g>; return <g key={i}><rect x={x - 5} y={H / 2 - 24} width="10" height="48" rx="5" fill="#17122B" />{box(H * 0.25, top, q.top)}{box(H * 0.75, low, !q.top)}</g>; })}
          {bits.map((b, i) => { const x = b.x + 24 + X - 60 - o.x; return b.got || x < -40 || x > 400 ? null : b.storm ? <g key={i} transform={`translate(${x} ${b.y})`}><path d="M-26 8a13 13 0 0 1 4-25 17 17 0 0 1 32-3 14 14 0 0 1 16 28Z" fill="#3B3560" /><path d="M2 6l-9 15h8l-4 13 14-18h-8l5-10Z" fill="#FFC83D" /></g> : <g key={i} transform={`translate(${x} ${b.y})`}><circle r="11" fill="#FFC83D" stroke="#C98A00" strokeWidth="3" /><path d="M0-5v10" stroke="#C98A00" strokeWidth="3" strokeLinecap="round" /></g>; })}
          {fire && [0, 1, 2].map((k) => <path key={k} d={`M${X - 46 - ((o.x * 1.4 + k * 19) % 34)} ${o.y - 16 + k * 17}h-${26 + k * 9}`} stroke={["#FF7657", "#FFC83D", "#FF5D9E"][k]} strokeWidth="7" strokeLinecap="round" />)}
          <g transform={`translate(${X - 38} ${o.y - 36}) rotate(${clamp(o.vy / 9, -24, 24)} 38 38)`}><Hero look={look} size={76} mood={flash === "no" ? "shock" : "happy"} still /></g>
        </svg>
        <CountDown n={count} />
      </div>
      <Dock><p className="gm-tip">Hold to rise, let go to fall. {lv < 4 ? "The coins lead to the right answer." : "Careful, the coins don't always lead the right way."}</p></Dock>
    </Board>
  );
}
const missed = (g: ReturnType<typeof makeGates>, m: boolean[]) => { const i = m.findIndex((x) => !x); return i < 0 ? "" : `${g[i].q} is ${g[i].right}.`; };

/* ---- Whack the fee ---- */
interface Mole { id: number; hole: number; text: string; bad: boolean; until: number; hit?: boolean; /** A rare refund: quick, and worth a lot. */ gold?: boolean; }
export function Whack({ r, lv, brief, tag, onEnd }: GameProps) {
  const set = WHACK[tag === "pay" ? "pay" : tag === "defi" ? "defi" : tag === "anchor" ? "anchor" : "fees"], secs = brief ? 16 : 30, count = useCount(), [moles, setMoles] = useState<Mole[]>([]), [left, setLeft] = useState(secs), s = useRef({ t: 0, next: 0.2, id: 0, hits: 0, wrong: 0, bads: 0, last: "", over: false }), live = useRef<Mole[]>([]);
  const stay = Math.max(1.05, 2.2 - lv * 0.05), every = Math.max(0.5, 1.02 - lv * 0.022);
  useLoop((dt) => {
    const o = s.current; if (o.over) return;
    o.t += dt; setLeft(Math.max(0, secs - o.t));
    let out = live.current.filter((x) => x.until > o.t); const before = live.current;
      if (o.t > o.next && o.t < secs - 0.8) {
     o.next = o.t + every * (0.7 + r.n() * 0.6);
     const free = Array.from({ length: 9 }, (_, i) => i).filter((h) => !out.some((x) => x.hole === h));
     if (free.length) { const bad = r.n() < 0.66; let text = r.of(bad ? set.bad : set.good); for (let k = 0; k < 6 && (text === o.last || out.some((x) => x.text === text)); k++) text = r.of(bad ? set.bad : set.good); o.last = text; const gold = !brief && r.n() < 0.08; if (bad && !gold) o.bads++; out = [...out, gold ? { id: ++o.id, hole: r.of(free), text: "Refund!", bad: true, gold, until: o.t + 0.95 } : { id: ++o.id, hole: r.of(free), text, bad, until: o.t + stay * (0.85 + r.n() * 0.3) }]; }
      }
    if (out.length !== before.length || out.some((x, i) => x !== before[i])) { live.current = out; setMoles(out); }
    if (o.t >= secs) { o.over = true; play("time"); const sc = hitScore(o.hits, o.wrong, o.bads); setTimeout(() => onEnd(sc, `You stopped ${o.hits} of ${o.bads}${o.wrong ? ` and hit ${o.wrong} good ${o.wrong === 1 ? "one" : "ones"}` : ""}. ${tag === "pay" || tag === "defi" ? "Real ones never rush you or ask for a secret." : tag === "anchor" ? "A fact is still true tomorrow. Pressure isn't." : "Each fee looks small. Together they can take a fifth of your money."}`), 500); }
  }, count === 0);
  const hit = (m: Mole, e: PointerEvent) => { if (m.hit) return; const o = s.current; const at = { x: e.clientX, y: e.clientY }; if (m.gold) { play("star"); burst(at.x, at.y, "", 1.4); extra(250, at); } else if (m.bad) { o.hits++; play("slam"); burst(at.x, at.y, "", 0.8); score(1, at); } else { o.wrong++; play("wrong"); slip(at); } live.current = live.current.map((x) => (x.id === m.id ? { ...x, hit: true, until: o.t + 0.28 } : x)); setMoles(live.current); };
  return (
    <Board>
      <div className="gm-brief"><b>{set.ask}</b></div>
      <Hud items={[["Stopped", s.current.hits], ["Oops", s.current.wrong, s.current.wrong ? "down" : ""], ["Time", `${Math.ceil(left)}s`, left < 5 ? "down" : ""]]} />
      <div className="gx-holes">{Array.from({ length: 9 }, (_, h) => { const m = moles.find((x) => x.hole === h); return <div key={h} className="gx-hole"><i /><AnimatePresence>{m && <motion.button key={m.id} data-still className={`gx-mole ${m.gold ? "gold" : ""} ${m.hit ? (m.bad ? "bonk" : "oops") : ""}`} initial={{ y: "105%" }} animate={m.hit ? { y: "20%", scaleY: 0.5, scaleX: 1.12 } : { y: "0%" }} exit={{ y: "110%" }} transition={{ type: "spring", stiffness: 620, damping: 26 }} onPointerDown={(e) => hit(m, e)} onKeyDown={(e) => { if (e.key === "Enter") hit(m, e as unknown as PointerEvent); }}><span>{m.text}</span></motion.button>}</AnimatePresence></div>; })}<CountDown n={count} /></div>
    </Board>
  );
}

/* ---- Slice the spending ---- */
interface Fruit { id: number; x: number; y: number; vx: number; vy: number; spin: number; a: number; text: string; want: boolean; cut?: number; hue: string; }
const FRUIT = ["var(--pink-b)", "var(--blue-b)", "var(--ember-b)", "var(--teal-b)", "var(--violet-b)"];
export function Slicer({ r, lv, brief, onEnd }: GameProps) {
  const H = useMemo(() => tall(290, brief, 300, 460), []), secs = brief ? 16 : 32, count = useCount(), all = useRef<Fruit[]>([]), trail = useRef<{ x: number; y: number; t: number }[]>([]), s = useRef({ t: 0, next: 0, id: 0, hits: 0, wrong: 0, wants: 0, over: false, bag: [] as string[] }), [, draw] = useState(0), svg = useRef<SVGSVGElement>(null), down = useRef(false), /** How many were cut in this one swipe. */ run = useRef(0);
  useLoop((dt) => {
    const o = s.current; if (o.over) return; o.t += dt;
    if (o.t > o.next && o.t < secs - 2) {
      o.next = o.t + Math.max(0.55, 1.15 - lv * 0.025) * (0.6 + r.n() * 0.7); const want = r.n() < 0.64;
      if (!o.bag.length) o.bag = r.mix([...SPEND.wants, ...SPEND.needs]);
      const list = want ? SPEND.wants : SPEND.needs, i = o.bag.findIndex((x) => list.includes(x)), text = i >= 0 ? o.bag.splice(i, 1)[0] : r.of(list), x = 60 + r.n() * 240; if (want) o.wants++;
      all.current.push({ id: ++o.id, x, y: H + 40, vx: (180 - x) * (0.12 + r.n() * 0.4), vy: -(Math.sqrt(2 * 300 * (H * (0.62 + r.n() * 0.24)))), spin: (r.n() - 0.5) * 60, a: 0, text, want, hue: want ? FRUIT[o.id % FRUIT.length] : "#fff" });
    }
    for (const f of all.current) { f.vy += 300 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.a += f.spin * dt; if (f.cut !== undefined) f.cut += dt; }
    all.current = all.current.filter((f) => f.y < H + 90 && (f.cut ?? 0) < 0.9);
    trail.current = trail.current.filter((p) => o.t - p.t < 0.13);
    if (o.t >= secs) { o.over = true; play("time"); const sc = hitScore(o.hits, o.wrong, o.wants); setTimeout(() => onEnd(sc, `You cut ${o.hits} of ${o.wants} extras${o.wrong ? `, and sliced ${o.wrong} ${o.wrong === 1 ? "thing" : "things"} you needed` : " and kept everything you need"}. Cutting is easy once you know which is which.`), 400); }
    draw((k) => k + 1);
  }, count === 0);
  const at = (e: PointerEvent) => { const m = svg.current!.getScreenCTM()!; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return { x: p.x, y: p.y }; };
  const swipe = (e: PointerEvent, first?: boolean) => {
    if (!down.current && !first) return; const p = at(e), q = trail.current.at(-1) ?? p; trail.current.push({ ...p, t: s.current.t });
    for (const f of all.current) { if (f.cut !== undefined) continue; const dx = p.x - q.x, dy = p.y - q.y, L = dx * dx + dy * dy, u = L ? clamp(((f.x - q.x) * dx + (f.y - q.y) * dy) / L) : 0; if (Math.abs(f.x - (q.x + dx * u)) < 48 && Math.abs(f.y - (q.y + dy * u)) < 24) { f.cut = 0; const at = { x: e.clientX, y: e.clientY - 20 }; if (f.want) { s.current.hits++; run.current++; play("slice", Math.min(6, run.current - 1)); score(1, at); if (run.current > 1) { extra(100 * (run.current - 1), { x: at.x, y: at.y - 34 }); burst(at.x, at.y, run.current === 2 ? "DOUBLE!" : run.current === 3 ? "TRIPLE!" : "WOW!", 1.1); } } else { s.current.wrong++; play("wrong"); slip(at); } } }
  };
  const o = s.current, tr = trail.current;
  return (
    <Board>
      <div className="gm-brief"><b>Slice the extras. Never slice what you need.</b></div>
      <Hud items={[["Cut", o.hits], ["Needs hit", o.wrong, o.wrong ? "down" : ""], ["Saved", cash(o.hits * 45 - o.wrong * 60)], ["Time", `${Math.ceil(Math.max(0, secs - o.t))}s`]]} />
      <div className="gx-dojo"><svg ref={svg} viewBox={`0 0 360 ${H}`} style={{ touchAction: "none" }} onPointerDown={(e) => { down.current = true; e.currentTarget.setPointerCapture(e.pointerId); trail.current = []; run.current = 0; swipe(e, true); }} onPointerMove={(e) => swipe(e)} onPointerUp={() => { down.current = false; }} onPointerCancel={() => { down.current = false; }}>
        {all.current.map((f) => { const half = (up: boolean) => <g key={String(up)} transform={f.cut === undefined ? undefined : `translate(${up ? -f.cut * 60 : f.cut * 60} ${f.cut * 40}) rotate(${up ? -f.cut * 70 : f.cut * 70})`} clipPath={f.cut === undefined ? undefined : `url(#gx-${up ? "u" : "d"})`}><rect x="-54" y="-22" width="108" height="44" rx="22" fill={f.hue} stroke={f.want ? "none" : "#2FD07F"} strokeWidth="4" /><text y="5" textAnchor="middle" fontSize={f.text.length > 13 ? 12 : 14} fontWeight="700" fill={f.want ? "#fff" : "#17122B"}>{f.text}</text></g>; return <g key={f.id} opacity={1 - (f.cut ?? 0)} transform={`translate(${f.x} ${f.y}) rotate(${f.a / 4})`}>{f.cut === undefined ? half(true) : <>{half(true)}{half(false)}</>}</g>; })}
        <defs><clipPath id="gx-u"><path d="M-70-40H20L-20 40H-70Z" /></clipPath><clipPath id="gx-d"><path d="M70 40H-20L20-40H70Z" /></clipPath></defs>
        {tr.length > 1 && <path d={`M${tr.map((p) => `${p.x} ${p.y}`).join("L")}`} fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" opacity=".95" />}
      </svg><CountDown n={count} /></div>
      <Dock><p className="gm-tip">White cards with a green edge are needs.</p></Dock>
    </Board>
  );
}

/* ---- Flip: match words with what they mean ---- */
export function Flip({ r, brief, tag, skill, onEnd }: GameProps) {
  const n = brief ? 4 : 6, cards = useMemo(() => makePairs(r, n, skill, skill ? undefined : tag || undefined), []), pairs = cards.length / 2, [peek, setPeek] = useState(true), [up, setUp] = useState<number[]>([]), [won, setWon] = useState<number[]>([]), [turns, setTurns] = useState(0), busy = useRef(false);
  useEffect(() => { const t = setTimeout(() => { setPeek(false); play("whoosh"); }, brief ? 2600 : 3600); return () => clearTimeout(t); }, []);
  const tap = (i: number) => {
    if (peek || busy.current || up.includes(i) || won.includes(cards[i].k)) return;
    play("flip"); const now = [...up, i]; setUp(now); if (now.length < 2) return;
    const t = turns + 1; setTurns(t); busy.current = true;
    const ok = cards[now[0]].k === cards[now[1]].k && cards[now[0]].term !== cards[now[1]].term;
    setTimeout(() => { busy.current = false; setUp([]); if (ok) { const w = [...won, cards[i].k]; setWon(w); play("star"); score(1); if (w.length === pairs) setTimeout(() => onEnd(pairScore(t, pairs), `${pairs} pairs in ${t} turns. Saying the word out loud as you flip makes it stick better.`), 700); } else { play("drop"); buzz("off"); cool(); } }, ok ? 380 : 900);
  };
  return (
    <Board>
      <div className="gm-brief"><b>{peek ? "Remember where they are" : "Match each word with its meaning"}</b></div>
      <Hud items={[["Pairs", `${won.length}/${pairs}`], ["Turns", turns]]} />
      <div className={`gx-cards ${brief ? "few" : ""}`}>{cards.map((c, i) => { const face = peek || up.includes(i) || won.includes(c.k); return (
        <motion.button key={i} data-still className={`gx-card ${face ? "face" : ""} ${won.includes(c.k) ? "won" : ""} ${c.term ? "term" : ""}`} aria-label={face ? c.text : `Card ${i + 1}`} initial={{ opacity: 0, y: 30, rotate: -8 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ ...glide, delay: i * 0.03 }} onClick={() => tap(i)}>
          <span className="gx-back"><svg viewBox="14 60 212 132" width="46"><path d="M24 100c-2-18 12-30 32-27 25 3 42 12 64 12s39-9 64-12c20-3 34 9 32 27-4 46-28 80-62 80-18 0-22-14-34-14s-16 14-34 14c-34 0-58-34-62-80Z" fill="currentColor" /></svg></span><span className="gx-front">{c.text}{won.includes(c.k) && <Check size={16} />}</span>
        </motion.button>); })}</div>
      {peek && <Dock><Btn full tone="hue" onClick={() => setPeek(false)}>I'm ready</Btn></Dock>}
    </Board>
  );
}
