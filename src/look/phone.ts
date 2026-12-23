import { inAndroid, shell, tell } from "../lib/haptics";
import { cast } from "../anime/sprites";
import { useHero } from "../hero/store";
import { heartsNow, dayKey, isPlus, useGame } from "../store";
import { levelOf } from "../data/items";
import { curOf, useFeed, useTrade } from "../trade/store";
import { symOf } from "../trade/engine";
import { currency, minor } from "../trade/format";
import { isIndia, listing, short } from "../trade/symbols";
import { convert } from "../trade/engine";
import { deskState, readLog } from "../widgets/desk";

/** Everything the phone's home screen widgets need, so they work while the app is closed. Prices aren't sent: the phone fetches its own. */
export function phoneState(now = Date.now()) {
  const g = useGame.getState(), t = useTrade.getState(), f = useFeed.getState(), lv = levelOf(g.xp), acc = t.accounts.find((a) => a.id === t.active) ?? t.accounts[0], d = deskState(g, now), today = Math.floor(now / 86_400_000);
  const row = (s: string) => ({ s, k: short(s), n: listing(s)?.n ?? t.known[s]?.n ?? short(s) });
  const rate = (s: string) => { const from = f.quotes[s]?.currency ?? (isIndia(s) ? "INR" : "USD"); return convert(1, from, curOf(acc), f.perUsd) ?? (minor(from)[0] === curOf(acc) ? 1 / minor(from)[1] : 0); };
  return {
    v: 1, at: now, name: useHero.getState().name, kid: g.kid, level: lv.level, day: dayKey(), goal: g.settings.goal, xp: g.daily[dayKey()] ?? 0, streak: d.streak, due: d.due, hearts: isPlus(g) ? -1 : heartsNow(g, now).hearts, remind: !!g.settings.remind,
    deck: d.deck.map(({ key, skill, q, opts, a, why }) => ({ key, skill, q, opts, a, why })), ideas: Array.from({ length: 30 }, (_, i) => ({ day: today + i, term: d.ideas[(today + i) % 30].term, meaning: d.ideas[(today + i) % 30].meaning, skill: d.ideas[(today + i) % 30].skill })),
    watch: t.watch.slice(0, 12).map(row), alerts: t.alerts.map((a) => ({ ...row(a.sym), id: a.id, at: a.at, up: a.up })),
    ...(acc ? { account: { name: acc.name, sign: currency(curOf(acc)).sign, cur: curOf(acc), start: acc.start, cash: acc.cash, pos: Object.keys(acc.pos).map((key) => { const s = symOf(key); return { ...row(s), q: acc.pos[key].qty, avg: acc.pos[key].avg, rate: rate(s) }; }), curve: acc.curve.slice(-48).map(([, v]) => Math.round(v * 100) / 100) } } : {}),
  };
}

/** Hands files to the phone's share sheet, because a web view can't save them by itself. */
function catchDownloads() {
  const send = async (a: HTMLAnchorElement) => { const b = await (await fetch(a.href)).blob(), r = new FileReader(); r.onload = () => tell("file", { name: a.download || "cape-street", type: b.type || "application/octet-stream", data: String(r.result).split(",")[1] }); r.readAsDataURL(b); };
  const mine = (a: HTMLAnchorElement | null | undefined): a is HTMLAnchorElement => !!a?.hasAttribute("download") && /^(blob|data):/.test(a.href), was = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { if (mine(this)) void send(this); else was.call(this); };
  document.addEventListener("click", (e) => { const a = (e.target as Element | null)?.closest?.("a"); if (mine(a)) { e.preventDefault(); void send(a); } }, { capture: true });
}

/** Keeps the phone's widgets in step, and brings home what happened on them. */
export function watchPhone() {
  if (!shell()) return;
  if (inAndroid()) catchDownloads();
  let t = 0, was = "", face = "";
  const sync = () => {
    if (!useGame.getState().onboarded) return;
    const v = phoneState(), s = JSON.stringify({ ...v, at: 0, deck: v.deck.map((q) => q.key) }); if (s !== was) { was = s; tell("desk", v); }
    const look = useHero.getState().look, k = JSON.stringify(look); if (k !== face) { face = k; void cast(look, 0.55).then((c) => tell("hero", c.cheer.toDataURL("image/png").split(",")[1])).catch(() => { face = ""; }); }
  };
  const soon = (ms: number) => { clearTimeout(t); t = window.setTimeout(sync, ms); };
  for (const store of [useGame, useTrade, useHero]) (store as typeof useGame).subscribe(() => soon(2500));
  document.addEventListener("visibilitychange", () => { if (document.hidden) { clearTimeout(t); sync(); } else tell("back"); });
  soon(1500); tell("back");
}
/** Answers given on a widget, and price alerts that went off while the app was closed. */
export function fromPhone(m: { answers?: unknown; rang?: unknown }) {
  const g = useGame.getState(), a = readLog(m.answers), rang = Array.isArray(m.rang) ? m.rang.filter((x): x is string => typeof x === "string") : [];
  if (a.length) { g.study(a); g.reward({ xp: 2 * a.filter((x) => x.right).length }); }
  for (const id of rang) useTrade.getState().unwarn(id);
}
