import { equity, isDay, symOf, type Account, type Marks } from "./engine";
import { regionOf, sectorOf, short } from "./symbols";

export interface Slice { id: string; label: string; v: number; }
export type Cut = "holding" | "sector" | "region";
/** How the fund is split. Small slices fold into "Everything else". */
export function split(a: Account, m: Marks, by: Cut, most = 5): Slice[] {
  const sum = new Map<string, number>();
  for (const [k, p] of Object.entries(a.pos)) { const s = symOf(k), v = Math.abs(p.qty) * (m[s]?.px ?? p.avg), id = by === "holding" ? s : by === "sector" ? sectorOf(s) : regionOf(s); sum.set(id, (sum.get(id) ?? 0) + v); }
  const all = [...sum].map(([id, v]) => ({ id, label: by === "holding" ? short(id) : id, v })).sort((x, y) => y.v - x.v), rest = all.slice(most).reduce((n, s) => n + s.v, 0);
  const free = Math.max(0, equity(a, m) - all.reduce((n, s) => n + s.v, 0));
  return [...all.slice(0, most), ...(rest > 0 ? [{ id: "rest", label: "Everything else", v: rest }] : []), ...(free > 0.005 ? [{ id: "cash", label: "Free cash", v: free }] : [])];
}

export interface Report { trades: number; closed: number; avgWin: number; avgLoss: number; best?: { sym: string; gain: number }; worst?: { sym: string; gain: number }; yearly: number | null; days: number; deepest: number; }
export function report(a: Account, m: Marks, now: number): Report {
  const real = a.fills.filter((f) => !f.dead && !f.paid), shut = real.filter((f) => f.gain !== undefined), win = shut.filter((f) => f.gain! > 0), loss = shut.filter((f) => f.gain! <= 0), mean = (x: typeof shut) => (x.length ? x.reduce((n, f) => n + f.gain!, 0) / x.length : 0);
  const sort = [...shut].sort((x, y) => y.gain! - x.gain!), days = (now - a.curve[0][0]) / 86_400_000, value = equity(a, m);
  let top = -Infinity, deepest = 0; for (const [, v] of [...a.curve, [now, value] as const]) { top = Math.max(top, v); deepest = Math.max(deepest, 1 - v / top); }
  // A yearly rate from a few days of trading is noise, so it waits for a month.
  return { trades: real.length, closed: shut.length, avgWin: mean(win), avgLoss: mean(loss), best: sort[0] && { sym: sort[0].sym, gain: sort[0].gain! }, worst: sort.length ? { sym: sort[sort.length - 1].sym, gain: sort[sort.length - 1].gain! } : undefined, yearly: days >= 30 && value > 0 ? (value / a.start) ** (365 / days) - 1 : null, days, deepest };
}

export interface Check { ok: boolean; title: string; line: string; skills: string[]; }
/** A short check-up on how the fund is built and traded. Only says what the numbers support. */
export function checkUp(a: Account, m: Marks, now: number): Check[] {
  const out: Check[] = [], value = equity(a, m), r = report(a, m, now), hold = split(a, m, "holding", 99).filter((s) => s.id !== "cash"), sect = split(a, m, "sector", 99).filter((s) => s.id !== "cash" && s.id !== "Funds"), pc = (v: number) => Math.round((100 * v) / value);
  const single = hold.filter((h) => sectorOf(h.id) !== "Funds");
  if (single.length) { const top = single[0], ok = top.v / value <= 0.25; out.push({ ok, title: ok ? "No single name can sink you" : `${top.label} is ${pc(top.v)}% of your fund`, line: ok ? `Your biggest is ${top.label} at ${pc(top.v)}%.` : `If it fell by a third, you'd lose ${pc(top.v / 3)}% of everything.`, skills: ["risk.sizing"] }); }
  if (sect.length && hold.length > 1) { const ok = sect[0].v / value <= 0.4; out.push({ ok, title: ok ? "Spread across sectors" : `${pc(sect[0].v)}% sits in ${sect[0].label.toLowerCase()}`, line: ok ? `${sect.length} ${sect.length === 1 ? "sector" : "sectors"}, and none runs the show.` : "Companies in one sector tend to fall together, so many names can still be one bet.", skills: ["quant.corr"] }); }
  if (r.closed >= 5 && r.avgLoss < 0) { const ok = r.avgWin >= -r.avgLoss; out.push({ ok, title: ok ? "Your wins are bigger than your losses" : "Your losses are bigger than your wins", line: ok ? `An average win makes ${(r.avgWin / -r.avgLoss).toFixed(1)} times what a loss costs.` : `A typical loss costs ${(-r.avgLoss / Math.max(r.avgWin, 1e-9) > 99 ? "far more than" : `${(-r.avgLoss / r.avgWin).toFixed(1)} times`)} a typical win. Cut losers sooner.`, skills: ["risk.plan", "money.behave"] }); }
  if (a.charged && r.trades >= 3) { const share = a.charged / a.start, ok = share < 0.005; out.push({ ok, title: ok ? "Charges are under control" : "Charges are eating your returns", line: `They've cost ${(share * 100).toFixed(2)}% of what you started with, over ${r.trades} trades.`, skills: ["money.fees", "risk.exec"] }); }
  const bare = Object.keys(a.pos).filter((k) => a.pos[k].qty < 0 && !a.orders.some((o) => o.exit && o.type === "stop" && o.sym === symOf(k) && !!o.day === isDay(k)));
  if (bare.length) out.push({ ok: false, title: `No stop on your ${short(symOf(bare[0]))} short`, line: "A price can rise without limit, so a short without a stop has no worst case.", skills: ["stocks.short"] });
  return out;
}

/** Opens in any spreadsheet. */
export function toCsv(a: Account): string {
  const cell = (v: string | number) => { const s = String(v), safe = /^[=+@]/.test(s) ? `'${s}` : s; return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe; };
  const rows = [["Date", "Symbol", "Action", "Type", "Quantity", `Price (${a.cur ?? "USD"})`, "Charges", "Profit", "Note"], ...a.fills.map((f) => [new Date(f.when).toISOString(), f.sym, f.paid ? "Dividend" : f.dead ? "Not traded" : f.side === "buy" ? "Buy" : "Sell", f.day ? "Same day" : "Keep", f.qty, +f.px.toFixed(6), +(f.fee ?? 0).toFixed(2), f.paid ? +f.paid.toFixed(2) : f.gain === undefined ? "" : +f.gain.toFixed(2), f.note ?? ""])];
  return rows.map((r) => r.map(cell).join(",")).join("\r\n");
}
