import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useHero } from "../hero/store";
import { buzz, play } from "../lib/juice";
import { Send } from "../components/Icons";
import { Btn, IconBtn, pop } from "../components/ui";
import { EMOJI, readWord } from "./protocol";
import { emote, joinSquadRoom, leaveSquadRoom, sayInRoom } from "./net";
import { useSquad } from "./store";
import { Copy, Face } from "./bits";
import { useNav } from "../nav";

const WORDS = ["BULL", "BEAR", "MOON", "TIGER", "ROCKET", "CANDLE", "CAPE", "COMET", "DELTA", "SIGMA", "NEON", "TURBO"];
const idea = () => { const r = crypto.getRandomValues(new Uint8Array(3)); return `${WORDS[r[0] % WORDS.length]}${WORDS[r[1] % WORDS.length]}${10 + (r[2] % 90)}`; };

export function RoomTab() {
  const room = useSquad((s) => s.room), last = useSquad((s) => s.lastWord);
  const [word, setWord] = useState(() => last || idea()), [busy, setBusy] = useState(false);
  const go = async () => { const w = readWord(word); if (!w) return useNav.getState().open({ toast: "Use at least 4 letters or numbers." }); setBusy(true); play("bell"); await joinSquadRoom(w); setBusy(false); };
  if (room) return <Scene />;
  return (
    <section className="card sq-door"><div className="sq-door-art" aria-hidden="true"><i /><i /><i /></div>
      <h2>Open a squad room</h2><p className="muted">Everyone who types the same word lands in the same room. Up to 12 people, and nothing is kept after you leave.</p>
      <form onSubmit={(e) => { e.preventDefault(); void go(); }}><input value={word} maxLength={20} aria-label="Room word" autoCapitalize="characters" spellCheck={false} onChange={(e) => setWord(e.target.value.toUpperCase())} /><Btn type="submit" disabled={busy}>{busy ? "Opening" : "Go in"}</Btn></form>
      <Btn small tone="ghost" onClick={() => setWord(idea())}>Suggest another word</Btn>
      <p className="sq-fine">Anyone who guesses the word can walk in, so pick one that isn't obvious.</p></section>
  );
}

function Scene() {
  const room = useSquad((s) => s.room)!, me = useSquad((s) => s.code), hero = useHero();
  const [text, setText] = useState(""), [mine, setMine] = useState<{ text: string; at: number } | null>(null), [, tick] = useState(0);
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { log.current?.scrollTo({ top: 1e6, behavior: "smooth" }); }, [room.lines.length]);
  const mates = Object.values(room.mates), now = Date.now();
  const all = [{ code: me, name: "You", look: hero.look, say: mine?.text, at: mine?.at }, ...mates.map((m) => ({ code: m.card.code, name: m.card.name, look: m.card.look, say: m.say, at: m.sayAt }))];
  const say = () => { const v = text.trim(); if (!v) return; sayInRoom(v); setMine({ text: v, at: Date.now() }); setText(""); play("tap"); buzz(8); };
  const desk = innerWidth >= 900, size = Math.round((all.length > 6 ? 84 : all.length > 3 ? 104 : 132) * (desk ? 1.5 : 1));
  return (
    <section className="sq-room card">
      <header><div className="sq-grow"><h2>{room.word}</h2></div><IconBtn label="Copy the room word" onClick={() => { void navigator.clipboard?.writeText(room.word).then(() => useNav.getState().open({ toast: "Room word copied." }), () => useNav.getState().open({ toast: `The word is ${room.word}` })); }}><Copy size={19} /></IconBtn><Btn small tone="ghost" onClick={leaveSquadRoom}>Leave</Btn></header>
      <div className="sq-scene"><div className="sq-sky" aria-hidden="true"><i /><i /><i /></div>
        <ul>{all.map((h) => <motion.li key={h.code} layout initial={{ y: -120, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={pop}>
          <AnimatePresence>{h.say && h.at && now - h.at < 6000 && <motion.p className="sq-say" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.7, opacity: 0 }}>{h.say.slice(0, 70)}</motion.p>}</AnimatePresence>
          <AnimatePresence>{room.pops.filter((p) => p.code === h.code).map((p) => <motion.span key={p.id} className="sq-pop" initial={{ y: 0, x: (p.id % 5) * 9 - 18, opacity: 1, scale: 0.4 }} animate={{ y: -170, x: (p.id % 5) * 16 - 32, opacity: [1, 1, 0], scale: 1.5 }} exit={{ opacity: 0 }} transition={{ duration: 2.3, ease: "easeOut" }}>{p.emoji}</motion.span>)}</AnimatePresence>
          <Face look={h.look} size={size} bust={false} /><b>{h.name}</b></motion.li>)}</ul>
      </div>
      <div className="sq-emotes" role="group" aria-label="Send a reaction">{EMOJI.map((e) => <button key={e} aria-label={`Send ${e}`} onClick={() => { emote(e); play("tick"); buzz(6); }}>{e}</button>)}</div>
      <div className="sq-roomlog" ref={log} aria-live="polite">{!room.lines.length && <p className="muted">{mates.length ? "Say something to the room." : "Nobody else is here yet. Send a friend the word and they'll appear next to you."}</p>}{room.lines.map((l) => <p key={l.id} className={l.mine ? "me" : ""}><b>{l.name}</b> {l.text}</p>)}</div>
      <form onSubmit={(e) => { e.preventDefault(); say(); }}><input value={text} maxLength={280} placeholder="Talk to the room" aria-label="Talk to the room" enterKeyHint="send" onChange={(e) => setText(e.target.value)} /><button type="submit" className="sq-send" aria-label="Send" disabled={!text.trim()}><Send size={20} /></button></form>
    </section>
  );
}
