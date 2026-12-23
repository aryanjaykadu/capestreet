import { questsFor } from "../data/items";
import { capeOf, dayKey, isPlus, streakNow, useGame } from "../store";
import { useNav } from "../nav";
import { confetti, play } from "../lib/juice";
import { Pip } from "./Pip";
import { Bolt, Chest, Cape, Shield, Streak } from "./Icons";
import { Bar, Btn, Price } from "./ui";
import { rivals } from "../lib/rivals";
import { Cast } from "./Cast";
import { Hero } from "../hero/Hero";
import { useHero } from "../hero/store";

export function Quests() {
  const g = useGame();
  const today = dayKey();
  const q = g.quest.day === today ? g.quest : { got: {}, claimed: [] as string[] };
  const xpToday = g.daily[today] ?? 0;
  return (
    <div className="quests">
      <div className="goal"><span className="ring" style={{ "--p": Math.min(1, xpToday / g.settings.goal) } as never}><Streak size={30} off={!streakNow(g)} /></span>
        <div><b>{streakNow(g) ? `${streakNow(g)}-day streak` : "Start a streak today"}</b><p>{Math.min(xpToday, g.settings.goal)} of {g.settings.goal} XP today</p></div>
        <span className="price" title="Stop-losses held"><Shield size={20} /><span className="num">{g.stopLoss}</span></span></div>
      {questsFor(today).map((x) => {
        const got = Math.min(x.goal, (q.got as Record<string, number>)[x.kind] ?? 0), done = got >= x.goal, paid = q.claimed.includes(x.id);
        return (
          <div key={x.id} className={`quest ${paid ? "paid" : ""}`}>
            <div><b>{x.name}</b><Bar value={got / x.goal} color={done ? "var(--up)" : "var(--ter)"} label={x.name} /></div>
            {done && !paid ? <Btn small tone="good" onClick={() => { if (g.claimQuest(x.id)) { play("coin"); confetti(0.35); } }}>Claim <Price n={x.pay} /></Btn> : paid ? <span className="muted">Claimed</span> : <span className="quest-pay"><Price n={x.pay} /><small>{got}/{x.goal}</small></span>}
          </div>
        );
      })}
      <DailyChest />
    </div>
  );
}

export function DailyChest() {
  const g = useGame(), toast = useNav((n) => n.open);
  const opened = g.chestDay === dayKey();
  return (
    <div className="quest">
      <span className={`chest ${opened ? "" : "chest-ready"}`}><Chest size={34} /></span>
      <div><b>Daily chest</b><p className="muted">{opened ? "Back tomorrow" : ["Free cheddar, every day", "Double cheddar inside", "Double cheddar inside", "Triple cheddar inside"][capeOf(g)]}</p></div>
      <Btn small tone={opened ? "white" : "accent"} disabled={opened} onClick={() => { const n = g.openDailyChest(); if (n) { play("coin"); confetti(0.5); toast({ toast: `The chest had ${n} cheddar in it.` }); } }}>{opened ? "Opened" : "Open"}</Btn>
    </div>
  );
}

export function SideRail() {
  const g = useGame(), nav = useNav();
  const board = rivals(g).slice(0, 5);
  return (
    <aside className="rail">
      <section className="card"><h2>Today</h2><Quests /></section>
      <section className="card"><h2>The desk</h2><p className="muted">Weekly XP against Pip's coworkers</p><Board rows={board} /></section>
      {!isPlus(g) && <section className="card promo"><Pip bust size={88} gaze={false} look={{ outfit: { ...g.outfit, head: "crown" }, body: g.body }} mood="smug" /><div><h2>Get a cape</h2><p>Unlimited hearts, more live orders and new suits.</p><Btn small tone="blue" onClick={() => nav.open({ paywall: true })}><Cape size={20} /> See the capes</Btn></div></section>}
    </aside>
  );
}

export function Board({ rows }: { rows: ReturnType<typeof rivals> }) {
  const look = useHero((h) => h.look);
  return (
    <ol className="board">
      {rows.map((r) => (
        <li key={r.name} className={r.who ? "" : "you"}><b className="num">{r.rank}</b>{r.who ? <Cast who={r.who} size={38} /> : <Hero look={look} size={42} bust still />}<span>{r.name}</span><em><Bolt size={16} /><span className="num">{r.xp}</span></em></li>
      ))}
    </ol>
  );
}
