import { useEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Btn, Count, IconBtn, glide, pop } from "../components/ui";
import { Bolt, Cheddar, Check, Close, Next, Redo } from "../components/Icons";
import { growth } from "../components/Fly";
import { burst } from "../components/Fx";
import { Chibi, type Pose } from "../hero/Chibi";
import { useHero } from "../hero/store";
import type { HeroLook } from "../hero/types";
import { useGame } from "../store";
import { useNav } from "../nav";
import { confetti, isCalm, play } from "../lib/juice";
import { QUIPS, goBold, leave, practice, quip, search, shoot, total, useMatch, type Foe } from "./match";
import { ROUNDS, ROUND_MS } from "./round";
import { RANKS, daysLeft, placeOf, type Rank } from "./rank";
import { madeUp, turnSeason, useClash, walkedOut } from "./store";
import "./clash.css";

/** A shield that gets a wider cape and more chevrons as you climb. */
export function Badge({ rank, step = 0, size = 64 }: { rank: Rank; step?: number; size?: number }) {
  const i = RANKS.indexOf(rank), w = 8 + i * 4;
  return <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true"><g stroke="#1A1230" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round"><path d={`M30 24 L${22 - w} 86 Q${30 - w / 2} 78 40 88 L50 78 L60 88 Q${70 + w / 2} 78 ${78 + w} 86 L70 24Z`} fill={rank.dark} /><path d="M50 8 L82 20 V48 C82 68 68 80 50 88 C32 80 18 68 18 48 V20Z" fill={rank.color} /><path d="M50 8 L82 20 V48 C82 68 68 80 50 88Z" fill="#1A1230" opacity=".14" stroke="none" /></g>
    {i === 5 ? <path d="M50 24 L57 40 L74 42 L61 53 L65 70 L50 61 L35 70 L39 53 L26 42 L43 40Z" fill="#fff" stroke="#1A1230" strokeWidth="4" strokeLinejoin="round" /> : <g fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">{Array.from({ length: step ? 4 - step : 1 }, (_, k) => <path key={k} d={`M36 ${(step ? 62 : 52) - k * 14} L50 ${(step ? 52 : 42) - k * 14} L64 ${(step ? 62 : 52) - k * 14}`} />)}</g>}</svg>;
}
function Climb({ points }: { points: number }) { const p = placeOf(points); return <div className="clash-climb"><div><i style={{ width: `${p.into * 100}%`, background: p.rank.color }} /></div><small className="num">{p.step ? `${p.next - points} to go` : "Top rank"}</small></div>; }

/** The way in, at the top of Play. */
export function ClashCard({ onOpen }: { onOpen: () => void }) {
  const s = useClash(), p = placeOf(s.points), foe = s.past[0], kid = useGame((g) => g.kid);
  useEffect(() => { if (useMatch.getState().phase === "home") walkedOut(); const t = turnSeason(); if (t) useNav.getState().open({ toast: `Season over. You reached ${t.rank} and won ${t.prize} cheddar.` }); }, []);
  return <section className="clash-card" style={{ "--rank": p.rank.color, "--rankd": p.rank.dark } as CSSProperties}>
    <div className="clash-me"><Badge rank={p.rank} step={p.step} size={92} /><div><small>Ranked</small><h2>{p.label}</h2><b className="num">{s.points} points</b></div></div>
    <p>{kid ? "Seven quick questions against a practice bot. Climb the ranks." : "Seven quick questions, one real opponent, winner takes the points."}</p>
    <div className="clash-go"><Btn big onClick={onOpen}>{kid ? "Play a match" : "Find a match"}</Btn>{foe && <span className="num">Last match <b className={foe.d >= 0 ? "up" : "down"}>{foe.d >= 0 ? "+" : "−"}{Math.abs(foe.d)}</b></span>}</div></section>;
}

export function Clash({ onClose }: { onClose: () => void }) {
  const phase = useMatch((m) => m.phase), [grow] = useState(growth), [asking, ask] = useState(false), mid = phase === "versus" || phase === "play", shut = () => { if (mid && !asking) { play("open"); return ask(true); } leave(); onClose(); };
  useEffect(() => { document.body.classList.add("locked"); const k = (e: KeyboardEvent) => { if (e.key === "Escape") shut(); }; addEventListener("keydown", k); return () => { document.body.classList.remove("locked"); removeEventListener("keydown", k); }; });
  useEffect(() => { ask(false); }, [phase]);
  return createPortal(<motion.div className={`clash at-${phase}`} role="dialog" aria-modal="true" aria-label="Ranked match" {...grow}>
    <header><IconBtn label={mid ? "Leave the match" : "Close"} onClick={shut}><Close size={22} /></IconBtn>{phase === "play" && <Pips />}<span /></header>
    {phase === "home" && <Home />}{phase === "search" && <Searching />}{phase === "versus" && <Versus />}{phase === "play" && <Fight />}{phase === "done" && <Result onClose={() => { leave(); onClose(); }} />}
    <AnimatePresence>{asking && <motion.div className="clash-ask" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><div className="card"><h2>Leave now?</h2><p>It counts as a loss and the other player wins.</p><Btn full onClick={() => ask(false)}>Keep playing</Btn><Btn full tone="ghost" onClick={() => { leave(); onClose(); }}>Leave</Btn></div></motion.div>}</AnimatePresence>
  </motion.div>, document.body);
}

function Home() {
  const s = useClash(), p = placeOf(s.points), kid = useGame((g) => g.kid), look = useHero((h) => h.look), days = daysLeft(), rate = s.games ? Math.round((100 * s.wins) / s.games) : 0;
  return <div className="clash-home"><div className="clash-hero"><Chibi look={look} pose="hover" size={170} /><Badge rank={p.rank} step={p.step} size={96} /></div>
    <h1>{p.label}</h1><p className="clash-pts num">{s.points} points</p><Climb points={s.points} />
    <Btn full big onClick={() => { useClash.setState({ told: true }); search(); }}>{kid ? "Play a match" : "Find a match"}</Btn>{!kid && <Btn full tone="white" onClick={practice}>Practice against a bot</Btn>}
    {!kid && <p className="clash-name">You play as <b translate="no">{s.name}</b><button aria-label="Change my match name" onClick={() => { play("pop"); useClash.setState({ name: madeUp() }); }}><Redo size={18} /></button></p>}
    {!kid && !s.told && <p className="muted">Strangers see this made-up name, your hero and your rank. Never your real name, and there's no chat.</p>}
    <section className="clash-facts"><div><b className="num">{s.games}</b><small>Matches</small></div><div><b className="num">{rate}%</b><small>Won</small></div><div><b className="num">{s.bestRun}</b><small>Best run</small></div><div><b className="num">{days}</b><small>{days === 1 ? "Day left" : "Days left"}</small></div></section>
    <ol className="clash-ladder" aria-label="Ranks">{RANKS.map((r) => <li key={r.id} className={r === p.rank ? "on" : ""}><Badge rank={r} size={44} /><small>{r.name}</small></li>)}</ol>
    {s.past.length > 0 && <section className="clash-past"><h2>Recent matches</h2><ul>{s.past.slice(0, 8).map((m) => <li key={m.at}><span className={`clash-dot ${m.out}`}>{m.out === "win" ? "W" : m.out === "lose" ? "L" : "D"}</span><span><b translate="no">{m.who}</b><small className="num">{m.mine} to {m.theirs}{m.bot ? ", bot" : ""}</small></span><b className={`num ${m.d >= 0 ? "up" : "down"}`}>{m.d >= 0 ? "+" : "−"}{Math.abs(m.d)}</b></li>)}</ul></section>}</div>;
}

function Searching() {
  const { since, online, links } = useMatch(), look = useHero((h) => h.look), [sec, setSec] = useState(0); useEffect(() => { const t = setInterval(() => setSec(Math.floor((Date.now() - since) / 1000)), 250); return () => clearInterval(t); }, [since]);
  return <div className="clash-search"><div className="clash-radar"><i /><i /><i /><Chibi look={look} pose="hover" size={150} /></div><h1>Looking for a rival</h1><p className="num" role="status">{!links && sec > 3 ? "Connecting" : online ? `${online} ${online === 1 ? "other player" : "other players"} searching` : `${sec} seconds`}</p>
    {sec >= 8 && <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={glide}><p>{links ? "Nobody near your rank right now. Bots give half the points, up to Gold." : "You seem to be offline. The practice bot still works."}</p><Btn full onClick={practice}>Play the bot instead</Btn></motion.div>}
    <Btn tone="ghost" onClick={() => { play("tap"); useMatch.setState({ phase: "home" }); }}>Stop looking</Btn></div>;
}

const Fighter = ({ look, pose, flip, size }: { look: HeroLook; pose: Pose; flip?: boolean; size: number }) => <span className={`clash-fighter ${flip ? "flip" : ""}`}><Chibi look={look} pose={pose} size={size} /></span>;
function Side({ foe, flip, me }: { foe: Pick<Foe, "name" | "points" | "look">; flip?: boolean; me?: boolean }) { const p = placeOf(foe.points); return <motion.div className={`clash-side ${flip ? "right" : "left"}`} initial={{ x: flip ? "110%" : "-110%" }} animate={{ x: 0 }} transition={{ type: "spring", stiffness: 260, damping: 26, delay: flip ? 0.25 : 0.05 }}><Fighter look={foe.look} pose="fly" flip={!flip} size={230} /><div><b translate="no">{me ? "You" : foe.name}</b><span><Badge rank={p.rank} step={p.step} size={34} /> {p.label}</span></div></motion.div>; }
function Versus() { const foe = useMatch((m) => m.foe)!, points = useClash((s) => s.points), look = useHero((h) => h.look); return <div className="clash-vs"><Side foe={{ name: "You", points, look }} me /><Side foe={foe} flip /><motion.strong initial={{ scale: 6, opacity: 0, rotate: -20 }} animate={{ scale: 1, opacity: 1, rotate: -8 }} transition={{ delay: 0.6, type: "spring", stiffness: 420, damping: 18 }}>VS</motion.strong></div>; }
function Pips() { const { mine, theirs, n } = useMatch(); return <ol className="clash-pips" aria-label={`Round ${n + 1} of ${ROUNDS}`}>{Array.from({ length: ROUNDS }, (_, i) => <li key={i} className={i === n ? "now" : ""}><i className={mine[i] ? (mine[i].ok ? "ok" : "no") : ""} /><i className={theirs[i] && (i < n || mine[i]) ? (theirs[i].ok ? "ok" : "no") : ""} /></li>)}</ol>; }

function Fight() {
  const m = useMatch(), look = useHero((h) => h.look), c = m.cards[m.n], a = m.mine[m.n], b = m.theirs[m.n], me = total(m.mine), them = total(m.theirs.slice(0, m.show || !a ? undefined : m.n)), used = m.mine.some((x) => x.bold), foe = m.foe!, last = m.n === ROUNDS - 1, [now, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(t); }, []); void now;
  useEffect(() => { if (m.show && a?.ok && !isCalm()) burst(innerWidth * 0.27, 170, a.bold ? "DOUBLE!" : a.pts > 185 ? "FAST!" : "", a.bold ? 1.6 : 1); }, [m.show, m.n]);
  useEffect(() => { const k = (e: KeyboardEvent) => { const i = Number(e.key) - 1; if (i >= 0 && i < (c?.opts.length ?? 0)) shoot(i); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [c]);
  const mood = (x: typeof a, y: typeof a): Pose => (!m.show ? "hover" : x?.ok && (!y?.ok || x.pts >= y.pts) ? "cheer" : x?.ok ? "hover" : "land"), said = (q?: [number, number]) => q && Date.now() - q[1] < 2600 && <motion.em key={q[1]} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={pop}>{QUIPS[q[0]]}</motion.em>, tall = Math.max(700, me, them);
  return <div className="clash-fight">
    <div className="clash-duel"><div>{said(m.quip.me)}<Fighter look={look} pose={mood(a, b)} size={104} /><b>You</b><strong className="num"><Count to={Math.max(0, me)} from={Math.max(0, me)} time={0.4} /></strong><i><u style={{ width: `${(Math.max(0, me) / tall) * 100}%` }} /></i></div>
      <div className="foe">{said(m.quip.them)}<Fighter look={foe.look} pose={mood(b, a)} flip size={104} /><b translate="no">{foe.name}</b><strong className="num"><Count to={Math.max(0, them)} from={Math.max(0, them)} time={0.4} /></strong><i><u style={{ width: `${(Math.max(0, them) / tall) * 100}%` }} /></i>{b && !a && <small>Answered</small>}</div></div>
    <motion.section key={m.n} className="clash-q" initial={{ opacity: 0, y: 30, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={glide}><div className="clash-time" aria-hidden="true">{!m.show && !a && <i style={{ animationDuration: `${ROUND_MS}ms` }} />}</div><small>{last ? "Last round. Double points." : c.ask}</small><h2 className={c.big.length > 70 ? "long" : ""}>{c.big}</h2></motion.section>
    <div className={`clash-opts ${c.opts.length === 2 ? "two" : ""}`}>{c.opts.map((o, i) => { const right = m.show && i === c.a, wrong = m.show && a?.pick === i && !a.ok; return <button key={`${m.n}${i}`} disabled={!!a} className={`${a?.pick === i ? "mine" : ""} ${right ? "right" : ""} ${wrong ? "wrong" : ""}`} onClick={() => shoot(i)}><span>{o}</span>{right && <Check size={22} />}{m.show && b?.pick === i && <i className="clash-they">{foe.bot ? "Bot" : "Them"}</i>}</button>; })}</div>
    <div className="clash-foot" aria-live="polite">{m.show ? <p>{c.why}</p> : a ? <p className="muted">Waiting for {foe.bot ? "the bot" : "your rival"}</p> : <><button className={`clash-bold ${m.bold ? "on" : ""}`} aria-pressed={m.bold} disabled={used} onClick={goBold}><Bolt size={20} /> {used ? "Double used" : m.bold ? "Double is on" : "Double this one"}</button></>}
      {(m.show || a) && <div className="clash-quips">{QUIPS.slice(0, 3 + (last ? 3 : 0)).map((x, i) => <button key={x} onClick={() => quip(i)}>{x}</button>)}</div>}</div></div>;
}

function Result({ onClose }: { onClose: () => void }) {
  const m = useMatch(), s = useClash(), look = useHero((h) => h.look), r = m.result!, me = total(m.mine), them = total(m.theirs), out = s.past[0].out, p = placeOf(r.after), kid = useGame((g) => g.kid), nav = useNav(); useEffect(() => { if (out === "win") confetti(r.up ? 1.8 : 1); if (r.up) { play("level"); burst(innerWidth / 2, innerHeight * 0.3, "RANK UP!", 2); } }, []);
  const missed = m.cards.map((c, i) => ({ c, i })).filter(({ i }) => m.mine[i] && !m.mine[i].ok);
  return <div className="clash-done"><motion.div className="clash-hero" initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={pop}><Chibi look={look} pose={out === "win" ? "cheer" : out === "draw" ? "hover" : "land"} size={170} /></motion.div>
    <h1>{m.left ? "They left. You win." : out === "win" ? "You win" : out === "draw" ? "A draw" : "They got this one"}</h1><p className="clash-score num"><b>{me}</b> to {them}</p>
    <section className="card clash-gain"><Badge rank={p.rank} step={p.step} size={74} /><div><b>{p.label}</b><span className="num"><Count to={r.after} from={r.before} time={1.1} /> points <em className={r.d >= 0 ? "up" : "down"}>{r.d >= 0 ? "+" : "−"}{Math.abs(r.d)}</em></span><Climb points={r.after} /></div></section>
    <p className="clash-pay num"><Bolt size={20} /> +{r.xp} <Cheddar size={20} /> +{r.cheddar}</p>{m.foe?.bot && r.d === 0 && out === "win" && <p className="muted">Bots can't take you past Gold. Beat a person to keep climbing.</p>}
    <Btn full big onClick={search}>{kid ? "Play again" : "Next match"} <Next size={20} /></Btn><Btn full tone="ghost" onClick={onClose}>Done</Btn>
    {missed.length > 0 && <section className="clash-learn"><h2>Worth knowing</h2><ul>{missed.map(({ c, i }) => <li key={i}><p>{c.why}</p>{c.skill && <button onClick={() => { onClose(); nav.open({ ask: c.why.split(":")[0] }); }}>Ask Pip</button>}</li>)}</ul></section>}</div>;
}
