import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Btn, Segments, glide, pop } from "../components/ui";
import { Bolt, Bulb, Check, Cheddar, Close, Lock, Next, Play } from "../components/Icons";
import { useWidth } from "../lab/kit";
import { buzz, confetti, play } from "../lib/juice";
import { useNav } from "../nav";
import { dayKey } from "../store";
import { AlphaBox } from "./AlphaBox";
import { AlphaDay } from "./AlphaDay";
import { Rivals } from "./Rivals";
import { TypeSchool } from "./TypeSchool";
import { insert } from "./edit";
import { Oops } from "./lang";
import { FIELDS, FNS, build } from "./ops";
import { practiceMarket, type Panel } from "./market";
import { checks, correlation, simulate, type Report } from "./sim";
import { ALL_MISSIONS, MISSIONS, SETS, missionById, setOf, type Mission } from "./missions";
import { dailyOf, reportOf } from "./runs";
import { keepSignal, missionPay, useAlpha, winMission, type TabId } from "./store";
import { LISTS, REAL_FIELDS, realMarket } from "./real";
import "./alpha.css";
import "./school.css";

const pc = (n: number, d = 0) => `${n < 0 ? "−" : ""}${Math.abs(n * 100).toFixed(d)}%`;
/** Growth of one rupee. The unseen part is shaded, because that's the part that counts. */
export function Curve({ r, p }: { r: Report; p: Panel }) {
  const [ref, W] = useWidth(), H = 150, lo = Math.min(...r.curve), hi = Math.max(...r.curve), X = (i: number) => (i / (r.curve.length - 1)) * W, Y = (v: number) => 10 + (1 - (v - lo) / (hi - lo || 1)) * (H - 20), step = Math.max(1, Math.floor(r.curve.length / W)), pts = r.curve.map((v, i) => [X(i), Y(v), i] as const).filter(([, , i]) => i % step === 0 || i === r.curve.length - 1), d = (a: number, b: number) => { const s = pts.filter(([, , i]) => i >= a && i <= b); return s.length ? `M${s.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}` : ""; }, cut = p.split;
  return <div className="al-curve" ref={ref}><svg width={W} height={H} role="img" aria-label={`One rupee became ${r.curve[r.curve.length - 1].toFixed(2)}`}><rect x={X(cut)} y={0} width={W - X(cut)} height={H} rx="14" className="al-exam" /><line x1={0} x2={W} y1={Y(1)} y2={Y(1)} className="al-one" /><path d={d(0, cut)} className="al-line" /><path d={d(cut - step, r.curve.length)} className="al-line exam" /></svg><div className="al-keys"><span>{p.real ? "First nine months" : "Three years you practise on"}</span><span>{p.real ? "Last three" : "The unseen year"}</span></div></div>;
}
const Tile = ({ k, v, say, tone = "" }: { k: string; v: string; say: string; tone?: string }) => <div className="al-tile"><small>{k}</small><b className={`num ${tone}`}>{v}</b><span>{say}</span></div>;
function Results({ r, p, back }: { r: Report; p: Panel; back: number }) {
  const saved = useAlpha((s) => s.saved), t = r.train, others = useMemo(() => (p.real ? [] : saved.map((s) => dailyOf(s.src)).filter((x) => x.length)), [saved, p]), list = checks(r, back, others.filter((o) => correlation(o, r.daily) < 0.9999)), [open, setOpen] = useState("");
  if (r.empty) return <p className="al-none">That gives every company the same score, so there's nothing to choose between.</p>;
  return <motion.div className="al-out" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={glide}><Curve r={r} p={p} />
    <div className="al-tiles"><Tile k="Sharpe" v={t.sharpe.toFixed(2).replace("-", "−")} tone={t.sharpe >= 1.25 ? "up" : t.sharpe < 0 ? "down" : ""} say="Gain for each unit of wobble" /><Tile k="A year" v={pc(t.ret, 1)} tone={t.ret >= 0 ? "up" : "down"} say="After trading costs" /><Tile k="Worst fall" v={pc(r.all.dd)} say="From a high point" /><Tile k="Swapped a day" v={pc(t.turn)} say="How much it trades" /></div>
    <ul className="al-checks" aria-label="Checks">{list.map((c) => <li key={c.id} className={c.ok ? "ok" : "no"}><button aria-expanded={open === c.id} disabled={c.ok} onClick={() => { play("tick"); setOpen(open === c.id ? "" : c.id); }}>{c.ok ? <Check size={18} /> : <Close size={18} />}<span>{c.label}</span>{!c.ok && <i>Why?</i>}</button>{open === c.id && <p>{c.fix}</p>}</li>)}</ul>
    <div className="al-holds"><div><small>Buying now</small>{r.long.map(([n, w]) => <span key={n} translate="no">{n} <b className="num">{pc(w, 1)}</b></span>)}</div><div><small>Betting against</small>{r.short.map(([n, w]) => <span key={n} translate="no">{n} <b className="num">{pc(w, 1)}</b></span>)}</div></div></motion.div>;
}

/** The bench: write a signal, run it, read what happened. Used by the lab and by lessons. */
export function Bench({ mission, onWin }: { mission?: Mission; onWin?: () => void }) {
  const st = useAlpha(), [src, setSrc] = useState(mission ? mission.start : st.draft), [where, setWhere] = useState<"practice" | keyof typeof LISTS>("practice"), [got, setGot] = useState<{ r: Report; p: Panel; back: number } | null>(null), [err, setErr] = useState<Oops | null>(null), [say, setSay] = useState<{ ok: boolean; text: string } | null>(null), [busy, setBusy] = useState(""), [help, setHelp] = useState(0), [book, setBook] = useState(false);
  const run = async () => {
    setErr(null); setSay(null); buzz("press"); try {
      const real = where !== "practice", b = build(src, real ? REAL_FIELDS : undefined); let p: Panel; if (where === "practice") { setBusy("Running"); await new Promise((ok) => setTimeout(ok, 30)); p = practiceMarket(); setBusy(""); } else { setBusy("Getting real prices"); p = await realMarket(where, (n) => setBusy(`Getting real prices, ${n} of ${LISTS[where].syms.length}`)); setBusy(""); }
      const r = real ? simulate(p, b.run(p)) : reportOf(src); setGot({ r, p, back: b.back }); useAlpha.setState((s) => ({ runs: s.runs + 1, ...(mission ? {} : { draft: src }) }));
      if (mission) { const mine = st.saved.map((x) => dailyOf(x.src)).filter((x) => x.length), v = r.empty ? "Every company got the same score." : mission.pass({ src, built: b, report: r }, mine); if (v === true) { const pay = winMission(mission.id); play("win"); confetti(pay ? 1 : 0.4); setSay({ ok: true, text: mission.learn }); onWin?.(); } else { play("wrong"); setSay({ ok: false, text: v }); } } else play(r.train.sharpe >= 1.25 ? "right" : "pop");
    } catch (e) { setBusy(""); setGot(null); play("wrong"); if (e instanceof Oops) setErr(e); else useNav.getState().open({ toast: (e as Error).message }); }
  };
  const save = () => { if (!got) return; keepSignal({ name: `Signal ${st.saved.length + 1}`, src, sharpe: got.r.train.sharpe, exam: got.r.exam.sharpe }); play("star"); useNav.getState().open({ toast: "Saved to your signals." }); };
  return <div className="al-bench"><AlphaBox label="Your signal" value={src} onChange={(v) => { setSrc(v); setErr(null); }} err={err} keys={mission?.keys ?? ["rank(", "ts_mean(", "delay(", "returns", "close", "volume", "value"]} fields={where === "practice" ? undefined : REAL_FIELDS} noFix={!!mission && setOf(mission.id)?.id === "fix"} onRun={() => { if (!busy) void run(); }} />
    {!mission && <Segments label="Prices" value={where} onChange={(v) => { setWhere(v); setGot(null); }} options={[{ id: "practice", label: "Practice" }, { id: "india", label: "India" }, { id: "us", label: "US" }]} />}
    <div className="al-go"><Btn big full disabled={!!busy || !src.trim()} onClick={() => void run()}><Play size={20} /> {busy || "Run it"}</Btn>{mission ? <button className="al-help ripple" onClick={() => { play("tap"); setHelp(Math.min(2, help + 1)); if (help === 1) setSrc(mission.answer); }}><Bulb size={20} /> {help ? "Show me" : "Hint"}</button> : <button className="al-help ripple" aria-expanded={book} onClick={() => { play("tap"); setBook(!book); }}><Bulb size={20} /> Words</button>}</div>
    {mission && help > 0 && <p className="al-hint" translate="no">{mission.hint}</p>}{book && <Words put={(w) => setSrc((s) => insert(s, s.length, s.length, w).text)} />}
    <AnimatePresence>{say && <motion.div className={`al-say ${say.ok ? "ok" : ""}`} role="status" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={pop}><b>{say.ok ? "Mission done" : "Not yet"}</b><p>{say.text}</p></motion.div>}</AnimatePresence>
    {got && <><Results {...got} />{!got.r.empty && got.r.train.sharpe > 0.5 && !got.p.real && <Btn full tone="white" onClick={save}>Save this signal</Btn>}</>}</div>;
}
function Words({ put }: { put: (w: string) => void }) {
  const kinds = [...new Set(Object.values(FNS).map((f) => f.kind))]; return <div className="al-book"><h3>Market data</h3><ul>{Object.entries(FIELDS).map(([k, v]) => <li key={k}><button translate="no" onClick={() => { play("tick"); put(k); }}>{k}</button><span>{v}</span></li>)}</ul>{kinds.map((kind) => <div key={kind}><h3>{kind}</h3><ul>{Object.entries(FNS).filter(([, f]) => f.kind === kind).map(([k, f]) => <li key={k}><button translate="no" onClick={() => { play("tick"); put(`${k}(`); }}>{k}({f.args})</button><span>{f.say}</span></li>)}</ul></div>)}</div>;
}

function Missions() {
  const st = useAlpha(), next = ALL_MISSIONS.find((m) => !st.done[m.id]) ?? MISSIONS[0], [at, setAt] = useState(next.id), m = missionById(at)!, set = setOf(at), i = set.list.indexOf(m), all = Object.keys(st.done).length, pay = missionPay(all), later = set.list[i + 1] ?? ALL_MISSIONS.find((x) => !st.done[x.id] && x.id !== at), box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.querySelectorAll(".on").forEach((x) => x.scrollIntoView({ block: "nearest", inline: "center" })); }, [at]);
  return <><div className="tp-chaps" ref={box} role="group" aria-label="Kinds of mission">{SETS.map((s) => { const got = s.list.filter((x) => st.done[x.id]).length; return <button key={s.id} className={s === set ? "on" : ""} aria-pressed={s === set} onClick={() => { play("tick"); setAt((s.list.find((x) => !st.done[x.id]) ?? s.list[0]).id); }}><b>{s.name}</b><small className="num">{got}/{s.list.length}</small></button>; })}</div>
    <ol className="al-path" aria-label={set.line}>{set.list.map((x, k) => { const open = k === 0 || !!st.done[x.id] || !!st.done[set.list[k - 1].id]; return <li key={x.id}><button className={`${x.id === at ? "on" : ""} ${st.done[x.id] ? "done" : ""}`} disabled={!open} aria-label={`${x.name}${st.done[x.id] ? ", done" : open ? "" : ", locked"}`} aria-current={x.id === at || undefined} onClick={() => { play("tick"); setAt(x.id); }}>{st.done[x.id] ? <Check size={18} /> : open ? k + 1 : <Lock size={15} />}</button></li>; })}</ol>
    <motion.section key={m.id} className="card al-mission" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={glide}><div className="al-title"><h2>{m.name}</h2>{!st.done[m.id] && <span className="num"><Bolt size={16} />{pay.xp} <Cheddar size={16} />{pay.cheddar}</span>}</div><p>{m.goal}</p><Bench key={m.id} mission={m} />{st.done[m.id] && later && <Btn full tone="blue" onClick={() => { play("go"); setAt(later.id); scrollTo({ top: 0, behavior: "smooth" }); }}>Next mission <Next size={20} /></Btn>}</motion.section></>;
}
export function AlphaLab() {
  const st = useAlpha(), [tab, show] = useState<TabId>(() => st.tab || (Object.keys(st.done).length || st.saved.length ? "learn" : "school")), box = useRef<HTMLDivElement>(null), fresh = st.day.last !== dayKey(); useEffect(() => { box.current?.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest", inline: "center" }); }, [tab]);
  const setTab = (t: TabId) => { show(t); useAlpha.setState({ tab: t }); };
  return <div className="al"><div className="tp-tabs" ref={box}><Segments label="Section" value={tab} onChange={setTab} options={[{ id: "school", label: "Type school" }, { id: "learn", label: "Missions" }, { id: "day", label: <>Today{fresh && <i className="tp-dot" role="img" aria-label="new" />}</> }, { id: "race", label: "Rivals" }, { id: "free", label: "Free lab" }, { id: "mine", label: `Mine (${st.saved.length})` }]} /></div>
    {tab === "school" && <TypeSchool onDone={() => setTab("learn")} />}
    {tab === "learn" && <Missions />}
    {tab === "day" && <AlphaDay />}
    {tab === "race" && <Rivals />}
    {tab === "free" && <section className="card al-mission"><h2>Your idea, tested</h2><p>Give every company a score. High scores get bought, low scores get bet against.</p><Bench key="free" /></section>}
    {tab === "mine" && <Mine />}
    <section className="lab-notes"><p><b>What this teaches</b>How research teams turn a hunch into something you can test, and why most hunches fail.</p><p><b>Where the model lies</b>The practice companies are made up and kinder than real life. Real signals are weaker, everyone is hunting for them, and past results don't promise anything. Nothing here is advice to buy or sell.</p></section></div>;
}
function Mine() {
  const { saved } = useAlpha(), p = practiceMarket(), sum = useMemo(() => { const runs = saved.map((s) => { try { return reportOf(s.src); } catch { return null; } }).filter((x): x is Report => !!x); if (runs.length < 2) return null; const src = saved.map((s) => `zscore(${s.src.trim().split("\n").pop()})`), one = saved.every((s) => !s.src.includes("\n") && !s.src.includes("=")); if (!one) return null; try { const b = build(src.join(" + ")); return simulate(p, b.run(p)); } catch { return null; } }, [saved, p]);
  if (!saved.length) return <section className="card al-mission"><h2>Nothing saved yet</h2><p>Run a signal with a Sharpe above 0.5 and you can keep it here. Two or more become your own fund.</p></section>;
  return <>{sum && <section className="card al-mission"><h2>Your fund</h2><p>All {saved.length} signals together, equal say each. Sharpe {sum.train.sharpe.toFixed(2)}, and {sum.exam.sharpe.toFixed(2)} in the unseen year.</p><Curve r={sum} p={p} /></section>}
    <ul className="al-saved">{saved.map((s) => <li key={s.id}><div><input value={s.name} maxLength={24} aria-label="Signal name" onChange={(e) => useAlpha.setState((o) => ({ saved: o.saved.map((x) => (x.id === s.id ? { ...x, name: e.target.value } : x)) }))} /><code translate="no">{s.src}</code></div><span className="num"><b>{s.sharpe.toFixed(2)}</b><small>unseen {s.exam.toFixed(2)}</small></span><button aria-label={`Delete ${s.name}`} onClick={() => { play("off"); useAlpha.setState((o) => ({ saved: o.saved.filter((x) => x.id !== s.id) })); }}><Close size={18} /></button></li>)}</ul></>;
}
