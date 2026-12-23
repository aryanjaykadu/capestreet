import { useState } from "react";
import { Slider } from "../m3/Slider";
import { motion } from "motion/react";
import { ITEMS, PACKS, PRICES, type Item, type Slot } from "../data/items";
import { MAX_HEARTS, capeOf, heartsNow, isPlus, useGame } from "../store";
import { useNav } from "../nav";
import { checkout } from "../lib/ai";
import { buzz, confetti, play } from "../lib/juice";
import { Backdrop, Pip, type Mood } from "../components/Pip";
import { Bolt, Cheddar, Check, Cape, Dumbbell, Heart, Lock, Play as PlayIcon, Shield } from "../components/Icons";
import { Btn, Price, Segments, clock, pop, useNow } from "../components/ui";
import { DailyChest } from "../components/Rail";
import { watchAd } from "../ads/Ad";
import { adsLeft } from "../ads/engine";

type View = "dress" | "supplies";
const SLOTS: { id: Slot; label: string }[] = [{ id: "head", label: "Head" }, { id: "eyes", label: "Eyes" }, { id: "neck", label: "Neck" }, { id: "fur", label: "Fur" }, { id: "back", label: "Scene" }];

export function Shop() {
  const [view, setView] = useState<View>("dress");
  return (
    <div className="page"><header className="page-head"><div><h1>Shop</h1><p>Spend cheddar on style, or on staying alive.</p></div></header>
      <Segments id="shop" value={view} onChange={setView} options={[{ id: "dress", label: "Dressing room" }, { id: "supplies", label: "Supplies" }]} />
      {view === "dress" ? <Dressing /> : <Supplies />}
    </div>
  );
}

function Dressing() {
  const g = useGame(), nav = useNav();
  const [slot, setSlot] = useState<Slot>("head");
  const [tryOn, setTryOn] = useState<Item | null>(null);
  const [mood, setMood] = useState<Mood>("idle");
  const outfit = tryOn ? { ...g.outfit, [tryOn.slot]: tryOn.id } : g.outfit;
  const has = (i: Item) => g.owned.includes(i.id) || (i.plus && capeOf(g) > 1);
  const poke = () => { const m: Mood[] = ["happy", "shock", "smug", "think"]; setMood(m[Math.floor(Math.random() * m.length)]); play("squeak"); buzz(12); setTimeout(() => setMood("idle"), 1100); };
  const body = (key: "ears" | "horns" | "cheeks", v: number) => { play("tick"); g.set({ body: { ...g.body, [key]: v } }); };
  return (
    <div className="dressing">
      <section className="mirror"><Backdrop id={outfit.back} />
        <motion.button className="mirror-pip" aria-label="Poke Pip" onClick={poke} whileTap={{ scaleY: 0.9, scaleX: 1.07 }} key={Object.values(outfit).join()} initial={{ scaleY: 0.93, scaleX: 1.05 }} animate={{ scaleY: 1, scaleX: 1 }} transition={{ type: "spring", stiffness: 500, damping: 12 }} style={{ originY: 1 }}><Pip size={230} mood={mood} look={{ outfit, body: g.body }} /></motion.button>
        {tryOn && <div className="mirror-buy"><div><b>{tryOn.name}</b><p>{tryOn.line}</p></div>
          {tryOn.plus ? <Btn small tone="blue" onClick={() => nav.open({ paywall: true })}><Cape size={20} /> Gold Cape</Btn>
            : <Btn small tone="good" disabled={g.cheddar < tryOn.price} onClick={() => { if (g.buyItem(tryOn.id)) { play("coin"); confetti(0.6); setTryOn(null); setMood("happy"); setTimeout(() => setMood("idle"), 1400); } }}>{g.cheddar < tryOn.price ? "Need" : "Buy"} <Price n={tryOn.price} /></Btn>}</div>}
      </section>
      <section className="card sliders">
        {([["ears", "Ears", ["Discreet", "Satellite dish"]], ["horns", "Horns", ["Stubby", "Fire hazard"]], ["cheeks", "Cheeks", ["Pale", "Very flattered"]]] as const).map(([k, name, [a, b]]) => (
          <label key={k}><b>{name}</b><Slider bubble={false} aria-label={`${name} size`} value={g.body[k]} onChange={(_, v) => body(k, v as number)} /><small><span>{a}</span><span>{b}</span></small></label>
        ))}
      </section>
      <Segments id="slot" value={slot} onChange={(s) => { setSlot(s); setTryOn(null); }} options={SLOTS} />
      <div className="wardrobe">
        {ITEMS.filter((i) => i.slot === slot).map((i, n) => {
          const own = has(i), worn = g.outfit[slot] === i.id && !tryOn;
          return (
            <motion.button key={i.id} className={`garment ${worn ? "worn" : ""} ${tryOn?.id === i.id ? "trying" : ""}`} aria-pressed={worn} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...pop, delay: n * 0.03 }}
              onClick={() => { play("tick"); buzz(6); if (own) { setTryOn(null); g.wear(i.id); } else setTryOn(tryOn?.id === i.id ? null : i); }}>
              <span className="garment-pic">{slot === "back" ? <Backdrop id={i.id} /> : <Pip bust size={104} gaze={false} look={{ outfit: { ...g.outfit, [slot]: i.id, ...(slot === "eyes" || slot === "neck" ? { head: "bare" } : {}) }, body: { ears: 40, horns: 40, cheeks: 50 } }} />}</span>
              <b>{i.name}</b><span className="garment-tag">{worn ? <><Check size={16} /> Wearing</> : own ? "Wear" : i.plus ? <><Lock size={15} /> Gold Cape</> : <Price n={i.price} size={17} />}</span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

function Supplies() {
  const g = useGame(), nav = useNav();
  const now = useNow(1000);
  const plus = isPlus(g, now), { hearts, nextIn } = heartsNow(g, now);
  const [busy, setBusy] = useState("");
  const buy = (w: "hearts" | "stopLoss" | "boost", msg: string) => { if (g.buy(w)) { play("coin"); confetti(0.35); nav.open({ toast: msg }); } };
  const pay = async (id: string) => { setBusy(id); try { location.assign((await checkout(id)).url); } catch (e) { nav.open({ toast: (e as Error).message }); setBusy(""); } };
  const boosted = g.boostUntil > now;
  const paid = nav.status?.pay && nav.status.pay !== "off";
  return (
    <>
      <section className="card"><h2>Stay in the game</h2>
        <Row icon={<Heart size={38} />} name="Full hearts" line={plus ? "Unlimited with your cape." : hearts >= MAX_HEARTS ? "You're already full." : `${hearts} of ${MAX_HEARTS} left. Next one in ${clock(nextIn)}.`}><Btn small disabled={plus || hearts >= MAX_HEARTS || g.cheddar < PRICES.hearts} onClick={() => buy("hearts", "Hearts refilled.")}><Price n={PRICES.hearts} /></Btn></Row>
        <Row icon={<Shield size={38} />} name="Stop-loss" line={`Saves your streak if you miss a day. You hold ${g.stopLoss} of 3.`}><Btn small disabled={g.stopLoss >= 3 || g.cheddar < PRICES.stopLoss} onClick={() => buy("stopLoss", "Stop-loss set. Your streak is protected.")}><Price n={PRICES.stopLoss} /></Btn></Row>
        <Row icon={<Bolt size={38} />} name="2× leverage" line={boosted ? `Double XP for ${clock(g.boostUntil - now)}.` : "Double XP for 15 minutes. No margin calls."}><Btn small disabled={g.cheddar < PRICES.boost} onClick={() => buy("boost", "Double XP is on for 15 minutes.")}><Price n={PRICES.boost} /></Btn></Row>
      </section>
      <section className="card"><h2>Get more cheddar</h2>
        <DailyChest />
        {!plus && <Row icon={<PlayIcon size={34} color="var(--accent)" />} name="Watch an ad" line={adsLeft(g) ? `15 seconds for 25 cheddar. ${adsLeft(g)} left today.` : "That's all for today. More tomorrow."}><Btn small tone="white" disabled={!adsLeft(g)} onClick={() => void watchAd("cheddar")}>Watch</Btn></Row>}
        {!plus && <Row icon={<Bolt size={36} />} name="Double XP" line="Watch an ad and learn twice as fast for 10 minutes."><Btn small tone="white" disabled={!adsLeft(g)} onClick={() => void watchAd("boost")}>Watch</Btn></Row>}
        <Row icon={<Dumbbell size={36} color="var(--up)" />} name="Review" line="Eight questions on what you're about to forget. Earns cheddar and a heart."><Btn small tone="good" onClick={() => nav.start({ mode: "practice" })}>Review</Btn></Row>
        <Row icon={<Check size={36} color="var(--ter)" />} name="Daily quests" line="Three new ones every morning."><Btn small tone="white" onClick={() => nav.open({ quests: true })}>View</Btn></Row>
      </section>
      {paid && !g.kid && <section className="card"><h2>Buy cheddar</h2>{nav.status!.pay === "test" && <p className="muted">Stripe test mode. No real money moves.</p>}<div className="packs">{PACKS.map((p, i) => <div key={p.id} className="pack"><span className={`pile pile-${i}`}>{Array.from({ length: i + 1 }, (_, k) => <Cheddar key={k} size={34} />)}</span><b className="num">{p.cheddar}</b><small>{p.name}</small><Btn small full disabled={!!busy} onClick={() => void pay(p.id)}>{busy === p.id ? "Opening" : `$${p.usd}`}</Btn></div>)}</div></section>}
      {!plus && <section className="card promo"><Pip bust size={96} gaze={false} mood="smug" look={{ outfit: { ...g.outfit, head: "crown" }, body: g.body }} /><div><h2>Never run out of hearts</h2><p>Heroes with a cape don't get margin calls.</p><Btn small tone="blue" onClick={() => nav.open({ paywall: true })}><Cape size={20} /> See the capes</Btn></div></section>}
    </>
  );
}
const Row = ({ icon, name, line, children }: { icon: React.ReactNode; name: string; line: string; children: React.ReactNode }) => <div className="quest"><span className="row-icon">{icon}</span><div><b>{name}</b><p className="muted">{line}</p></div>{children}</div>;
