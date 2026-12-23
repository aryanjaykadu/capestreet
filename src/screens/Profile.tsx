import { useState } from "react";
import { BADGES, levelOf, titleFor } from "../data/items";
import { STOPS } from "../data/course";
import { tierOf } from "../data/capes";
import { capeOf, dayKey, streakNow, useGame } from "../store";
import { useNav } from "../nav";
import { rivals, weekDays } from "../lib/rivals";
import { play } from "../lib/juice";
import { Hero } from "../hero/Hero";
import { backing } from "../hero/types";
import { useHero } from "../hero/store";
import { cardPng } from "../hero/savePng";
import { LEVEL_COUNT, TRACKS, parseLevelId } from "../tracks";
import { Board } from "../components/Rail";
import { Bolt, Brain, Cape, Gear, People, Send, Star, Streak, Target } from "../components/Icons";
import { Bar, Btn, Count, IconBtn, Sheet, hueVars } from "../components/ui";
import { Menu, TextField } from "../m3/kit";
import { Painted } from "../anime/Painted";
import { cleanHandle, cleanName, edit, signOut, useMe } from "../people/people";
import { usePlay, stars } from "../games/store";
import { Glyph, SHAPE } from "./Glyph";
import { openSettings } from "./Settings";
import "../street/street.css";
import "../people/people.css";

const SKY = ["linear-gradient(#3FA9FF, #FFE1B0)", "linear-gradient(#0C0B2B, #5A3E9E)", "linear-gradient(#FF5D9E, #FFC36B)", "linear-gradient(#0A8F7C, #BDF3C2)", "linear-gradient(#FF6B3D, #FFD66B)", "linear-gradient(#2B45D8, #8FD3FF)"];
const Dots = () => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 5v.010M12 12v.010M12 19v.010" stroke="currentColor" strokeWidth="4.500" strokeLinecap="round" /></svg>, Pen = () => <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="2.500" strokeLinejoin="round" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19Z" /></svg>;

export function Profile() {
  const g = useGame(), nav = useNav(), hero = useHero(), who = useMe(), best = usePlay((p) => p.best), [menu, setMenu] = useState(false), [editing, setEditing] = useState(false);
  const ids = Object.keys(g.done).map(parseLevelId).filter(Boolean), cleared = ids.length, { level, into, need } = levelOf(g.xp);
  const days = weekDays(), today = dayKey(), top = Math.max(g.settings.goal, ...days.map((d) => g.daily[d] ?? 0));
  const climbed = STOPS.filter((s) => s.id in g.done || g.chests[s.id]).length, bluff = g.acts.length ? Math.round(g.acts.slice(0, 5).reduce((n, l) => n + l.bluff, 0) / Math.min(5, g.acts.length)) : null;
  const courses = TRACKS.map((t) => ({ t, n: ids.filter((p) => t.skills.some((s) => s.id === p!.skillId)).length, all: t.skills.reduce((n, s) => n + s.levels, 0) })).filter((c) => c.n).sort((a, b) => b.n - a.n), lit = courses.slice(0, 5), won = Object.values(best).reduce((n, v) => n + stars(v), 0), got = BADGES.filter((b) => b.id in g.badges).length;
  const share = async () => {
    const svg = document.querySelector<SVGSVGElement>(".pf-face svg"); if (!svg) return;
    try {
      const png = await cardPng(svg, hero.look, hero.name, level, titleFor(level)), file = new File([png], "cape-street.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: "Cape Street", text: `Level ${level} on Cape Street. ${cleared} levels cleared.` });
      else { const a = document.createElement("a"); a.href = URL.createObjectURL(png); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); nav.open({ toast: "Your card is in your downloads." }); }
    } catch (e) { if ((e as Error).name !== "AbortError") nav.open({ toast: "Couldn't make the card just now." }); }
  };
  return (
    <div className="page">
      <section className="pf">
        <div className="pf-top" style={{ background: SKY[who?.banner ?? 0] }}><i className="st-stars" /><div className="pf-row" aria-hidden="true">{(lit.length ? lit : TRACKS.slice(0, 5).map((t) => ({ t, n: 0, all: 1 }))).map((c) => <span key={c.t.id} style={hueVars(c.t.hue)}><Painted id={c.t.id} hue={c.t.hue} lit={Math.ceil((c.n / c.all) * 20)} size={92} /></span>)}</div>
          <div className="pf-acts"><IconBtn label="Edit profile" onClick={() => setEditing(true)}><Pen /></IconBtn><IconBtn label="Share my card" onClick={() => void share()}><Send size={21} /></IconBtn><span style={{ position: "relative" }}><IconBtn label="More" onClick={() => setMenu(!menu)}><Dots /></IconBtn><Menu open={menu} onClose={() => setMenu(false)} label="Profile menu" items={[{ id: "hero", label: "Change my hero", icon: <Cape size={20} /> }, { id: "settings", label: "Settings", icon: <Gear size={20} /> }, { id: "switch", label: "Switch profile", icon: <People size={20} /> }, { id: "out", label: "Sign out", icon: <Send size={20} style={{ rotate: "90deg" }} />, bad: true }]} onPick={(id) => { if (id === "hero") nav.go("hero"); else if (id === "settings") openSettings(); else if (!signOut()) nav.open({ toast: "This device is out of room, so nothing was changed." }); }} /></span></div></div>
        <button className="pf-face" style={{ background: backing(hero.look) }} aria-label="Change my hero" onClick={() => { play("pop"); nav.go("hero"); }}><Hero look={hero.look} size={104} bust mood="smug" /></button>
        <div className="pf-body"><h1 translate="no">{hero.name}</h1><span className="at" translate="no">@{who?.handle || "captain"}</span>{who?.bio && <p className="bio" translate="no">{who.bio}</p>}
          <div className="pf-lv"><b>Level {level}</b><Bar big value={into / need} label="Progress to next level" /><span className="num muted">{into}/{need}</span></div>
          <div className="pf-facts"><span>{titleFor(level)}</span>{tierOf(capeOf(g)) && <span><Cape size={16} style={{ display: "inline", verticalAlign: -3 }} /> {tierOf(capeOf(g))!.name}</span>}{who && <span>Joined {new Date(who.made).toLocaleDateString(undefined, { month: "long", year: "numeric" })}</span>}</div></div>
      </section>
      {who?.guest && <section className="card pf-save"><Star size={30} /><div><b>You're playing as a guest</b><p>Give this profile a name so it's easy to find again.</p></div><Btn small onClick={() => setEditing(true)}>Save it</Btn></section>}
      <section className="tiles">
        <div className="tile-stat"><Streak size={30} off={!streakNow(g)} /><b><Count to={streakNow(g)} /></b><small>Day streak, best {g.bestStreak}</small></div>
        <div className="tile-stat"><Bolt size={30} /><b><Count to={g.xp} /></b><small>Total XP</small></div>
        <div className="tile-stat"><Star size={30} color="var(--ter)" /><b><Count to={won} /></b><small>Stars from games</small></div>
        <div className="tile-stat"><Book2 /><b><Count to={cleared} /></b><small>of {LEVEL_COUNT.toLocaleString("en-US")} levels</small></div>
        <div className="tile-stat"><Brain size={30} color="var(--accent)" /><b><Count to={climbed} /></b><small>of {STOPS.length} Tower stops</small></div>
        <div className="tile-stat"><Target size={30} color="var(--accent)" /><b>{bluff === null ? "None" : <Count to={bluff} post="%" />}</b><small>{bluff === null ? "Bluff score, from role play" : "Average bluff, lower is better"}</small></div>
      </section>
      <section className="card"><h2>This week</h2>{!days.some((d) => g.daily[d]) ? <p className="muted">No XP yet this week. Finish a level and today's bar goes up. Your goal is {g.settings.goal} XP a day.</p> : <><div className="week">{days.map((d, i) => { const v = g.daily[d] ?? 0; return <div key={d} className={d === today ? "today" : ""} title={`${v} XP`}><span className="num">{v || ""}</span><i style={{ height: `${Math.max(4, (v / top) * 100)}%`, background: v >= g.settings.goal ? "var(--accent)" : v ? "color-mix(in srgb, var(--accent) 45%, var(--card))" : undefined }} /><small>{"MTWTFSS"[i]}</small></div>; })}</div><p className="muted">Full colour means you hit your {g.settings.goal} XP goal.</p></>}</section>
      {courses.length > 0 && <section className="card"><h2>Your courses</h2><div className="pf-courses">{courses.map((c) => <div key={c.t.id} style={hueVars(c.t.hue)}><span className="glyph" style={{ clipPath: `var(--shape-${SHAPE[c.t.id]})` }}><Glyph id={c.t.id} size={22} /></span><span><b>{c.t.name}</b><Bar value={c.n / c.all} color="var(--h)" label={`${c.t.name} progress`} /></span><small className="num">{c.n}/{c.all}</small></div>)}</div></section>}
      <section className="card"><h2>Badges</h2><p className="muted">{got} of {BADGES.length} earned</p><div className="badges">{[...BADGES].sort((a, b) => +(b.id in g.badges) - +(a.id in g.badges)).map((b) => <div key={b.id} className={b.id in g.badges ? "got" : ""}><span><Star size={30} /></span><b>{b.name}</b><small>{b.line}</small></div>)}</div></section>
      <section className="card"><h2>The desk</h2><p className="muted">Your weekly XP against Pip's coworkers. They're characters in the game, not real players. Resets Monday.</p><Board rows={rivals(g)} /></section>
      {g.acts.length > 0 && <section className="card"><h2>Scenes played</h2><ul className="trades">{g.acts.slice(0, 6).map((l) => <li key={l.at}><span>{l.title}</span><b className={l.bluff < 35 ? "up" : "down"}>{l.bluff}% bluff</b></li>)}</ul></section>}
      <EditProfile open={editing} onClose={() => setEditing(false)} />
    </div>
  );
}
const Book2 = () => <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M5 3h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2Z" fill="var(--accent)" /><path d="M5 18a3 3 0 0 0 3 3h11v-3" fill="none" stroke="var(--accent)" strokeWidth="2.200" /><path d="M9 8h6M9 12h4" stroke="var(--onaccent)" strokeWidth="2.200" strokeLinecap="round" /></svg>;

export function EditProfile({ open, onClose }: { open: boolean; onClose: () => void }) {
  const who = useMe(), hero = useHero(), [name, setName] = useState<string | null>(null), [handle, setHandle] = useState<string | null>(null), [bio, setBio] = useState<string | null>(null), [banner, setBanner] = useState<number | null>(null);
  const n = name ?? hero.name, h = handle ?? who?.handle ?? "", b = bio ?? who?.bio ?? "", k = banner ?? who?.banner ?? 0, clear = () => { setName(null); setHandle(null); setBio(null); setBanner(null); };
  const save = () => { if (!n.trim()) return; edit({ name: n.trim(), handle: h || cleanHandle(n), bio: b.trim(), banner: k, look: hero.look, guest: false }); play("win"); clear(); onClose(); };
  return <Sheet open={open} onClose={() => { clear(); onClose(); }} title="Edit profile" wide><form className="set-page" onSubmit={(e) => { e.preventDefault(); save(); }}>
    <TextField label="Name" value={n} onChange={(v) => setName(cleanName(v))} max={22} error={n.trim() ? undefined : "Give your hero a name"} /><TextField label="Username" value={h} onChange={(v) => setHandle(cleanHandle(v))} lead={<b>@</b>} max={18} /><TextField label="About you" value={b} onChange={(v) => setBio(v.slice(0, 120))} max={120} multi />
    <h3>Banner</h3><div className="banners">{SKY.map((s, i) => <button type="button" key={s} style={{ background: s }} aria-label={`Banner ${i + 1}`} aria-pressed={k === i} className={k === i ? "on" : ""} onClick={() => { play("pop"); setBanner(i); }} />)}</div><Btn full type="submit" disabled={!n.trim()}>Save</Btn></form></Sheet>;
}
