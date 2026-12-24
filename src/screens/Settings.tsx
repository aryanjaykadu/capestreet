import { useEffect, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { create } from "zustand";
import { sweep } from "../components/Fly";
import { Slider } from "../m3/Slider";
import { Item, List } from "../m3/kit";
import { useGame, type PaletteId } from "../store";
import { SignInPanel } from "../people/SignIn";
import { PALETTES, loadMix, lookOf, rolesFor } from "../theme";
import { play, setJuice, startMusic, stopMusic } from "../lib/juice";
import { canBuzz, feel, inAndroid } from "../lib/haptics";
import { KITS, type Kit, type Sound as SoundName } from "../lib/foley/kits";
import { useNav } from "../nav";
import { useHero } from "../hero/store";
import { Hero } from "../hero/Hero";
import { BrainCard } from "../ai/BrainCard";
import { BackupRow } from "../look/BackupRow";
import { IconPicker, InstallRow } from "../look/IconPicker";
import { Btn, IconBtn, Segments, Sheet, Toggle, glide } from "../components/ui";
import { Back, Bolt, Brain, Case, Close, Gear, Lock, Next, People, Shield, Star } from "../components/Icons";
import { Globe, LanguageList } from "../i18n/Picker";
import { languageOf } from "../i18n";
import { canLock, edit, lock, removePerson, signOut, useMe } from "../people/people";
import { leaveCloud, push, session, wipe } from "../people/cloud";
import { Legal, type Paper } from "../people/Legal";
import { EditProfile } from "./Profile";
import { GrownPage } from "../grown/Grown";
import { capeOf } from "../store";
import "../people/people.css";

type Page = "home" | "grown" | "profile" | "language" | "look" | "sound" | "learn" | "ai" | "data" | "about";
const usePage = create<{ at: Page }>()(() => ({ at: "home" }));
export const openSettings = (at: Page = "home") => { usePage.setState({ at }); useNav.getState().open({ settings: true }); };
const TITLE: Record<Page, string> = { home: "Settings", grown: "Grown-ups", profile: "Profile and sign-in", language: "Language", look: "Look", sound: "Sound and haptics", learn: "Learning", ai: "AI on this device", data: "Backup and storage", about: "About" };
const Note = () => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 17V5l10-2v12" /><circle cx="6.500" cy="17" r="2.500" fill="currentColor" /><circle cx="16.500" cy="15" r="2.500" fill="currentColor" /></svg>, Paint = () => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1.500 0 2-1 1.500-2.200-.6-1.400.2-2.800 1.800-2.800H18a3 3 0 0 0 3-3c0-5.500-4-10-9-10Z" fill="none" stroke="currentColor" strokeWidth="2.300" /><path d="M7.500 12v.010M9.500 8v.010M14.500 8v.010" stroke="currentColor" strokeWidth="3.200" strokeLinecap="round" /></svg>;

export function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const at = usePage((p) => p.at), go = (p: Page) => { play(p === "home" ? "close" : "open"); usePage.setState({ at: p }); }, done = () => { stopMusic(); onClose(); setTimeout(() => usePage.setState({ at: "home" }), 300); };
  const View = { home: Home, grown: GrownPage, profile: Account, language: LanguageList, look: Look, sound: Sound, learn: Learning, ai: () => <BrainCard compact />, data: BackupRow, about: About }[at];
  return (
    <Sheet open={open} onClose={done} wide>
      <header className="sheet-head"><span className="set-title">{at !== "home" && <IconBtn label="Back to settings" tone="standard" onClick={() => { stopMusic(); go("home"); }}><Back size={22} /></IconBtn>}<h2>{TITLE[at]}</h2></span><IconBtn label="Close" onClick={done}><Close size={20} /></IconBtn></header>
      <AnimatePresence mode="popLayout" initial={false}><motion.div key={at} className="set-page" initial={{ opacity: 0, x: at === "home" ? -44 : 44 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: at === "home" ? 44 : -44, transition: { duration: 0.1 } }} transition={glide}><View go={go} /></motion.div></AnimatePresence>
    </Sheet>
  );
}
const Go = <Next size={20} />;
function Home({ go }: { go: (p: Page) => void }) {
  const s = useGame((g) => g.settings), who = useMe(), hero = useHero(), row = (p: Page, icon: ReactNode, line: ReactNode) => <Item icon={icon} label={TITLE[p]} line={line} end={Go} onClick={() => go(p)} />;
  return <><List><Item icon={<Hero look={hero.look} size={40} bust still />} label={<span translate="no">{hero.name}</span>} line={who?.email ?? (who?.guest ? "Guest on this device" : "Profile on this device")} end={Go} onClick={() => go("profile")} /></List>
    <List>{row("language", <Globe />, <span lang={languageOf(s.lang).code}>{languageOf(s.lang).name}</span>)}{row("look", <Paint />, "Colours, dark mode and app icon")}{row("sound", <Note />, "Effects, music and vibration")}{row("learn", <Bolt size={22} />, "Daily goal, gut check, calm mode")}</List>
    <List>{row("grown", <People size={22} />, "Time limits and a safe mode for children")}{row("ai", <Brain size={22} />, "Models that run without the internet")}{row("data", <Shield size={22} />, "Save a copy or move to another device")}{row("about", <Star size={22} />, "Privacy, terms and version")}</List></>;
}

function Account() {
  const who = useMe(), nav = useNav(), [editing, setEditing] = useState(false), [sure, setSure] = useState(false), [can, setCan] = useState<boolean | null>(null), s = session();
  if (can === null) void canLock().then(setCan);
  if (!who) return null;
  const out = async () => { if (s) { await push().catch(() => false); await leaveCloud(); } if (!signOut()) nav.open({ toast: "This device is out of room, so nothing was changed." }); };
  return <>
    <List><Item icon={<Gear size={22} />} label="Edit profile" line={<span translate="no">@{who.handle}</span>} end={Go} onClick={() => setEditing(true)} />
      {(can || who.key) && <Item icon={<Lock size={20} />} label="Lock this profile" line="Ask for this device's face, fingerprint or PIN" end={<Toggle label="Lock this profile" checked={!!who.key} onChange={(v) => { if (!v) edit({ key: undefined }); else void lock().then((ok) => { if (!ok) nav.open({ toast: "The lock wasn't set up." }); }); }} />} />}</List>
    <SignInPanel />
    <List><Item icon={<People size={22} />} label="Switch profile" line="Everyone keeps their own progress" onClick={() => void out()} /><Item icon={<Case size={22} />} label="Sign out" line="Your progress stays here for when you're back" onClick={() => void out()} /></List>
    {sure ? <section className="lang-deep"><h3>Delete this profile?</h3><p>Every level, coin, trade and chat goes with it{s ? ", here and in the cloud" : ""}. It can't be undone.</p><div className="two"><Btn full tone="bad" onClick={() => void wipe().then(() => removePerson(who.id)).catch((e) => nav.open({ toast: (e as Error).message }))}>Delete it</Btn><Btn full tone="white" onClick={() => setSure(false)}>Keep it</Btn></div></section> : <List><Item bad label="Delete profile" line="Removes everything about you from this device" onClick={() => setSure(true)} /></List>}
    <EditProfile open={editing} onClose={() => setEditing(false)} /></>;
}

function Look() {
  const g = useGame(), s = g.settings, [, ready] = useState(false);
  useEffect(() => { void loadMix().then(() => ready(true)); }, []);
  return <><section><div className="palettes">{([...Object.keys(PALETTES), "own"] as PaletteId[]).map((id) => { const p = lookOf(id, s.own), c = rolesFor(id, s.own, false); return <button key={id} className={s.palette === id ? "on" : ""} aria-pressed={s.palette === id} onClick={() => { play("pop"); sweep(() => flushSync(() => g.tune({ palette: id }))); }}><span className="dye"><i style={{ background: c.primary }} /><i style={{ background: c.primaryContainer }} /><i style={{ background: c.tertiaryContainer }} /></span>{p.name}</button>; })}</div>
    {s.palette === "own" && <div className="hue-pick"><Slider size="m" aria-label="Your colour" value={s.own} min={0} max={359} bubble={false} onChange={(_, own) => g.tune({ own })} /><p className="muted">Drag to mix your own. Google's colour engine works out every shade from this one hue, and keeps the text readable.</p></div>}
    <Segments id="mode" value={s.mode} onChange={(mode) => sweep(() => flushSync(() => g.tune({ mode })))} options={[{ id: "light", label: "Light" }, { id: "dark", label: "Dark" }, { id: "auto", label: "Auto" }]} /></section>
    <h3>Style</h3><Segments value={s.skin} onChange={(skin) => sweep(() => flushSync(() => g.tune({ skin })))} options={[{ id: "auto", label: "Auto" }, { id: "material", label: "Material" }, { id: "glass", label: "Glass" }]} /><p className="muted">Auto uses Google's Material on Android and computers, and glass on iPhone and iPad.</p>
    <List><Item label="Old film" line="Everything in black and white, like a 1920s cartoon" end={<Toggle label="Old film" checked={!!s.film} onChange={(film) => { g.tune({ film }); play(film ? "on" : "off"); }} />} /></List>
    <Sky />
    <h3>App icon</h3><section><IconPicker /></section><h3>Install</h3><section><InstallRow /></section></>;
}

/** The Cosmic Cape's own weather machine. */
function Sky() {
  const g = useGame(), s = g.settings, on = capeOf(g) === 3; if (g.kid) return null;
  return <><h3>Sky over your street</h3>{on ? <><Segments value={s.sky === undefined ? "real" : String(s.sky)} onChange={(v) => { play("tick"); g.tune({ sky: v === "real" ? undefined : Number(v) }); }} options={[{ id: "real", label: "Real" }, { id: "6.5", label: "Dawn" }, { id: "12", label: "Noon" }, { id: "18.2", label: "Sunset" }, { id: "22", label: "Night" }]} /><Segments value={s.air ?? "real"} onChange={(v) => { play("tick"); g.tune({ air: v === "real" ? undefined : v }); }} options={[{ id: "real", label: "How I play" }, { id: "clear", label: "Clear" }, { id: "rain", label: "Rain" }, { id: "snow", label: "Snow" }]} /></> : <List><Item label="Choose the time and the weather" line="Comes with the Cosmic Cape" end={<Lock size={18} />} onClick={() => useNav.getState().open({ settings: false, paywall: true })} /></List>}</>;
}

const PADS: [SoundName, string][] = [["tap", "Tap"], ["right", "Right"], ["wrong", "Wrong"], ["coin", "Coin"], ["star", "Star"], ["buy", "Buy"], ["sell", "Sell"], ["bell", "Opening bell"], ["slice", "Slice"], ["slam", "Slam"], ["burst", "Firework"], ["foe", "Match found"], ["heart", "Heart"], ["unlock", "Unlock"], ["win", "Win"], ["level", "Level up"], ["rank", "Rank up"], ["growl", "Grizz"], ["thunder", "Thunder"], ["squeak", "Pip"]];
function Sound() {
  const g = useGame(), s = g.settings, live = (p: Partial<typeof s>) => { setJuice({ ...s, ...p }); g.tune(p); };
  return <><section className="card"><label className="set-row"><span>Effects</span><Slider aria-label="Effects volume" size="s" value={Math.round(s.volume * 100)} onChange={(_, v) => live({ volume: v / 100 })} onChangeCommitted={() => play("win")} /></label>
    <label className="set-row"><span>Music<small>Plays in games</small></span><Slider aria-label="Music volume" size="s" value={Math.round(s.music * 100)} onChange={(_, v) => { live({ music: v / 100 }); if (v) startMusic("street"); }} /></label></section>
    <h3>Made of</h3><div className="kit-row" role="radiogroup" aria-label="Sound style">{(Object.keys(KITS) as Kit[]).map((k) => <button key={k} role="radio" aria-checked={(s.kit ?? "toybox") === k} className={`kit ripple ${(s.kit ?? "toybox") === k ? "on" : ""}`} onClick={() => { live({ kit: k }); setTimeout(() => play("right"), 90); setTimeout(() => play("coin"), 620); }}><b>{KITS[k].name}</b><small>{KITS[k].say}</small></button>)}</div>
    <section className="card"><label className="set-row"><span>Haptics<small>{canBuzz() ? "Vibration patterns, from a tick to a slam" : "This browser can't vibrate. Our phone app can."}</small></span><Toggle checked={s.haptics} onChange={(haptics) => { live({ haptics }); if (haptics) feel("on"); }} /></label>
      {s.haptics && <label className="set-row"><span>Strength</span><Slider aria-label="Haptic strength" size="s" min={20} step={10} value={Math.round(s.buzz * 100)} onChange={(_, v) => live({ buzz: v / 100 })} onChangeCommitted={() => feel("slam")} /></label>}</section>
    <h3>Try them</h3><div className="set-pad">{PADS.map(([f, n]) => <button key={f} className="ripple" onClick={() => play(f)}>{n}</button>)}</div></>;
}

function Learning() {
  const g = useGame(), s = g.settings;
  return <><section className="card"><label className="set-row"><span className="num">{s.goal} XP<small>Every day</small></span><Slider aria-label="Daily XP goal" size="s" value={s.goal} min={10} max={100} step={5} onChange={(_, v) => g.tune({ goal: v })} /></label></section>
    <List><Item label="Gut check" line="Say how sure you are when you answer" end={<Toggle label="Gut check" checked={s.gut} onChange={(gut) => g.tune({ gut })} />} /><Item label="Calm mode" line="No confetti, gentler motion" end={<Toggle label="Calm mode" checked={s.calm} onChange={(calm) => g.tune({ calm })} />} />{inAndroid() && <Item label="Evening reminder" line="Only when today's goal isn't done" end={<Toggle label="Evening reminder" checked={!!s.remind} onChange={(remind) => g.tune({ remind })} />} />}</List></>;
}

function About() {
  const g = useGame(), [paper, setPaper] = useState<Paper | null>(null), [sure, setSure] = useState(false);
  return <><List><Item label="Privacy notes" end={Go} onClick={() => setPaper("privacy")} /><Item label="Terms" end={Go} onClick={() => setPaper("terms")} /><Item label="Made with open source" line="Google Material, React, Transformers.js, FSRS and more" end={Go} onClick={() => window.open("https://capestreet.vercel.app/licences.txt", "_blank", "noopener")} /></List>
    <p className="muted">Cape Street teaches ideas, not what to buy. Nothing here is financial advice.</p>
    <p className="muted" translate="no">© 2026 Cape Street. All rights reserved.</p>
    {sure ? <section className="lang-deep"><h3>Start again from zero?</h3><p>This erases your levels, coins and hats, and keeps your profile. It can't be undone.</p><div className="two"><Btn full tone="bad" onClick={() => { g.reset(); setSure(false); useNav.getState().open({ settings: false }); useNav.getState().go("learn"); }}>Erase it all</Btn><Btn full tone="white" onClick={() => setSure(false)}>Keep it</Btn></div></section> : <Btn small tone="ghost" onClick={() => setSure(true)}>Reset progress</Btn>}
    <Legal paper={paper} onClose={() => setPaper(null)} /></>;
}
