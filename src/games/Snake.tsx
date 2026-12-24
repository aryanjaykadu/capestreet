import { useEffect, useMemo, useRef, useState } from "react";
import { Btn } from "../components/ui";
import { burst } from "../components/Fx";
import { buzz, isCalm, play } from "../lib/juice";
import { CountDown, useCount } from "./action";
import { extra, hit, isFire, slip, useHeat } from "./heat";
import { Board, Dock, Hud, cash, useLoop, type GameProps } from "./kit";
import { KEYS, makeSwipe, room, usePen, type Dir } from "./pen";
import { drift, spray, type Bit } from "./roadart";
import { middle, paintBoard } from "./snakeart";
import { bodyOf, debt, money, newGame, rulesOf, save, snakeScore, tick, total, turn, type Ev, type Trap } from "./rules/snake";
import "./fun.css";

/** Compound snake: the tail is your money, and every lap of the clock pays interest on all of it. */
export function Snake({ r, lv, brief, tag, onEnd }: GameProps) {
  const rule = useMemo(() => rulesOf(lv, brief, tag), []), [g] = useState(() => newGame(rule, r)), px = useMemo(() => Math.min(520, innerWidth - 32, room(134, brief, 280, 520)), []), count = useCount(), { ref, pen, spot } = usePen(360), [, draw] = useState(0);
  const o = useRef({ f: 0, wait: 0, t: 0, shake: 0, blink: 0, done: false, run: 0, first: 0, bits: [] as Bit[], waves: [] as { at: number; big: boolean }[], late: null as null | { list: Ev[]; coin: number; traps: Trap[] } }), swipe = useMemo(() => makeSwipe(18), []);
  const steer = (d: Dir) => { if (!count && turn(g, d)) { play("tick"); buzz(4); } };
  const bank = () => { if (count) return; const v = save(g); if (!v) { buzz("edge"); return; } play("star"); buzz("coin"); const at = spot(180, 180); if (at) burst(at.x, at.y, `${cash(v)} safe`, 1.2); draw((n) => n + 1); };
  const act = useRef({ steer, bank }); act.current = { steer, bank };
  useEffect(() => { const k = (e: KeyboardEvent) => { const d = KEYS[e.key] ?? KEYS[e.key.toLowerCase()]; if (d) { e.preventDefault(); act.current.steer(d); } else if (e.key.toLowerCase() === "b" && !e.repeat) act.current.bank(); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, []);
  const feel = (list: Ev[]) => {
    const z = o.current;
    for (const e of list) {
      const m = middle(e.at), at = spot(m.x, m.y - 14);
      if (e.kind === "coin") { play("coin", Math.min(7, z.run++)); hit(0.3, at); spray(z.bits, m.x, m.y, 7, ["#FFCB3D", "#FFF3B0"], 120); z.waves.push({ at: 0, big: false }); }
      else if (e.kind === "fee") { play("slice"); slip(at); z.run = 0; z.shake = 0.6; spray(z.bits, m.x, m.y, 12, ["#EE4359", "#FFCB3D"], 170); }
      else if (e.kind === "debt") { play("drop"); buzz(14); spray(z.bits, m.x, m.y, 10, ["#8A55E8", "#fff"], 140); }
      else if (e.kind === "lap") { play(g.over ? "bell" : "star", Math.min(7, g.laps.length)); extra(Math.min(250, e.v / 2.5), at); [0, 3, 6].forEach((k) => z.waves.push({ at: -k, big: true })); if (at) burst(at.x, at.y - 20, `+${cash(e.v)}`, 0.9); }
      else if (e.kind === "crash") { play("burst"); slip(at); z.run = 0; z.shake = 1; z.wait = 1.1; z.blink = 1.8; }
    }
  };
  const finish = () => {
    const z = o.current; if (z.done) return; z.done = true; const paid = g.laps.reduce((a, b) => a + b, 0), last = g.laps[g.laps.length - 1], owed = debt(g), years = Math.round(Math.log(1 + rule.rate) / Math.log(1.08)); [0, 1, 2, 3, 4].forEach((k) => setTimeout(() => play("coin", k + 2), 180 + k * 130)); const at = spot(180, 180); if (at) burst(at.x, at.y, `${cash(total(g))}!`, 1.8);
    setTimeout(() => onEnd(snakeScore(g), `You finished with ${cash(total(g))}. Coins added ${cash(g.eaten * rule.coin)} and interest added ${cash(paid)}. The first lap paid ${cash(g.laps[0])}, the last one ${cash(last)}.${owed > 0 ? ` The debt you left had grown to ${cash(owed)}.` : ""} One lap here is like ${years} years at 8%.`), 1400);
  };
  useLoop((dt) => {
    const z = o.current, c = pen(); z.t += dt; z.shake = Math.max(0, z.shake - dt * 3.4); z.blink = Math.max(0, z.blink - dt); z.bits = drift(z.bits, dt); z.waves.forEach((w) => { w.at += dt * 26; }); z.waves = z.waves.filter((w) => w.at < g.len + 3);
    if (!count && !g.over) {
      if (z.wait > 0) z.wait -= dt; else z.f += dt * rule.speed;
      const land = () => { if (z.late) { const l = z.late.list; z.late = null; feel(l); draw((n) => n + 1); } };
      if (z.f > 0.55) land();
      while (z.f >= 1 && !g.over && z.wait <= 0) { land(); z.f -= 1; const old = { coin: g.coin, traps: g.traps.map((t) => ({ ...t })) }, body = bodyOf(g), list = tick(g, r); if (!list.length) continue; if (list.some((e) => e.kind === "crash" || e.kind === "end")) { if (list[0].kind === "crash") { z.f = 0; body.forEach((b) => { const m = middle(b); spray(z.bits, m.x, m.y, 3, ["#FFC83D", "#4FE08F"], 230); }); } feel(list); draw((n) => n + 1); } else z.late = { list, ...old }; }
    }
    if (g.over && !z.done) finish();
    if (c) paintBoard(c, { g, f: g.over ? 0.99 : z.f, t: z.t, coin: z.late ? z.late.coin : g.coin, traps: z.late ? z.late.traps : g.traps, waves: z.waves, bits: z.bits, shake: z.shake, blink: z.blink > 0 && Math.sin(z.t * 24) > 0, calm: isCalm(), fire: isFire(useHeat.getState()) });
  }, true);
  const m = money(g), top = Math.max(...g.laps, 1), can = m > 301;
  return (
    <Board>
      <Hud items={[["Tail", cash(m)], ["Banked", cash(g.bank), g.bank ? "up" : ""], ["Next lap", `+${cash(m * rule.rate)}`, "up"], ["Lap", `${Math.min(rule.laps, g.laps.length + 1)}/${rule.laps}`]]} />
      <div className="fun-garden" style={{ width: px, height: px }} role="application" aria-label="Arrow keys steer the snake. Press B to bank your tail." onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); swipe.down(e.clientX, e.clientY); }} onPointerMove={(e) => { if (!e.currentTarget.hasPointerCapture(e.pointerId)) return; const d = swipe.move(e.clientX, e.clientY); if (d) steer(d); }}>
        <canvas ref={ref} aria-hidden="true" />
        {!g.laps.length && !g.crashes && <p className="fun-hint">Swipe to steer. Each lap pays {Math.round(rule.rate * 100)}% on your whole tail.{rule.debts ? " Purple is debt. It grows 30% a lap, and you still owe it at the end." : ""}{rule.walls ? " The edges are walls." : ""}</p>}
        {g.laps.length === 1 && !g.crashes && <p className="fun-hint">Gold is money you added. Green is money it earned by itself.</p>}
        <CountDown n={count} />
      </div>
      <div className="fun-laps" role="img" aria-label={`Interest so far: ${g.laps.map((v) => cash(v)).join(", ") || "none yet"}`}>{Array.from({ length: rule.laps }, (_, i) => <span key={i}><i style={{ transform: `scaleY(${g.laps[i] ? Math.max(0.05, g.laps[i] / top) : 0})` }} /><small className="num">{g.laps[i] ? cash(g.laps[i]) : `Lap ${i + 1}`}</small></span>)}</div>
      <Dock><Btn full tone="hue" quiet disabled={!can || !!count || g.over} onClick={bank}>{can ? `Bank ${cash(m - 300)}` : "Grow it, then bank it"}</Btn></Dock>
    </Board>
  );
}
