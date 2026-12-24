import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Cheddar, Heart, Send, Streak } from "../components/Icons";
import { Btn, Sheet, glide, pop } from "../components/ui";
import { confetti, isCalm, play } from "../lib/juice";
import { useNav } from "../nav";
import { Face } from "../squad/bits";
import { openGift, sendGift, sendMessage } from "../squad/net";
import { useSquad } from "../squad/store";
import { dayKey, isPlus, useGame } from "../store";
import { AMOUNTS, CHEERS, DAILY, fits, todays, type Gift, type Parcel } from "./gift";
import "./board.css";

const toast = (t: string) => useNav.getState().open({ toast: t });

export const GiftIcon = ({ size = 22 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.300" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4.500 12v7A1.500 1.500 0 0 0 6 20.500h12a1.500 1.500 0 0 0 1.500-1.500v-7M3 8h18v4H3ZM12 8v12.500M12 8C9 8 6.800 6.800 7.200 5 7.700 2.800 11 3.300 12 8ZM12 8c3 0 5.200-1.200 4.800-3-.5-2.200-3.800-1.700-4.800 3Z" /></svg>;

/** Everything you can send one friend: a heart, some cheddar, or a ready-made cheer. */
export function GiftSheet({ code, onClose }: { code: string | null; onClose: () => void }) {
  const f = useSquad((s) => (code ? s.friends[code] : undefined)), online = useSquad((s) => !!code && !!s.online[code]), tally = useSquad((s) => s.giftSent), waiting = useSquad((s) => s.giftsOut.filter((o) => o.code === code).length), cheddar = useGame((g) => g.cheddar);
  const day = dayKey(), used = code ? todays(tally, day).by[code]?.n ?? 0 : 0, left = Math.max(0, DAILY.each - used), name = f?.card.name ?? "";
  const can = (kind: Gift["kind"], n: number) => !!code && fits(tally, day, code, { id: "", kind, n, at: 0 });
  const give = (kind: Gift["kind"], n: number) => {
    const r = sendGift(code!, kind, n);
    if (r === "sent" || r === "waiting") { play("sent"); toast(r === "sent" ? `Sent to ${name}.` : `Saved. It goes out when you and ${name} are both online.`); onClose(); }
    else { play("no"); toast(r === "poor" ? "You don't have that much cheddar." : r === "enough" ? "That's the most for one friend today." : "You're not friends any more."); }
  };
  return (
    <Sheet open={!!f} onClose={onClose} title={name ? `Something for ${name}` : "Send a gift"}>
      {f && <div className="bd-give">
        <div className="bd-giveto"><Face look={f.card.look} size={84} mood="happy" /><p className="muted">{left ? `You can send ${left} more today.` : "That's the most for one friend today. Come back tomorrow."}{!online && " They're offline, so it waits here until you're both online."}{waiting > 0 && ` ${waiting} still waiting to go.`}</p></div>
        <button className="bd-gift ripple" disabled={!can("heart", 1)} onClick={() => give("heart", 1)}><Heart size={30} /><span><b>A heart</b><small>One more try in a lesson. Free to send.</small></span></button>
        <div><h3>Cheddar</h3><p className="muted">It comes out of your own {cheddar}. Up to {DAILY.eachCheddar} a day.</p><div className="bd-three">{AMOUNTS.map((n) => <button key={n} className="bd-gift ripple" disabled={!can("cheddar", n) || cheddar < n} aria-label={`Send ${n} cheddar`} onClick={() => give("cheddar", n)}><Cheddar size={24} /><b className="num">{n}</b></button>)}</div></div>
        <div><h3>Cheer them on</h3><div className="bd-cheers">{CHEERS.map((c, i) => <button key={c} className="bd-gift ripple" disabled={!can("cheer", i)} onClick={() => give("cheer", i)}><b>{c}</b></button>)}</div></div>
      </div>}
    </Sheet>
  );
}

/** Gifts that arrived, still wrapped. */
export function GiftShelf() {
  const gifts = useSquad((s) => s.gifts), [now, setNow] = useState<Parcel | null>(null);
  return <>
    <AnimatePresence>{gifts.length > 0 && <motion.button key="shelf" className="card bd-shelf ripple" initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.94 }} transition={glide} onClick={() => { play("open"); setNow(gifts[0]); }}>
      <Box size={64} /><span className="sq-grow"><b>{gifts.length === 1 ? `A gift from ${gifts[0].name}` : `${gifts.length} gifts for you`}</b><small>Tap to open</small></span>
    </motion.button>}</AnimatePresence>
    <Sheet open={!!now} onClose={() => setNow(null)} title={now ? `From ${now.name}` : "Gift"}>{now && <Unwrap key={now.g.id} p={now} more={gifts.filter((g) => g !== now).length} onNext={() => setNow(useSquad.getState().gifts.find((g) => g !== now) ?? null)} />}</Sheet>
  </>;
}

/** The box and its lid are two drawings, so the lid can fly off with a plain transform. */
function Box({ size, open = false }: { size: number; open?: boolean }) {
  return <span className="bd-box" style={{ width: size, height: size }} aria-hidden="true">
    <svg viewBox="0 0 100 100"><path d="M18 48h64v38a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6Z" fill="#7FB4FF" stroke="#1A1230" strokeWidth="5" strokeLinejoin="round" /><path d="M43 48h14v44H43Z" fill="#FFC93C" /></svg>
    <motion.svg viewBox="0 0 100 100" initial={false} animate={open ? { y: -size * 0.9, x: size * 0.3, rotate: 48, opacity: 0 } : { y: 0, x: 0, rotate: 0, opacity: 1 }} transition={isCalm() ? { duration: 0 } : { type: "spring", stiffness: 170, damping: 17 }}><g stroke="#1A1230" strokeWidth="5" strokeLinejoin="round"><path d="M50 30C34 32 24 24 28 16 33 8 47 13 50 30ZM50 30c16 2 26-6 22-14-5-8-19-3-22 14Z" fill="#FFC93C" /><rect x="11" y="30" width="78" height="20" rx="6" fill="#A9CDEB" /></g><path d="M43 32.500h14v15H43Z" fill="#FFC93C" /></motion.svg>
  </span>;
}
function Unwrap({ p, more, onNext }: { p: Parcel; more: number; onNext: () => void }) {
  const [state, setState] = useState<"shut" | "open" | "full" | "gone">("shut"), [thanked, setThanked] = useState(false), endless = useGame((g) => isPlus(g)), friend = useSquad((s) => !!s.friends[p.code]);
  const go = () => {
    const r = openGift(p);
    if (r !== "opened") { play("no"); setState(r); return; }
    setState("open"); play(p.g.kind === "cheddar" ? "coin" : p.g.kind === "heart" ? "heart" : "win"); confetti(0.6);
  };
  const what = p.g.kind === "heart" ? (endless ? "A heart. Yours never run out, so keep it as a hello." : "One heart, added to yours.") : p.g.kind === "cheddar" ? `${p.g.n} cheddar, added to yours.` : CHEERS[p.g.n];
  return <div className="bd-unwrap">
    <motion.div className="bd-stage" animate={state === "open" && !isCalm() ? { rotate: [0, -7, 7, -4, 0] } : { rotate: 0 }} transition={{ duration: 0.4 }}><Box size={150} open={state === "open"} />
      <AnimatePresence>{state === "open" && <motion.span className="bd-prize" initial={isCalm() ? { opacity: 0 } : { y: 40, scale: 0.2, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} transition={{ ...pop, stiffness: 260, damping: 13, delay: isCalm() ? 0 : 0.16 }}>{p.g.kind === "heart" ? <Heart size={76} /> : p.g.kind === "cheddar" ? <Cheddar size={76} /> : <Streak size={76} />}</motion.span>}</AnimatePresence></motion.div>
    <p className="bd-what" role="status">{state === "open" ? what : state === "full" ? "It's a heart, and yours are full. It stays wrapped until you need it." : state === "gone" ? "You've already opened this one." : "What could it be?"}</p>
    {state === "shut" && <Btn full big onClick={go}>Open it</Btn>}
    {state === "open" && friend && <Btn full tone="white" disabled={thanked} onClick={() => { sendMessage(p.code, { kind: "sticker", text: "", mood: "happy" }); play("sent"); setThanked(true); }}><Send size={18} /> {thanked ? "Thanks sent" : "Say thanks"}</Btn>}
    {state !== "shut" && more > 0 && <Btn full onClick={onNext}>Next gift</Btn>}
  </div>;
}
