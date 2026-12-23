import { useRef, useState, type ReactNode } from "react";
import { Slider } from "../m3/Slider";
import { motion } from "motion/react";
import { Btn, Price, Segments, Sheet } from "../components/ui";
import { Check, Chip } from "../components/Icons";
import { levelOf, titleFor } from "../data/items";
import { buzz, confetti, isCalm, play } from "../lib/juice";
import { useNav } from "../nav";
import { useGame } from "../store";
import { EMBLEM } from "./art";
import { Hero, type Mood } from "./Hero";
import { HoloCard } from "./HoloCard";
import { PhotoSheet } from "./PhotoSheet";
import { cardPng } from "./savePng";
import { canWear, useHero } from "./store";
import { Chibi } from "./Chibi";
import { HATS, LEGENDS } from "./legends";
import { BACKGROUNDS, BROWS, CAPES, EMBLEMS, EXTRAS, EYES, EYE_COLORS, FABRICS, FACIAL, GLASSES, HAIR_COLORS, HAIR_STYLES, METALS, MOUTHS, POSES, SKINS, SUITS, randomLook, type HeroLook, type Opt, type Suit } from "./types";

export { HoloCard } from "./HoloCard";
type TabId = "legend" | "suit" | "hair" | "face" | "gear";

function Swatches({ label, value, list, onPick }: { label: string; value: string; list: string[]; onPick: (c: string) => void }) {
  const own = !list.some((c) => c.toLowerCase() === value.toLowerCase());
  return (
    <div className="hero-field"><h3>{label}</h3>
      <div className="hero-swatches" role="group" aria-label={label}>
        {list.map((c, i) => <button key={c} aria-label={`${label} ${i + 1}`} aria-pressed={c.toLowerCase() === value.toLowerCase()} style={{ background: c }} onClick={() => { onPick(c); play("tick"); buzz(6); }} />)}
        <label className="hero-own" data-on={own} style={own ? { background: value } : undefined}><input type="color" aria-label={`Custom ${label.toLowerCase()}`} value={value} onChange={(e) => onPick(e.target.value)} />{!own && <span aria-hidden>+</span>}</label>
      </div>
    </div>
  );
}

function Thumbs({ label, list, value, draw, onPick }: { label: string; list: Opt[]; value: string; draw: (id: string) => ReactNode; onPick: (id: string) => void }) {
  return (
    <div className="hero-field"><h3>{label}</h3>
      <div className="hero-thumbs" role="group" aria-label={label}>
        {list.map((x) => <button key={x.id} className="hero-thumb" aria-pressed={x.id === value} onClick={() => { onPick(x.id); play("tap"); buzz(8); }}>{draw(x.id)}<span>{x.name}</span></button>)}
      </div>
    </div>
  );
}

function Slide({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return <div className="hero-slide"><span>{label}</span><Slider aria-label={label} min={0} max={1} step={0.02} value={value} onChange={(_, v) => onChange(v as number)} onChangeCommitted={() => { play("tick"); buzz(6); }} /></div>;
}

export function Studio() {
  const { look, name, owned, set, rename, suitUp, buySuit, become } = useHero();
  const g = useGame(), nav = useNav();
  const [tab, setTab] = useState<TabId>("suit"), [photo, setPhoto] = useState(false), [buying, setBuying] = useState<Suit | null>(null);
  const [mood, setMood] = useState<Mood>("idle"), [undo, setUndo] = useState<HeroLook | null>(null), [saving, setSaving] = useState(false);
  const stage = useRef<HTMLDivElement>(null), timer = useRef(0);
  const level = levelOf(g.xp).level, title = titleFor(level);

  const cheer = (m: Mood = "happy", ms = 1300) => { clearTimeout(timer.current); setMood(m); timer.current = window.setTimeout(() => setMood("idle"), ms); };
  const pick = (p: Partial<HeroLook>) => { set(p); setUndo(null); };
  const bust = (p: Partial<HeroLook>) => <Hero look={{ ...look, ...p }} size={72} bust still />;
  const wear = (s: Suit) => {
    if (suitUp(s.id)) { setUndo(null); play("squeak"); buzz(12); cheer("smug"); return; }
    play("tick");
    if (s.plus) nav.open({ paywall: true }); else setBuying(s);
  };
  const shuffle = () => { setUndo(look); set(randomLook(SUITS.filter((s) => canWear(s.id, owned)).map((s) => s.id))); play("squeak"); buzz([8, 30, 8]); cheer("shock", 700); };
  const save = async () => {
    const svg = stage.current?.querySelector<SVGSVGElement>(".hero-card-art svg");
    if (!svg || saving) return;
    setSaving(true);
    try {
      const url = URL.createObjectURL(await cardPng(svg, look, name || "Hero", level, title)), a = document.createElement("a");
      a.href = url; a.download = `${(name || "hero").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "hero"}-card.png`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      play("coin"); nav.open({ toast: "Card saved as a picture." });
    } catch { play("wrong"); nav.open({ toast: "Couldn't make the picture. Try again." }); }
    setSaving(false);
  };

  return (
    <div className="page hero-page">
      <header className="page-head"><div><h1>Your hero</h1><p>This is you, everywhere on Cape Street.</p></div></header>
      <div className="hero-studio">
        <section className="hero-stage" ref={stage} aria-label="Hero card">
          <HoloCard look={look} name={name} level={level} title={title} mood={mood} width={290} onTap={() => { cheer(); play("squeak"); buzz(8); }} />
          <div className="hero-actions">
            <Btn onClick={() => { play("tap"); setPhoto(true); }}>Upload a photo</Btn>
            <Btn tone="white" onClick={shuffle}>Shuffle</Btn>
            <Btn tone="white" disabled={saving} onClick={() => void save()}>Save card</Btn>
          </div>
          {undo && <Btn small tone="ghost" onClick={() => { set(undo); setUndo(null); play("tick"); }}>Bring back my last look</Btn>}
        </section>

        <section className="card hero-panel">
          <label className="hero-name"><span>Codename</span><input value={name} maxLength={22} onChange={(e) => rename(e.target.value)} placeholder="Captain Compound" autoComplete="off" spellCheck={false} /></label>
          <Segments id="hero-tab" value={tab} onChange={setTab} options={[{ id: "legend", label: "Legends" }, { id: "suit", label: "Suit" }, { id: "hair", label: "Hair" }, { id: "face", label: "Face" }, { id: "gear", label: "Gear" }]} />
          <motion.div key={tab} className="hero-fields" initial={isCalm() ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
            {tab === "legend" && <div className="hero-field"><h3>Straight out of old stories</h3><div className="hero-legends">{LEGENDS.map((l) => { const mine = !l.price || owned.includes(`legend:${l.id}`), on = look.extra === l.look.extra, worn = { ...look, ...l.look }; return <button key={l.id} aria-pressed={on} disabled={!mine && g.cheddar < l.price} onClick={() => { setUndo(look); if (become(l.id)) { play(mine ? "pop" : "coin"); buzz("select"); cheer("happy", 1200); if (!mine) confetti(0.5); } }}><Chibi look={worn} pose="hover" size={84} /><span><b>{l.name}</b><small>{l.from}</small><i>{l.line}</i></span>{on ? <em className="hero-tag"><Check size={14} /></em> : !mine && <em className="hero-tag"><Price n={l.price} size={15} /></em>}</button>; })}</div><p className="muted">These tales belong to everyone now. The drawings are ours.</p></div>}
            {tab === "suit" && <>
              <div className="hero-field"><h3>Suits</h3><div className="hero-suits" role="group" aria-label="Suits">
                {SUITS.map((s) => { const ok = canWear(s.id, owned), on = look.suit === s.id; return (
                  <button key={s.id} className="hero-thumb" aria-pressed={on} onClick={() => wear(s)}>
                    <Hero look={{ ...look, suit: s.id, suitColor: s.base, trim: s.trim, capeColor: s.cape, pose: "stand" }} size={92} still />
                    <span>{s.name}</span>{on ? <em className="hero-tag"><Check size={14} /></em> : ok ? null : s.plus ? <em className="hero-tag"><Chip size={18} /></em> : <em className="hero-tag"><Price n={s.price} size={15} /></em>}
                  </button>); })}
              </div></div>
              <Swatches label="Suit color" value={look.suitColor} list={FABRICS} onPick={(suitColor) => pick({ suitColor })} />
              <Swatches label="Trim" value={look.trim} list={[...METALS, "#F3D27A", "#FFFFFF"]} onPick={(trim) => pick({ trim })} />
              <div className="hero-field"><h3>Emblem</h3><div className="hero-emblems" role="group" aria-label="Emblem">{EMBLEMS.map((x) => <button key={x.id} aria-label={x.name} title={x.name} aria-pressed={look.emblem === x.id} onClick={() => { pick({ emblem: x.id }); play("tap"); buzz(8); }}><svg width="30" height="30" viewBox="-20 -20 40 40" aria-hidden><path d={EMBLEM[x.id]} fillRule="evenodd" fill="currentColor" /></svg></button>)}</div></div>
            </>}
            {tab === "hair" && <>
              <Thumbs label="Style" list={HAIR_STYLES} value={look.hairStyle} draw={(hairStyle) => bust({ hairStyle, extra: "none" })} onPick={(hairStyle) => pick({ hairStyle })} />
              <Swatches label={look.hairStyle === "hijab" ? "Fabric" : "Hair color"} value={look.hair} list={HAIR_COLORS} onPick={(hair) => pick({ hair })} />
              <Slide label="Volume" value={look.volume ?? 0.5} onChange={(volume) => pick({ volume })} />
              <Thumbs label="Facial hair" list={FACIAL} value={look.facial} draw={(facial) => bust({ facial })} onPick={(facial) => pick({ facial })} />
            </>}
            {tab === "face" && <>
              <Swatches label="Skin" value={look.skin} list={SKINS} onPick={(skin) => pick({ skin })} />
              <Thumbs label="Eyes" list={EYES} value={look.eyes} draw={(eyes) => bust({ eyes, glasses: "none" })} onPick={(eyes) => pick({ eyes })} />
              <Swatches label="Eye color" value={look.eyeColor ?? EYE_COLORS[0]} list={EYE_COLORS} onPick={(eyeColor) => pick({ eyeColor, ...(["bright", "focus", "wide"].includes(look.eyes) ? {} : { eyes: "bright" }) })} />
              <Thumbs label="Mouth" list={MOUTHS} value={look.mouth} draw={(mouth) => bust({ mouth })} onPick={(mouth) => pick({ mouth })} />
              <Thumbs label="Brows" list={BROWS} value={look.brows} draw={(brows) => bust({ brows, glasses: "none" })} onPick={(brows) => pick({ brows })} />
              <Slide label="Head width" value={look.headW} onChange={(headW) => pick({ headW })} />
              <Slide label="Blush" value={look.blush} onChange={(blush) => pick({ blush })} />
              <button className="hero-toggle" role="switch" aria-checked={!!look.freckles} onClick={() => { pick({ freckles: !look.freckles }); play("tick"); buzz(6); }}><span>Freckles</span><i /></button>
            </>}
            {tab === "gear" && <>
              <Thumbs label="Glasses" list={GLASSES} value={look.glasses} draw={(glasses) => bust({ glasses })} onPick={(glasses) => pick({ glasses })} />
              {!["none", "mask"].includes(look.glasses) && <Swatches label="Frame color" value={look.glassesColor} list={METALS} onPick={(glassesColor) => pick({ glassesColor })} />}
              <Thumbs label="Extras" list={[...EXTRAS, ...HATS.filter((h) => LEGENDS.some((l) => l.look.extra === h.id && (!l.price || owned.includes(`legend:${l.id}`))))]} value={look.extra} draw={(extra) => bust({ extra })} onPick={(extra) => pick({ extra })} />
              <Thumbs label="Cape" list={CAPES} value={look.cape} draw={(cape) => <Hero look={{ ...look, cape }} size={72} still />} onPick={(cape) => pick({ cape })} />
              <Swatches label="Cape color" value={look.capeColor} list={FABRICS} onPick={(capeColor) => pick({ capeColor })} />
              <Thumbs label="Pose" list={POSES} value={look.pose ?? "stand"} draw={(pose) => <Hero look={{ ...look, pose }} size={72} still />} onPick={(pose) => pick({ pose })} />
              <Swatches label="Card color" value={look.bg} list={BACKGROUNDS} onPick={(bg) => pick({ bg })} />
            </>}
          </motion.div>
        </section>
      </div>

      <PhotoSheet open={photo} onClose={() => setPhoto(false)} look={look} onUse={(p) => { setUndo(look); set(p); cheer("happy", 2200); play("win"); }} />
      <Sheet open={!!buying} onClose={() => setBuying(null)} title={buying ? `${buying.name} suit` : undefined}>
        {buying && <div className="center-sheet">
          <Hero look={{ ...look, suit: buying.id, suitColor: buying.base, trim: buying.trim, capeColor: buying.cape }} size={220} sticker mood={g.cheddar >= buying.price ? "happy" : "think"} />
          <p>{buying.line}</p>
          {g.cheddar >= buying.price
            ? <Btn full tone="good" onClick={() => { if (buySuit(buying.id)) { play("coin"); buzz([10, 30, 18]); confetti(0.6); cheer(); setUndo(null); setBuying(null); } }}>Buy for <Price n={buying.price} /></Btn>
            : <><Btn full disabled>Costs <Price n={buying.price} /></Btn><p>You need {buying.price - g.cheddar} more. Finish a lesson to earn some.</p></>}
        </div>}
      </Sheet>
    </div>
  );
}
