/* Windows 11 widgets. The app leaves a small deck of questions here, and the widget board deals from it even when the app is closed.
   Answers given on the board are kept until the app next opens, then filed into memory. */
const DESK = "cs-widget-1", STATE = "/widgets/state";

async function readDesk() {
  const c = await caches.open(DESK), hit = await c.match(STATE);
  if (hit) return hit.json();
  return (await fetch("/widgets/start.json")).json();
}
const saveDesk = async (s) => (await caches.open(DESK)).put(STATE, new Response(JSON.stringify(s), { headers: { "content-type": "application/json" } }));

/** What the question card shows right now. */
function quizData(s) {
  const c = s.deck[s.at % s.deck.length], told = s.picked !== null && s.picked !== undefined, right = s.picked === c.a;
  return {
    skill: c.skill, note: s.due ? `${s.due} due` : s.streak ? `${s.streak}-day streak` : "", q: c.q,
    opts: told ? [] : c.opts.map((text, i) => ({ text, verb: `answer${i}` })),
    told, verdict: !told ? "" : right ? "Right." : `Not quite. Answer: ${c.opts[c.a]}`, color: right ? "good" : "attention", why: told ? c.why : "",
  };
}
function ideaData(s, now = Date.now()) { const day = Math.floor(now / 86400000); return s.ideas[day % s.ideas.length]; }

/** Moves the deck on. Returns the new state, or null when the action isn't ours. */
function act(s, action) {
  const m = /^answer([0-3])$/.exec(action);
  if (m && (s.picked === null || s.picked === undefined)) {
    const c = s.deck[s.at % s.deck.length], picked = Number(m[1]);
    return { ...s, picked, log: [...(s.log || []), { key: c.key, right: picked === c.a }].slice(-60) };
  }
  if (action === "next") return { ...s, at: (s.at + 1) % s.deck.length, picked: null };
  return null;
}

async function paint(tag) {
  if (!self.widgets) return;
  const s = await readDesk();
  for (const t of tag ? [tag] : ["question", "idea"]) {
    const w = await self.widgets.getByTag(t);
    if (!w || !w.instances || !w.instances.length) continue;
    const template = await (await fetch(w.definition.msAcTemplate)).text();
    await self.widgets.updateByTag(t, { template, data: JSON.stringify(t === "idea" ? ideaData(s) : quizData(s)) });
  }
}
async function show(path) {
  for (const c of await self.clients.matchAll({ type: "window", includeUncontrolled: true })) if ("navigate" in c) { await c.navigate(path).catch(() => {}); return c.focus(); }
  return self.clients.openWindow(path);
}

self.addEventListener("widgetinstall", (e) => e.waitUntil((async () => {
  const template = await (await fetch(e.widget.definition.msAcTemplate)).text(), s = await readDesk(), t = e.widget.definition.tag;
  await self.widgets.updateByTag(t, { template, data: JSON.stringify(t === "idea" ? ideaData(s) : quizData(s)) });
})()));
self.addEventListener("widgetresume", (e) => e.waitUntil(paint()));
self.addEventListener("activate", (e) => e.waitUntil(paint()));
self.addEventListener("widgetclick", (e) => e.waitUntil((async () => {
  if (e.action === "open") return show("/#review");
  if (e.action === "teach") return show("/#teach");
  const next = act(await readDesk(), e.action);
  if (next) { await saveDesk(next); await paint("question"); }
})()));
/** The app sends a fresh deck, and gets back any answers given on the board. */
self.addEventListener("message", (e) => {
  if (!e.data || e.data.type !== "desk") return;
  e.waitUntil((async () => {
    const old = await readDesk().catch(() => ({ log: [] }));
    e.ports[0]?.postMessage({ log: old.log || [] });
    await saveDesk({ ...e.data.state, at: 0, picked: null, log: [] });
    await paint();
  })());
});
