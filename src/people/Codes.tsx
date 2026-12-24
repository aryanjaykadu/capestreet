import { useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from "react";
import { Segments, useNow } from "../components/ui";
import { Back, Next } from "../components/Icons";
import { TextField } from "../m3/kit";
import { current } from "../i18n";
import { buzz, play } from "../lib/juice";
import { checkCode, sendCode, type Contact, type Session } from "./cloud";
import { goodEmail } from "./people";
import { cleanPhone, digitsOf, findPlaces, fullPhone, hereNow, nameOf, phoneTrouble, showPhone, type Place } from "./phone";
import { useWays } from "./ways";
import "./signin.css";

export type Big = ComponentType<{ children: ReactNode; type?: "button" | "submit"; disabled?: boolean; onClick?: () => void }>;
interface Form { Big: Big; /** Adds this to the account that's open, instead of signing in with it. */ add?: boolean; /** On a developer's computer before it's switched on: nothing is really sent. */ dry?: boolean; done: (s: Session) => Promise<void> | void; }
const WAIT = 60_000, DRY = "Codes aren't switched on yet, so nothing is sent. The steps are in docs/logins.md. Only you see this, because this is your own computer.";

/** Signing in with a code sent to a phone or an email address. */
export function CodeForm({ by, Big, add, dry, done }: Form & { by: "phone" | "email" }) {
  const whatsapp = useWays((w) => w.whatsapp) || !!dry, [home, setHome] = useState<Place>(hereNow), [raw, setRaw] = useState(""), [email, setEmail] = useState(""), [app, setApp] = useState<"sms" | "whatsapp">("sms"), [choosing, setChoosing] = useState(false), [sent, setSent] = useState<{ to: Contact; label: string; at: number } | null>(null), [busy, setBusy] = useState(false), [bad, setBad] = useState("");
  const phone = cleanPhone(raw, home), pickRef = useRef<HTMLButtonElement>(null);
  const run = async (f: () => Promise<void>) => { setBusy(true); setBad(""); try { await f(); } catch (e) { play("wrong"); setBad((e as Error).message); } setBusy(false); };
  const send = (to: Contact, label: string) => run(async () => { if (!dry) await sendCode(to, add); setSent({ to, label, at: Date.now() }); play("sent"); });
  const go = () => {
    if (by === "email") { if (!goodEmail(email)) { play("wrong"); return setBad("That doesn't look like an email address."); } return void send({ email }, email.trim()); }
    const why = phoneTrouble(phone.place, phone.n); if (why) { play("wrong"); return setBad(why); } setHome(phone.place); void send({ phone: fullPhone(phone.place, phone.n), whatsapp: whatsapp && app === "whatsapp" }, showPhone(phone.place, phone.n));
  };
  if (choosing) return <Places at={phone.place} back={() => { setChoosing(false); setTimeout(() => pickRef.current?.focus(), 0); }} pick={(p) => { setHome(p); setRaw(phone.n); setBad(""); setChoosing(false); setTimeout(() => pickRef.current?.focus(), 0); }} />;
  if (sent) return <Enter sent={sent} long={by === "email"} busy={busy} bad={bad} dry={dry} Big={Big} other={() => { setSent(null); setBad(""); }}
    again={(w) => void send(w === undefined ? sent.to : { ...sent.to, whatsapp: w }, sent.label)} swap={whatsapp && by === "phone" ? !sent.to.whatsapp : undefined}
    check={(code) => run(async () => { if (dry) throw new Error("Nothing was sent, so there's no code to check."); await done(await checkCode(sent.to, code, { add, age: Date.now() - sent.at })); })} />;
  return <form className="si-form" noValidate onSubmit={(e) => { e.preventDefault(); if (!busy) go(); }}>
    <h2>{by === "email" ? "What's your email?" : "What's your number?"}</h2><p>{by === "email" ? "We'll send you a code. There's no password." : "We'll send you a six-digit code. Your phone company may charge for texts."}</p>{dry && <p className="si-note">{DRY}</p>}
    {by === "email" ? <TextField label="Email" type="email" value={email} onChange={(v) => { setEmail(v); setBad(""); }} auto="email" error={bad || undefined} focus />
      : <><button ref={pickRef} type="button" className="si-place" aria-label={`Country: ${nameOf(phone.place.id, current().code)}, +${phone.place.dial}. Change`} onClick={() => { play("open"); setChoosing(true); }}><b className="num">+{phone.place.dial}</b><span translate="no">{nameOf(phone.place.id, current().code)}</span><Next size={18} /></button>
        <TextField label="Phone number" type="tel" value={raw} onChange={(v) => { setRaw(v.slice(0, 24)); setBad(""); }} auto="tel" error={bad || undefined} focus />
        {whatsapp && <Segments label="Send the code by" value={app} onChange={setApp} options={[{ id: "sms", label: "Text" }, { id: "whatsapp", label: "WhatsApp" }]} />}</>}
    <Big type="submit" disabled={busy}>{busy ? "Sending" : "Send me a code"}</Big></form>;
}

/** The country list. Search takes a name, in English or the app's language, or a dialling code. */
function Places({ at, pick, back }: { at: Place; pick: (p: Place) => void; back: () => void }) {
  const lang = current().code, [q, setQ] = useState(""), list = useMemo(() => { const l = findPlaces(q, lang); return q ? l : [at, ...l.filter((p) => p.id !== at.id)]; }, [q, lang]);
  return <div className="si-form" onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); back(); } }}><div className="si-head"><button type="button" className="si-back" aria-label="Back to your number" onClick={() => { play("close"); back(); }}><Back size={22} /></button><h2>Choose your country</h2></div>
    <TextField label="Search by name or code" value={q} onChange={setQ} auto="off" focus />
    <ul className="si-places" aria-label="Countries">{list.map((p) => <li key={p.id}><button type="button" aria-current={p.id === at.id || undefined} onClick={() => { play("pop"); pick(p); }}><span translate="no">{nameOf(p.id, lang)}</span><b className="num">+{p.dial}</b></button></li>)}</ul>
    {!list.length && <p role="status">No country matches that.</p>}</div>;
}

function Enter({ sent, long, busy, bad, dry, Big, other, again, swap, check }: { sent: { to: Contact; label: string; at: number }; long: boolean; busy: boolean; bad: string; dry?: boolean; Big: Big; other: () => void; again: (whatsapp?: boolean) => void; /** Offers the other way to send it: true for WhatsApp, false for a text. */ swap?: boolean; check: (code: string) => void }) {
  const [code, setCode] = useState(""), left = Math.max(0, Math.ceil((sent.at + WAIT - useNow(500)) / 1000)), phone = !!sent.to.phone;
  // A wrong code is cleared, so the next try starts clean.
  useEffect(() => { if (bad) setCode(""); }, [bad]);
  const put = (v: string, whole: boolean) => { setCode(v); if (!busy && (whole ? v.length >= 6 : !long && v.length === 6)) check(v); };
  // Chrome on Android can read the code out of the text by itself, when the text names this site.
  useEffect(() => { if (!phone || dry || sent.to.whatsapp || !("OTPCredential" in window)) return; const stop = new AbortController(); navigator.credentials.get({ otp: { transport: ["sms"] }, signal: stop.signal } as never).then((c) => { const v = digitsOf((c as unknown as { code?: string } | null)?.code ?? ""); if (v) put(v, true); }).catch(() => {}); return () => stop.abort(); }, [sent.at]);
  return <form className="si-form" onSubmit={(e) => { e.preventDefault(); if (!busy && code.length >= 6) check(code); }}><h2>{phone ? "Enter your code" : "Check your inbox"}</h2><p>We sent it to <b translate="no">{sent.label}</b>{sent.to.whatsapp ? " on WhatsApp" : ""}. <button type="button" className="si-link" onClick={() => { play("tap"); other(); }}>Change</button></p>{dry && <p className="si-note">{DRY}</p>}
    <CodeBox value={code} max={long ? 10 : 6} bad={!!bad} put={put} />{bad && <p className="si-bad" id="si-why" role="alert">{bad}</p>}
    <Big type="submit" disabled={busy || code.length < 6}>{busy ? "Checking" : "Sign in"}</Big>
    <p className="si-again">{left ? <>You can send another in <span className="num">{left}</span> seconds.</> : <><button type="button" className="si-link" disabled={busy} onClick={() => { play("tap"); again(); }}>Send a new code</button>{swap !== undefined && <button type="button" className="si-link" disabled={busy} onClick={() => { play("tap"); again(swap); }}>{swap ? "Send it by WhatsApp" : "Send it as a text"}</button>}</>}</p>{!phone && <p className="si-again">Nothing there? Look in your spam folder.</p>}</form>;
}

/** One real text box with drawn squares over it, so pasting, autofill and screen readers all work as usual. */
function CodeBox({ value, max, bad, put }: { value: string; max: number; bad: boolean; put: (v: string, whole: boolean) => void }) {
  const box = useRef<HTMLInputElement>(null), [on, setOn] = useState(false); useEffect(() => { box.current?.focus(); }, []);
  const type = (v: string) => { const n = digitsOf(v).slice(0, max); if (n === value) return; buzz("key"); put(n, n.length - value.length >= 5); };
  return <label className={`si-code ${bad ? "bad" : ""}`}><span className="sr">Code</span>
    <input ref={box} type="text" inputMode="numeric" autoComplete="one-time-code" value={value} aria-invalid={bad || undefined} aria-describedby={bad ? "si-why" : undefined} onChange={(e) => type(e.target.value)} onFocus={() => setOn(true)} onBlur={() => setOn(false)} onSelect={(e) => { const i = e.currentTarget, n = i.value.length; if (i.selectionStart !== n && i.selectionStart === i.selectionEnd) i.setSelectionRange(n, n); }} />
    <span className="si-cells" aria-hidden="true">{Array.from({ length: Math.max(6, value.length) }, (_, i) => <i key={i} className={`num ${on && i === Math.min(value.length, max - 1) ? "on" : ""}`}>{value[i] ?? ""}</i>)}</span></label>;
}
