import { useState } from "react";
import { PLUS_USD } from "../data/items";
import { isPlus, useGame } from "../store";
import { useNav } from "../nav";
import { checkout } from "../lib/ai";
import { confetti, play } from "../lib/juice";
import { Hero } from "../hero/Hero";
import { useHero } from "../hero/store";
import { suitById } from "../hero/types";
import { Check, Chip } from "../components/Icons";
import { Btn, Sheet } from "../components/ui";

const ROWS: [string, string, string][] = [
  ["Every lesson and boss", "Yes", "Yes"],
  ["Hearts", "5, refill over time", "Unlimited"],
  ["Live market orders", "10 a day", "Unlimited"],
  ["Practice accounts", "2", "6"],
  ["LARP Room and lab", "Yes", "Yes"],
  ["Holo foil and Blue Chip suits", "No", "Yes"],
  ["Daily chest", "Normal", "Double"],
];

export function Paywall({ open, onClose }: { open: boolean; onClose: () => void }) {
  const g = useGame(), nav = useNav();
  const look = useHero((h) => h.look), foil = suitById("foil");
  const [busy, setBusy] = useState(false);
  const plus = isPlus(g), pay = nav.status?.pay ?? "off";
  const until = new Date(g.plusUntil).toLocaleDateString(undefined, { month: "long", day: "numeric" });
  const subscribe = async () => { setBusy(true); try { location.assign((await checkout("plus")).url); } catch (e) { nav.open({ toast: (e as Error).message }); setBusy(false); } };
  return (
    <Sheet open={open} onClose={onClose} wide>
      <div className="paywall">
        <div className="paywall-hero"><i className="chip-a"><Chip size={54} /></i><i className="chip-b"><Chip size={38} /></i><i className="chip-c"><Chip size={30} /></i><Hero size={190} mood={plus ? "happy" : "smug"} look={{ ...look, suit: "foil", suitColor: foil.base, trim: foil.trim, capeColor: foil.cape, extra: "crown" }} /></div>
        <h2>{plus ? "You're a Blue Chip member" : "Go Blue Chip"}</h2>
        <p>{plus ? `Your ${g.plusVia === "trial" ? "free trial" : "membership"} runs until ${until}.` : "Learning stays free. Blue Chip takes the brakes off."}</p>
        <table><thead><tr><th><span className="sr">Feature</span></th><th>Free</th><th><Chip size={22} /> Blue Chip</th></tr></thead><tbody>{ROWS.map(([a, b, c]) => <tr key={a}><th scope="row">{a}</th><td>{b}</td><td>{c === "Yes" ? <Check size={20} aria-label="Yes" /> : c}</td></tr>)}</tbody></table>
        <div className="paywall-cta">
        {!plus && !g.trialUsed && <Btn full tone="blue" onClick={() => { if (g.startTrial()) { play("level"); confetti(1.4); } }}>Try 7 days free</Btn>}
        {!plus && !g.trialUsed && <p className="muted">No card needed. It simply ends after 7 days.</p>}
        {(!plus || g.plusVia === "trial") && pay !== "off" && <Btn full tone={g.trialUsed ? "blue" : "white"} disabled={busy} onClick={() => void subscribe()}>{busy ? "Opening checkout" : `Get a month for $${PLUS_USD}`}</Btn>}
        {pay === "test" && <p className="muted">Stripe test mode. No real money moves.</p>}
        {!plus && g.trialUsed && pay === "off" && <p className="muted">Your free trial has ended and paid plans aren't open yet.</p>}
        <Btn full tone="ghost" onClick={onClose}>{plus ? "Done" : "Not now"}</Btn>
        </div>
      </div>
    </Sheet>
  );
}
