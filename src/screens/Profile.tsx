import { BADGES, levelOf, titleFor } from "../data/items";
import { STOPS } from "../data/course";
import { dayKey, isPlus, streakNow, useGame } from "../store";
import { useNav } from "../nav";
import { rivals, weekDays } from "../lib/rivals";
import { Hero } from "../hero/Hero";
import { useHero } from "../hero/store";
import { Tilt } from "../components/Fx";
import { LEVEL_COUNT, parseLevelId } from "../tracks";
import { Board } from "../components/Rail";
import { Bolt, Chip, Gear, Star, Streak, Target } from "../components/Icons";
import { Bar, Count, IconBtn } from "../components/ui";

export function Profile() {
  const g = useGame(), open = useNav((n) => n.open), go = useNav((n) => n.go), hero = useHero();
  const cleared = Object.keys(g.done).filter((id) => parseLevelId(id)).length;
  const { level, into, need } = levelOf(g.xp);
  const days = weekDays(), today = dayKey();
  const top = Math.max(g.settings.goal, ...days.map((d) => g.daily[d] ?? 0));
  const climbed = STOPS.filter((s) => s.id in g.done || g.chests[s.id]).length;
  const bluff = g.larps.length ? Math.round(g.larps.slice(0, 5).reduce((n, l) => n + l.bluff, 0) / Math.min(5, g.larps.length)) : null;
  return (
    <div className="page">
      <header className="page-head"><div><h1>{hero.name}</h1><p>{cleared} of {LEVEL_COUNT.toLocaleString("en-US")} levels, {climbed} of {STOPS.length} Tower stops</p></div><IconBtn label="Settings" onClick={() => open({ settings: true })}><Gear size={24} /></IconBtn></header>
      <Tilt max={5} foil><section className="idcard" style={{ background: hero.look.bg }}><button aria-label="Edit your hero" onClick={() => go("hero")}><Hero look={hero.look} size={176} mood="smug" /></button>
        <div className="idcard-text"><small>{isPlus(g) ? <><Chip size={18} /> Blue Chip member</> : "Business card"}</small><strong>{titleFor(level)}</strong><div className="idcard-lv"><b>Level {level}</b><Bar value={into / need} label="Progress to next level" color="var(--accent)" /><span className="num">{into}/{need} XP</span></div></div></section></Tilt>
      <section className="tiles">
        <div className="tile-stat"><Streak size={30} off={!streakNow(g)} /><b><Count to={streakNow(g)} /></b><small>Day streak, best {g.bestStreak}</small></div>
        <div className="tile-stat"><Bolt size={30} /><b><Count to={g.xp} /></b><small>Total XP</small></div>
        <div className="tile-stat"><Target size={30} color="var(--accent)" /><b>{bluff === null ? "None" : <Count to={bluff} post="%" />}</b><small>{bluff === null ? "Bluff score, from LARP scenes" : "Average bluff, lower is better"}</small></div>
      </section>
      <section className="card"><h2>This week</h2>{!days.some((d) => g.daily[d]) ? <p className="muted">No XP yet this week. Finish a level and today's bar goes up. Your goal is {g.settings.goal} XP a day.</p> : <><div className="week">{days.map((d, i) => { const v = g.daily[d] ?? 0; return <div key={d} className={d === today ? "today" : ""} title={`${v} XP`}><span className="num">{v || ""}</span><i style={{ height: `${Math.max(4, (v / top) * 100)}%`, background: v >= g.settings.goal ? "var(--accent)" : v ? "color-mix(in srgb, var(--accent) 45%, var(--card))" : undefined }} /><small>{"MTWTFSS"[i]}</small></div>; })}</div><p className="muted">Full colour means you hit your {g.settings.goal} XP goal.</p></>}</section>
      <section className="card"><h2>The desk</h2><p className="muted">Your weekly XP against Pip's coworkers. They're characters in the game, not real players. Resets Monday.</p><Board rows={rivals(g)} /></section>
      <section className="card"><h2>Badges</h2><div className="badges">{BADGES.map((b) => <div key={b.id} className={b.id in g.badges ? "got" : ""}><span><Star size={30} /></span><b>{b.name}</b><small>{b.line}</small></div>)}</div></section>
      {g.larps.length > 0 && <section className="card"><h2>Scenes played</h2><ul className="trades">{g.larps.slice(0, 6).map((l) => <li key={l.at}><span>{l.title}</span><b className={l.bluff < 35 ? "up" : "down"}>{l.bluff}% bluff</b></li>)}</ul></section>}
    </div>
  );
}
