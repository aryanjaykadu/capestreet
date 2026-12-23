import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { glide, hueVars, pop, IconBtn } from "../components/ui";
import { Back, Cheddar, Finger, Lock, Mail, Next, Plus, Redo } from "../components/Icons";
import { burst } from "../components/Fx";
import { Hero } from "../hero/Hero";
import { useHero } from "../hero/store";
import { DEFAULT_LOOK, randomLook, type HeroLook } from "../hero/types";
import { TRACKS } from "../tracks";
import { useGame } from "../store";
import { useNav } from "../nav";
import { buzz, confetti, isCalm, play, startMusic, stopMusic } from "../lib/juice";
import { plot, useStage } from "../anime/useStage";
import { hourOf, isNight, type World } from "../anime/world";
import { TextField } from "../m3/kit";
import { LanguageBtn } from "../i18n/Picker";
import { begin, canLock, cleanName, goodEmail, lock, switchTo, unlock, useMe, usePeople, young, type Age, type Person } from "../people/people";
import { cloudOn, checkCode, goTo, sendCode } from "../people/cloud";
import { arrive, keepDraft } from "../people/arrive";
import { Legal, type Paper } from "../people/Legal";
import { WANT, flight } from "./flight";
import { GROW, RISE, YEARS, inr, invested, snacks } from "./grow";
import "./welcome.css";

type Step = "title" | "film" | "who" | "age" | "hero" | "save" | "email" | "code" | "fly" | "grow" | "window" | "pick";
/** Changing the language rebuilds the page, so the place someone had reached is kept out here. */
let kept: Step | null = null, draft: { age?: Age; name: string; look: HeroLook } = { name: "", look: DEFAULT_LOOK };
const LOCAL = typeof location !== "undefined" && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const AGES: [Age, string][] = [["u10", "Under 10"], ["10", "10 to 12"], ["13", "13 to 17"], ["18", "18 to 24"], ["25", "25 or older"]];

/** Comic-book button: fat ink, hard shadow, and it really presses. */
export function Ink({ children, onClick, tone = "sun", type = "button", disabled, label }: { children: ReactNode; onClick?: () => void; tone?: "sun" | "paper" | "sky" | "bare"; type?: "button" | "submit"; disabled?: boolean; label?: string }) {
  return <button type={type} className={`ink ink-${tone}`} disabled={disabled} aria-label={label} onClick={onClick}>{children}</button>;
}

/** The way in: a title screen, a short film, who you are, and a game that teaches the first two ideas. */
export function Welcome() {
  const list = usePeople((s) => s.list), me = useMe(), [step, setStep] = useState<Step>(() => kept ?? (me ? "fly" : list.length ? "who" : "title")), [look, setLook] = useState(me?.look ?? draft.look), [paper, setPaper] = useState<Paper | null>(null), [lit, setLit] = useState(0), [at, setAt] = useState(0), [count, setCount] = useState(0);
  const go = (s: Step) => { kept = s; setStep(s); }, panel = useRef<HTMLElement>(null), ride = useRef<ReturnType<typeof flight> | null>(null), root = useRef<HTMLDivElement>(null);
  const world = useMemo((): World => { const hour = hourOf(new Date()); return { hour, weather: "clear", crowd: 0.55, traffic: 0.5, balloons: !isNight(hour), aurora: isNight(hour), rainbow: false, fireworks: false, glow: 0, why: "" }; }, []);
  const lots = useMemo(() => TRACKS.map((t, i) => (i ? plot(t, 0, 1) : { ...plot(t, 0, 1), lit })), [lit]), city = step === "window" || step === "pick";
  const cue = (c: string) => { if (c === "wind") play("whoosh"); if (c === "draw") play("slice"); if (c === "launch") play("charge"); if (c === "impact") play("slam"); if (c === "title") play("burst"); };
  const { canvas, stage } = useStage({ lots, look, world, roof: !city, hooks: { onCue: cue, onLand: () => play("drop") } });

  // The scene follows the step.
  useEffect(() => {
    const s = stage.current; if (!s) return; s.scene = city ? "street" : "roof"; s.film = null; s.side = step === "window" ? 1 : -1;
    if (step === "film") { if (isCalm()) return go("age"); s.setHour(17.9); s.play(() => { s.setHour(null); s.shake(1); go("age"); }); }
    if (step === "fly") { if (isCalm()) return go("grow"); const f = flight(s, canvas.current!, { count: setCount, hit: (k) => play(k === "coin" ? "coin" : "wrong"), done: () => { play("win"); go("grow"); } }); ride.current = f; s.film = f; return () => { f.stop(); s.film = null; }; }
    if (step === "window") s.focus(0, true);
  }, [step]);
  // Whatever the panel covers, the hero steps out from behind it.
  useEffect(() => { const fit = () => { const p = panel.current, s = stage.current; if (!s) return; const wide = innerWidth >= 900; if (!p) return step === "title" ? s.room(0, wide ? -innerWidth * 0.42 : 0) : s.room(step === "window" && !wide ? innerHeight * 0.3 : 0); s.room(wide ? 0 : Math.max(0, p.offsetHeight - 24), wide ? p.offsetWidth + 40 : 0); }, o = new ResizeObserver(fit); fit(); if (panel.current) o.observe(panel.current); addEventListener("resize", fit); return () => { o.disconnect(); removeEventListener("resize", fit); }; }, [step]);
  useEffect(() => () => stopMusic(), []);
  useEffect(() => { stage.current?.focus(at); }, [at]);

  const wear = (l: HeroLook) => { draft.look = l; setLook(l); stage.current?.shake(0.5); play("pop"); };
  const open = () => { play("bell"); startMusic("street"); go("film"); };
  const enter = (extra: Partial<Person> = {}) => { play("bell"); begin({ name: draft.name.trim(), look: draft.look, age: draft.age, ...extra }); stage.current?.cheer(2); stage.current?.boom(3); go("fly"); };
  const finish = (track: string, goal: number, place: boolean) => {
    const g = useGame.getState(), hero = useHero.getState(), nav = useNav.getState(), first = TRACKS.find((t) => t.id === track)!.skills[0].id; if (!hero.name.trim()) hero.rename("Captain Compound");
    kept = null; stopMusic(); g.set({ onboarded: true, why: track, fund: useHero.getState().name.slice(0, 16) }); g.tune({ goal }); play("bell"); nav.go("learn"); if (place) setTimeout(() => nav.open({ place: track }), 500); else { confetti(1.2); setTimeout(() => nav.start({ mode: "lesson", id: `${first}:1` }), 600); }
  };
  const back: Partial<Record<Step, Step>> = { age: list.length ? "who" : "title", hero: "age", save: "hero", email: list.length && !draft.age ? "who" : "save", code: "email" }, bare = step === "title" || step === "film" || step === "fly" || step === "window";
  return (
    <div className={`wel at-${step}`} ref={root}>
      <canvas ref={canvas} className="wel-stage" aria-hidden="true" />
      <header>{back[step] ? <IconBtn label="Back" onClick={() => { play("tap"); go(back[step]!); }}><Back size={22} /></IconBtn> : <span />}{step === "film" ? <Ink tone="paper" onClick={() => stage.current?.skip()}>Skip</Ink> : step === "fly" || step === "grow" || step === "window" ? <Ink tone="paper" onClick={() => { play("tap"); go("pick"); }}>Skip</Ink> : <LanguageBtn />}</header>

      {step === "title" && <motion.div className="wel-title" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <h1 className="logo-type" translate="no" aria-label="Cape Street"><motion.span initial={{ scale: 2.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={pop}>CAPE</motion.span><motion.span initial={{ scale: 2.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ ...pop, delay: 0.14 }}>STREET</motion.span></h1>
        <div className="wel-tap"><p className="cap">Learn money by playing it</p><Ink onClick={open}>Tap to begin</Ink></div>
      </motion.div>}
      {step === "film" && <button className="wel-skip" aria-label="Skip the opening" onClick={() => stage.current?.skip()} />}
      {step === "fly" && <div className="wel-fly" aria-live="polite"><p className="cap">Drag to fly. Grab {WANT} coins and dodge the fees.</p><b className="wel-count num"><Cheddar size={26} />{count}/{WANT}</b></div>}
      {step === "window" && <Window at={() => stage.current?.spot()} lit={lit} onTap={(x, y) => { setLit(1); play("slam"); stage.current?.shake(1.2); stage.current?.cheer(3); stage.current?.boom(6); burst(x, y, "POW!", 2); confetti(1.2); }} next={() => { play("whoosh"); go("pick"); }} />}

      {!bare && <motion.section ref={panel} className="wel-panel" initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={glide}>
        <AnimatePresence mode="popLayout" initial={false}><motion.div key={step} initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} transition={glide}>
          {step === "who" && <Who fresh={() => { play("whoosh"); go("age"); }} mail={() => go("email")} />}
          {step === "age" && <div className="wel-in"><h2>How old are you?</h2><p>So Pip can explain things your way.</p><div className="wel-ages">{AGES.map(([id, label], i) => <motion.button key={id} className="ink ink-paper" initial={{ opacity: 0, y: 30, rotate: i % 2 ? 3 : -3 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ ...pop, delay: i * 0.05 }} onClick={() => { draft.age = id; play("pop"); stage.current?.cheer(1); go("hero"); }}>{label}</motion.button>)}</div></div>}
          {step === "hero" && <Pick look={look} wear={wear} next={() => { play("whoosh"); go("save"); }} />}
          {step === "save" && (young({ age: draft.age } as Person) ? <Grown ok={() => enter()} paper={setPaper} /> : <Save enter={enter} mail={() => go("email")} paper={setPaper} />)}
          {(step === "email" || step === "code") && <Email step={step} go={go} />}
          {step === "grow" && <Grow spin={(h) => stage.current?.setHour(h)} base={world.hour} next={() => { play("whoosh"); go("window"); }} />}
          {step === "pick" && <First at={at} set={(i) => { setAt((i + TRACKS.length) % TRACKS.length); play("whoosh"); }} done={finish} />}
        </motion.div></AnimatePresence>
      </motion.section>}
      <Legal paper={paper} onClose={() => setPaper(null)} />
    </div>
  );
}

/** Who's playing? Like picking a save file. */
function Who({ fresh, mail }: { fresh: () => void; mail: () => void }) {
  const list = usePeople((s) => s.list), [bad, setBad] = useState("");
  const pick = async (p: Person) => { play("pop"); if (!(await unlock(p))) { play("wrong"); setBad("That didn't unlock it. Try again."); return; } if (!switchTo(p.id)) setBad("This device is out of room, so nothing was changed."); };
  return <div className="wel-in"><h2>Who's playing?</h2>
    <div className="faces">{[...list].sort((a, b) => b.last - a.last).map((p, i) => <motion.button key={p.id} initial={{ opacity: 0, y: 24, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ ...pop, delay: i * 0.05 }} onClick={() => void pick(p)}><span style={{ background: p.look.bg }}><Hero look={p.look} size={92} bust still /></span><b translate="no">{p.name}</b>{p.key && <i><Lock size={14} /></i>}</motion.button>)}
      <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={fresh}><span className="face-new"><Plus size={34} /></span><b>New hero</b></motion.button></div>
    {bad && <p className="wel-bad" role="alert">{bad}</p>}{cloudOn() && <Ink tone="paper" onClick={mail}><Mail size={22} /> Sign in with email</Ink>}</div>;
}

function Pick({ look, wear, next }: { look: HeroLook; wear: (l: HeroLook) => void; next: () => void }) {
  const [roll, setRoll] = useState(0), looks = useMemo(() => [roll ? randomLook() : DEFAULT_LOOK, ...Array.from({ length: 4 }, () => randomLook())], [roll]), [name, setName] = useState(draft.name);
  return <form className="wel-in" onSubmit={(e) => { e.preventDefault(); if (!draft.name.trim()) draft.name = "Captain Compound"; next(); }}><h2>Who's under the cape?</h2>
    <div className="wel-looks">{looks.map((l, i) => { const on = l === look; return <motion.button type="button" key={`${roll}${i}`} aria-label={`Hero ${i + 1}`} aria-pressed={on} className={on ? "on" : ""} style={{ background: l.bg }} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} whileTap={{ scale: 0.88 }} transition={{ ...pop, delay: i * 0.03 }} onClick={() => wear(l)}><Hero look={l} size={62} bust still /></motion.button>; })}<button type="button" className="wel-roll" aria-label="Show other heroes" onClick={() => { play("whoosh"); setRoll(roll + 1); }}><Redo size={24} /></button></div>
    <TextField label="Hero name" value={name} onChange={(v) => { const n = cleanName(v); setName(n); draft.name = n; }} max={22} auto="nickname" />
    <Ink type="submit">{name.trim() ? "Suit up" : "Call me Captain Compound"}</Ink><p className="muted">You can change everything later, or turn a photo of you into a hero.</p></form>;
}

const Apple = () => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M16.700 12.700c0-2.300 1.900-3.400 2-3.500-1.100-1.600-2.800-1.800-3.400-1.800-1.400-.1-2.800.9-3.500.9s-1.800-.8-3-.8c-1.500 0-3 .9-3.800 2.300-1.600 2.800-.4 7 1.200 9.300.8 1.100 1.700 2.400 2.900 2.300 1.200 0 1.600-.7 3-.7s1.800.7 3 .7 2-1.100 2.800-2.200c.9-1.300 1.200-2.500 1.300-2.600-.1 0-2.500-.9-2.500-3.900ZM14.500 5.900c.6-.8 1.100-1.900 1-2.900-.9 0-2.100.6-2.700 1.400-.6.7-1.100 1.800-1 2.800 1 .1 2-.5 2.700-1.300Z" /></svg>;
const Google = () => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="#4285F4" d="M22 12.200c0-.7-.1-1.400-.2-2H12v3.900h5.600a4.800 4.800 0 0 1-2.100 3.100v2.600h3.400c2-1.800 3.100-4.500 3.100-7.600Z" /><path fill="#34A853" d="M12 22.300c2.800 0 5.200-.9 6.900-2.500l-3.400-2.600c-.9.600-2.100 1-3.500 1-2.700 0-5-1.800-5.800-4.300H2.700v2.700a10.300 10.300 0 0 0 9.300 5.700Z" /><path fill="#FBBC05" d="M6.200 13.900a6.200 6.200 0 0 1 0-3.900V7.300H2.700a10.300 10.300 0 0 0 0 9.300Z" /><path fill="#EA4335" d="M12 5.700c1.500 0 2.900.5 4 1.600l3-3A10.300 10.300 0 0 0 2.700 7.300L6.200 10C7 7.500 9.300 5.700 12 5.700Z" /></svg>;

function Save({ enter, mail, paper }: { enter: (p?: Partial<Person>) => void; mail: () => void; paper: (p: Paper) => void }) {
  const [can, setCan] = useState(false), [note, setNote] = useState(""), [busy, setBusy] = useState(false); useEffect(() => { void canLock().then(setCan); }, []);
  // On a developer's own computer the buttons show before the keys are in, so the layout can be seen. Visitors never get a button that does nothing.
  const cloud = cloudOn() || LOCAL, out = (who: "google" | "apple") => { play("tap"); if (!cloudOn()) { setNote("Google, Apple and email switch on once the Supabase address and public key are in .env. See the README."); return; } keepDraft({ name: draft.name, look: draft.look, age: draft.age }); goTo(who); };
  const key = async () => { setBusy(true); enter(); if (!(await lock())) useNav.getState().open({ toast: "The lock wasn't set up. You can add it later in Settings." }); setBusy(false); };
  return <div className="wel-in"><h2>Keep your hero safe</h2><p>So your streak and your street are here when you come back.</p>
    {cloud && <><Ink tone="paper" onClick={() => out("google")}><Google /> Continue with Google</Ink><div className="wel-two"><Ink tone="paper" onClick={() => out("apple")}><Apple /> Apple</Ink><Ink tone="paper" onClick={() => { if (cloudOn()) mail(); else out("google"); }}><Mail size={22} /> Email</Ink></div></>}
    {can && <Ink tone="paper" disabled={busy} onClick={() => void key()}><Finger size={22} /> Face, fingerprint or PIN</Ink>}
    <Ink onClick={() => enter()}>Keep it on this device</Ink>{note && <p className="wel-bad" role="alert">{note}</p>}
    <p className="muted">By going on you accept the <button className="wel-link" onClick={() => paper("terms")}>terms</button> and <button className="wel-link" onClick={() => paper("privacy")}>privacy notes</button>.</p></div>;
}
/** Under-13s can play straight away, with a grown-up in the loop and nothing leaving the device. */
function Grown({ ok, paper }: { ok: () => void; paper: (p: Paper) => void }) {
  return <div className="wel-in"><h2>Show this to a grown-up</h2><ul className="wel-list"><li>No ads, no buying and no chat</li><li>No account and no email</li><li>Everything stays on this device</li></ul><Ink onClick={ok}>A grown-up says yes</Ink><p className="muted">Grown-ups can read the <button className="wel-link" onClick={() => paper("terms")}>terms</button> and <button className="wel-link" onClick={() => paper("privacy")}>privacy notes</button>.</p></div>;
}
function Email({ go, step }: { go: (s: Step) => void; step: Step }) {
  const [email, setEmail] = useState(""), [code, setCode] = useState(""), [busy, setBusy] = useState(false), [bad, setBad] = useState("");
  const run = async (f: () => Promise<void>) => { setBusy(true); setBad(""); try { await f(); } catch (e) { play("wrong"); setBad((e as Error).message); } setBusy(false); };
  return step === "email"
    ? <form className="wel-in" onSubmit={(e) => { e.preventDefault(); if (!goodEmail(email)) return setBad("That doesn't look like an email address."); void run(async () => { await sendCode(email); go("code"); }); }}><h2>What's your email?</h2><p>We'll send a six-digit code. There's no password.</p><TextField label="Email" type="email" value={email} onChange={setEmail} auto="email" error={bad || undefined} focus /><Ink type="submit" disabled={busy}>{busy ? "Sending" : "Send me a code"}</Ink></form>
    : <form className="wel-in" onSubmit={(e) => { e.preventDefault(); void run(async () => { await arrive(await checkCode(email, code), "email", { ...draft, name: draft.name || undefined }); go("fly"); }); }}><h2>Check your inbox</h2><p>Type the code we sent to {email || "you"}.</p><TextField label="Code" type="tel" value={code} onChange={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))} auto="one-time-code" error={bad || undefined} focus /><Ink type="submit" disabled={busy || code.length < 6}>{busy ? "Checking" : "Sign in"}</Ink></form>;
}

/** Hold the button and thirty years go by, with the sun racing overhead. */
function Grow({ spin, base, next }: { spin: (h: number | null) => void; base: number; next: () => void }) {
  const [year, setYear] = useState(0), [on, setOn] = useState(false), y = useRef(0), raf = useRef(0), over = year >= YEARS;
  const hold = (go: boolean) => { cancelAnimationFrame(raf.current); setOn(go); if (!go) { if (y.current < YEARS) spin(null); return; } if (y.current >= YEARS) return; play("charge"); let last = performance.now(), whole = Math.floor(y.current); const f = (n: number) => { y.current = Math.min(YEARS, y.current + ((n - last) / 1000) * 6.2); last = n; spin((base + y.current * 5) % 24); if (Math.floor(y.current) !== whole) { whole = Math.floor(y.current); play("tick"); } setYear(y.current); if (y.current >= YEARS) { play("win"); buzz("level"); confetti(0.8); spin(null); setOn(false); return; } raf.current = requestAnimationFrame(f); }; raf.current = requestAnimationFrame(f); };
  useEffect(() => () => { cancelAnimationFrame(raf.current); spin(null); }, []);
  const buys = snacks(year), worth = invested(year), leaves = Math.min(17, Math.floor(worth / 100));
  return <div className="wel-in"><h2>{over ? "Same ₹100. Very different endings." : "You caught ₹100. Now let time work."}</h2>
    <div className="wel-jars">
      <figure><svg viewBox="0 0 150 120" aria-hidden="true"><g stroke="#1A1230" strokeWidth="3.6" strokeLinejoin="round">{Array.from({ length: 10 }, (_, i) => <path key={i} d="M0 -13 L15 11 Q0 17 -15 11Z" transform={`translate(${21 + (i % 5) * 27} ${i < 5 ? 40 : 84})`} fill="#F0A63A" style={{ opacity: i < Math.round(buys) ? 1 : 0.13, transition: "opacity .25s" }} />)}</g></svg><figcaption><b>In a drawer</b><strong className="num">{inr(100)}</strong><span>buys <b className="num">{Math.round(buys)}</b> samosas</span></figcaption></figure>
      <figure><svg viewBox="0 0 150 120" aria-hidden="true"><g stroke="#1A1230" strokeWidth="3.6" strokeLinejoin="round"><path d="M68 118 C72 96 70 84 72 70 L80 70 C81 86 80 98 86 118Z" fill="#8A5636" /><g style={{ transform: `scale(${0.34 + Math.min(1, year / YEARS) * 0.66})`, transformOrigin: "76px 80px", transition: "transform .12s" }}><path d="M76 14 C104 6 128 26 122 48 C134 66 112 86 92 78 C80 90 58 88 52 76 C28 80 14 56 32 44 C28 20 56 6 76 14Z" fill="#4DB35B" /><path d="M66 22 C52 24 44 36 48 46" fill="none" stroke="#B7F07A" strokeWidth="6" strokeLinecap="round" /></g>{Array.from({ length: leaves }, (_, i) => { const a = i * 2.4, r = 9 + Math.sqrt(i) * 11; return <g key={i} className="wel-leaf"><circle cx={76 + Math.cos(a) * r} cy={48 + Math.sin(a) * r * 0.74} r="6.4" fill="#FFD21F" strokeWidth="2.6" /></g>; })}</g></svg><figcaption><b>Invested</b><strong className="num">{inr(worth)}</strong><span>buys <b className="num">{Math.round((worth / 100) * buys)}</b> samosas</span></figcaption></figure>
    </div>
    <p className="wel-year num" aria-live="off">Year {Math.floor(year)}</p>
    {over ? <><p>Prices going up is <b>inflation</b>. Growth on top of growth is <b>compounding</b>. That was your first lesson.</p><Ink onClick={next}>Light my first window <Next size={20} /></Ink></>
      : <button className={`ink ink-sun wel-hold ${on ? "on" : ""}`} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); hold(true); }} onPointerUp={() => hold(false)} onPointerCancel={() => hold(false)} onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); hold(true); } }} onKeyUp={() => hold(false)} onContextMenu={(e) => e.preventDefault()}><i style={{ width: `${(year / YEARS) * 100}%` }} /><span>{year ? "Keep holding" : "Hold to let 30 years pass"}</span></button>}
    <p className="muted">An example with prices rising {RISE * 100}% and money growing {GROW * 100}% a year. Real growth goes up and down.</p></div>;
}

function Window({ at, lit, onTap, next }: { at: () => { x: number; y: number; size: number } | undefined; lit: number; onTap: (x: number, y: number) => void; next: () => void }) {
  const [p, setP] = useState(at()); useEffect(() => { let n = 0; const t = setInterval(() => { setP(at()); if (++n > 20) clearInterval(t); }, 60), f = () => setP(at()); addEventListener("resize", f); return () => { clearInterval(t); removeEventListener("resize", f); }; }, []);
  return <>{!lit && p && <button className="wel-spot" style={{ left: p.x, top: p.y, "--s": `${Math.max(56, p.size * 1.7)}px` } as never} aria-label="Light the window" onClick={() => onTap(p.x, p.y)} />}
    <div className="wel-tap"><p className="cap">{lit ? "Clear levels and whole buildings light up. That's the game." : "This is your street. Tap the window."}</p>{!!lit && <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ ...pop, delay: 0.7 }}><Ink onClick={next}>Choose my first building <Next size={20} /></Ink></motion.div>}</div></>;
}

const PACE = [[15, "5 min"], [30, "10 min"], [60, "20 min"]] as const;
/** The last card teaches the street itself: you choose a course by flying to it. */
function First({ at, set, done }: { at: number; set: (i: number) => void; done: (track: string, goal: number, place: boolean) => void }) {
  const [goal, setGoal] = useState(30), t = TRACKS[at], x0 = useRef(0);
  return <div className="wel-in" style={hueVars(t.hue)} onPointerDown={(e) => { x0.current = e.clientX; }} onPointerUp={(e) => { const d = e.clientX - x0.current; if (Math.abs(d) > 60) set(at + (d < 0 ? 1 : -1)); }}><h2>Where do you want to start?</h2>
    <div className="wel-first"><IconBtn label="Previous building" onClick={() => set(at - 1)}><Back size={24} /></IconBtn><div><b>{t.name}</b><span>{t.line}</span></div><IconBtn label="Next building" onClick={() => set(at + 1)}><Next size={24} /></IconBtn></div>
    <div className="wel-pace" role="radiogroup" aria-label="Time a day">{PACE.map(([xp, label]) => <button key={xp} role="radio" aria-checked={goal === xp} className={goal === xp ? "on" : ""} onClick={() => { play("tick"); setGoal(xp); }}>{label}<small>a day</small></button>)}</div>
    <Ink onClick={() => done(t.id, goal, false)}>Start level 1</Ink><Ink tone="bare" onClick={() => done(t.id, goal, true)}>I know some of this already</Ink></div>;
}

/** Shown on opening the app when a profile is locked. */
export function Locked({ who, onOpen }: { who: Person; onOpen: () => void }) {
  const [bad, setBad] = useState(false), open = async () => { if (await unlock(who)) { play("on"); onOpen(); } else { play("wrong"); setBad(true); } }, hour = hourOf(new Date()), panel = useRef<HTMLElement>(null), lots = useMemo(() => TRACKS.map((t) => plot(t, 0, 1)), []), world = useMemo((): World => ({ hour, weather: "clear", crowd: 0, traffic: 0, balloons: false, aurora: false, rainbow: false, fireworks: false, glow: 0, why: "" }), []), { canvas, stage } = useStage({ lots, look: who.look, world, roof: true });
  useEffect(() => { const p = panel.current!; stage.current?.room(innerWidth >= 900 ? 0 : p.offsetHeight - 24, innerWidth >= 900 ? p.offsetWidth + 40 : 0); }, []);
  return <div className="wel"><canvas ref={canvas} className="wel-stage" aria-hidden="true" /><header /><section ref={panel} className="wel-panel"><div className="wel-in"><h2 translate="no">{who.name}</h2><p>{bad ? "That didn't unlock it. Try again." : "Use this device's face, fingerprint or PIN."}</p><Ink onClick={() => void open()}><Lock size={20} /> Unlock</Ink><Ink tone="bare" onClick={() => switchTo("")}>Someone else</Ink></div></section></div>;
}
