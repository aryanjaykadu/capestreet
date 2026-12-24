import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Btn, Count, IconBtn, Toggle, glide, pop } from "../components/ui";
import { Close, People, Send } from "../components/Icons";
import { growth } from "../components/Fly";
import { burst } from "../components/Fx";
import { cast, type Cast } from "../anime/sprites";
import { Chibi } from "../hero/Chibi";
import { Hero } from "../hero/Hero";
import { useHero } from "../hero/store";
import { useGame } from "../store";
import { useNav } from "../nav";
import { confetti, isCalm, play } from "../lib/juice";
import { EARLIEST, KEYS, PURSE, RUMOURS, TICK_MS, WORTH, rumours, type Habit } from "./market";
import { nameOf } from "./shadow";
import { tell } from "./replay";
import { makeScene } from "./scene";
import { nightPng, shareNight } from "./share";
import { again, alive, alone, cleanWord, deal, enter, leave, nextRound, startRoom, useNight } from "./live";
import { sunday, useCrash } from "./store";
import "./crash.css";

const WORDS: Record<keyof Habit, [string, string]> = { chase: ["Chasing", "Buys when it's already rising"], hold: ["Patience", "Waits for more before selling"], panic: ["Panic", "Sells at the first fall"], herd: ["Copying", "Does what the crowd does"], quick: ["Speed", "Jumps in early"] };
const n0 = (n: number) => Math.round(n).toLocaleString("en-US"), clock = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
function useTick(ms: number) { const [t, set] = useState(Date.now()); useEffect(() => { const i = setInterval(() => set(Date.now()), ms); return () => clearInterval(i); }, [ms]); return t; }

export function Crash({ onClose }: { onClose: () => void }) {
  const phase = useNight((s) => s.phase), live = useNight((s) => s.live), [grow] = useState(growth), shut = () => { leave(); onClose(); }, back = () => { if (phase === "home") return shut(); play("close"); leave(); };
  useEffect(() => { document.body.classList.add("locked"); const m = location.hash.match(/^#crash=([0-9a-z]{3,16})$/i); if (m && phase === "home") { history.replaceState(null, "", "#arcade"); void enter(cleanWord(m[1])); } return () => { document.body.classList.remove("locked"); leave(); }; }, []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") back(); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); });
  return createPortal(<motion.div className={`cn at-${phase}`} role="dialog" aria-modal="true" aria-label="Crash Night" {...grow}>
    <header><IconBtn label={phase === "home" ? "Close" : phase === "play" ? "Leave the round" : "Back"} onClick={back}><Close size={22} /></IconBtn>{live && phase !== "home" && <span className="cn-count"><People size={18} /> <Here /></span>}</header>
    {phase === "home" && <Home />}{phase === "room" && <Room />}{phase === "play" && <Round />}{phase === "done" && <Done />}
  </motion.div>, document.body);
}
function Here() { useTick(2000); const n = alive().length + 1; return <b className="num">{n}</b>; }

function ShadowFace({ size, habit }: { size: number; habit: Habit }) { const look = useHero((h) => h.look); return <figure className="cn-shadow"><span aria-hidden="true"><Chibi look={look} pose="hover" size={size} /></span><figcaption><small>Your Shadow</small><b>{nameOf(habit).title}</b><i>{nameOf(habit).line}</i></figcaption></figure>; }

function Home() {
  const c = useCrash(), kid = useGame((g) => g.kid), now = useTick(1000), s = sunday(now), [word, setWord] = useState(""), when = new Date(s.from);
  return <div className="cn-home"><h1>Crash Night</h1><p className="cn-lead">One made-up company. It's worth {WORTH} coins a share and that never changes. The price goes wherever the crowd takes it.</p>
    <ol className="cn-rules"><li><b>Buy</b> and you help push the price up.</li><li><b>Sell</b> to someone before the crowd turns. What you win, somebody else loses.</li><li><b>The bell</b> rings when nobody expects it. Any share you still hold pays {WORTH}.</li></ol>
    <Btn full big onClick={() => { play("go"); alone(); }}>{c.rounds ? "Play a round" : "Play your first round"}</Btn>
    <p className="cn-fine">{c.met.length ? "The other seats are filled by computer traders. Some copy the habits of people you've met here." : "On your own, the other 29 traders are played by the computer."}</p>
    {c.rounds > 0 && <section className="cn-panel"><ShadowFace size={92} habit={c.habit} /><p>It has watched you for {c.rounds} {c.rounds === 1 ? "round" : "rounds"}. You've beaten it {c.beat} {c.beat === 1 ? "time" : "times"}. Your best finish is {n0(c.best)} coins.</p></section>}
    {!kid && <section className="cn-panel"><h2>Sunday night</h2><p>{s.on ? "It's on now. A round starts every three minutes." : `Everyone meets in one market on ${when.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" })} at ${when.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}, for an hour.`}</p>{s.on ? <Btn full onClick={() => void enter(s.key)}>Join everyone</Btn> : <Btn full tone="white" onClick={() => remind(s.from)}>Add it to my calendar</Btn>}</section>}
    {!kid && <section className="cn-panel"><h2>Play with your class or friends</h2><p>Everyone types the same word. It works for a group chat or a full classroom.</p><form onSubmit={(e) => { e.preventDefault(); const w = cleanWord(word); if (w.length >= 3) void enter(w); else play("off"); }}><input value={word} onChange={(e) => setWord(cleanWord(e.target.value))} maxLength={16} aria-label="Room word" placeholder="Room word" autoCapitalize="characters" autoComplete="off" spellCheck={false} /><Btn type="submit" disabled={cleanWord(word).length < 3}>Enter</Btn></form></section>}
    {!kid && c.rounds > 1 && <section className="cn-panel cn-lend"><div><h2>Lend out your Shadow</h2><p>It fills an empty seat in other people's markets. They get five numbers about how you trade, and nothing about who you are.</p></div><Toggle label="Lend out your Shadow" checked={c.lend} onChange={(lend) => useCrash.setState({ lend })} /></section>}
  </div>;
}
/** A calendar file, so the reminder works in whatever calendar they already use. */
function remind(at: number) {
  const f = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, ""), ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Cape Street//Crash Night//EN", "BEGIN:VEVENT", `UID:crash-${at}@capestreet`, `DTSTAMP:${f(Date.now())}`, `DTSTART:${f(at)}`, `DTEND:${f(at + 3_600_000)}`, "RRULE:FREQ=WEEKLY", "SUMMARY:Crash Night on Cape Street", "URL:https://capestreet.vercel.app/#crash", "END:VEVENT", "END:VCALENDAR"].join("\r\n"), url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" })), a = document.createElement("a");
  a.href = url; a.download = "crash-night.ics"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 10_000); play("right"); useNav.getState().open({ toast: "Calendar file saved. Open it to add the reminder." });
}

function Room() {
  const s = useNight(), look = useHero((h) => h.look), now = useTick(500), sun = s.word.startsWith("sunday-"), mates = alive(s), busy = mates.some((m) => m.busy), [sent, setSent] = useState(false), link = `https://capestreet.vercel.app/#crash=${s.word}`;
  const invite = async () => { play("sent"); try { if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ text: `Crash Night on Cape Street. Room word: ${s.word}`, url: link }); else { await navigator.clipboard.writeText(link); useNav.getState().open({ toast: "Link copied." }); } } catch { /* they closed the share menu */ } };
  useEffect(() => { if (!sent) return; const t = setTimeout(() => setSent(false), 4000); return () => clearTimeout(t); }, [sent]);
  return <div className="cn-home cn-room"><small>{sun ? "Sunday night" : "Room word"}</small><h1 translate="no">{sun ? "Everyone" : s.word}</h1><p role="status">{!s.open ? "Connecting" : mates.length ? `${mates.length + 1} people are here` : "Nobody else is here yet"}</p>
    <ul className="cn-heads" aria-label="People here">{[{ id: "me", name: "You", look, busy: false }, ...mates].slice(0, 40).map((m) => <motion.li key={m.id} initial={{ y: -60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={pop}><Hero look={m.look} bust still size={64} /><b translate="no">{m.name}</b></motion.li>)}</ul>
    {sun ? <><p className="cn-big num">{clock(nextRound(now) - now)}</p><p>until the next round</p></> : <><Btn full big disabled={sent || busy || !s.open} onClick={() => { setSent(true); play("go"); startRoom(); }}>{busy ? "They're mid-round" : sent ? "Starting" : "Start for everyone"}</Btn><Btn full tone="white" onClick={() => void invite()}><Send size={20} /> Invite people</Btn></>}
    <p className="cn-fine">Computer traders take the empty seats. {sun ? "You appear under a made-up name." : "Anyone with the word can come in, so don't use your real name if it's shared widely."}</p></div>;
}

function Round() {
  const s = useNight(), box = useRef<HTMLCanvasElement>(null), look = useHero((h) => h.look), art = useRef<Cast | null>(null), at = useRef(0), wait = useTick(200), m = s.market!, ticks = m.ticks, p = ticks[ticks.length - 1].price, held = s.shares * p, total = s.cash + held, k = ticks.length, left = s.at - wait, news = rumours(m.seed).find((r) => k >= r.at && k < r.at + 7), last = ticks[k - 1];
  useEffect(() => { let on = true; void cast(look, 0.42).then((c) => { if (on) art.current = c; }).catch(() => {}); return () => { on = false; }; }, [look]);
  useEffect(() => { at.current = performance.now(); }, [s.tick, m]);
  useEffect(() => makeScene(box.current!, () => { const v = useNight.getState(); return { market: v.market, holding: v.shares > 0, cast: art.current, calm: isCalm(), tickAt: at.current, tickMs: TICK_MS, bell: false }; }), []);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.repeat) return; const c = e.key.toLowerCase(); if (c === "b" || c === "arrowup") deal("buy"); else if (c === "s" || c === "arrowdown") deal("sell"); else if (c === "x") deal("out"); }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, []);
  useEffect(() => { if (news && k === news.at) play("alert"); }, [k]);
  const mood = last.sellers > last.buyers + 2 ? "Selling" : last.buyers > last.sellers + 2 ? "Buying" : "Waiting", go = left <= 0;
  return <div className="cn-play"><canvas ref={box} aria-hidden="true" />
    <div className="cn-top"><div><small>You have</small><strong className="num">{n0(total)}</strong><em className={`num ${total >= PURSE ? "good" : "bad"}`}>{total >= PURSE ? "+" : "−"}{n0(Math.abs(total - PURSE))}</em></div><div className="cn-price"><small>Price</small><strong className="num">{p >= 100 ? Math.round(p) : p.toFixed(1)}</strong><em>{p > WORTH * 1.05 ? `${(p / WORTH).toFixed(1)} times its worth` : p < WORTH * 0.95 ? "Below its worth" : "Fair"}</em></div></div>
    <AnimatePresence>{news && <motion.div key={news.at} className="cn-news" role="status" initial={{ y: -30, opacity: 0, scale: 0.9 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -20, opacity: 0 }} transition={glide}><b>{RUMOURS[news.i][0]}</b><small>{RUMOURS[news.i][1]}</small></motion.div>}</AnimatePresence>
    {!go && <motion.div key={Math.ceil(left / 1000)} className="cn-three num" initial={{ scale: 2.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={pop}>{Math.ceil(left / 1000)}</motion.div>}
    <div className="cn-low"><div className="cn-split" role="img" aria-label={`${n0(s.cash)} coins safe, ${n0(held)} in shares`}><i style={{ flexGrow: Math.max(1, s.cash) }}><span className="num">{n0(s.cash)} safe</span></i>{held >= 1 && <u style={{ flexGrow: held }}><span className="num">{n0(held)} riding</span></u>}</div>
      <p className="cn-mood"><span>The crowd is <b>{mood.toLowerCase()}</b></span>{k > EARLIEST && <motion.span className="cn-bell" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={pop}>The bell can ring any time</motion.span>}</p>
      <div className="cn-btns"><button className="buy" disabled={!go || s.cash < 1} onClick={() => deal("buy")}><b>Buy</b><small className="num">{s.cash < 1 ? "No coins left" : `${n0(Math.min(250, s.cash))} coins`}</small></button><button className="sell" disabled={!go || held < 1} onClick={() => deal("sell")}><b>Sell</b><small className="num">{held < 1 ? "Nothing to sell" : `${n0(Math.min(250, held))} coins`}</small></button></div>
      <button className="cn-out" disabled={!go || held < 1} onClick={() => deal("out")}>Get out now</button></div></div>;
}

function Done() {
  const s = useNight(), f = s.finish!, m = s.market!, story = useMemo(() => tell(m.ticks, f.deals, f.end, PURSE), []), [at, setAt] = useState(0), hero = useRef<HTMLDivElement>(null), look = useHero((h) => h.look), now = useTick(1000), won = f.end > f.shadow, nav = useNav(), [busy, setBusy] = useState(false);
  useEffect(() => { if (won && f.deals.length) { const t = setTimeout(() => { confetti(1.1); play("win"); burst(innerWidth / 2, innerHeight * 0.24, "BEAT IT!", 1.2); }, 500); return () => clearTimeout(t); } }, []);
  const share = async () => { setBusy(true); try { const r = await shareNight(await nightPng(m.ticks, f.deals, story, f.end, f.shadow, hero.current?.querySelector("svg") ?? null), `${story.headline}. I finished Crash Night with ${n0(f.end)} coins. https://capestreet.vercel.app/#crash`); if (r === "saved") nav.open({ toast: "Picture saved." }); } catch { nav.open({ toast: "Couldn't make the picture in this browser." }); } setBusy(false); };
  const board = [{ id: "me", name: "You", end: f.end, look }, ...alive(s).flatMap((x) => (x.end === undefined ? [] : [{ id: x.id, name: x.name, end: x.end, look: x.look }]))].sort((a, b) => b.end - a.end), rows: [string, number, string][] = [["You", f.end, "you"], [f.first ? "A typical trader" : "Your Shadow", f.shadow, "sh"], ["The computer traders", f.crowd, "cr"]], most = Math.max(...rows.map((r) => r[1]), 1), mo = story.moments[Math.min(at, story.moments.length - 1)];
  return <div className="cn-home cn-done"><div ref={hero} className="cn-me" aria-hidden="true"><Chibi look={look} pose={won ? "cheer" : "land"} size={128} /></div><h1>{story.headline}</h1><p className="cn-big num"><Count to={f.end} from={PURSE} /></p><p>coins, from {n0(PURSE)}{f.xp > 0 && <b className="cn-pay num"> +{f.xp} XP, +{f.cheddar} cheddar</b>}</p>
    <section className="cn-panel cn-bars">{rows.map(([name, v, c]) => <div key={name} className={c}><span>{name}</span><i><motion.u initial={{ scaleX: 0 }} animate={{ scaleX: v / most }} transition={{ ...glide, delay: 0.2 }} /></i><b className="num">{n0(v)}</b></div>)}{f.first && <p>That was round one, so there's no Shadow to beat yet. It starts with what you just did.</p>}</section>
    <section className="cn-panel"><h2>What really happened</h2><Chart ticks={m.ticks} deals={f.deals} at={mo?.k ?? story.top} />
      {mo && <motion.div key={at} className={`cn-moment ${mo.kind}`} initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} transition={glide} aria-live="polite"><b>{mo.title}</b><p>{mo.line}</p></motion.div>}
      {story.moments.length > 1 && <div className="cn-steps"><Btn small tone="ghost" disabled={at === 0} onClick={() => { play("flip"); setAt(at - 1); }}>Before</Btn><span className="num">{at + 1} of {story.moments.length}</span><Btn small disabled={at >= story.moments.length - 1} onClick={() => { play("flip"); setAt(at + 1); }}>Next moment</Btn></div>}</section>
    {board.length > 1 && <section className="cn-panel"><h2>The room</h2><ol className="cn-board">{board.slice(0, 20).map((b, i) => <li key={b.id} className={b.id === "me" ? "me" : ""}><span className="num">{i + 1}</span><Hero look={b.look} bust still size={40} /><b translate="no">{b.name}</b><strong className="num">{n0(b.end)}</strong></li>)}</ol></section>}
    <section className="cn-panel"><ShadowFace size={92} habit={f.after} /><p>{f.deals.length ? "It learned from this round. Beat it by doing better than your own habits." : "You didn't trade, so it learned nothing new."}</p><ul className="cn-dials">{KEYS.map((k) => { const d = f.after[k] - f.before[k]; return <li key={k}><span><b>{WORDS[k][0]}</b><small>{WORDS[k][1]}</small></span><i><motion.u initial={{ scaleX: f.before[k] / 100 }} animate={{ scaleX: f.after[k] / 100 }} transition={{ ...glide, delay: 0.4 }} /></i><em className="num">{d ? `${d > 0 ? "+" : "−"}${Math.abs(d)}` : "Same"}</em></li>; })}</ul></section>
    {s.live && s.word.startsWith("sunday-") ? <p className="cn-big num">{clock(nextRound(now) - now)}<small>until the next round</small></p> : <Btn full big onClick={() => { play("go"); again(); }}>{s.live ? "Back to the room" : "Go again"}</Btn>}<Btn full tone="white" disabled={busy} onClick={() => void share()}><Send size={20} /> Share the ride</Btn></div>;
}
function Chart({ ticks, deals, at }: { ticks: { price: number }[]; deals: { k: number; v: number; p: number }[]; at: number }) {
  const W = 340, H = 168, hi = Math.max(...ticks.map((t) => t.price)) * 1.08, lo = Math.min(WORTH, ...ticks.map((t) => t.price)) * 0.88, X = (k: number) => 8 + (k / Math.max(1, ticks.length - 1)) * (W - 16), Y = (p: number) => H - 8 - ((p - lo) / (hi - lo)) * (H - 16), k = Math.min(at, ticks.length - 1), line = ticks.map((t, i) => `${i ? "L" : "M"}${X(i).toFixed(1)} ${Y(t.price).toFixed(1)}`).join("");
  return <figure className="cn-chart"><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`The price started at ${WORTH}, reached ${Math.round(Math.max(...ticks.map((t) => t.price)))} and ended at ${Math.round(ticks[ticks.length - 1].price)}. You traded ${deals.length} times.`}><line x1="0" x2={W} y1={Y(WORTH)} y2={Y(WORTH)} className="fair" /><path d={line} className="line" /><motion.line initial={false} animate={{ x: X(k) }} transition={glide} x1="0" x2="0" y1="0" y2={H} className="mark" />{deals.map((d, i) => <circle key={i} cx={X(d.k)} cy={Y(d.p)} r="5.5" className={d.v > 0 ? "b" : "s"} />)}</svg><figcaption><span className="b">Bought</span><span className="s">Sold</span><span className="f">Real worth</span></figcaption></figure>;
}
