/** The coach. Plain rules on this device: it listens for ideas, numbers, slips and dodges, and it always quotes you. */
import { SCENES, SCENE_TURNS } from "../data/scenes";
import { parseLevelId } from "../tracks";
import { SCRIPTS, type Beat, type Check, type Script } from "./script";

/** How close a line sits to the model answers and to the weak ones, from 0 to 1. Comes from the small language model when it's loaded. */
export interface Near { good: number; poor: number; }
export type Turns = { who: "user" | "npc"; text: string; near?: Near }[];
export type Verdict = "solid" | "shaky" | "wrong" | "dodge";
export type Mood = "calm" | "impressed" | "skeptical" | "angry" | "amused";
export interface CoachTurn { line: string; /** The line without the next question. */ react: string; /** The next question, or empty at the end. */ ask: string; mood: Mood; bluff: number; note: { verdict: Verdict; quote: string; fix: string } | null; }
export interface CoachVerdict { headline: string; nailed: string[]; gaps: { topic: string; why: string }[]; drill: string; drillLevel?: string; }
export interface Judged { verdict: Verdict; bluff: number; quote: string; fix: string; hit: Check[]; missing: Check[]; kind: "good" | "part" | "slip" | "number" | "clash" | "jargon" | "buzz" | "dodge" | "idk"; term?: string; }

/** The bluff meter is a running average, so one lucky or awful line can't decide a scene. */
export const swing = (meter: number, bluff: number) => Math.round(meter * 0.55 + bluff * 0.45);

const BUZZ = /\b(synerg\w*|paradigm\w*|disrupt\w*|ecosystem|holistic\w*|game.?chang\w*|revolution\w*|next.?level|world.?class|best.?in.?class|robust|scalable|stakeholders?|value.?add|unlock\w* value|circle back|low.hanging fruit|thought leader\w*|bleeding.?edge|cutting.?edge|blockchain|web3|to the moon|rocket|10x|hustle|innovative|dynamic|optimi[sz]e\w*|macro (environment|landscape|headwinds)|headwinds|tailwinds|going forward|leverage our|strategic\w*|solutions?|journey|passion\w*|mindset|crush(ing)? it|vibes?)\b/gi;
const HEDGE = /\b(maybe|probably|kind of|sort of|kinda|sorta|i guess|stuff|things?|whatever|somehow|basically|and so on|or something|etc)\b/gi;
const DODGE = /no comment|next question|(great|good|interesting|excellent|lovely) question|what do you think|why do you ask|you tell me|let'?s (talk|focus|discuss|move|change|not)|let me (tell|ask) you|change the subject|trust me|moving on|i'?d rather|can we (skip|talk|move)|not (going to|gonna) answer|won'?t answer|it'?s complicated|hard to (say|explain)|look it up|google it|speaking of|anyway|ask my (lawyer|team|boss|assistant)|above my pay|come back to (that|you)|my dog|nice (weather|tie|suit|office|jumper|spikes)|love your|you look/i;
const IDK = /\b(i (really |honestly |just )?(do not|don'?t|dont|dunno)( \w+)? (know|understand)|i have no idea|no idea|no clue|not (really |totally |entirely )?sure|idk|dunno|i'?m (lost|stuck)|i can'?t (answer|remember|work)|never learned)\b/i;
const FINANCE = /stock|share|price|market|profit|revenue|earn|money|fund|risk|loss|lose|cost|sell|buy|bond|option|put\b|call|invest|trade|fee|growth|cash|value|average|chance|bet|percent|%|\$|insur|debt|pay|company|coin|die|dice|roll|data|test|diversif|stop|hedge|bill/i;
const COMMON = new Set("a an the i you it its he she they we is are was were be been do does did to of in on at by for from with and or but so if then than that this what when who how not no yes my your our their as can could would will about because just have has had more less only get into out up down over me them there one all".split(" "));

const squash = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}%$.]+/gu, " ").trim();
const wordsOf = (s: string) => s.match(/[\p{L}\p{N}$%][\p{L}\p{N}$%.,'’/-]*/gu) ?? [];
/** Curly quotes come from phone keyboards. Straighten them for matching; both forms are one character, so positions still line up. */
const plain = (s: string) => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"');

/** The learner's own words around a match: 3 to 12 of them, copied exactly. */
export function quoteAt(text: string, at = 0, len = 0): string {
  const spans = [...text.matchAll(/\S+/g)].map((m) => ({ a: m.index, b: m.index + m[0].length, stop: /[.!?;]["')]*$/.test(m[0]) }));
  if (!spans.length) return "";
  let i = Math.max(0, spans.findIndex((s) => s.b > at)), j = i;
  while (j < spans.length - 1 && spans[j].b < at + len && j - i < 11) j++;
  while (j - i < 7) {
    const right = j < spans.length - 1 && !spans[j].stop, left = i > 0 && !spans[i - 1].stop;
    if (right) j++; else if (left) i--; else break;
  }
  while (j - i < 2 && (j < spans.length - 1 || i > 0)) { if (j < spans.length - 1) j++; else i--; }
  return text.slice(spans[i].a, spans[j].b).replace(/^["'“‘(]+|["'”’),.;:!?]+$/g, "");
}

const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const clamp = (n: number) => Math.round(Math.max(4, Math.min(97, n)));

/** Judges one answer to one question. */
export function judge(script: Script, beat: Beat, ask: string, text: string, before: string[] = [], near?: Near): Judged {
  const t = plain(text), words = wordsOf(t), low = words.map((w) => w.toLowerCase().replace(/[.,']+$/, ""));
  const hit = beat.checks.filter((c) => c.re.test(t)), missing = beat.checks.filter((c) => !hit.includes(c)).sort((a, b) => b.w - a.w);
  const first = hit[0]?.re.exec(t);
  const out = (r: Partial<Judged> & Pick<Judged, "verdict" | "bluff" | "fix" | "kind">): Judged => ({ quote: quoteAt(text, first?.index, first?.[0].length), hit, missing, ...r, bluff: clamp(r.bluff) });

  let cover = Math.min(1, hit.reduce((n, c) => n + c.w, 0) / beat.need);
  // A pile of keywords with no sentence around it hasn't explained anything.
  const glue = low.filter((w) => COMMON.has(w)).length / Math.max(1, low.length);
  const soup = low.length >= 5 && glue < 0.12;
  if (soup) cover = Math.min(cover, 0.45);
  // Meaning can lift an answer said in unexpected words, or sink one that only sounds right. It can't replace a missing number.
  else if (near && near.good > 0.4) {
    const lift = cover + Math.max(-0.25, Math.min(0.3, (near.good - near.poor) * 1.5));
    cover = Math.max(0, Math.min(1, beat.numeric && missing.includes(beat.checks[0]) ? Math.min(lift, Math.max(cover, 0.6)) : lift));
  }
  const asked = new Set(wordsOf(plain(ask).toLowerCase())), content = low.filter((w) => !COMMON.has(w) && w.length > 2);
  const parrot = content.length >= 3 && content.filter((w) => asked.has(w)).length / content.length > 0.75 && cover < 1;
  const repeat = before.some((b) => squash(b) === squash(text)) && low.length > 1;
  const gibberish = low.length > 0 && low.filter((w) => /^[a-z]{4,}$/.test(w) && (!/[aeiouy]/.test(w) || /(asdf|sdf|qwer|hjkl|zxcv|(.)\2\2)/.test(w))).length / low.length > 0.3;

  if (repeat) return out({ verdict: "dodge", bluff: 94, kind: "dodge", quote: quoteAt(text), fix: `You've already used that line, and the question changed. ${beat.why}` });
  if (gibberish || (parrot && low.length > 3)) return out({ verdict: "dodge", bluff: 95, kind: "dodge", quote: quoteAt(text), fix: `${gibberish ? "Those aren't words anyone can check." : "You handed the question back."} ${beat.why}` });

  const clash = script.conflicts?.map((c) => ({ c, m: c.b.exec(t) })).find(({ c, m }) => m && before.some((b) => c.a.test(plain(b))) && !c.a.test(t));
  if (clash?.m) return out({ verdict: "wrong", bluff: 80, kind: "clash", quote: quoteAt(text, clash.m.index, clash.m[0].length), fix: clash.c.fix });

  const slip = beat.slips?.map((s) => ({ s, m: s.unless?.test(t) ? null : s.re.exec(t) })).find((x) => x.m);
  if (slip?.m) return out({ verdict: "wrong", bluff: 88 - cover * 14, kind: "slip", quote: quoteAt(text, slip.m.index, slip.m[0].length), fix: slip.s.fix });

  const dunno = IDK.exec(t);
  if (dunno && cover < 0.85) {
    const tried = hit.length > 0 || low.length > 11;
    return out({ verdict: "shaky", bluff: tried ? 34 : 45, kind: "idk", quote: quoteAt(text, dunno.index, dunno[0].length), fix: `Honest, and that beats bluffing. ${beat.why}` });
  }

  // For questions with one right number, any other number is a wrong answer.
  if (beat.numeric && missing.includes(beat.checks[0])) {
    const given = new Set(beat.given ?? []);
    const num = [...t.matchAll(/\d[\d,]*(\.\d+)?/g)].find((m) => !given.has(m[0].replace(/,/g, "").replace(/\.$/, "")));
    if (num) return out({ verdict: "wrong", bluff: 76 - cover * 12, kind: "number", quote: quoteAt(text, num.index, num[0].length), fix: `Not quite. ${beat.why}` });
  }

  const buzz = [...t.matchAll(BUZZ)], hedges = t.match(HEDGE)?.length ?? 0, dodge = DODGE.exec(t);
  const onTopic = !!near && near.good > 0.55 && near.good > near.poor + 0.1;
  if (cover < 0.35 && (dodge || low.length < 3 || (!FINANCE.test(t) && !onTopic))) return out({ verdict: "dodge", bluff: 92, kind: "dodge", quote: quoteAt(text, dodge?.index, dodge?.[0].length), fix: `That doesn't answer it. ${beat.why}` });

  const jargon = script.jargon?.exec(t);
  if (low.length < 5 && !(beat.numeric && beat.checks.length === 1)) cover = Math.min(cover, 0.62);
  const proof = (/\b(because|since|so|which means|for example)\b/i.test(t) ? 3 : 0) + (/\d/.test(t) ? 3 : 0);
  const bluff = 80 - cover * 66 - (cover > 0.4 ? proof : 0) + Math.min(18, buzz.length * 6) + Math.min(9, hedges * 3) + (jargon ? 8 : 0) + (low.length > 130 ? 6 : 0);

  if (jargon && cover < 1) return out({ verdict: "shaky", bluff: Math.max(46, bluff), kind: "jargon", term: jargon[0], quote: quoteAt(text, jargon.index, jargon[0].length), fix: `"${jargon[0]}" means nothing to most people. ${beat.why}` });
  if (cover >= 0.85 && bluff < 42) {
    const spare = missing.filter((c) => c.w >= 0.5)[0];
    return out({ verdict: "solid", bluff, kind: "good", fix: beat.checks.length < 2 ? `Right. ${beat.why}` : `You covered ${list(hit.map((c) => c.name))}.${spare ? ` Next time add ${spare.name}.` : ""}` });
  }
  if (buzz.length && cover < 0.6) return out({ verdict: "shaky", bluff: Math.max(72, bluff), kind: "buzz", term: buzz[0][0], quote: quoteAt(text, buzz[0].index, buzz[0][0].length), fix: `"${buzz[0][0]}" isn't evidence. ${beat.why}` });
  const got = hit.length ? `You got ${list(hit.slice(0, 2).map((c) => c.name))}. ` : "";
  return out({ verdict: "shaky", bluff, kind: "part", fix: soup ? `Keywords aren't an explanation. ${beat.why}` : missing.length ? `${got}Missing: ${missing[0].name}. ${beat.why}` : `${got}Say it in full sentences. ${beat.why}` });
}

interface Step { beat: Beat; ask: string; text: string; j: Judged; }

/** Replays the scene from the top, so the coach needs no memory of its own. */
function replay(scene: string, turns: Turns) {
  const script = SCRIPTS[scene], open = SCENES.find((s) => s.id === scene)?.open ?? "";
  if (!script) throw new Error("This scene has no script yet.");
  const mine = turns.filter((t) => t.who === "user"), said = mine.map((t) => t.text), steps: Step[] = [];
  let next: Beat = script.rounds[0][0];
  for (let i = 0, easy = false; i < said.length; i++) {
    const beat = next, ask = beat.ask || open, j = judge(script, beat, ask, said[i], said.slice(0, i), mine[i].near);
    steps.push({ beat, ask, text: said[i], j });
    // A poor answer earns an easier question on the same idea. After that, the scene moves on.
    const simpler = script.rounds[Math.min(i, SCENE_TURNS - 1)][1];
    easy = !easy && j.bluff >= 50 && !!simpler;
    next = easy ? simpler! : script.rounds[Math.min(i + 1, SCENE_TURNS - 1)][0];
  }
  return { script, steps, next };
}

const BRIDGE = ["Chew on that.", "Park it for now.", "Hold that thought.", "Think it over."];
const pick = (xs: string[], i: number) => xs[i % xs.length];

export function coachTurn({ scene, turns }: { scene: string; turns: Turns }): CoachTurn {
  const { script, steps, next } = replay(scene, turns), n = steps.length;
  if (!n) return { line: SCENES.find((s) => s.id === scene)?.open ?? "", react: "", ask: "", mood: "calm", bluff: 50, note: null };
  const { j, beat } = steps[n - 1], k = steps.filter((s) => s.j.kind === j.kind).length - 1;
  const poke = j.missing[0]?.poke ?? "", last = n >= SCENE_TURNS;
  let react = "";
  if (j.kind === "good") react = beat.win;
  else if (j.kind === "idk") react = k ? "Honest again. I respect it, but I'm running out of questions." : script.idk;
  else if (j.kind === "clash") react = "Hold on. That isn't what you told me a minute ago.";
  else if (j.kind === "dodge") react = pick(script.dodge, k);
  else if (j.kind === "slip" || j.kind === "number") react = pick(script.wrong, k);
  else if (j.kind === "jargon") react = `"${j.term}"? Is that a cheese? Say it in English for me.`;
  else if (j.kind === "buzz") react = `"${j.term}". I'm going to pretend I didn't hear that.`;
  else react = poke && (!last || !poke.includes("?")) ? `${poke}${poke.endsWith("?") && !last ? ` ${pick(BRIDGE, n)}` : ""}` : pick(script.weak, k);
  if (last) {
    const meter = steps.reduce((m, s) => swing(m, s.j.bluff), 50);
    react += ` ${script.end[meter < 34 ? 0 : meter < 60 ? 1 : 2]}`;
  }
  const mood = j.kind === "good" ? (n % 2 ? "impressed" : "amused") : j.kind === "idk" ? "calm" : j.verdict === "wrong" ? "angry" : j.verdict === "dodge" ? (k ? "angry" : "skeptical") : "skeptical";
  return { line: last ? react : `${react} ${next.ask}`, react, ask: last ? "" : next.ask, mood, bluff: j.bluff, note: { verdict: j.verdict, quote: j.quote, fix: j.fix } };
}

export function coachVerdict({ scene, turns }: { scene: string; turns: Turns }): CoachVerdict {
  const { script, steps } = replay(scene, turns);
  const meter = steps.reduce((m, s) => swing(m, s.j.bluff), 50);
  const nailed = [...new Set(steps.filter((s) => s.j.verdict === "solid").map((s) => s.beat.nail))];
  const bad = steps.filter((s) => s.j.verdict !== "solid").sort((a, b) => b.j.bluff - a.j.bluff);
  const gaps = bad.filter((s, i) => bad.findIndex((x) => x.beat.topic === s.beat.topic) === i).slice(0, 3).map((s) => ({ topic: s.beat.topic, why: s.beat.why }));
  // With nothing to fix, go harder on the shakiest answer.
  const top = bad[0] ?? [...steps].sort((a, b) => b.j.bluff - a.j.bluff)[0];
  const level = !bad.length ? 6 : top.j.bluff >= 60 ? 1 : 2;
  const drillLevel = top?.beat.drill.map((id) => `${id}:${level}`).find((id) => parseLevelId(id));
  return { headline: script.headline[meter < 34 ? 0 : meter < 60 ? 1 : 2], nailed, gaps, drill: top?.beat.topic ?? "", drillLevel };
}

/** The question on the table, for looking up its model answers. */
export function onTable(scene: string, turns: Turns) { const { next } = replay(scene, turns), r = SCRIPTS[scene].rounds.findIndex((x) => x.includes(next)); return `${r}.${SCRIPTS[scene].rounds[r].indexOf(next)}`; }

/** For scenes the learner makes up, the rules can only check form: is there a reason, something concrete, and money in it. */
const FORM: Beat = {
  ask: "", topic: "Backing up a claim", drill: ["money.behave"], need: 2.1, why: "Give one reason and one number or example.", win: "", nail: "",
  checks: [
    { name: "a reason", re: /\b(because|since|so that|which means|therefore|if|that way|due to)\b/i, w: 0.9, poke: "" },
    { name: "a number or an example", re: /\d|for example|such as|for instance|last (year|month|quarter)/i, w: 0.8, poke: "" },
    { name: "the money side", re: FINANCE, w: 0.6, poke: "" },
  ],
};
export const judgeForm = (text: string, before: string[]) => judge({ rounds: [[FORM]], weak: [], wrong: [], dodge: [], idk: "", end: ["", "", ""], headline: ["", "", ""] }, FORM, "", text, before);
