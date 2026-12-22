import { useState } from "react";
import Slider from "@mui/material/Slider";
import Switch from "@mui/material/Switch";
import { useGame, type PaletteId } from "../store";
import { PALETTES } from "../theme";
import { buzz, play, setJuice } from "../lib/juice";
import { useNav } from "../nav";
import { useHero } from "../hero/store";
import { BrainCard } from "../ai/BrainCard";
import { Btn, Segments, Sheet } from "../components/ui";
import { Check } from "../components/Icons";

export function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const g = useGame(), s = g.settings, hero = useHero();
  const [sure, setSure] = useState(false);
  const [name, setName] = useState<string | null>(null);
  return (
    <Sheet open={open} onClose={() => { setSure(false); onClose(); }} title="Settings" wide>
      <div className="settings">
        <section><h3>Colours</h3><div className="palettes">{(Object.keys(PALETTES) as PaletteId[]).map((id) => { const p = PALETTES[id]; return <button key={id} className={s.palette === id ? "on" : ""} aria-pressed={s.palette === id} onClick={() => { g.tune({ palette: id }); play("tick"); buzz(8); }}><span style={{ background: `linear-gradient(160deg, ${p.sky[3]}, ${p.sky[1]})` }}><i style={{ background: p.accent }}>{s.palette === id && <Check size={20} color="#fff" />}</i></span><b>{p.name}</b></button>; })}</div>
          <Segments id="mode" value={s.mode} onChange={(mode) => g.tune({ mode })} options={[{ id: "light", label: "Trading hours" }, { id: "dark", label: "After hours" }, { id: "auto", label: "Match device" }]} /></section>
        <section><h3>AI on this device</h3><BrainCard compact /></section>
        <section><h3>Sound</h3><label className="set-row"><span>Volume</span><Slider aria-label="Volume" value={Math.round(s.volume * 100)} onChange={(_, v) => { const volume = (v as number) / 100; setJuice({ ...s, volume }); g.tune({ volume }); }} onChangeCommitted={() => play("right")} /></label></section>
        <section><h3>Feel</h3>
          <label className="set-row"><span>Haptics<small>Buzzes on Android, taps on iPhone</small></span><Switch checked={s.haptics} onChange={(_, haptics) => { g.tune({ haptics }); if (haptics) buzz(20); play("tick"); }} /></label>
          <label className="set-row"><span>Calm mode<small>No confetti, gentler motion</small></span><Switch checked={s.calm} onChange={(_, calm) => { g.tune({ calm }); play("tick"); }} /></label></section>
        <section><h3>Daily goal</h3><label className="set-row"><span className="num">{s.goal} XP</span><Slider aria-label="Daily XP goal" value={s.goal} min={10} max={100} step={5} onChange={(_, v) => { play("tick"); g.tune({ goal: v as number }); }} /></label></section>
        <section><h3>Hero name</h3><label className="fund-input"><input value={name ?? hero.name} maxLength={22} aria-label="Hero name" onChange={(e) => setName(e.target.value)} onBlur={() => { if (name?.trim()) hero.rename(name.trim()); setName(null); }} /></label></section>
        <section><h3>Danger zone</h3>{sure ? <><p>This erases every level, coin and hat on this device. It can't be undone.</p><div className="two"><Btn full tone="bad" onClick={() => { g.reset(); setSure(false); onClose(); useNav.getState().go("learn"); }}>Erase everything</Btn><Btn full tone="white" onClick={() => setSure(false)}>Keep it</Btn></div></> : <Btn small tone="white" onClick={() => setSure(true)}>Reset progress</Btn>}</section>
        <p className="muted">Cape Street teaches ideas, not what to buy. Nothing here is financial advice. Your progress is saved on this device only.</p>
      </div>
    </Sheet>
  );
}
