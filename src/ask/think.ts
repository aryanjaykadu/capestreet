import RAW from "./words.txt?raw";

/** What Pip knows by heart. Every answer here was written by a person, so it's right the first time and works offline. */
export type Say = "en" | "hi";
export interface Word { id: string; names: string[]; skill: string; say: string; eg: string; more: string; hi: string; hiEg: string; }
export const WORDS: Word[] = RAW.split(/\r?\n/).filter((l) => l && !l.startsWith("#")).map((l) => { const [id, names, skill, say, eg, more, hi, hiEg] = l.split("|").map((x) => x.trim()); return { id, names: names.split(",").map((n) => n.trim().toLowerCase()), skill, say, eg, more, hi, hiEg }; });
export const wordOf = (id: string) => WORDS.find((w) => w.id === id);

export type Chip = "simpler" | "example" | "more" | "play" | "again" | "practice";
export interface Answer { kind: "word" | "sum" | "chat" | "no" | "care" | "lesson" | "lost"; text: string; /** The word it explains, for the collection and follow-ups. */ word?: string; skill?: string; chips: Chip[]; lang: Say; /** Set when a cleverer answer from the language model would be welcome. */ open?: boolean; }
export interface Past { word?: string; skill?: string; }

export const isHindi = (s: string) => /[\u0900-\u097F]/.test(s);
const clean = (s: string) => ` ${s.toLowerCase().normalize("NFKC").replace(/[“”"'’!?.,;:()।]/g, " ").replace(/\s+/g, " ").trim()} `;
const L = <T,>(l: Say, en: T, hi: T) => (l === "hi" ? hi : en);

/** Longest names first, so "credit card" wins over "card" and "index fund" over "fund". */
const NAMES = WORDS.flatMap((w) => w.names.map((n) => ({ n: ` ${n} `, w }))).sort((a, b) => b.n.length - a.n.length);
export function wordsIn(q: string): Word[] {
  let s = clean(q); const out: Word[] = [];
  for (const { n, w } of NAMES) { const at = isHindi(n) ? s.indexOf(n.trim()) : s.indexOf(n); if (at < 0) continue; if (!out.includes(w)) out.push(w); s = s.split(isHindi(n) ? n.trim() : n).join("  "); }
  return out.sort((a, b) => first(q, a) - first(q, b));
}
const first = (q: string, w: Word) => { const s = clean(q), at = w.names.map((n) => s.indexOf(n)).filter((i) => i >= 0); return at.length ? Math.min(...at) : 1e9; };

/* ---- Sums. Worked out in code, never guessed. ---- */
const NUM = String.raw`[₹$€£]?\s*(\d[\d,]*(?:\.\d+)?)\s*(k|thousand|lakhs?|lacs?|crores?|million|हज़ार|हजार|लाख|करोड़)?`;
const size: Record<string, number> = { k: 1e3, thousand: 1e3, हज़ार: 1e3, हजार: 1e3, lakh: 1e5, lac: 1e5, लाख: 1e5, crore: 1e7, करोड़: 1e7, million: 1e6 };
const val = (n: string, u?: string) => Number(n.replace(/,/g, "")) * (u ? size[u.replace(/s$/, "")] ?? 1 : 1);
const show = (n: number) => (Math.abs(n) >= 1000 ? Math.round(n) : +n.toFixed(2)).toLocaleString("en-IN");
export function sum(q: string, l: Say): string | null {
  const s = q.toLowerCase().replace(/,(?=\d)/g, "").replace(/\bpercent\b|per cent|प्रतिशत|फ़ीसदी|फीसदी/g, "%"), sign = /\$/.test(s) ? "$" : /rupee|₹|रुपय|रुपए|\brs\b/.test(s) ? "₹" : "", yrs = s.match(/(\d+(?:\.\d+)?)\s*(?:years?|yrs?|साल)/), rate = s.match(/(\d+(?:\.\d+)?)\s*%/), monthly = /month|mahine|महीन|\bsip\b/.test(s);
  const rest = s.replace(yrs?.[0] ?? "\u0000", " ").replace(rate?.[0] ?? "\u0000", " "), amt = rest.match(new RegExp(NUM));
  if (yrs && rate && amt) {
    const p = val(amt[1], amt[2]), r = Number(rate[1]) / 100, n = Number(yrs[1]); if (!p || n > 80 || r > 1) return null;
    if (monthly) { const i = r / 12, m = n * 12, v = i ? p * (((1 + i) ** m - 1) / i) * (1 + i) : p * m; return L(l, `Putting in ${sign}${show(p)} every month for ${n} years is ${sign}${show(p * m)} of your own money. Growing ${rate[1]}% a year, it becomes about ${sign}${show(v)}.`, `${n} साल तक हर महीने ${sign}${show(p)} डालो तो तुम्हारे अपने ${sign}${show(p * m)} हुए। साल का ${rate[1]}% बढ़े तो करीब ${sign}${show(v)} हो जाते हैं।`); }
    return L(l, `${sign}${show(p)} growing ${rate[1]}% a year for ${n} years becomes about ${sign}${show(p * (1 + r) ** n)}.`, `${sign}${show(p)} हर साल ${rate[1]}% बढ़े तो ${n} साल में करीब ${sign}${show(p * (1 + r) ** n)} हो जाते हैं।`);
  }
  if (rate && /double|दोगुना|दुगुना/.test(s)) { const y = Math.log(2) / Math.log(1 + Number(rate[1]) / 100); return L(l, `At ${rate[1]}% a year, money doubles in about ${show(Math.round(y * 10) / 10)} years. The quick trick is 72 divided by the rate.`, `साल का ${rate[1]}% हो तो पैसा करीब ${show(Math.round(y * 10) / 10)} साल में दोगुना होता है। तरकीब: 72 को दर से भाग दो।`); }
  const of = s.match(new RegExp(String.raw`(\d+(?:\.\d+)?)\s*%\s*(?:of|का)?\s*${NUM}`)) ?? null; if (of) { const v = (Number(of[1]) / 100) * val(of[2], of[3]); return L(l, `${of[1]}% of ${sign}${show(val(of[2], of[3]))} is ${sign}${show(v)}.`, `${sign}${show(val(of[2], of[3]))} का ${of[1]}% होता है ${sign}${show(v)}।`); }
  const op = s.match(/(-?\d+(?:\.\d+)?)\s*(\+|-|−|×|x|\*|÷|\/|plus|add|minus|take away|times|multiplied by|into|divided by|जोड़|घटा|गुणा|भाग)\s*(\d+(?:\.\d+)?)/); if (!op) return null;
  const a = Number(op[1]), b = Number(op[3]), o = op[2], k = /\+|plus|add|जोड़/.test(o) ? "+" : /×|x|\*|times|multiplied|into|गुणा/.test(o) ? "×" : /÷|\/|divided|भाग/.test(o) ? "÷" : "−"; if (k === "÷" && !b) return L(l, "You can't divide by zero. There's no way to share something between nobody.", "ज़ीरो से भाग नहीं दे सकते।");
  const v = k === "+" ? a + b : k === "×" ? a * b : k === "÷" ? a / b : a - b; return `${show(a)} ${k} ${show(b)} = ${show(v)}.`;
}

/* ---- Things Pip handles with care ---- */
const HURT = /kill myself|suicid|want to die|end my life|hurt myself|self.?harm|आत्महत्या|मरना चाहत|जान दे/i;
const TIP = /(should|shall|can|must)\s+(i|we)\s+(buy|sell|invest|put|hold|short)|which\s+(stock|share|coin|crypto|fund|company)|best\s+(stock|share|coin|crypto|fund|mutual)|(stock|share|coin)s?\s+(to buy|tip)|give me (a )?tip|(price|stock|share|market|bitcoin|nifty|gold)[^?]*\b(tomorrow|next (week|month|year))|will .{0,30}(go up|go down|crash|rise|fall)|sure ?shot|कौन सा (शेयर|स्टॉक|कॉइन|फंड)|क्या खरीद|खरीदूँ|खरीदूं|बेच दूँ|kaunsa (share|stock)/i;
const SECRET = /\b(my|mera|meri)\s+(password|otp|pin|cvv|card number|aadhaar|aadhar|account number)\s+(is|hai|=|:)|\b\d{4}[ -]?\d{4}[ -]?\d{4}[ -]?\d{4}\b/i;
const HI = /^\s*(hi+|hello|hey|namaste|hola|yo|good (morning|evening|afternoon|night)|नमस्ते|हैलो|हेलो)\b|^\s*(नमस्ते|हैलो|हेलो)/i, WHO = /who are you|your name|what are you|are you (real|a robot|human|ai)|तुम कौन|तुम्हारा नाम/i, THANKS = /\bthank|thanks|shukriya|dhanyavad|धन्यवाद|शुक्रिया/i, BYE = /\b(bye|goodbye|see you)\b|अलविदा|टाटा/i, JOKE = /\bjoke|make me laugh|funny|चुटकुला/i, BORED = /\bbored|boring|बोर हो/i, HOW = /how are you|kaise ho|कैसे हो/i, HELP = /what can (you|i) (do|ask)|help me$|^help$|मदद/i;
const JOKES: [string, string][] = [["Why did the coin sit in the fridge? It wanted to be cold hard cash.", "सिक्का फ्रिज में क्यों बैठा? उसे ठंडा कैश बनना था!"], ["What did the piggy bank say to the hammer? Please, let's just stay friends.", "गुल्लक ने हथौड़े से क्या कहा? भाई, दूर से ही दोस्ती रखो!"], ["Why don't cows have any money? Because the farmers milk them dry.", "गाय के पास पैसे क्यों नहीं होते? क्योंकि किसान सब दुह लेता है!"], ["I told my money to stay. It said it was only passing through.", "मैंने पैसे से कहा रुको। उसने कहा, मैं तो बस गुज़र रहा था।"]];
const SIMPLER = /simpl|easier|don'?t (understand|get)|what does that mean|explain (it )?again|confus|आसान|समझ नहीं|फिर से/i, EXAMPLE = /example|like what|show me|उदाहरण|मिसाल/i, MORE = /tell me more|go on|more about|^\s*more\s*$|deeper|और बता|और बताओ/i, AGAIN = /say (it|that) again|repeat|once more|दोबारा/i;

/** The idea and a picture of it come first, short enough to say in one go. The next step down waits until someone asks for more. */
export const explain = (w: Word, l: Say, how: "first" | "simpler" | "example" | "more" = "first") => l === "hi" ? (how === "example" ? w.hiEg : how === "first" ? `${w.hi} ${w.hiEg}` : w.hi)
  : how === "example" ? w.eg : how === "more" ? w.more : how === "simpler" ? `${w.say.split(/(?<=[.!?])\s/)[0]} ${w.eg}` : `${w.say} ${w.eg}`;
const after = (l: Say): Chip[] => (l === "hi" ? ["example", "play"] : ["simpler", "more", "play"]);
export const fromWord = (w: Word, l: Say): Answer => ({ kind: "word", text: explain(w, l), word: w.id, skill: w.skill, chips: after(l), lang: l });

/** Words that turn up in almost any question. If something more exact is there too, that's what was meant. */
const BROAD = new Set(["money", "bank", "market", "business", "stock", "investing", "saving"]);
/** Answers from what's written down. Anything it can't settle comes back as "lost", and the page then tries the lessons and the language model. */
export function think(q: string, o: { lang: Say; past?: Past; roll?: number }): Answer {
  const l: Say = isHindi(q) ? "hi" : o.lang, say = (kind: Answer["kind"], en: string, hi: string, chips: Chip[] = [], extra: Partial<Answer> = {}): Answer => ({ kind, text: L(l, en, hi), chips, lang: l, ...extra }), was = o.past?.word ? wordOf(o.past.word) : undefined;
  if (HURT.test(q)) return say("care", "I'm really glad you told me. You matter much more than any of this. Please talk to someone you trust right now, or call for help. In India you can ring Tele-MANAS on 14416, any time, free. Anywhere else, call your local emergency number.", "अच्छा हुआ तुमने बताया। तुम बहुत मायने रखते हो। अभी किसी भरोसेमंद बड़े से बात करो, या मदद के लिए फ़ोन करो। भारत में टेली-मानस 14416 दिन-रात मुफ़्त है।");
  if (SECRET.test(q)) return say("care", "Stop, don't tell me that! Never share a PIN, a password, an OTP or a card number with anyone, not even me. I haven't kept it.", "रुको, यह मत बताओ! PIN, पासवर्ड, OTP या कार्ड नंबर किसी को मत बताना, मुझे भी नहीं। मैंने इसे याद नहीं रखा।", [], { word: "scam", skill: "risk.scams" });
  const s = sum(q, l); if (s) return { kind: "sum", text: s, chips: [], lang: l };
  if (TIP.test(q)) return say("no", "Nobody knows what a price will do next, and I won't tell you what to buy with real money. What I can do is show you how to look at it, and you can try the idea here with practice money.", "कल दाम कहाँ जाएगा, यह कोई नहीं जानता, और असली पैसे से क्या खरीदना है यह मैं नहीं बताऊँगा। पर मैं तुम्हें समझना सिखा सकता हूँ, और यहाँ नकली पैसे से आज़मा सकते हो।", ["practice"], { skill: "risk.plan" });
  const found = wordsIn(q);
  if (was && !found.some((w) => w.id !== was.id) && q.split(/\s+/).length < 9) { const how = SIMPLER.test(q) ? "simpler" : EXAMPLE.test(q) ? "example" : MORE.test(q) ? "more" : AGAIN.test(q) ? "first" : null; if (how) return { ...fromWord(was, l), text: explain(was, l, how), chips: after(l).filter((c) => c !== how) }; }
  if (found.length > 1 && /differ|versus|\bvs\b|\bor\b|better|compare|फ़र्क|फर्क|अंतर/.test(q.toLowerCase())) { const [a, b] = found; return { kind: "word", text: l === "hi" ? `${a.hi} ${b.hi}` : `${a.say} ${b.say}`, word: a.id, skill: a.skill, chips: ["example", "play"], lang: l, open: true }; }
  if (found.length) return { ...fromWord(found.find((w) => !BROAD.has(w.id)) ?? found[0], l), open: q.split(/\s+/).length > 7 };
  if (WHO.test(q)) return say("chat", "I'm Pip, a mouse who loves cheese and money. I'm a computer program, not a person, and I live on your device. Ask me what any money word means.", "मैं पिप हूँ, एक चूहा जिसे चीज़ और पैसे की बातें पसंद हैं। मैं इंसान नहीं, एक कंप्यूटर प्रोग्राम हूँ। पैसे का कोई भी शब्द पूछो।");
  if (HOW.test(q)) return say("chat", "I'm great! I found some cheddar this morning. What shall we find out today?", "मैं मज़े में हूँ! आज क्या सीखें?");
  if (THANKS.test(q)) return say("chat", "Any time! Asking questions is how people get good at this.", "कभी भी पूछो! सवाल पूछने से ही लोग होशियार बनते हैं।");
  if (BYE.test(q)) return say("chat", "Bye! Your street will be waiting.", "टाटा! तुम्हारी गली इंतज़ार करेगी।");
  if (JOKE.test(q)) { const [en, hi] = JOKES[Math.floor((o.roll ?? Math.random()) * JOKES.length) % JOKES.length]; return say("chat", en, hi); }
  if (BORED.test(q)) return say("chat", "Then let's play something. Tap Play at the bottom of the screen and pick any game.", "तो चलो कुछ खेलते हैं। नीचे Play दबाओ और कोई भी गेम चुनो।");
  if (HI.test(q)) return say("chat", "Hi! Ask me anything about money. You can say, what is a bank?", "नमस्ते! पैसे के बारे में कुछ भी पूछो। जैसे, बैंक क्या है?");
  if (HELP.test(q)) return say("chat", "I can explain any money word, do sums, give you an example, or find a level to play. Try asking why prices go up.", "मैं पैसे का कोई भी शब्द समझा सकता हूँ, हिसाब कर सकता हूँ और खेलने के लिए लेवल ढूँढ सकता हूँ।");
  return say("lost", "", "", [], { open: true });
}

/** Cuts an answer into pieces a voice can say in one breath. */
export const breaths = (s: string) => s.match(/[^.!?।]+(?:[.!?।](?=\d)[^.!?।]*)*[.!?।]*\s*/g)?.map((x) => x.trim()).filter(Boolean) ?? [];
/** How a voice should read it: signs become words, and rupee amounts come out the right way round. */
export const aloud = (s: string, l: Say) => s.replace(/₹\s?([\d,.]*\d)(\s(?:lakh|crore|लाख|करोड़))?/g, (_, n: string, u = "") => `${n.replace(/,/g, "")}${u} ${l === "hi" ? "रुपये" : "rupees"}`).replace(/\$\s?([\d,.]*\d)/g, (_, n: string) => `${n.replace(/,/g, "")} dollars`).replace(/P\/E/g, "P E").replace(/×/g, l === "hi" ? "गुणा" : "times").replace(/÷/g, l === "hi" ? "भाग" : "divided by").replace(/ = /g, l === "hi" ? " बराबर " : " equals ").replace(/ − /g, l === "hi" ? " घटा " : " minus ");
