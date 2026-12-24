import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useClash } from "../clash/store";
import { Streak } from "../components/Icons";
import { Btn, Chips, Count, IconBtn, Segments, Sheet, glide, pop, useNow } from "../components/ui";
import { useHero } from "../hero/store";
import type { HeroLook } from "../hero/types";
import { isCalm, play } from "../lib/juice";
import { usePeople } from "../people/people";
import { Dots, Face } from "../squad/bits";
import { myProfile } from "../squad/net";
import { useSquad } from "../squad/store";
import { dayKey, streakNow, useGame } from "../store";
import { GiftIcon, GiftSheet } from "./Gifts";
import { ago, moves, ranked, scoreOf, weekXp, type Scope } from "./score";
import { iMayRank } from "./who";
import { HERE, current, type WorldRow } from "./world";
import { hideName, joinWorld, startWorld, useWorld } from "./worldLive";
import "./board.css";

export interface Entry { id: string; name: string; look: HeroLook; value: number | null; me: boolean; note: string; live: boolean; streak: number; }
const SCOPES: { id: Scope; label: string }[] = [{ id: "today", label: "Today" }, { id: "week", label: "This week" }, { id: "streak", label: "Streak" }, { id: "all", label: "All time" }];
const unit = (scope: Scope, n: number) => (scope === "streak" ? (n === 1 ? "day" : "days") : "XP");

export function Board({ onFind }: { onFind: () => void }) {
  const [where, setWhere] = useState<"friends" | "world">("friends");
  return <>
    <Segments label="Which board" value={where} onChange={setWhere} options={[{ id: "friends", label: "My friends" }, { id: "world", label: "World" }]} />
    {where === "friends" ? <Friends onFind={onFind} /> : <World />}
  </>;
}

function Friends({ onFind }: { onFind: () => void }) {
  const [scope, setScope] = useState<Scope>("today"), [to, setTo] = useState<string | null>(null), now = useNow(30_000);
  const friends = useSquad((s) => s.friends), online = useSquad((s) => s.online), code = useSquad((s) => s.code), look = useHero((h) => h.look), name = useHero((h) => h.name), xp = useGame((g) => g.xp), daily = useGame((g) => g.daily), streak = useGame((g) => streakNow(g));
  const rows = useMemo(() => {
    const mine = myProfile(), list: Entry[] = [{ id: code, name: "You", look, value: scoreOf(mine, scope, { live: true, at: now }, now), me: true, note: name, live: true, streak }];
    for (const [id, f] of Object.entries(friends)) {
      const live = !!online[id], value = scoreOf(f.card, scope, { live, at: f.seen }, now);
      list.push({ id, name: f.card.name, look: f.card.look, value, me: false, live, streak: f.card.streak, note: live ? "Online now" : value === null ? `No news yet. Seen ${ago(f.seen, now)}` : `As of ${ago(f.seen, now)}` });
    }
    return ranked(list);
  }, [friends, online, code, look, name, xp, daily, streak, scope, now]);
  return <>
    <Chips label="What to rank by" roll value={scope} onChange={setScope} options={SCOPES} />
    <Ranks key={scope} board={scope} scope={scope} rows={rows} onPick={(e) => setTo(e.id)} pickLabel={(e) => `Send ${e.name} a gift or a cheer`} pickIcon={<GiftIcon />} />
    {rows.length === 1 ? <section className="card bd-alone"><h2>It's just you so far</h2><p className="muted">Add a friend and you'll both show up here, with a podium for the top three.</p><Btn full onClick={onFind}>Find friends</Btn></section>
      : <p className="bd-fine">Each number comes from that friend's own device. When someone's offline you see the last one they sent.</p>}
    <GiftSheet code={to} onClose={() => setTo(null)} />
  </>;
}

function World() {
  usePeople((s) => s.now); const kid = useGame((g) => g.kid), may = !kid && iMayRank(), on = useSquad((s) => s.world), hidden = useSquad((s) => s.hidden), { rows, links, since } = useWorld(), now = useNow(10_000), mine = useClash((s) => s.name), look = useHero((h) => h.look), daily = useGame((g) => g.daily), streak = useGame((g) => streakNow(g));
  const [menu, setMenu] = useState<Entry | null>(null);
  useEffect(() => { startWorld(); }, []);
  const list = useMemo(() => ranked<Entry>([
    { id: "me", name: "You", look, value: weekXp(daily, dayKey(now)), me: true, note: mine, live: true, streak },
    ...current(rows, hidden, now).filter((r) => r.name !== mine).map((r: WorldRow): Entry => { const live = now - r.at < HERE; return { id: r.id, name: r.name, look: r.look, value: r.xp, me: false, live, streak: r.streak, note: live ? "Here now" : `Seen ${ago(r.at, now)}` }; }),
  ]), [rows, hidden, now, mine, look, daily, streak]);
  if (!may) return <section className="card bd-alone"><h2>The world board is for 13 and over</h2><p className="muted">Your friends' board works just the same.</p></section>;
  if (!on) return <section className="card bd-join"><h2>See how your week compares</h2>
    <ul><li>Others see a made-up name (<b translate="no">{mine}</b>), your hero, your streak and this week's XP. Nothing else.</li><li>Your device sends them while the app is open. Every player's numbers come from their own device, and nobody checks them.</li><li>You only see people who are here now, or were seen in the last day. There are no prizes.</li></ul>
    <Btn full onClick={() => { play("on"); joinWorld(true); }}>Join the world board</Btn></section>;
  const others = list.length - 1;
  return <>
    {others > 0 ? <Ranks board="world" scope="week" rows={list} onPick={setMenu} pickLabel={(e) => `Options for ${e.name}`} pickIcon={<Dots />} />
      : <section className="card bd-alone"><Face look={look} size={110} mood="think" /><h2>{links || now - since < 15_000 ? "Nobody else is here right now" : "Can't reach the world board"}</h2><p className="muted">{links ? "People show up within a minute of opening the app. You're on the board with" : now - since < 15_000 ? "Still connecting. So far you have" : "Check your internet. You still have"} <b className="num">{list[0].value}</b> XP this week.</p></section>}
    <p className="bd-fine">Numbers are sent by each player's own device and aren't checked. You see people who are here now or were seen in the last day, not everyone who plays.</p>
    <Btn small tone="ghost" onClick={() => joinWorld(false)}>Leave the world board</Btn>
    <Sheet open={!!menu} onClose={() => setMenu(null)} title={menu?.name}>{menu && <><p className="muted">Hide this player and you won't see them here or in Look for friends. They aren't told.</p><Btn full tone="bad" onClick={() => { hideName(menu.name); setMenu(null); }}>Hide this player</Btn></>}</Sheet>
  </>;
}

const TOP = 10;
function Ranks({ board, scope, rows, onPick, pickLabel, pickIcon }: { board: string; scope: Scope; rows: (Entry & { place: number })[]; onPick: (e: Entry) => void; pickLabel: (e: Entry) => string; pickIcon: ReactNode }) {
  const [all, setAll] = useState(false), ids = rows.map((r) => r.id).join(" "), was = useRef<string[] | null>(null);
  was.current ??= useSquad.getState().order[board] ?? [];
  const [moved, setMoved] = useState<Record<string, number>>({}), climbed = useRef(false);
  useEffect(() => {
    const next = ids.split(" "), m = moves(was.current!, next);
    if (Object.values(m).some(Boolean)) { setMoved(m); const mine = rows.find((r) => r.me); if (mine && m[mine.id] > 0 && !climbed.current) { climbed.current = true; play("star"); } }
    was.current = next;
    // World rows have new keys on every visit, so only the friends' order is worth keeping.
    if (board !== "world" && useSquad.getState().order[board]?.join(" ") !== ids) useSquad.setState((s) => ({ order: { ...s.order, [board]: next } }));
  }, [ids, board]);
  const podium = rows.length > 1 ? rows.slice(0, 3) : [], rest = rows.slice(podium.length), shown = all ? rest : rest.slice(0, TOP), mine = rest.find((r) => r.me), pinned = mine && !shown.includes(mine) ? mine : null;
  const row = (r: Entry & { place: number }) => <motion.li key={r.id} layout={!isCalm()} transition={glide} className={`bd-row ${r.me ? "me" : ""}`}>
    <b className="bd-place num">{r.value === null ? "" : r.place}</b><Moved n={moved[r.id]} /><span className={`sq-ava ${r.live ? "on" : ""}`}><Face look={r.look} size={48} /></span>
    <span className="sq-grow"><b translate={r.me ? undefined : "no"}>{r.name}</b><small>{r.note}</small></span><Score r={r} scope={scope} />{!r.me && <IconBtn label={pickLabel(r)} onClick={() => onPick(r)}>{pickIcon}</IconBtn>}
  </motion.li>;
  return <section className="card bd-ranks">
    {podium.length > 1 && <ol className="bd-podium" aria-label="Top three">{podium.map((r, i) => <motion.li key={r.id} layout={!isCalm()} transition={glide} className={`bd-spot p${i + 1} ${r.me ? "me" : ""}`}>
      <button disabled={r.me} aria-label={r.me ? undefined : pickLabel(r)} onClick={() => { play("tap"); onPick(r); }}><span className={`sq-ava ${r.live ? "on" : ""}`}><Face look={r.look} size={i ? 66 : 88} mood={i ? "happy" : "smug"} /></span><b translate={r.me ? undefined : "no"}>{r.name}</b><small>{r.note}</small></button>
      <motion.div className="bd-step" initial={isCalm() ? false : { scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ ...glide, delay: 0.08 * (2 - i) }}><strong className="num">{r.value === null ? "" : r.place}</strong><Score r={r} scope={scope} /><Moved n={moved[r.id]} /></motion.div>
    </motion.li>)}</ol>}
    {shown.length > 0 && <ol className="bd-list">{shown.map(row)}{pinned && row(pinned)}</ol>}
    {rest.length > TOP && <Btn small tone="ghost" onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${rows.length}`}</Btn>}
  </section>;
}
const Score = ({ r, scope }: { r: Entry; scope: Scope }) => <span className="bd-score">{r.value === null ? <span aria-label="Not known yet">?</span> : <><b><Count to={r.value} from={r.value} /></b> <small>{unit(scope, r.value)}</small></>}{scope !== "streak" && r.streak > 0 && <small className="bd-days"><Streak size={13} /> {r.streak}</small>}</span>;
/** Shows who went up or down since you last looked. */
const Moved = ({ n = 0 }: { n?: number }) => <span className="bd-moved"><AnimatePresence>{n !== 0 && <motion.i key={n} className={n > 0 ? "up" : "down"} role="img" aria-label={n > 0 ? `Up ${n}` : `Down ${-n}`} initial={{ y: n > 0 ? 12 : -12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} transition={pop}><svg width="11" height="11" viewBox="0 0 10 10" aria-hidden="true"><path d={n > 0 ? "M5 1.500 9 8H1Z" : "M5 8.500 1 2h8Z"} fill="currentColor" /></svg>{Math.abs(n)}</motion.i>}</AnimatePresence></span>;
