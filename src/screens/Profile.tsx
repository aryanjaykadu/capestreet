import { BADGES, levelOf, titleFor } from "../data/items";
import { STOPS } from "../data/course";
import { dayKey, isPlus, streakNow, useGame } from "../store";
import { useNav } from "../nav";
import { rivals, weekDays } from "../lib/rivals";
import { Backdrop, Pip } from "../components/Pip";
import { Board } from "../components/Rail";
import { Bolt, Chip, Gear, Star, Streak, Target } from "../components/Icons";
import { Bar, Count, IconBtn } from "../components/ui";

export function Profile() {
  const g = useGame(), open = useNav((n) => n.open);
  const { level, into, need } = levelOf(g.xp);
  const days = weekDays(), today = dayKey();
  const top = Math.max(g.settings.goal, ...days.map((d) => g.daily[d] ?? 0));
  const climbed = STOPS.filter((s) => s.id in g.done || g.chests[s.id]).length;
  const bluff = g.larps.length ? Math.round(g.larps.slice(0, 5).reduce((n, l) => n + l.bluff, 0) / Math.min(5, g.larps.length)) : null;
  return (
    <div className="page">
      <header className="page-head"><div><h1>{g.fund} Capital</h1><p>{climbed} of {STOPS.length} stops climbed</p></div><IconBtn label="Settings" onClick={() => open({ settings: true })}><Gear size={24} /></IconBtn></header>
      <section className="idcard"><Backdrop id={g.outfit.back} /><Pip size={176} mood="smug" />
        <div className="idcard-text"><small>{isPlus(g) ? <><Chip size={18} /> Blue Chip member</> : "Business card"}</small><strong>{titleFor(level)}</strong><div className="idcard-lv"><b>Level {level}</b><Bar value={into / need} label="Progress to next level" color="var(--accent)" /><span className="num">{into}/{need} XP</span></div></div></section>
      <section className="tiles">
        <div className="tile-stat"><Streak size={30} off={!streakNow(g)} /><b><Count to={streakNow(g)} /></b><small>Day streak, best {g.bestStreak}</small></div>
        <div className="tile-stat"><Bolt size={30} /><b><Count to={g.xp} /></b><small>Total XP</small></div>
        <div className="tile-stat"><Target size={30} color="#B5527F" /><b>{bluff === null ? "?" : <Count to={bluff} post="%" />}</b><small>{bluff === null ? "Bluff, try a LARP scene" : "Average bluff, lower is better"}</small></div>
      </section>
      <section className="card"><h2>This week</h2><div className="week">{days.map((d, i) => { const v = g.daily[d] ?? 0; return <div key={d} className={d === today ? "today" : ""} title={`${v} XP`}><span className="num">{v || ""}</span><i style={{ height: `${Math.max(4, (v / top) * 100)}%`, background: v >= g.settings.goal ? "#5BAF90" : v ? "#6B9BD1" : undefined }} /><small>{"MTWTFSS"[i]}</small></div>; })}</div><p className="muted">Green means you hit your {g.settings.goal} XP goal.</p></section>
      <section className="card"><h2>The desk</h2><p className="muted">Your weekly XP against Pip's coworkers. They're characters in the game, not real players. Resets Monday.</p><Board rows={rivals(g)} /></section>
      <section className="card"><h2>Badges</h2><div className="badges">{BADGES.map((b) => <div key={b.id} className={b.id in g.badges ? "got" : ""}><span><Star size={30} /></span><b>{b.name}</b><small>{b.line}</small></div>)}</div></section>
      {g.larps.length > 0 && <section className="card"><h2>Scenes played</h2><ul className="trades">{g.larps.slice(0, 6).map((l) => <li key={l.at}><span>{l.title}</span><b className={l.bluff < 35 ? "up" : "down"}>{l.bluff}% bluff</b></li>)}</ul></section>}
    </div>
  );
}
