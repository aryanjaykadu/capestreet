import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useGame, streakNow } from "../store";
import { levelOf } from "../data/items";
import { useHero } from "../hero/store";
import { useNav } from "../nav";
import { buzz, play } from "../lib/juice";
import { Shield, Streak } from "../components/Icons";
import { Btn, Segments, Sheet, pop } from "../components/ui";
import { readCode } from "./protocol";
import { accept, addFriend, cancelAsk, challenge, decline, sendMessage, start, unblock } from "./net";
import { useSquad } from "./store";
import { Copy, Face, MyFace, Plus, Share, Swords, Tilt, inviteLink } from "./bits";
import { Bot } from "./Duel";
import { ChatLayer, RichCard } from "./Chat";
import { RoomTab } from "./Room";
import { SquadService } from "./SquadService";
import "./squad.css";

export { SquadService } from "./SquadService";
export { shareToSquad } from "./net";

const toast = (t: string) => useNav.getState().open({ toast: t });
const ago = (t: number) => { const m = Math.round((Date.now() - t) / 60_000); return m < 2 ? "Here a moment ago" : m < 60 ? `Here ${m} min ago` : m < 1440 ? `Here ${Math.round(m / 60)} h ago` : `Here ${Math.round(m / 1440)} d ago`; };

export function Squad() {
  const s = useSquad();
  const [hosted] = useState(() => !useSquad.getState().service);
  const [blocked, setBlocked] = useState(false);
  useEffect(() => { void start(); }, []);
  const friends = Object.values(s.friends).sort((a, b) => Number(!!s.online[b.card.code]) - Number(!!s.online[a.card.code]) || b.seen - a.seen);
  const live = friends.filter((f) => s.online[f.card.code]).length;
  const pick = (code: string) => {
    if (s.share) { sendMessage(code, { kind: "card", text: "", card: s.share }); useSquad.setState({ share: null }); play("coin"); }
    useSquad.setState({ open: code });
  };
  return (
    <div className="page sq">
      <header className="page-head"><div><h1>Squad</h1><p>{friends.length ? `${live} of ${friends.length} online` : "Real friends, real duels."}</p></div>
        <span className={`sq-net ${s.net}`} role="status"><i />{s.net === "on" ? "Connected" : s.net === "failed" ? "No connection" : "Connecting"}</span></header>
      {s.net === "failed" && <section className="card sq-row"><p className="sq-grow">Couldn't start the connection. Check your internet and try again.</p><Btn small onClick={() => void start()}>Try again</Btn></section>}
      <Segments id="squad" value={s.tab} onChange={(tab) => useSquad.setState({ tab })} options={[{ id: "friends", label: "Friends" }, { id: "room", label: "Squad room" }]} />
      {s.tab === "room" ? <RoomTab /> : <div className={`sq-cols ${friends.length ? "" : "empty"}`}>
        <div className="sq-col">
          <AnimatePresence>{s.share && <motion.section key="share" className="card sq-sharing" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}><h2>Pick a friend to send this to</h2><RichCard c={s.share} /><Btn small tone="ghost" onClick={() => useSquad.setState({ share: null })}>Don't send it</Btn></motion.section>}</AnimatePresence>
          <Requests />
          {friends.length > 0 && <section className="card sq-friends"><h2>Your squad</h2><ul>{friends.map((f) => {
            const c = f.card, on = !!s.online[c.code], n = s.unread[c.code] ?? 0;
            return <motion.li key={c.code} layout transition={pop}><button className="sq-friend" onClick={() => { play("tap"); pick(c.code); }}><span className={`sq-ava ${on ? "on" : ""}`}><Face look={c.look} size={58} mood={s.typing[c.code] ? "think" : "idle"} /></span><span className="sq-grow"><b>{c.name}</b><small>{s.typing[c.code] ? "Typing" : on ? "Online now" : ago(f.seen)}</small><small className="sq-stats">Level {c.level}<Streak size={14} /> {c.streak}</small></span>{n > 0 && <motion.i className="sq-badge num" initial={{ scale: 0 }} animate={{ scale: 1 }} aria-label={`${n} unread`}>{n}</motion.i>}</button>
              <Btn small tone={on ? "accent" : "white"} disabled={!on} label={on ? `Duel ${c.name}` : `${c.name} is offline`} onClick={() => challenge(c.code)}><Swords size={18} /> Duel</Btn></motion.li>;
          })}</ul></section>}
          <section className="card sq-bot"><Bot size={76} /><div className="sq-grow"><h2>Practice duel</h2><p className="muted">Seven questions against a bot, for a smaller reward. It isn't a person.</p></div><Btn small tone="white" onClick={() => { play("tap"); challenge("bot"); }}>Practise</Btn></section>
        </div>
        <div className="sq-col"><InviteCard empty={!friends.length} /><AddCard />
          <p className="sq-privacy"><Shield size={20} /><span>Messages go straight from your device to your friend's, and we keep no copy. Your browsers can see each other's network address, so only add people you know. {Object.keys(s.blocked).length > 0 && <button onClick={() => setBlocked(true)}>Blocked players</button>}</span></p></div>
      </div>}
      <ChatLayer />
      <Sheet open={blocked} onClose={() => setBlocked(false)} title="Blocked players">{Object.entries(s.blocked).map(([code, name]) => <div className="sq-row" key={code}><b className="sq-grow">{name}</b><Btn small tone="white" onClick={() => unblock(code)}>Unblock</Btn></div>)}{!Object.keys(s.blocked).length && <p className="muted">Nobody is blocked.</p>}</Sheet>
      {hosted && <SquadService />}
    </div>
  );
}

function Requests() {
  const incoming = useSquad((s) => s.incoming), outgoing = useSquad((s) => s.outgoing);
  const inn = Object.values(incoming), out = Object.keys(outgoing);
  if (!inn.length && !out.length) return null;
  return (
    <section className="card sq-requests"><h2>Requests</h2><ul><AnimatePresence initial={false}>
      {inn.map((c) => <motion.li key={c.code} layout initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }}><Face look={c.look} size={58} mood="happy" /><div className="sq-grow"><b>{c.name}</b><small>Level {c.level}, code {c.code}</small><div className="sq-acts"><Btn small onClick={() => { buzz(14); accept(c.code); }}>Accept</Btn><Btn small tone="white" onClick={() => decline(c.code)}>Decline</Btn><Btn small tone="ghost" onClick={() => decline(c.code, true)}>Block</Btn></div></div></motion.li>)}
      {out.map((code) => <motion.li key={code} layout initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }}><span className="sq-plain">?</span><div className="sq-grow"><b className="num">{code}</b><small>Asked. They'll see it when you're both online.</small></div><Btn small tone="ghost" onClick={() => cancelAsk(code)}>Cancel</Btn></motion.li>)}
    </AnimatePresence></ul></section>
  );
}

function InviteCard({ empty }: { empty: boolean }) {
  const code = useSquad((s) => s.code), name = useHero((h) => h.name), xp = useGame((g) => g.xp), streak = useGame((g) => streakNow(g));
  const [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(inviteLink()); setCopied(true); play("coin"); buzz(12); setTimeout(() => setCopied(false), 1800); } catch { toast(`Copying is blocked here. Your code is ${code}`); } };
  const share = async () => { if (!navigator.share) return copy(); try { await navigator.share({ title: "Join my squad on Cape Street", text: `Add me on Cape Street. My code is ${code}`, url: inviteLink() }); } catch { /* closed the share menu */ } };
  return (
    <section className="sq-invitecard">
      {empty && <header><h2>Bring a friend</h2><p className="muted">Send them this card. They open the link, you accept, and you can chat and duel.</p></header>}
      <Tilt className="sq-holo"><div className="sq-holo-top"><b className="display">Cape Street</b><span>Level {levelOf(xp).level}</span></div><div className="sq-holo-hero"><MyFace size={190} mood="smug" /></div><div className="sq-holo-name"><strong>{name}</strong><small>{streak ? `${streak} day streak` : "New in town"}</small></div><output className="num" aria-label="Your friend code">{code}</output></Tilt>
      <div className="sq-pair"><Btn full onClick={() => void share()}><Share size={19} /> Share invite</Btn><Btn full tone="white" onClick={() => void copy()}><Copy size={19} /> {copied ? "Copied" : "Copy link"}</Btn></div>
    </section>
  );
}

function AddCard() {
  const adding = useSquad((s) => s.adding);
  const [text, setText] = useState(""), [err, setErr] = useState("");
  useEffect(() => { if (adding) setText(adding); }, [adding]);
  const go = () => {
    const code = readCode(text);
    if (!code) { setErr("That isn't a full code. It looks like CAPE-7K2P-9QXM."); play("wrong"); buzz(30); return; }
    const r = addFriend(code);
    useSquad.setState({ adding: "" });
    if (r === "self") return setErr("That's your own code. Send it to a friend.");
    if (r === "full") return setErr("Your squad is full at 40 friends.");
    setErr(""); setText("");
    if (r === "already") toast("You're already friends."); else if (r === "sent") { play("coin"); toast("Request sent."); }
  };
  return <section className={`card sq-add ${adding ? "hot" : ""}`}><h2>{adding ? "You've been invited" : "Add a friend"}</h2>{adding && <p className="muted">Send a request and your friend gets it the moment they're online.</p>}
    <form onSubmit={(e) => { e.preventDefault(); go(); }}><input value={text} placeholder="CAPE-7K2P-9QXM" aria-label="Friend code or invite link" aria-invalid={!!err} autoCapitalize="characters" autoComplete="off" spellCheck={false} onChange={(e) => { setText(e.target.value); setErr(""); }} /><Btn type="submit" disabled={!text.trim()}><Plus /> Add</Btn></form>{err && <p className="sq-err" role="alert">{err}</p>}</section>;
}
