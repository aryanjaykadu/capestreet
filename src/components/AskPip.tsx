import { useEffect, useRef, useState, type FormEvent } from "react";
import { askPip, type Turn } from "../lib/ai";
import { Pip } from "./Pip";
import { IconBtn, Sheet } from "./ui";
import { Send } from "./Icons";

/** A streaming chat about one specific question or trade, not a general chatbot. */
export function AskPip({ open, onClose, kind, context, opener, title = "Ask Pip" }: { open: boolean; onClose: () => void; kind: "why" | "book"; context: string; opener: string; title?: string }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [live, setLive] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const ctl = useRef<AbortController>(null);
  const end = useRef<HTMLDivElement>(null);

  const send = async (history: Turn[]) => {
    setTurns(history); setLive(""); setError("");
    const c = new AbortController(); ctl.current = c;
    try {
      const reply = await askPip({ kind, context, turns: history }, setLive, c.signal);
      setTurns([...history, { role: "assistant", text: reply }]);
    } catch (e) { if (!c.signal.aborted) setError((e as Error).message); }
    if (!c.signal.aborted) setLive(null);
  };
  useEffect(() => {
    if (!open) return;
    void send([{ role: "user", text: opener }]);
    return () => { ctl.current?.abort(); setTurns([]); setLive(null); };
  }, [open]);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [turns, live]);

  const ask = (e: FormEvent) => { e.preventDefault(); const t = text.trim(); if (!t || live !== null) return; setText(""); void send([...turns, { role: "user", text: t }]); };
  const full = turns.filter((t) => t.role === "user").length >= 5;
  return (
    <Sheet open={open} onClose={onClose} title={title} wide>
      <div className="chat" aria-live="polite">
        {turns.map((t, i) => <div key={i} className={`bubble ${t.role === "user" ? "mine" : ""}`}>{t.role === "assistant" && <Pip bust size={44} gaze={false} mood="idle" />}<p>{t.text}</p></div>)}
        {live !== null && <div className="bubble"><Pip bust size={44} gaze={false} mood="think" /><p>{live || <span className="dots"><i /><i /><i /></span>}</p></div>}
        {error && <div className="note-bad"><p>{error}</p><button onClick={() => void send(turns)}>Try again</button></div>}
        <div ref={end} />
      </div>
      {full ? <p className="muted center">That's five questions on this one. Close this to keep playing.</p> : (
        <form className="composer" onSubmit={ask}>
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={400} placeholder="Ask a follow-up" aria-label="Ask a follow-up" onKeyDown={(e) => e.stopPropagation()} />
          <IconBtn label="Send" submit><Send size={20} /></IconBtn>
        </form>
      )}
    </Sheet>
  );
}
