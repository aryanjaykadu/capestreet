import { IDEAS, SKILL_NAMES, type Idea } from "../tracks";
import { streakNow, useGame } from "../store";
import { dueCount, quickDeck } from "../mind/review";
import { badge } from "../look/install";

const DAY = 86_400_000;
/** One idea a day. Stepping by 97 visits all 360 before any comes back, and jumps between tracks. */
export const ideaOf = (day: number): Idea => IDEAS[(day * 97) % IDEAS.length];
export const ideaToday = (now = Date.now()) => ideaOf(Math.floor(now / DAY));

/** What the Windows widgets show while the app is closed: twelve questions and a month of ideas. */
export function deskState(g: Parameters<typeof dueCount>[0] & Parameters<typeof quickDeck>[0] & Parameters<typeof streakNow>[0], now = Date.now()) {
  const today = Math.floor(now / DAY), ideas = Array.from({ length: 30 }, () => ({ skill: "", term: "", meaning: "" }));
  for (let d = today; d < today + 30; d++) { const i = ideaOf(d); ideas[d % 30] = { skill: SKILL_NAMES[i.skillId], term: i.term, meaning: i.meaning }; }
  return { deck: quickDeck(g, now, 12), ideas, due: dueCount(g, now), streak: streakNow(g) };
}
/** Answers given on the board, with anything malformed dropped. */
export const readLog = (log: unknown) => (Array.isArray(log) ? log : []).filter((a): a is { key: string; right: boolean } => typeof a?.key === "string" && typeof a?.right === "boolean").map(({ key, right }) => ({ key, right }));

async function sync() {
  const g = useGame.getState();
  if (!g.onboarded) return;
  badge(dueCount(g, Date.now()));
  if (!("serviceWorker" in navigator) || !(await navigator.serviceWorker.getRegistration())) return;
  const worker = (await navigator.serviceWorker.ready).active, line = new MessageChannel();
  line.port1.onmessage = ({ data }) => { const a = readLog(data?.log); if (a.length) { g.study(a); g.reward({ xp: 2 * a.filter((x) => x.right).length }); } };
  worker?.postMessage({ type: "desk", state: deskState(g) }, [line.port2]);
}
/** Keeps the icon's number and the Windows widgets up to date. */
export function watchDesk() {
  let t = 0;
  const soon = (ms: number) => { clearTimeout(t); t = window.setTimeout(() => void sync().catch(() => {}), ms); };
  soon(2500);
  const off = useGame.subscribe((a, b) => { if (a.mem !== b.mem || a.streak !== b.streak || a.done !== b.done) soon(4000); });
  const back = () => { if (!document.hidden) soon(500); };
  document.addEventListener("visibilitychange", back);
  return () => { off(); clearTimeout(t); document.removeEventListener("visibilitychange", back); };
}
