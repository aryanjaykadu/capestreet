import { useEffect, useState } from "react";
import { useGame } from "../store";
import { Btn, Sheet } from "../components/ui";
import { RadioList } from "../m3/kit";
import { play } from "../lib/juice";
import { LANGUAGES, active, showEnglish, showingEnglish, goDeep, isDeep, languageOf, setLanguage, useWords, canDeep } from "./index";

export async function chooseLanguage(id: string) { await setLanguage(id); useGame.getState().tune({ lang: id }); }
const Globe = () => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.300" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 4 6 4 9s-1 6-4 9c-3-3-4-6-4-9s1-6 4-9Z" /></svg>;

/** The list of languages, plus the button that translates lessons on this device. */
export function LanguageList() {
  useWords();
  const id = useGame((g) => g.settings.lang), l = languageOf(id), [can, setCan] = useState<Record<string, boolean>>({}), [p, setP] = useState<number | null>(null), [bad, setBad] = useState(false);
  useEffect(() => { void Promise.all(LANGUAGES.map(async (x) => [x.id, await canDeep(x)] as const)).then((r) => setCan(Object.fromEntries(r))); }, []);
  // Languages nobody has written by hand, on a device that can't translate them, would change nothing. They're left out.
  const list = LANGUAGES.filter((x) => x.id === "en" || x.words || can[x.id]), way = can[id];
  const start = async () => { setBad(false); setP(0); try { await goDeep(setP); play("win"); } catch { setBad(true); play("wrong"); } setP(null); };
  return <>
    {way && <div className="lang-deep"><h3>{l.words ? "Translate the lessons too" : `Translate into ${l.english}`}</h3>
      {isDeep() ? <p>On. Text appears in English for a moment, then changes. Tap EN in a lesson to see the original.</p>
        : <><p>Your browser can do this on your device, and nothing you read is sent anywhere. It's a machine translation, so finance words can come out wrong.</p>{p === null ? <Btn full tone="white" onClick={() => void start()}>Turn it on</Btn> : <p role="status"><b className="num">{Math.min(99, Math.round(p * 100))}%</b> ready</p>}{bad && <p className="door-bad" role="alert">That download didn't finish. Check your connection and try again.</p>}</>}</div>}
    {id !== "en" && !way && <p className="muted">Menus and buttons are in {l.english}. Lessons are in English for now.</p>}
    <RadioList label="Language" value={id} onChange={(v) => { setBad(false); void chooseLanguage(v); }} options={list.map((x) => ({ id: x.id, label: x.name, lang: x.code, line: x.id === "en" ? x.sample : `${x.english}. ${x.words ? "Menus and buttons" : "Translated by your browser"}` }))} />
  </>;
}
export function LanguageBtn() {
  const [open, set] = useState(false), id = useGame((g) => g.settings.lang);
  return <><button className="lang-btn ripple" aria-label="Change language" onClick={() => { play("open"); set(true); }}><Globe /><span lang={languageOf(id).code}>{languageOf(id).name}</span></button><Sheet open={open} onClose={() => set(false)} title="Language" wide><LanguageList /></Sheet></>;
}
/** In a lesson: flips between the translation and the English it came from. Only there when the app isn't in English. */
export function EnglishBtn() {
  useWords(); const on = showingEnglish();
  useEffect(() => () => showEnglish(false), []);
  return active() ? <button className={`icon-btn icon-btn-${on ? "filled" : "tonal"} icon-btn-sm ripple`} aria-pressed={on} aria-label={on ? "Back to my language" : "Show the English"} onClick={() => { play("pop"); showEnglish(!on); }}><b style={{ fontSize: 15 }} translate="no">{on ? "A" : "EN"}</b></button> : null;
}
export { Globe };
