import { kindly } from "../explain";
import { quizzes } from "../trace";
import { scan } from "../scan";
import type { Ask, Ran } from "../run";
import type { PathStep } from "./steps";

/** What someone has done on a step so far: their code, their pick, their order, or the slider. */
export type Work = string | number | number[];
export const startOf = (s: PathStep): Work => (s.kind === "predict" || s.kind === "blank" ? -1 : s.kind === "order" ? s.mix : s.kind === "tweak" ? s.knob.from : s.code);
export const answerOf = (s: PathStep): Work => (s.kind === "predict" || s.kind === "blank" ? s.a : s.kind === "order" ? s.lines.map((_, i) => i) : s.kind === "tweak" ? s.knob.win : s.kind === "trace" ? s.code : s.answer);
/** The program their work makes. */
export function codeOf(s: PathStep, w: Work): string {
  if (s.kind === "blank") return typeof w === "number" && s.chips[w] !== undefined ? s.code.replace("___", () => s.chips[w]) : s.code;
  if (s.kind === "order") return (Array.isArray(w) ? w : s.mix).map((i) => s.lines[i]).join("\n");
  if (s.kind === "tweak") return s.code.replace("{n}", String(typeof w === "number" ? w : s.knob.from));
  if (s.kind === "predict" || s.kind === "trace") return s.code;
  return typeof w === "string" ? w : s.code;
}
export const askFor = (s: PathStep, w: Work, trace = false): Ask => ({ code: codeOf(s, w), inputs: [], tests: s.tests ?? [], trace: trace || s.kind === "trace" });
export interface Check { ok: boolean; /** What was looked at. Backticks mark code. */ say: string; /** Why it isn't right yet. */ why?: string; }
const tidy = (s: string) => s.replace(/[ \t]+$/gm, "").trim(), sane = (code: string) => scan(code).rows.map((r) => r.text).join("\n");
/** Marks a finished run. Nothing passes without a run that ended well. */
export function judge(s: PathStep, w: Work, r: Ran): { ok: boolean; checks: Check[] } {
  if (r.error) return { ok: false, checks: [] }; const checks: Check[] = [];
  if (s.kind === "predict") { const mine = typeof w === "number" ? s.options[w] : undefined, ok = mine !== undefined && tidy(r.main) === tidy(mine); return { ok, checks: [{ ok, say: "Your guess matches what Python printed" }] }; }
  if (s.out !== undefined) { const ok = tidy(r.main) === tidy(s.out); checks.push({ ok, say: "It prints the right thing", ...(ok ? {} : { why: tidy(r.main) ? "What it printed is a bit different from what was asked." : "It printed nothing yet." }) }); }
  for (const [call, want] of s.tests ?? []) { const t = r.tests.find((x) => x.call === call), ok = !!t?.ok, word = /^\w+$/.test(call) ? "is" : "gives"; checks.push({ ok, say: `\`${call}\` ${word} \`${want}\``, ...(ok ? {} : { why: t?.err ? kindly(t.err, "").text : t ? `Yours ${word} ${t.mine}.` : "It wasn't reached." }) }); }
  const code = sane(codeOf(s, w)); for (const [re, say] of s.needs ?? []) if (!re.test(code)) checks.push({ ok: false, say });
  if (s.kind === "trace") checks.push({ ok: quizzes(r.steps, s.watch).length > 0, say: "You walked through every step" });
  return { ok: checks.length > 0 && checks.every((c) => c.ok), checks };
}
