import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useDragControls, type PanInfo } from "motion/react";
import { IDEAS, SKILL_NAMES } from "../tracks";
import { dayKey, streakNow, useGame } from "../store";
import { useNav } from "../nav";
import { buzz, play } from "../lib/juice";
import { Btn, pop, useNow } from "../components/ui";
import { Close, Grip, Plus, Popout, Streak } from "../components/Icons";
import { Pip } from "../components/Pip";
import { curOf, useFeed, useLiveFeed, useTrade, marksOf } from "../trade/store";
import { equity, symOf } from "../trade/engine";
import { cash, change, money } from "../trade/format";
import { short } from "../trade/symbols";
import { calibration, recall, verdict } from "../mind/engine";
import { dueCount } from "../mind/review";
import { startReview } from "../mind/start";
import { ideaToday } from "./desk";
import { COIN, record, todaysThree, utcDay, waiting } from "../calls/engine";
import { Ask } from "./Ask";
import { canFloat, float } from "./Floater";
import "../calls/calls.css";
import "./widgets.css";

interface Widget { id: string; name: string; line: string; wide?: boolean; View: () => ReactNode; }
const Ring = ({ p, children }: { p: number; children: ReactNode }) => <span className="w-ring"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34" /><motion.circle cx="40" cy="40" r="34" pathLength={1} initial={{ strokeDashoffset: 1 }} animate={{ strokeDashoffset: 1 - Math.min(1, Math.max(0, p)) }} transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }} /></svg><span>{children}</span></span>;
const go = (f: () => void) => () => { play("tap"); buzz(); f(); };

function Recall() {
  const mem = useGame((g) => g.mem), now = useNow(60_000), nav = useNav((n) => n.go);
  const all = Object.values(mem), due = dueCount({ mem }, now), mean = all.length ? all.reduce((n, m) => n + recall(m, now), 0) / all.length : 0;
  return <button className="w-btn" onClick={go(() => (due ? startReview() : nav("mind")))}><Ring p={mean}><b className="num">{all.length ? `${Math.round(mean * 100)}%` : "?"}</b></Ring><h3>{!all.length ? "No memories yet" : due ? `${due} to review` : "Nothing to review"}</h3><p>{!all.length ? "Finish a level first" : `${all.length} ${all.length === 1 ? "skill" : "skills"} in memory`}</p></button>;
}
function Goal() {
  const g = useGame(), xp = g.daily[dayKey()] ?? 0, streak = streakNow(g), open = useNav((n) => n.open), left = g.settings.goal - xp;
  return <button className="w-btn w-goal" onClick={go(() => open({ quests: true }))}><Ring p={xp / g.settings.goal}><Streak size={34} off={!streak} /></Ring><h3>{streak ? `${streak}-day streak` : "No streak yet"}</h3><p>{left > 0 ? `${left} XP to today's goal` : "Today's goal is done"}</p></button>;
}
function IdeaCard() {
  const i = ideaToday(), open = useNav((n) => n.open);
  return <div className="w-idea"><small>{SKILL_NAMES[i.skillId]}</small><h3>{i.term}</h3><p>{i.meaning}.</p><button className="w-link" onClick={go(() => open({ teach: true, topic: i.id }))}>Explain it to Pip</button></div>;
}
function GutCard() {
  const gut = useGame((g) => g.gut), c = calibration(gut), v = verdict(c), nav = useNav((n) => n.go);
  return <button className="w-btn w-gut" onClick={go(() => nav("mind"))}><b className="w-big num">{c.score ?? `${c.n}/10`}</b><h3>{v.title}</h3><p>{c.score === null ? "answers with a gut check" : "gut check, out of 100"}</p></button>;
}
function CallCard() {
  const calls = useGame((g) => g.calls), open = useNav((n) => n.open), today = utcDay(Date.now()), three = todaysThree(today), left = three.filter((t) => !calls.some((c) => c.id === `${today}:${t.sym}`)).length, r = record(calls);
  return <button className="w-btn w-call" onClick={go(() => open({ calls: true }))}><span className="w-odds">{three.map((t) => { const c = calls.find((x) => x.id === `${today}:${t.sym}`); return <span key={t.sym}>{t.name}<em className="num">{!c ? "Your call" : waiting(c) ? `${Math.round(c.p * 100)}% chance up` : `Scored ${c.score ?? 0}`}</em></span>; })}</span><span><h3>{left ? `The Call: ${left} to make` : "All three calls made"}</h3><p>{r.n ? `Averaging ${r.score}. A coin gets ${COIN}.` : "Will it go higher? Say how sure you are."}</p></span></button>;
}
const SEEN = ["BTC-USD", "^GSPC", "^NSEI"];
const Spark = ({ v, up }: { v: number[]; up: boolean }) => { const lo = Math.min(...v), hi = Math.max(...v); return <svg viewBox="0 0 64 24" className={up ? "up" : "down"} aria-hidden="true"><path d={v.map((p, i) => `${i ? "L" : "M"}${((i / (v.length - 1)) * 62 + 1).toFixed(1)} ${(22 - ((p - lo) / (hi - lo || 1)) * 20).toFixed(1)}`).join("")} /></svg>; };
function MarketCard() {
  useLiveFeed(SEEN);
  const f = useFeed(), nav = useNav((n) => n.go);
  return <button className="w-btn w-market" onClick={go(() => nav("trade"))}>{SEEN.map((s) => { const q = f.quotes[s]; return <span key={s}><b>{short(s)}</b>{q?.spark && q.spark.length > 1 ? <Spark v={q.spark} up={q.changePct >= 0} /> : <i />}{q ? <span className="num"><b>{money(q.price, q.currency, s.startsWith("^"))}</b><small className={q.changePct >= 0 ? "up" : "down"}>{change(q.changePct)}</small></span> : <span className="muted">{f.loaded ? "No price" : "Loading"}</span>}</span>; })}</button>;
}
function Portfolio() {
  const t = useTrade(), a = t.accounts.find((x) => x.id === t.active), held = a ? [...new Set(Object.keys(a.pos).map(symOf))] : [], cur = a ? curOf(a) : "USD", nav = useNav((n) => n.go);
  useLiveFeed(held);
  const f = useFeed();
  if (!a) return <button className="w-btn" onClick={go(() => nav("trade"))}><h3>No account yet</h3><p>Open one with practice money</p></button>;
  const ready = held.every((s) => f.quotes[s]), v = equity(a, marksOf(f, cur)), up = v / a.start - 1;
  return <button className="w-btn w-gut" onClick={go(() => nav("trade"))}><b className="w-big w-cash num">{ready ? cash(v, cur, v >= 1e5 ? 0 : 2) : "Loading"}</b><h3 className={up >= 0 ? "up" : "down"}>{ready ? `${change(up * 100)} so far` : a.name}</h3><p>{held.length ? `${held.length} ${held.length === 1 ? "holding" : "holdings"}, practice money` : "All cash, practice money"}</p></button>;
}
function PipCard() {
  const n = useGame((g) => Object.keys(g.taught).length), open = useNav((s) => s.open);
  return <button className="w-btn w-pip" onClick={go(() => open({ teach: true }))}><Pip bust size={92} gaze={false} mood={n ? "happy" : "think"} /><h3>{n ? `Knows ${n} of ${IDEAS.length}` : "Teach Pip"}</h3><p>{n ? "ideas, in your words" : "He knows nothing yet"}</p></button>;
}
function Week() {
  const daily = useGame((g) => g.daily), goal = useGame((g) => g.settings.goal), now = Date.now();
  const days = Array.from({ length: 7 }, (_, i) => { const t = now - (6 - i) * 86_400_000; return { t, xp: daily[dayKey(t)] ?? 0 }; }), top = Math.max(goal, ...days.map((d) => d.xp)), sum = days.reduce((n, d) => n + d.xp, 0);
  return <div className="w-week"><h3>{sum} XP this week</h3><div className="w-bars" style={{ "--goal": `${(goal / top) * 100}%` } as never}>{days.map((d) => { const name = new Date(d.t).toLocaleDateString("en-US", { weekday: "long" }); return <span key={d.t} title={`${name}: ${d.xp} XP`} aria-label={`${name}: ${d.xp} XP`} role="img"><i><motion.b initial={{ height: 0 }} animate={{ height: `${(d.xp / top) * 100}%` }} transition={pop} /></i><small>{name[0]}</small></span>; })}</div></div>;
}

export const WIDGETS: Widget[] = [
  { id: "ask", name: "One question", line: "Something you're about to forget", wide: true, View: Ask },
  { id: "recall", name: "Memory", line: "How much is still in there", View: Recall },
  { id: "goal", name: "Streak", line: "Today's XP and your streak", View: Goal },
  { id: "call", name: "The Call", line: "Today's three forecasts, settled by real prices", wide: true, View: CallCard },
  { id: "idea", name: "Idea of the day", line: "One new idea, in plain words", wide: true, View: IdeaCard },
  { id: "market", name: "Markets", line: "Bitcoin, the S&P 500 and the Nifty", wide: true, View: MarketCard },
  { id: "gut", name: "Gut check", line: "How well you judge yourself", View: GutCard },
  { id: "pip", name: "Pip", line: "What he's learned from you", View: PipCard },
  { id: "portfolio", name: "Practice account", line: "What your trades are worth", View: Portfolio },
  { id: "week", name: "This week", line: "XP for the last seven days", wide: true, View: Week },
];
/** Moves `id` to where `to` sits. */
export function shift(list: string[], id: string, to: string): string[] {
  const a = list.indexOf(id), b = list.indexOf(to);
  if (a < 0 || b < 0 || a === b) return list;
  const out = list.filter((x) => x !== id);
  out.splice(b, 0, id);
  return out;
}

export function Board() {
  const saved = useGame((g) => g.widgets), set = useGame((g) => g.set), [edit, setEdit] = useState(false);
  const grid = useRef<HTMLDivElement>(null), over = useRef("");
  const ids = saved.filter((id) => WIDGETS.some((w) => w.id === id)), rest = WIDGETS.filter((w) => !ids.includes(w.id));
  const save = (widgets: string[]) => set({ widgets });
  const drag = (id: string, at: PanInfo["point"]) => {
    const hit = [...grid.current!.querySelectorAll<HTMLElement>("[data-w]")].find((el) => { const r = el.getBoundingClientRect(), x = at.x - scrollX, y = at.y - scrollY; return el.dataset.w !== id && x > r.left && x < r.right && y > r.top && y < r.bottom; })?.dataset.w ?? "";
    // Tiles come in two widths, so wait until the pointer leaves a tile before swapping with it again.
    if (hit && hit !== over.current) { play("tick"); buzz(5); save(shift(ids, id, hit)); }
    over.current = hit;
  };
  const keys = (e: KeyboardEvent, id: string) => {
    const by = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key], to = by && ids[ids.indexOf(id) + by];
    if (by) e.preventDefault();
    if (to) { play("tick"); save(shift(ids, id, to)); }
  };
  return (
    <section className="board-w" aria-label="Your widgets">
      <header><h2>At a glance</h2><button className="w-link" aria-pressed={edit} onClick={() => { play("tick"); setEdit(!edit); }}>{edit ? "Done" : "Arrange"}</button></header>
      <div ref={grid} className={`w-grid ${edit ? "editing" : ""}`}>
        <AnimatePresence initial={false} mode="popLayout">{ids.map((id) => <Tile key={id} w={WIDGETS.find((w) => w.id === id)!} edit={edit} onDrag={(p) => drag(id, p)} onDrop={() => { over.current = ""; play("tap"); }} onKeys={(e) => keys(e, id)} onRemove={() => { play("tap"); save(ids.filter((x) => x !== id)); }} />)}</AnimatePresence>
        {!ids.length && !edit && <button className="w-empty" onClick={() => setEdit(true)}>Nothing here yet. Add a widget.</button>}
      </div>
      <AnimatePresence>{edit && rest.length > 0 && (
        <motion.div className="card w-shelf" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={pop}>
          {rest.map((w) => <div key={w.id}><div><h3>{w.name}</h3><p>{w.line}</p></div><Btn small tone="white" label={`Add ${w.name}`} onClick={() => { play("coin"); save([...ids, w.id]); }}><Plus size={18} /> Add</Btn></div>)}
        </motion.div>)}</AnimatePresence>
    </section>
  );
}

function Tile({ w, edit, onDrag, onDrop, onKeys, onRemove }: { w: Widget; edit: boolean; onDrag: (at: PanInfo["point"]) => void; onDrop: () => void; onKeys: (e: KeyboardEvent) => void; onRemove: () => void }) {
  const grab = useDragControls();
  return (
    <motion.article data-w={w.id} layout className={`w-tile tile-${w.id} ${w.wide ? "wide" : ""}`} aria-label={w.name} drag={edit} dragListener={false} dragControls={grab} dragSnapToOrigin dragElastic={1} onDrag={(_, i) => onDrag(i.point)} onDragEnd={onDrop} whileDrag={{ scale: 1.05, zIndex: 5 }} initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={pop}>
      <div className="w-in" inert={edit}><w.View /></div>
      {w.id === "ask" && !edit && canFloat() && <button className="w-corner" aria-label="Float this over your other windows" title="Float over other windows" onClick={() => void float()}><Popout size={19} /></button>}
      {edit && <div className="w-tools"><button className="w-grip" aria-label={`Move ${w.name}. Use the arrow keys.`} onPointerDown={(e) => grab.start(e)} onKeyDown={onKeys}><Grip size={20} /></button><button aria-label={`Remove ${w.name}`} onClick={onRemove}><Close size={18} /></button></div>}
    </motion.article>
  );
}
