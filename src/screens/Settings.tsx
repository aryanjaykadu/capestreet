import { useState } from "react";
import { Slider } from "../m3/Slider";
import { useGame, type PaletteId } from "../store";
import { PALETTES, lookOf, roles } from "../theme";
import { buzz, play, setJuice } from "../lib/juice";
import { useNav } from "../nav";
import { useHero } from "../hero/store";
import { BrainCard } from "../ai/BrainCard";
import { BackupRow } from "../look/BackupRow";
import { IconPicker, InstallRow } from "../look/IconPicker";
import { Btn, Segments, Sheet, Toggle } from "../components/ui";

export function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const g = useGame(), s = g.settings, hero = useHero();
  const [sure, setSure] = useState(false);
  const [name, setName] = useState<string | null>(null);
  return (
    <Sheet open={open} onClose={() => { setSure(false); onClose(); }} title="Settings" wide>
      <div className="settings">
        <section><h3>Colors</h3><div className="palettes">{([...Object.keys(PALETTES), "own"] as PaletteId[]).map((id) => { const p = lookOf(id, s.own), c = roles(p, false); return <button key={id} className={s.palette === id ? "on" : ""} aria-pressed={s.palette === id} onClick={() => { g.tune({ palette: id }); play("tick"); buzz(8); }}><span className="dye"><i style={{ background: c.primary }} /><i style={{ background: c.primaryContainer }} /><i style={{ background: c.tertiaryContainer }} /></span>{p.name}</button>; })}</div>
          {s.palette === "own" && <div className="hue-pick"><Slider size="m" aria-label="Your colour" value={s.own} min={0} max={359} bubble={false} onChange={(_, own) => g.tune({ own })} /><p className="muted">Drag to mix your own. Google's colour engine works out every shade from this one hue, and keeps the text readable.</p></div>}
          <Segments id="mode" value={s.mode} onChange={(mode) => g.tune({ mode })} options={[{ id: "light", label: "Light" }, { id: "dark", label: "Dark" }, { id: "auto", label: "Auto" }]} /></section>
        <section><h3>App icon</h3><IconPicker /></section>
        <section><h3>Install</h3><InstallRow /></section>
        <section><h3>Learning</h3><label className="set-row"><span>Gut check<small>Say how sure you are when you answer</small></span><Toggle checked={s.gut} onChange={(gut) => { g.tune({ gut }); play("tick"); }} /></label></section>
        <section><h3>AI on this device</h3><BrainCard compact /></section>
        <section><h3>Sound</h3><label className="set-row"><span>Volume</span><Slider aria-label="Volume" value={Math.round(s.volume * 100)} onChange={(_, v) => { const volume = (v as number) / 100; setJuice({ ...s, volume }); g.tune({ volume }); }} onChangeCommitted={() => play("right")} /></label></section>
        <section><h3>Feel</h3>
          <label className="set-row"><span>Haptics<small>Buzzes on Android, taps on iPhone</small></span><Toggle checked={s.haptics} onChange={(haptics) => { g.tune({ haptics }); if (haptics) buzz(20); play("tick"); }} /></label>
          <label className="set-row"><span>Calm mode<small>No confetti, gentler motion</small></span><Toggle checked={s.calm} onChange={(calm) => { g.tune({ calm }); play("tick"); }} /></label></section>
        <section><h3>Daily goal</h3><label className="set-row"><span className="num">{s.goal} XP</span><Slider aria-label="Daily XP goal" value={s.goal} min={10} max={100} step={5} onChange={(_, v) => { play("tick"); g.tune({ goal: v as number }); }} /></label></section>
        <section><h3>Hero name</h3><label className="fund-input"><input value={name ?? hero.name} maxLength={22} aria-label="Hero name" onChange={(e) => setName(e.target.value)} onBlur={() => { if (name?.trim()) hero.rename(name.trim()); setName(null); }} /></label></section>
        <section><h3>Backup</h3><BackupRow /></section>
        <section><h3>Danger zone</h3>{sure ? <><p>This erases every level, coin and hat on this device. It can't be undone.</p><div className="two"><Btn full tone="bad" onClick={() => { g.reset(); setSure(false); onClose(); useNav.getState().go("learn"); }}>Erase everything</Btn><Btn full tone="white" onClick={() => setSure(false)}>Keep it</Btn></div></> : <Btn small tone="white" onClick={() => setSure(true)}>Reset progress</Btn>}</section>
        <p className="muted">Cape Street teaches ideas, not what to buy. Nothing here is financial advice. Your progress is saved on this device only.</p>
      </div>
    </Sheet>
  );
}
