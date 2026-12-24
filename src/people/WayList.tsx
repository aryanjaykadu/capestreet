import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { pop } from "../components/ui";
import { Finger } from "../components/Icons";
import { shell } from "../lib/haptics";
import { play } from "../lib/juice";
import { goTo, type Note } from "./cloud";
import { Mark } from "./Logos";
import { FIRST, LOCAL, NAMES, inApp, isWeb, loadWays, useWays, waysToShow, wordsFor, type Way } from "./ways";
import "./signin.css";

/** Every way to sign in that works right now. Phone and email open a form, and the rest leave for the company's own page. */
export function WayList({ onForm, lock, draft, add, skip = [], start = "" }: { onForm: (w: "phone" | "email", dry: boolean) => void; /** Shows the device lock too. */ lock?: () => void; draft?: Note["draft"]; /** Adds to the account that's open. */ add?: boolean; /** Ways that are already set up. */ skip?: Way[]; /** Something to say from the start. */ start?: string }) {
  const { state, on } = useWays(), [more, setMore] = useState(false), [note, setNote] = useState(start), [busy, setBusy] = useState<Way | null>(null);
  useEffect(() => { void loadWays(); const back = (e: PageTransitionEvent) => { if (e.persisted) setBusy(null); }; addEventListener("pageshow", back); return () => removeEventListener("pageshow", back); }, []);
  const ways = waysToShow(on).filter((w) => !skip.includes(w)), top = ways.filter((w) => FIRST.includes(w)), rest = ways.filter((w) => !FIRST.includes(w)), open = more || !top.length;
  const pick = async (w: Way) => {
    play("tap"); setNote(""); const works = on.includes(w); if (!isWeb(w)) return onForm(w, !works);
    if (!works) return setNote(`${NAMES[w]} isn't switched on yet. The steps are in docs/logins.md. Only you see this button, because this is your own computer.`);
    setBusy(w); try { await goTo(w, { draft, add }); } catch (e) { play("wrong"); setNote((e as Error).message); setBusy(null); }
  };
  const row = (w: Way) => <button key={w} type="button" className="si-way" disabled={!!busy} onClick={() => void pick(w)}><Mark way={w} /><span>{busy === w ? `Opening ${NAMES[w]}` : wordsFor(w)}</span></button>;
  return <div className="si-ways">
    {top.map(row)}
    {rest.length > 0 && !open && <button type="button" className="si-more" aria-expanded={false} onClick={() => { play("open"); setMore(true); }}>More ways</button>}
    <AnimatePresence>{open && rest.length > 0 && <motion.div className="si-ways" initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }} transition={pop}>{rest.map(row)}</motion.div>}</AnimatePresence>
    {lock && <button type="button" className="si-way" disabled={!!busy} onClick={() => { play("tap"); lock(); }}><Finger size={22} /><span>Face, fingerprint or PIN</span></button>}
    {state === "asking" && !LOCAL && <p className="si-note" role="status">Looking up the ways to sign in</p>}
    {state === "lost" && !LOCAL && <p className="si-note" role="alert">We can't reach the sign-in service. <button type="button" className="si-link" onClick={() => { play("tap"); void loadWays(); }}>Try again</button></p>}
    {state === "ready" && inApp() && !shell() && <p className="si-note">Open this page in your phone's own browser for more ways to sign in.</p>}
    {note && <p className="si-bad" role="alert">{note}</p>}
  </div>;
}
