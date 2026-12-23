import { useEffect, useMemo, useState } from "react";
import { Slider } from "../m3/Slider";
import { AnimatePresence, motion } from "motion/react";
import { useGame } from "../store";
import { getHistory, getQuotes, type Quote } from "../trade/feed";
import { money } from "../trade/format";
import { buzz, confetti, play } from "../lib/juice";
import { Btn, Count, IconBtn, hueVars, pop } from "../components/ui";
import { Cast } from "../components/Cast";
import { Check, Close } from "../components/Icons";
import { Pip } from "../components/Pip";
import { COIN, feel, makeCall, reading, record, settles, todaysThree, upRate, utcDay, waiting, type Call } from "./engine";
import { settleAll } from "./settle";
import "./calls.css";

const pc = (v: number) => `${Math.round(v * 100)}%`, price = (c: Call, v: number) => money(v, c.cur, c.sym.startsWith("^"));

/** Grizz pulls for lower, Pip pulls for higher. The rope sits wherever your number is. */
function Tug({ p }: { p: number }) {
  const lean = (p - 0.5) * 2;
  return (
    <div className="tug" aria-hidden="true">
      <motion.div className="tug-in" animate={{ x: `${lean * 7}%` }} transition={{ type: "spring", stiffness: 180, damping: 17 }}>
        <motion.span animate={{ rotate: -7 + lean * 17, scale: 1 - lean * 0.13 }} transition={pop}><Cast who="grizz" size={104} mad={p < 0.35} /></motion.span>
        <i className="rope"><b /></i>
        <motion.span animate={{ rotate: 7 + lean * 13, scale: 1 + lean * 0.13 }} transition={pop}><Pip size={108} gaze={false} mood={p > 0.65 ? "smug" : p < 0.35 ? "shock" : "idle"} /></motion.span>
      </motion.div>
      <i className="tug-line" />
    </div>
  );
}

export function Calls({ onClose }: { onClose: () => void }) {
  const calls = useGame((g) => g.calls), today = utcDay(Date.now()), three = useMemo(() => todaysThree(today), [today]);
  const made = (sym: string) => calls.find((c) => c.id === `${today}:${sym}`), next = three.find((t) => !made(t.sym));
  const [quotes, setQuotes] = useState<Quote[] | null>(null), [p, setP] = useState(50), [told, setTold] = useState<Call | null>(null), [skip, setSkip] = useState<string[]>([]);
  const load = () => { setQuotes(null); void getQuotes(three.map((t) => t.sym)).then(setQuotes); };
  useEffect(() => { load(); void settleAll(); document.body.classList.add("locked"); return () => document.body.classList.remove("locked"); }, []);
  const at = told ? null : next && !skip.includes(next.sym) ? next : three.find((t) => !made(t.sym) && !skip.includes(t.sym)), q = at && quotes?.find((x) => x.symbol === at.sym);
  const lock = async () => {
    if (!at || !q) return;
    const c = makeCall(at.sym, at.name, q, p / 100, Date.now());
    if (!useGame.getState().addCall(c)) return;
    play("bell"); buzz([12, 30, 18]); setTold(c);
    const rate = upRate(await getHistory(at.sym, "1y"));
    if (rate === undefined) return;
    useGame.setState((s) => ({ calls: s.calls.map((x) => (x.id === c.id ? { ...x, rate } : x)) })); setTold((t) => t && { ...t, rate });
  };
  return (
    <motion.div className="lesson calls" style={hueVars("blue")} role="dialog" aria-label="The Call" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 260, damping: 30 }}>
      <header className="lesson-top"><IconBtn label="Close" onClick={onClose}><Close size={20} /></IconBtn><div className="teach-dots" role="img" aria-label={`${three.filter((t) => made(t.sym)).length} of 3 calls made`}>{three.map((t) => <i key={t.sym} className={made(t.sym) ? "got" : t.sym === at?.sym ? "now" : ""} />)}</div></header>
      <main className="lesson-main"><AnimatePresence mode="wait">
        {told ? (
          <motion.section key="told" className="call" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, x: -50 }} transition={pop}>
            <h1>{pc(told.p)}, locked in</h1>
            <p>We'll check the real price {settles(told, Date.now())}. Come back for your score.</p>
            <Rate call={told} />
          </motion.section>
        ) : at ? (
          <motion.section key={at.sym} className="call" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ duration: 0.2 }}>
            <h1>{q ? `Will ${at.name.replace(/^The/, "the")} be higher ${q.open === false ? "at its next close" : at.sym.endsWith("-USD") ? "in 24 hours" : "at today's close"}?` : quotes ? `No price for ${at.name} right now` : "Getting real prices"}</h1>
            {q && <><p>It's at <b className="num">{money(q.price, q.currency, at.sym.startsWith("^"))}</b> now.</p>
              <Tug p={p / 100} />
              <div className="call-n" aria-live="polite"><b className="num">{p}%</b><span>{feel(p / 100)}</span></div>
              <div className="call-slide"><Slider aria-label="Chance it goes higher" value={p} min={1} max={99} onChange={(_, v) => { if (v !== p && (v as number) % 5 === 0) { play("tick"); buzz(4); } setP(v as number); }} /><div><span>Lower</span><span>Higher</span></div></div></>}
            {quotes && !q && <p>The market data source didn't answer. Try again, or skip this one.</p>}
          </motion.section>
        ) : <Record key="record" calls={calls} />}
      </AnimatePresence></main>
      <footer className="lesson-foot"><div className="lesson-foot-in">
        {told ? <Btn full tone="hue" onClick={() => { play("tap"); setTold(null); setP(50); }}>{next ? "Next call" : "See my record"}</Btn>
          : at ? (quotes && !q ? <div className="two"><Btn full tone="white" onClick={() => setSkip([...skip, at.sym])}>Skip</Btn><Btn full tone="hue" onClick={load}>Try again</Btn></div> : <Btn full tone="hue" disabled={!q} onClick={() => void lock()}>Lock it in</Btn>)
          : <Btn full tone="hue" onClick={onClose}>Done</Btn>}
      </div></footer>
    </motion.div>
  );
}

/** The base rate, shown only after the call so it teaches instead of tipping. */
function Rate({ call: c }: { call: Call }) {
  if (c.rate === undefined) return <div className="rate"><p className="muted">Checking how often it really goes up</p></div>;
  const far = Math.abs(c.p - c.rate);
  return (
    <div className="rate">
      <div className="rate-row"><span>You</span><i><motion.b className="you" initial={{ width: 0 }} animate={{ width: pc(c.p) }} transition={pop} /></i><b className="num">{pc(c.p)}</b></div>
      <div className="rate-row"><span>Past year</span><i><motion.b initial={{ width: 0 }} animate={{ width: pc(c.rate) }} transition={{ ...pop, delay: 0.15 }} /></i><b className="num">{pc(c.rate)}</b></div>
      <p>{c.name} rose on {pc(c.rate)} of days in the past year. {far > 0.2 ? "You're a long way from that. Do you know something the market doesn't?" : far > 0.08 ? "You've moved off the usual odds. A good reason is worth writing down." : "You stayed close to the usual odds, which is where most good forecasts start."}</p>
    </div>
  );
}

function Record({ calls }: { calls: Call[] }) {
  const r = record(calls), open = calls.filter(waiting), done = calls.filter((c) => c.score !== undefined).slice(0, 8);
  useEffect(() => { if (r.n && r.score > COIN) { confetti(0.4); } }, []);
  return (
    <motion.section className="call record" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} transition={pop}>
      <h1>{r.n ? <><Count to={r.score} /> <small>average score</small></> : "Three calls in"}</h1>
      {r.n > 0 && <div className="coin-bar" role="img" aria-label={`Your average is ${r.score}. Always saying 50% scores ${COIN}.`}><i style={{ left: `${COIN}%` }}><span>Coin {COIN}</span></i><motion.b initial={{ width: 0 }} animate={{ width: `${r.score}%` }} transition={pop} /></div>}
      <p>{reading(r)}</p>
      <ul className="call-list">
        {open.map((c) => <li key={c.id}><div><b>{c.name}</b><small>From {price(c, c.base)}, settles {settles(c, Date.now())}</small></div><span className="num">{pc(c.p)} <small>chance</small></span></li>)}
        {done.map((c) => { const up = c.end! > c.base; return <li key={c.id}><div><b>{c.name} went {up ? "higher" : c.end === c.base ? "nowhere" : "lower"}</b><small>{price(c, c.base)} to {price(c, c.end!)}. You gave a rise {pc(c.p)}.</small></div><span className={`num scored ${c.score! > COIN ? "good" : ""}`}>{c.score! > COIN && <Check size={15} />}{c.score}</span></li>; })}
      </ul>
      <p className="muted">Practice in judging odds, not advice on what to buy.</p>
    </motion.section>
  );
}
