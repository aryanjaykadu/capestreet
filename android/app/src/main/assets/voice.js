/* Web views have no speech of their own. This gives the page the same speech tools a browser has, and the phone does the work. */
(() => {
  if (!window.capeShell || window.capeVoice) return;
  const tell = (kind, value) => window.capeShell.postMessage(JSON.stringify({ kind, value }));
  let ears = null, voices = [], count = 0; const said = new Map();
  const fire = (o, name, e) => { try { o["on" + name]?.(e ?? {}); } catch (x) { console.error(x); } };
  class SpeechRecognition {
    lang = "en-IN"; interimResults = false; continuous = false; onresult = null; onend = null; onerror = null; onstart = null;
    start() { if (ears) throw new DOMException("Already listening", "InvalidStateError"); ears = this; tell("listen", { lang: this.lang || "en-IN" }); }
    stop() { tell("listen-stop"); } abort() { tell("listen-stop"); }
  }
  class SpeechSynthesisUtterance { constructor(text = "") { Object.assign(this, { text, lang: "", voice: null, pitch: 1, rate: 1, volume: 1, onstart: null, onend: null, onerror: null, onboundary: null }); } }
  const speech = {
    get speaking() { return said.size > 0; }, pending: false, paused: false, onvoiceschanged: null, getVoices: () => voices,
    speak(u) { if (!u.volume || !u.text.trim()) { setTimeout(() => fire(u, "end")); return; } const id = `u${++count}`; said.set(id, u); tell("say", { id, text: u.text, lang: u.voice?.lang || u.lang || "en-IN", voice: u.voice?.name || "", pitch: u.pitch, rate: u.rate }); },
    cancel() { tell("hush"); const all = [...said.values()]; said.clear(); for (const u of all) fire(u, "end"); }, pause() {}, resume() {}, addEventListener(n, f) { if (n === "voiceschanged") this.onvoiceschanged = f; }, removeEventListener() {},
  };
  window.SpeechRecognition = window.webkitSpeechRecognition = SpeechRecognition;
  window.SpeechSynthesisUtterance = SpeechSynthesisUtterance;
  Object.defineProperty(window, "speechSynthesis", { value: speech, configurable: true });
  window.capeVoice = {
    voices(list) { voices = list.map(([name, lang]) => ({ name, lang, voiceURI: name, localService: true, default: false })); fire(speech, "voiceschanged"); },
    heard(text, final) { if (!ears) return; const one = [{ transcript: text, confidence: 1 }]; one.isFinal = final; fire(ears, "result", { resultIndex: 0, results: [one] }); },
    failed(error) { if (ears) fire(ears, "error", { error }); }, closed() { const e = ears; ears = null; if (e) fire(e, "end"); },
    said(id, what) { const u = said.get(id); if (!u) return; if (what === "start") fire(u, "start"); else if (what === "word") fire(u, "boundary", { name: "word" }); else { said.delete(id); fire(u, what === "end" ? "end" : "error"); } },
  };
})();
