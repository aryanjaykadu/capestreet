import { useEffect, useState, type ReactNode } from "react";
import { Btn } from "../components/ui";
import { Back, Case, Shield } from "../components/Icons";
import { Item, List } from "../m3/kit";
import { play } from "../lib/juice";
import { useNav } from "../nav";
import { useGame } from "../store";
import { edit, removePerson, useMe, young, type Age } from "./people";
import { arrive } from "./arrive";
import { leaveCloud, mine, newer, push, session, wipe, type Session } from "./cloud";
import { CodeForm } from "./Codes";
import { Mark } from "./Logos";
import { WayList } from "./WayList";
import { LOCAL, NAMES, cloudOn, loadWays, saidYoung, small, type Way } from "./ways";
import "./signin.css";

const AGES: [Age, string][] = [["u10", "Under 10"], ["10", "10 to 12"], ["13", "13 to 17"], ["18", "18 to 24"], ["25", "25 or older"]];
const Full = (p: { children: ReactNode; type?: "button" | "submit"; disabled?: boolean; onClick?: () => void }) => <Btn full {...p} />;

/** Your online account, for Settings: how you're signed in, more ways in, signing out and deleting it. Under-13s only ever see that everything stays on this device. */
export function SignInPanel() {
  const who = useMe(), [, redraw] = useState(0), [form, setForm] = useState<{ by: "phone" | "email"; dry: boolean } | null>(null), [ways, setWays] = useState<Way[] | null>(null), [ask, setAsk] = useState<"out" | "wipe" | "add" | "age" | "in" | null>(null), [busy, setBusy] = useState(false), [bad, setBad] = useState("");
  const s = session(), toast = (t: string) => useNav.getState().open({ toast: t }), again = () => { setForm(null); setAsk(null); setBad(""); redraw((n) => n + 1); };
  useEffect(() => { let on = true; setWays(null); if (s) { void loadWays(); void mine().then((w) => { if (on) { setWays(w); if (!session()) redraw((n) => n + 1); } }).catch(() => {}); } return () => { on = false; }; }, [s?.id, s?.phone, s?.email]);
  if (!who) return null;
  const run = async (f: () => Promise<unknown>) => { setBusy(true); setBad(""); try { await f(); } catch (e) { play("wrong"); setBad((e as Error).message); } setBusy(false); };
  const landed = async (n: Session) => { const was = !!s; if (was) { toast("Added. It opens this account too."); play("unlock"); return again(); } if ((await arrive(n, n.via, {})) === "kept") play("unlock"); again(); };
  const home = <List><Item icon={<Shield size={22} />} label="Saved on this device" line="Your progress stays here and doesn't go online." /></List>;
  const wiping = ask === "wipe" && <section className="lang-deep"><h3>Delete your online account?</h3><p>This deletes your email address or phone number and the copy of your progress that's online. What's on this device stays. It can't be undone.</p><div className="two"><Btn full tone="bad" disabled={busy} onClick={() => void run(async () => { await wipe(); again(); toast("Your online account is gone. Your progress is still on this device."); })}>{busy ? "Deleting" : "Delete it"}</Btn><Btn full tone="white" onClick={again}>Keep it</Btn></div></section>;
  const trouble = bad && <p className="si-bad" role="alert">{bad}</p>;

  if (young(who)) return s ? <>{home}{wiping || <List><Item bad label="Delete my online data" line="Left over from before your age was changed" onClick={() => setAsk("wipe")} /></List>}{trouble}</> : home;
  if (form) return <div className="si-panel"><button type="button" className="si-back" aria-label="Back to the ways to sign in" onClick={() => { play("close"); setForm(null); }}><Back size={22} /></button><CodeForm by={form.by} dry={form.dry} Big={Full} add={!!s} done={landed} /></div>;
  if (!s) {
    if (!cloudOn() && !LOCAL) return home;
    // Nobody sees the ways in until we know they're 13 or older.
    if (ask === "age") return <section className="si-panel"><h3>How old are you?</h3><div className="si-ages">{AGES.map(([age, label]) => <Btn key={age} tone="white" onClick={() => { edit({ age }); useGame.getState().set({ kid: small(age) }); setAsk(small(age) ? null : "in"); }}>{label}</Btn>)}</div></section>;
    if (saidYoung()) return home;
    if (ask === "in") return <section className="si-panel"><h3>Sign in</h3><p className="muted">Your progress comes with you.</p><WayList onForm={(by, dry) => setForm({ by, dry })} /></section>;
    return <List><Item icon={<Shield size={22} />} label={who.cloud ? "Sign in again" : "Sign in to save online"} line={who.cloud ? "You're signed out, so new progress is only on this device." : "Your progress is only on this device. Sign in and it follows you."} onClick={() => setAsk(who.age ? "in" : "age")} /></List>;
  }
  const name = s.email || (s.phone ? `Phone ending ${s.phone.slice(-4)}` : who.name), used = ways ?? (s.via ? [s.via] : []);
  return <><List label="Your account"><Item icon={<Shield size={22} />} label="Signed in" line={<span translate="no">{name}</span>} />
      <Item icon={<Case size={22} />} label="Save online now" line="It also saves by itself while you play" onClick={() => void run(async () => { toast((await push()) ? "Saved. Sign in on any device to carry on." : (await newer()) ? "Another device has newer progress. We'll bring it here in a few minutes." : "Couldn't save just now. Try again in a minute."); })} end={busy && !ask ? <small>Saving</small> : undefined} /></List>
    {used.length > 0 && <div className="si-used"><small>Ways into this account</small>{used.map((w) => <span key={w}><i><Mark way={w} /></i>{NAMES[w] ?? w}</span>)}</div>}
    {ask === "add" ? <section className="si-panel"><h3>Add another way in</h3><p className="muted">Then either one opens this account.</p><WayList add skip={[...used, ...(used.includes("x") || used.includes("twitter") ? (["x", "twitter"] as Way[]) : [])]} onForm={(by, dry) => setForm({ by, dry })} /></section>
      : ask === "out" ? <section className="lang-deep"><h3>Sign out?</h3><p>On your own device, keep your progress here. On someone else's, clear it. Your account has a copy either way.</p>
        <Btn full disabled={busy} onClick={() => void run(async () => { await push().catch(() => false); await leaveCloud(); again(); toast("Signed out. Your progress is still here."); })}>Sign out and keep it here</Btn>
        <Btn full tone="white" disabled={busy} onClick={() => void run(async () => { if (!(await push())) throw new Error("Your latest progress isn't online yet, so we didn't clear it. Try again in a minute."); await leaveCloud(); removePerson(who.id); })}>Sign out and clear this device</Btn><Btn full tone="ghost" onClick={again}>Stay signed in</Btn></section>
      : wiping || <List><Item label="Add another way in" line="So you can still get in if you lose one" onClick={() => setAsk("add")} /><Item label="Sign out" line="Of your online account" onClick={() => setAsk("out")} /><Item bad label="Delete my online data" line="Your account and the copy of your progress" onClick={() => setAsk("wipe")} /></List>}
    {trouble}</>;
}
