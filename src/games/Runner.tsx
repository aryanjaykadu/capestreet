import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Heart } from "../components/Icons";
import { burst } from "../components/Fx";
import { useHero } from "../hero/store";
import { pop } from "../components/ui";
import { buzz, isCalm, play } from "../lib/juice";
import { CountDown, useCount } from "./action";
import { extra, hit, isFire, slip, useHeat } from "./heat";
import { Board, useLoop, type GameProps } from "./kit";
import { KEYS, makeSwipe, room, units, usePen, type Dir } from "./pen";
import { LANES, drift, ground, paintRoad, spray, type Bit } from "./roadart";
import { HEARTS, leap, makeTrack, newRun, runScore, shift, step, xAt, yAt, type Ev } from "./rules/runner";
import "./fun.css";

const SIDE = ["Left", "Middle", "Right"];
/** Bull run: three lanes, bears to dodge, and a question at every gate. */
export function Runner({ r, lv, brief, skill, onEnd }: GameProps) {
  const px = useMemo(() => room(0, brief, 330, 600), []), H = useMemo(() => units(px), []), T = useMemo(() => makeTrack(r, lv, brief, skill), []), n = T.gates.length, count = useCount(), look = useHero((h) => h.look), { ref, pen, spot } = usePen(H);
  const s = useRef(newRun()), o = useRef({ bits: [] as Bit[], shake: 0, hold: 0, fall: 0, coins: 0, done: false }), swipe = useMemo(() => makeSwipe(), []), sky = Math.floor((lv - 1) / 5) + (document.documentElement.dataset.dark === "true" ? 2 : 0);
  const [at, setAt] = useState({ k: 0, lane: 1, hearts: HEARTS, coins: 0 }), [mark, setMark] = useState<{ i: number; pick: number; ok: boolean } | null>(null), q = T.gates[mark ? mark.i : Math.min(at.k, n - 1)];
  const sync = () => setAt({ k: s.current.k, lane: s.current.lane, hearts: s.current.hearts, coins: s.current.got.size });
  const go = (d: Dir) => {
    if (count || s.current.over) return;
    if (d === "left" || d === "right") { if (shift(s.current, d === "left" ? -1 : 1)) { play("tick"); buzz(5); sync(); } else buzz("edge"); }
    else if (d === "up" && leap(s.current)) { play("whoosh"); buzz(8); }
  };
  const act = useRef(go); act.current = go;
  useEffect(() => { const k = (e: KeyboardEvent) => { const d = e.key === " " ? "up" : KEYS[e.key] ?? KEYS[e.key.toLowerCase()]; if (!d) return; e.preventDefault(); if (!e.repeat) act.current(d); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, []);
  const end = (home: boolean) => {
    const x = s.current, z = o.current; if (z.done) return; z.done = true; const miss = T.gates.findIndex((g, i) => x.picks[i] !== g.a), m = T.gates[miss], c = Math.round((100 * x.got.size) / Math.max(1, T.coins));
    setTimeout(() => onEnd(runScore(T, x), x.right === n ? `All ${n} gates right, and ${c}% of the coins. You know these at full speed.` : `${x.right} of ${n} gates right${home ? "" : ", and the bears caught you"}. ${m.q} ${m.opts[m.a]}. ${m.why}`), home ? 900 : 1300);
  };
  const feel = (e: Ev) => {
    const x = s.current, z = o.current, X = 180 + (xAt(x) - 1) * 76, Y = ground(H) - 60 - yAt(x) * 60, here = spot(X, Y);
    if (e.kind === "coin") { play("coin", Math.min(7, z.coins++)); extra(10, here); spray(z.bits, X, Y, 5, ["#FFCB3D", "#FFF3B0"], 110); }
    else if (e.kind === "near") { play("slice"); extra(30, here); if (here) burst(here.x, here.y - 30, "CLOSE!", 0.6); }
    else if (e.kind === "bump") { play("slam"); slip(here); z.coins = 0; z.shake = 1; z.hold = 0.09; spray(z.bits, X, Y, 14, ["#FFCB3D", "#FF7657", "#fff"], 230); }
    else if (e.kind === "gate") { play(e.ok ? "right" : "wrong", x.right); z.coins = 0; if (e.ok) { hit(1, here); spray(z.bits, X, Y - 40, 10, ["#3DDC97", "#fff"], 180); } else slip(here); setMark({ i: e.i, pick: x.picks[e.i], ok: e.ok }); setTimeout(() => setMark(null), e.ok ? 480 : 1150); }
    else if (e.kind === "home") { play("star"); burst(innerWidth / 2, innerHeight * 0.4, "HOME!", 1.8); end(true); }
    else { play("burst"); end(false); }
  };
  useLoop((dt) => {
    const x = s.current, z = o.current, g = pen(); let d = dt; if (z.hold > 0) { z.hold -= dt; d = 0; }
    if (!count) { const list = step(T, x, d); list.forEach(feel); if (list.length) sync(); }
    if (x.over) { x.t += d; if (x.over === "home") x.z += T.speed[n] * d; else z.fall = Math.min(1, z.fall + d * 1.6); }
    z.shake = Math.max(0, z.shake - dt * 3.4); z.bits = drift(z.bits, dt);
    if (g) paintRoad(g, H, { z: x.z, x: xAt(x), y: yAt(x), t: count ? performance.now() / 1000 : x.t, things: T.things, i: x.i, got: x.got, gates: T.gates, picks: x.picks, k: x.k, end: T.end, home: x.over === "home", look: { hair: look.hair, cape: look.capeColor, suit: look.suitColor }, sky, fire: isFire(useHeat.getState()) && !x.over, calm: isCalm(), hurt: x.safe - x.t, fall: z.fall, shake: z.shake, bits: z.bits });
  }, true);
  const tap = (e: PointerEvent<HTMLDivElement>) => { if (!swipe.still()) return; const b = e.currentTarget.getBoundingClientRect(), u = (e.clientX - b.left) / b.width; go(u < 0.34 ? "left" : u > 0.66 ? "right" : "up"); };
  return (
    <Board>
      <div className="fun-road" style={{ height: px }} role="application" aria-label="Three lanes. Left and right arrows change lane, up arrow or space jumps." onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); swipe.down(e.clientX, e.clientY); }} onPointerMove={(e) => { if (!e.currentTarget.hasPointerCapture(e.pointerId)) return; const d = swipe.move(e.clientX, e.clientY); if (d) go(d); }} onPointerUp={tap}>
        <canvas ref={ref} aria-hidden="true" />
        <div className="fun-top"><span role="img" aria-label={`${at.hearts} of ${HEARTS} hearts left`}>{Array.from({ length: HEARTS }, (_, i) => <Heart key={i} size={20} empty={i >= at.hearts} />)}</span><b>Gate {Math.min(n, at.k + 1)} of {n}</b><span className="num">{at.coins} coins</span></div>
        <AnimatePresence mode="popLayout"><motion.div key={q.q} className="fun-ask" initial={{ opacity: 0, y: -18, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.08 } }} transition={pop}>
          <b aria-live="polite">{q.q}</b>
          <div>{q.opts.map((t, i) => <span key={t} className={`${mark ? (i === q.a ? "ok" : i === mark.pick ? "no" : "") : i === at.lane ? "on" : ""}`} style={{ "--lane": LANES[i] } as CSSProperties}><i className="sr">{SIDE[i]}: </i>{t}</span>)}</div>
        </motion.div></AnimatePresence>
        {at.k === 0 && !mark && <p className="fun-hint">Swipe or tap the sides to change lanes. Swipe up to jump the fees.</p>}
        <CountDown n={count} />
      </div>
    </Board>
  );
}
