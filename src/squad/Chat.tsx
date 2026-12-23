import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { useGame } from "../store";
import { BADGES, levelOf, titleFor } from "../data/items";
import { buzz, play } from "../lib/juice";
import { Bolt, Send, Star } from "../components/Icons";
import { Btn, IconBtn, Sheet, pop } from "../components/ui";
import { useTrade } from "../trade/store";
import { cash, money } from "../trade/format";
import { short } from "../trade/symbols";
import { EMOJI, LIMITS, MOODS, MOOD_LINE, type Chat as Msg, type ShareCard } from "./protocol";
import { challenge, react, remove, sendMessage, typing } from "./net";
import { useSquad } from "./store";
import { Back, Dots, Face, MyFace, Plus, Smile, Swords, Tick } from "./bits";

const QUICK = ["Duel me", "What are you trading?", "Nice one", "Back later"];
const day = (t: number) => { const d = new Date(t), n = new Date(); return d.toDateString() === n.toDateString() ? "Today" : d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }); };
const time = (t: number) => new Date(t).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

/** What this player can show off: real trades, earned badges, and their level. */
export function useShareables(): ShareCard[] {
  const xp = useGame((s) => s.xp), badges = useGame((s) => s.badges), acct = useTrade((s) => s.accounts.find((a) => a.id === s.active));
  return useMemo(() => {
    const trades = (acct?.fills ?? []).filter((f) => !f.dead && !f.paid).slice(0, 5).map((f): ShareCard => ({
      type: "trade", title: `${f.side === "buy" ? "Bought" : "Sold"} ${Number(f.qty.toFixed(4))} ${short(f.sym)}`,
      line: f.gain === undefined ? `Paper trade at ${money(f.px, acct?.cur)}` : `${f.gain >= 0 ? "Made" : "Lost"} ${cash(Math.abs(f.gain), acct?.cur)} on paper at ${money(f.px, acct?.cur)}`, tone: f.gain === undefined ? "none" : f.gain >= 0 ? "up" : "down",
    }));
    const lvl = levelOf(xp).level;
    return [...trades, ...BADGES.filter((b) => badges[b.id]).map((b): ShareCard => ({ type: "badge", title: b.name, line: b.line, tone: "none" })), { type: "level", title: `Level ${lvl}`, line: `${titleFor(lvl)} with ${xp.toLocaleString("en-US")} XP`, tone: "none" }];
  }, [acct, badges, xp]);
}
export const RichCard = ({ c }: { c: ShareCard }) => (
  <div className={`sq-rich ${c.type} ${c.tone}`}><span>{c.type === "trade" ? <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{c.tone === "down" ? <path d="m4 7 6 6 4-4 6 8M20 11v6h-6" /> : <path d="m4 17 6-6 4 4 6-8M20 13V7h-6" />}</svg> : c.type === "badge" ? <Star size={22} /> : <Bolt size={22} />}</span><div><b>{c.title}</b><small>{c.line}</small></div></div>
);

export function ChatLayer() {
  const open = useSquad((s) => s.open);
  return createPortal(<AnimatePresence>{open && <Thread key={open} code={open} />}</AnimatePresence>, document.body);
}

function Thread({ code }: { code: string }) {
  const f = useSquad((s) => s.friends[code]), list = useSquad((s) => s.chats[code]) ?? [], online = useSquad((s) => !!s.online[code]), busy = useSquad((s) => !!s.typing[code]);
  const [text, setText] = useState(""), [tray, setTray] = useState<"none" | "stickers">("none"), [share, setShare] = useState(false), [menu, setMenu] = useState(false), [on, setOn] = useState<string | null>(null);
  const log = useRef<HTMLDivElement>(null);
  const close = () => { typing(code, false); useSquad.setState({ open: null }); };
  useEffect(() => {
    document.body.classList.add("locked");
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    addEventListener("keydown", k); return () => { removeEventListener("keydown", k); document.body.classList.remove("locked"); };
  }, []);
  useEffect(() => { log.current?.scrollTo({ top: 1e6 }); useSquad.setState((s) => (s.unread[code] ? { unread: { ...s.unread, [code]: 0 } } : s)); }, [list.length, busy, tray]);
  if (!f) return null;
  const waiting = list.filter((m) => m.mine && !m.delivered).length;
  const say = (t: string) => { const v = t.trim(); if (!v) return; sendMessage(code, { kind: "text", text: v.slice(0, LIMITS.text) }); play("tap"); buzz(8); setText(""); typing(code, false); };
  const first = f.card.name.split(" ")[0];
  return (
    <motion.div className="sq-thread-wrap" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <motion.section className="sq-thread" role="dialog" aria-label={`Chat with ${f.card.name}`} initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", stiffness: 340, damping: 34 }}>
        <header><IconBtn label="Back" onClick={close}><Back /></IconBtn>
          <span className={`sq-ava ${online ? "on" : ""}`}><Face look={f.card.look} size={48} mood={busy ? "think" : "idle"} /></span>
          <div className="sq-grow"><b>{f.card.name}</b><small>{busy ? "Typing" : online ? "Online now" : "Offline"}</small></div>
          <Btn small disabled={!online} label={online ? "Challenge to a duel" : "They need to be online to duel"} onClick={() => challenge(code)}><Swords size={18} /> Duel</Btn>
          <IconBtn label="Friend options" onClick={() => setMenu(true)}><Dots /></IconBtn></header>
        <div className="sq-log" ref={log} onClick={() => setOn(null)}>
          {!list.length && <div className="sq-hello"><Face look={f.card.look} size={130} mood="happy" /><h3>You and {first} are connected</h3><p>Say hello, send a sticker, or start a duel.</p></div>}
          {list.map((m, i) => <Line key={m.id} m={m} prev={list[i - 1]} next={list[i + 1]} card={f.card} open={on === m.id} onOpen={() => setOn(on === m.id ? null : m.id)} onReact={(e) => { react(code, m.id, e); play("tick"); buzz(6); setOn(null); }} />)}
          <AnimatePresence>{busy && <motion.div className="sq-line" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}><span className="sq-mini"><Face look={f.card.look} size={30} /></span><span className="sq-bubble sq-dots" role="status" aria-label={`${first} is typing`}><i /><i /><i /></span></motion.div>}</AnimatePresence>
        </div>
        {(waiting > 0 || !online) && <p className="sq-wait" role="status">{waiting ? `${waiting} ${waiting === 1 ? "message is" : "messages are"} saved on this device. They go out when you and ${first} are both online.` : `${first} is offline. Anything you write waits here until you're both online.`}</p>}
        <AnimatePresence initial={false}>{tray === "stickers" && <motion.div className="sq-stickers" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}>{MOODS.map((m) => <button key={m} onClick={() => { sendMessage(code, { kind: "sticker", text: "", mood: m }); play("squeak"); buzz(12); setTray("none"); }}><MyFace size={62} mood={m} /><small>{MOOD_LINE[m]}</small></button>)}</motion.div>}</AnimatePresence>
        {!text && tray === "none" && <div className="sq-quick">{QUICK.map((q) => <button key={q} onClick={() => say(q)}>{q}</button>)}</div>}
        <form onSubmit={(e) => { e.preventDefault(); say(text); }}>
          <IconBtn label="Share a trade or badge" onClick={() => setShare(true)}><Plus /></IconBtn>
          <IconBtn label="Stickers" onClick={() => { setTray(tray === "none" ? "stickers" : "none"); play("tick"); }}><Smile /></IconBtn>
          <input value={text} maxLength={LIMITS.text} placeholder={`Message ${first}`} aria-label={`Message ${f.card.name}`} enterKeyHint="send" onChange={(e) => { setText(e.target.value); typing(code, !!e.target.value); }} />
          <button type="submit" className="sq-send" aria-label="Send" disabled={!text.trim()}><Send size={20} /></button>
        </form>
        <ShareSheet open={share} onClose={() => setShare(false)} onPick={(c) => { sendMessage(code, { kind: "card", text: "", card: c }); play("coin"); setShare(false); }} />
        <Sheet open={menu} onClose={() => setMenu(false)} title={f.card.name}>
          <p className="muted">Duels: you won {f.won}, they won {f.lost}. Removing them deletes this chat from this device.</p>
          <Btn full tone="white" onClick={() => { setMenu(false); remove(code); }}>Remove friend</Btn>
          <Btn full tone="bad" onClick={() => { setMenu(false); remove(code, true); }}>Block {first}</Btn>
        </Sheet>
      </motion.section>
    </motion.div>
  );
}

function Line({ m, prev, next, card, open, onOpen, onReact }: { m: Msg; prev?: Msg; next?: Msg; card: { look: Parameters<typeof Face>[0]["look"]; name: string }; open: boolean; onOpen: () => void; onReact: (e: (typeof EMOJI)[number]) => void }) {
  const newDay = !prev || day(prev.at) !== day(m.at), tail = !next || next.mine !== m.mine || next.at - m.at > 300_000;
  const got = [m.reacts.me, m.reacts.them].filter(Boolean);
  return <>
    {newDay && <p className="sq-day">{day(m.at)}</p>}
    <motion.div className={`sq-line ${m.mine ? "mine" : ""} ${tail ? "tail" : ""}`} initial={{ opacity: 0, y: 14, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={pop}>
      {!m.mine && <span className="sq-mini">{tail && <Face look={card.look} size={30} />}</span>}
      <div className="sq-stack">
        <button className={`sq-bubble ${m.kind}`} aria-label={`${m.kind === "text" ? m.text : m.kind === "sticker" ? "Sticker" : m.card!.title}. React`} onClick={(e) => { e.stopPropagation(); onOpen(); }}>
          {m.kind === "text" ? m.text : m.kind === "sticker" ? <>{m.mine ? <MyFace size={112} mood={m.mood} /> : <Face look={card.look} size={112} mood={m.mood} />}<small>{MOOD_LINE[m.mood!]}</small></> : <RichCard c={m.card!} />}
        </button>
        {got.length > 0 && <motion.span className="sq-got" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={pop}>{got.join(" ")}</motion.span>}
        {(tail || open) && <small className="sq-meta">{time(m.at)}{m.mine && <Tick done={m.delivered} />}</small>}
        <AnimatePresence>{open && <motion.div className="sq-react" initial={{ scale: 0.5, opacity: 0, y: 10 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.6, opacity: 0 }} transition={pop} onClick={(e) => e.stopPropagation()}>{EMOJI.map((e) => <button key={e} aria-label={`React ${e}`} aria-pressed={m.reacts.me === e} onClick={() => onReact(e)}>{e}</button>)}</motion.div>}</AnimatePresence>
      </div>
    </motion.div>
  </>;
}

export function ShareSheet({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (c: ShareCard) => void }) {
  const items = useShareables();
  return <Sheet open={open} onClose={onClose} title="Share a trade or badge"><div className="sq-sharelist">{items.map((c, i) => <button key={i} onClick={() => onPick(c)}><RichCard c={c} /></button>)}</div>{!items.some((c) => c.type === "trade") && <p className="muted">Make a paper trade and it shows up here too.</p>}</Sheet>;
}
