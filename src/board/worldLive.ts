import { create } from "zustand";
import { Wire } from "../clash/wire";
import { useClash } from "../clash/store";
import { useHero } from "../hero/store";
import { useSquad } from "../squad/store";
import { streakNow, useGame } from "../store";
import { weekXp } from "./score";
import { iMayRank } from "./who";
import { WORLD, current, gate, place, readWorld, savedRows, worldNote, type WorldRow } from "./world";

/** The running side of the world board. It's off until someone joins, and it only talks while the app is on screen. */
export const useWorld = create<{ rows: WorldRow[]; links: number; since: number }>()(() => ({ rows: [], links: 0, since: 0 }));
const BEAT = 45_000;
let wire: Wire | null = null, beat: ReturnType<typeof setInterval> | undefined, turn = 0;

const save = () => { const s = useSquad.getState(); useSquad.setState({ worldRows: current(useWorld.getState().rows, s.hidden) }); };
function tell() {
  if (!iMayRank() || !useSquad.getState().world) return stopWorld();
  if (document.hidden) return;
  const g = useGame.getState();
  void wire?.say(WORLD, worldNote({ name: useClash.getState().name, look: useHero.getState().look, streak: streakNow(g), xp: weekXp(g.daily) }));
  // Saving rewrites every chat too, so it happens every few minutes and not for every note.
  if (++turn % 4 === 0) save();
}
export function startWorld() {
  if (wire || !iMayRank() || !useSquad.getState().world) return;
  const mayAdd = gate(20);
  useWorld.setState({ rows: savedRows(useSquad.getState().worldRows), since: Date.now(), links: 0 });
  wire = new Wire((links) => { const was = useWorld.getState().links; useWorld.setState({ links }); if (links && !was) setTimeout(tell, 300); });
  wire.on(WORLD, ({ from, body }) => {
    const r = readWorld(body, from), { hidden } = useSquad.getState(); if (!r || r.name in hidden) return;
    const { rows } = useWorld.getState(); if (!rows.some((x) => x.id === from) && !mayAdd()) return;
    useWorld.setState({ rows: place(rows, r) });
  });
  wire.start(); beat = setInterval(tell, BEAT);
}
export function stopWorld() { if (!wire) return; save(); clearInterval(beat); wire.stop(); wire = null; useWorld.setState({ links: 0 }); }
export function joinWorld(on: boolean) { if (on && !iMayRank()) return; useSquad.setState({ world: on }); if (on) startWorld(); else stopWorld(); }
export const hideName = (name: string) => useSquad.setState((s) => ({ hidden: Object.fromEntries([...Object.entries(s.hidden), [name, Date.now()] as const].slice(-500)) }));
