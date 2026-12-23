import { useRef, useState } from "react";
import { useGame } from "../store";
import { levelOf } from "../data/items";
import { play } from "../lib/juice";
import { Btn } from "../components/ui";
import { lastRestore, restore, saveBackup, undoRestore, unpack } from "./backup";

export function BackupRow() {
  const g = useGame(), file = useRef<HTMLInputElement>(null), [found, setFound] = useState<ReturnType<typeof unpack>>(null), [note, setNote] = useState(""), [was] = useState(lastRestore);
  const read = async (f?: File) => {
    if (!f) return;
    const b = f.size < 5_000_000 ? unpack(await f.text()) : null;
    setFound(b); setNote(b ? "" : "That isn't a Cape Street backup, so nothing was changed.");
  };
  if (found) { const { about: a } = found; return <>
    <p><b>{a.name}</b>, level {a.level}, {a.cleared} {a.cleared === 1 ? "level" : "levels"} cleared, {a.streak}-day streak{a.made ? `. Saved ${new Date(a.made).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}` : ""}.</p>
    <p>Restoring replaces what's on this device now: level {levelOf(g.xp).level} with {Object.keys(g.done).length} cleared.</p>
    <div className="two"><Btn full onClick={() => { if (!restore(found.backup)) { setFound(null); setNote("This device is out of room, so nothing was changed."); } }}>Restore it</Btn><Btn full tone="white" onClick={() => setFound(null)}>Cancel</Btn></div>
  </>; }
  return <>
    <p>Your progress lives in this browser. Save a file to keep it safe or move it to another device. Friends and chats aren't included.</p>
    <div className="two"><Btn full tone="white" onClick={() => { play("coin"); saveBackup(); setNote("Saved to your downloads."); }}>Save a backup</Btn><Btn full tone="white" onClick={() => file.current?.click()}>Restore</Btn></div>
    <input ref={file} type="file" accept=".json,application/json" hidden aria-label="Backup file" onChange={(e) => { void read(e.target.files?.[0]); e.target.value = ""; }} />
    {was && <Btn full tone="ghost" onClick={() => undoRestore(was)}>Undo my last restore</Btn>}
    {note && <p role="status">{note}</p>}
  </>;
}
