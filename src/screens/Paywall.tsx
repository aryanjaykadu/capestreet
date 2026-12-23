import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CAPES, type Tier } from "../data/capes";
import { capeOf, useGame } from "../store";
import { useNav } from "../nav";
import { checkout } from "../lib/ai";
import { confetti, play } from "../lib/juice";
import { Chibi } from "../hero/Chibi";
import { useHero } from "../hero/store";
import type { HeroLook } from "../hero/types";
import { Check } from "../components/Icons";
import { Btn, Sheet, pop } from "../components/ui";

/** Your hero from behind, trying a cape on. */
function Wearing({ t, look }: { t: Tier; look: HeroLook }) {
  const d = "M176 352 C214 340 266 340 304 352 C334 420 346 486 372 536 C346 552 330 532 308 550 C286 566 264 546 240 560 C216 546 194 566 172 550 C150 532 134 552 108 536 C134 486 146 420 176 352Z";
  return <span className="cape-fit"><Chibi look={look} pose="back" size={104} /><svg viewBox="0 -40 480 640" width={104} aria-hidden="true"><path d={d} fill={t.color} stroke="#1A1230" strokeWidth="13" strokeLinejoin="round" /><path d="M212 372 C204 440 196 496 186 540 M268 372 C276 440 284 496 294 540" stroke="#1A1230" strokeOpacity=".28" strokeWidth="9" strokeLinecap="round" fill="none" />{t.id === "cosmic" && <g fill={t.trim}>{[[200, 430, 9], [262, 404, 7], [300, 470, 10], [236, 496, 8], [160, 506, 7], [330, 520, 6]].map(([x, y, r]) => <path key={x} d={`M${x} ${y - r * 1.8}L${x + r * 0.5} ${y - r * 0.5}L${x + r * 1.8} ${y}L${x + r * 0.5} ${y + r * 0.5}L${x} ${y + r * 1.8}L${x - r * 0.5} ${y + r * 0.5}L${x - r * 1.8} ${y}L${x - r * 0.5} ${y - r * 0.5}Z`} />)}</g>}</svg></span>;
}

export function Paywall({ open, onClose }: { open: boolean; onClose: () => void }) {
  const g = useGame(), nav = useNav(), look = useHero((h) => h.look), mine = capeOf(g), [at, setAt] = useState(1), [busy, setBusy] = useState(false), pay = nav.status?.pay ?? "off";
  useEffect(() => { if (open) setAt(Math.max(1, mine - 1)); }, [open]);
  const t = CAPES[at], until = new Date(g.plusUntil).toLocaleDateString(undefined, { month: "long", day: "numeric" }), trial = g.plusVia === "trial" && g.plusUntil > Date.now(), have = mine >= t.cape && !trial, below = CAPES[at - 1];
  const buy = async () => { setBusy(true); try { location.assign((await checkout(t.id)).url); } catch (e) { nav.open({ toast: (e as Error).message }); setBusy(false); } };
  if (g.kid) return <Sheet open={open} onClose={onClose} title="You already have a cape"><p>Heroes under 13 fly the Red Cape for free, so your hearts never run out. There's nothing to buy.</p><Btn full onClick={onClose}>Nice</Btn></Sheet>;
  return (
    <Sheet open={open} onClose={onClose} wide>
      <div className="paywall">
        <h2>Pick your cape</h2><p>Learning is free, always. A cape takes the brakes off.</p>
        <div className="cape-row" role="radiogroup" aria-label="Capes">{CAPES.map((x, i) => <motion.button key={x.id} role="radio" aria-checked={i === at} aria-label={`${x.name}, $${x.usd} a month`} className={i === at ? "on" : ""} style={{ "--cape": x.color } as never} animate={{ y: i === at ? -6 : 0 }} transition={pop} onClick={() => { play("pop"); setAt(i); }}><Wearing t={x} look={look} /><b>{x.name}</b><small className="num"><b>${x.usd}</b>a month</small></motion.button>)}</div>
        <AnimatePresence mode="wait" initial={false}><motion.ul key={t.id} className="cape-perks" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24, transition: { duration: 0.08 } }} transition={pop}>{below && <li className="all">Everything in {below.name}, and</li>}{t.perks.map((p) => <li key={p}><Check size={20} />{p}</li>)}</motion.ul></AnimatePresence>
        <div className="paywall-cta">
          {have ? <p><b>{mine > t.cape ? "Your cape already covers this." : g.plusUntil > Date.now() ? `You're wearing it. It runs until ${until}.` : "Someone on this device shares this with you."}</b></p>
            : pay !== "off" ? <Btn full tone="blue" disabled={busy} onClick={() => void buy()}>{busy ? "Opening checkout" : `Wear the ${t.name}`}</Btn> : null}
          {trial && <p>You're trying the Gold Cape until {until}.</p>}
          {!g.trialUsed && mine < 2 && <><Btn full tone={pay === "off" ? "blue" : "white"} onClick={() => { if (g.startTrial()) { play("unlock"); confetti(1.4); setAt(1); } }}>Try Gold free for 7 days</Btn><p className="muted">No card needed. It simply ends after 7 days.</p></>}
          {pay === "test" && <p className="muted">Stripe test mode. No real money moves.</p>}
          {g.trialUsed && !have && pay === "off" && <p className="muted">Paid capes aren't open yet.</p>}
          <Btn full tone="ghost" onClick={onClose}>{mine ? "Done" : "Not now"}</Btn>
        </div>
      </div>
    </Sheet>
  );
}
