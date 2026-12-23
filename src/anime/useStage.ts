import { useEffect, useRef, useState } from "react";
import { hueSet } from "../theme";
import type { HeroLook } from "../hero/types";
import type { Track } from "../tracks";
import { isCalm } from "../lib/juice";
import { capeOf, dayKey, heartsNow, streakNow, useGame } from "../store";
import { levelOf } from "../data/items";
import { Stage, type Hooks, type Lot2D } from "./stage";
import { isNight, worldOf, type World } from "./world";

export const plot = (t: Track, done: number, total: number): Lot2D => ({ id: t.id, color: hueSet(t.hue, false).b, lit: done ? Math.max(1, Math.round((done / total) * 20)) : 0 });

/** The city's mood: the clock on the wall and how this person is doing. */
export function useWorld(): World {
  const g = useGame(), [tick, set] = useState(0); useEffect(() => { const t = setInterval(() => set((n) => n + 1), 60_000); return () => clearInterval(t); }, []); void tick;
  const own = capeOf(g) === 3, w = worldOf({ now: new Date(), streak: streakNow(g), played: g.bestStreak > 0 || Object.keys(g.done).length > 0, xpToday: g.daily[dayKey()] ?? 0, goal: g.settings.goal, hearts: heartsNow(g).hearts, level: levelOf(g.xp).level }), hour = own ? g.settings.sky ?? w.hour : w.hour, weather = own ? g.settings.air ?? w.weather : w.weather, wet = weather === "rain" || weather === "storm", night = isNight(hour);
  return { ...w, hour, weather, rainbow: (w.rainbow || w.fireworks) && !night && weather === "clear", fireworks: (w.rainbow || w.fireworks) && night && !wet, balloons: w.balloons && !wet };
}

/** Puts a stage on a canvas and looks after it: size, sleep when out of sight, and stillness for people who want it. */
export function useStage(o: { lots: Lot2D[]; look: HeroLook; world: World; start?: number; hooks?: Hooks; asleep?: boolean; roof?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null), stage = useRef<Stage | null>(null), seen = useRef(true), hooks = useRef(o.hooks); hooks.current = o.hooks;
  const wake = () => { const s = stage.current; if (!s) return; if (isCalm()) { s.stop(); s.setWorld({ ...s.w }); for (let i = 0; i < 3; i++) s.step(0.02); } else if (seen.current && !document.hidden && !asleep.current) s.start(); else s.stop(); }, asleep = useRef(!!o.asleep);
  useEffect(() => {
    const el = canvas.current!, s = new Stage(el, o.lots, o.look, o.world, { onLand: () => hooks.current?.onLand?.(), onBoom: () => hooks.current?.onBoom?.(), onThunder: () => hooks.current?.onThunder?.(), onCue: (c) => hooks.current?.onCue?.(c) }, o.start ?? 0); if (o.roof) s.scene = "roof"; stage.current = s;
    const size = new ResizeObserver(() => { if (el.clientWidth && (Math.abs(el.clientWidth - s.W) > 1 || Math.abs(el.clientHeight - s.H) > 1)) { s.resize(); wake(); } }), sight = new IntersectionObserver(([e]) => { seen.current = e.isIntersecting; wake(); });
    const tilt = (e: PointerEvent) => { if (e.pointerType === "mouse") { s.px += ((e.clientX / innerWidth) * 2 - 1 - s.px) * 0.2; s.py += ((e.clientY / innerHeight) * 2 - 1 - s.py) * 0.2; } };
    size.observe(el); sight.observe(el); document.addEventListener("visibilitychange", wake); addEventListener("pointermove", tilt, { passive: true }); wake(); const late = isCalm() ? [setTimeout(wake, 600), setTimeout(wake, 1600)] : [];
    return () => { late.forEach(clearTimeout); size.disconnect(); sight.disconnect(); document.removeEventListener("visibilitychange", wake); removeEventListener("pointermove", tilt); s.dispose(); stage.current = null; };
  }, []);
  useEffect(() => { stage.current?.setLots(o.lots); wake(); }, [o.lots]);
  useEffect(() => { void stage.current?.setLook(o.look).then(wake); }, [o.look]);
  useEffect(() => { stage.current?.setWorld(o.world); wake(); }, [o.world.weather, o.world.hour, o.world.why, o.world.fireworks]);
  useEffect(() => { asleep.current = !!o.asleep; wake(); }, [o.asleep]);
  return { canvas, stage, wake };
}
