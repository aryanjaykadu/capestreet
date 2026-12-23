import { PRICES } from "../data/items";
import { MAX_HEARTS, heartsNow, isPlus, useGame } from "../store";
import { useNav } from "../nav";
import { play } from "../lib/juice";
import { Pip } from "./Pip";
import { WatchBtn } from "../ads/Ad";
import { adsLeft } from "../ads/engine";
import { Cape, Dumbbell, Heart } from "./Icons";
import { Btn, Price, Sheet, clock, useNow } from "./ui";

/** Out of hearts. Five ways back in, only one of which costs money. */
export function MarginCall({ open, onClose, onFixed, onPaywall, inLesson }: { open: boolean; onClose: () => void; onFixed: () => void; onPaywall: () => void; inLesson?: boolean }) {
  const g = useGame();
  const now = useNow(1000);
  const { hearts, nextIn } = heartsNow(g, now);
  const practise = useNav((n) => n.start);
  const ads = adsLeft(g);
  const full = hearts >= MAX_HEARTS || isPlus(g, now);
  return (
    <Sheet open={open} onClose={onClose}>
      <div className="center-sheet">
        <Pip mood={full ? "happy" : hearts ? "idle" : "shock"} size={140} />
        <h2>{full ? "Fully funded" : hearts ? "Top up your hearts" : "Margin call!"}</h2>
        <p>{full ? "All hearts are back. Go get it." : hearts ? "Every wrong answer costs one heart." : "You ran out of hearts. Pick a way to get back in."}</p>
        <div className="heart-row" aria-label={`${hearts} of ${MAX_HEARTS} hearts`}>{Array.from({ length: MAX_HEARTS }, (_, i) => <Heart key={i} size={34} empty={i >= hearts} />)}</div>
        {!full && <p className="muted">Next heart in <b className="num">{clock(nextIn)}</b></p>}
        {full ? <Btn full onClick={onFixed}>Continue</Btn> : (
          <>
            <WatchBtn full what="hearts" then={onFixed} />
            <Btn full tone={ads ? "white" : "accent"} disabled={g.cheddar < PRICES.hearts} onClick={() => { if (g.buy("hearts")) { play("coin"); onFixed(); } }}><Heart size={22} /> Refill all <Price n={PRICES.hearts} /></Btn>
            {g.cheddar < PRICES.hearts && <p className="muted">You have {g.cheddar} cheddar. Quests and the daily chest pay more.</p>}
            <Btn full tone="white" onClick={() => { onClose(); practise({ mode: "practice" }); }}><Dumbbell size={22} /> Practice for a heart</Btn>
            <Btn full tone="white" onClick={onPaywall}><Cape size={24} /> Unlimited with a cape</Btn>
            {hearts > 0 && inLesson ? <Btn full tone="ghost" onClick={onFixed}>Continue with {hearts}</Btn> : <Btn full tone="ghost" onClick={onClose}>{inLesson ? "End lesson" : "Not now"}</Btn>}
          </>
        )}
      </div>
    </Sheet>
  );
}
