import { useEffect, useRef, useState, type FormEvent } from "react";
import { askPip, type Turn } from "../lib/ai";
import { useBrain } from "../ai";
import { BrainCard } from "../ai/BrainCard";
import { written } from "../ai/pip";
import { Pip } from "./Pip";
import { Cast } from "./Cast";
import { IconBtn, Sheet } from "./ui";
import { Send } from "./Icons";

/** A chat about one specific question or trade. The written answer comes first; the model on this device adds to it once it's awake. */
export function AskPip({ open, onClose, kind, context, opener, title = "Ask Pip" }: { open: boolean; onClose: () => void; kind: "why" | "book"; context: string; opener: string; title?: string }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [live, setLive] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const awake = useBrain((b) => b.chat === "ready");
  const ctl = useRef<AbortController>(null);
  const end = useRef<HTMLDivElement>(null);

  const send = async (history: Turn[]) => {
    setTurns(history); setLive(""); setError("");
    const c = new AbortController(); ctl.current = c;
    try {
      const reply = await askPip({ kind, context, turns: history }, setLive, c.signal);
      if (!c.signal.aborted) setTurns([...history, { role: "assistant", text: reply }]);
    } catch (e) { if (!c.signal.aborted) setError((e as Error).message); }
    if (!c.signal.aborted) setLive(null);
  };
  useEffect(() => {
    if (!open || !awake) return;
    void send([{ role: "user", text: opener }]);
    return () => { ctl.current?.abort(); setTurns([]); setLive(null); setError(""); };
  }, [open, awake]);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [turns, live]);

  const ask = (e: FormEvent) => { e.preventDefault(); const t = text.trim(); if (!t || live !== null || !awake) return; setText(""); void send([...turns, { role: "user", text: t }]); };
  const full = turns.filter((t) => t.role === "user").length >= 5;
  const known = open ? written(kind, context) : "";
  const Face = ({ mood }: { mood: "idle" | "think" }) => (kind === "book" ? <Cast who="grizz" size={48} /> : <Pip bust size={44} gaze={false} mood={mood} />);
  return (
    <Sheet open={open} onClose={onClose} title={title} wide>
      <div className="chat" aria-live="polite">
        {known && <div className="bubble"><Face mood="idle" /><p>{known}</p></div>}
        {turns.map((t, i) => <div key={i} className={`bubble ${t.role === "user" ? "mine" : ""}`}>{t.role === "assistant" && <Face mood="idle" />}<p>{t.text}</p></div>)}
        {live !== null && <div className="bubble"><Face mood="think" /><p>{live || <span className="dots"><i /><i /><i /></span>}</p></div>}
        {error && <div className="note-bad"><p>{error}</p><button onClick={() => void send(turns)}>Try again</button></div>}
        <div ref={end} />
      </div>
      {!awake ? <BrainCard compact /> : full ? <p className="muted center">That's five questions on this one. Close this to keep playing.</p> : (
        <form className="composer" onSubmit={ask}>
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder="Ask a follow-up" aria-label="Ask a follow-up" onKeyDown={(e) => e.stopPropagation()} />
          <IconBtn label="Send" submit><Send size={20} /></IconBtn>
        </form>
      )}
      {awake && <small className="br-tag">The first answer is checked. The chat is a small AI on your device and can be wrong.</small>}
    </Sheet>
  );
}
