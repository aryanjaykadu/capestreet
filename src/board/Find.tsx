import { useEffect, useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useClash } from "../clash/store";
import { Close, People, Shield } from "../components/Icons";
import { Btn, Chips, IconBtn, Sheet, glide, useNow } from "../components/ui";
import { buzz, isCalm, play } from "../lib/juice";
import { edit, useMe, type Age } from "../people/people";
import { Face, MyFace } from "../squad/bits";
import { useSquad } from "../squad/store";
import { useGame } from "../store";
import { SKILLS, TRACKS, trackOf } from "../tracks";
import { LANGS, REGIONS, cleanExtras, topicName, type Seeker } from "./meet";
import { askSeeker, hideSeeker, sayYes, startLooking, stopLooking, useMeet } from "./meetLive";
import { mayMeet } from "./who";
import "./board.css";

/** The subject with the most finished levels, as a first guess at what someone is learning. */
function favourite(done: Record<string, number>): string {
  const n: Record<string, number> = {};
  for (const id of Object.keys(done)) { const skill = id.split(":")[0], t = SKILLS.has(skill) ? trackOf(skill)?.id : undefined; if (t) n[t] = (n[t] ?? 0) + 1; }
  return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
}

export function Look() {
  const who = useMe(), kid = useGame((g) => g.kid), on = useMeet((m) => m.on);
  // Leaving this screen always takes you off the list.
  useEffect(() => () => stopLooking(), []);
  if (kid || !who) return null;
  if (!who.age) return <section className="card bd-look"><h2>Look for friends</h2><p className="muted">How old are you? This part depends on it.</p><div className="bd-ages">{([["13", "13 to 17"], ["18", "18 to 24"], ["25", "25 or older"]] as [Age, string][]).map(([age, label]) => <Btn key={age} full tone="white" onClick={() => edit({ age })}>{label}</Btn>)}</div></section>;
  if (!mayMeet(who, kid)) return <section className="card bd-look"><h2>Look for friends</h2><p className="muted">Meeting new people here is for 18 and over. You can still add anyone you know with their friend code.</p></section>;
  return on ? <Looking /> : <Ready />;
}

function Ready() {
  const saved = useSquad((s) => s.extras), done = useGame((g) => g.done), name = useClash((s) => s.name), [more, setMore] = useState(false);
  const x = cleanExtras(saved), set = (p: Partial<typeof x>) => useSquad.setState({ extras: cleanExtras({ ...x, ...p }) });
  const guess = useMemo(() => favourite(done), []);
  const flip = (l: string) => { play("tick"); buzz(5); set({ langs: x.langs.includes(l) ? x.langs.filter((y) => y !== l) : [...x.langs, l].slice(-3) }); };
  return <section className="card bd-look">
    <div className="bd-lookhead"><MyFace size={78} mood="happy" /><div className="sq-grow"><h2>Look for friends</h2><p className="muted">Meet people around the world who are looking right now. You show up as <b translate="no">{name}</b>, with your hero and level, only while this is open.</p></div></div>
    <button className="bd-more" aria-expanded={more} onClick={() => { play("tick"); if (!more && !x.topic && guess) set({ topic: guess }); setMore(!more); }}>{more ? "Hide the details" : "Add languages, region or subject"}</button>
    <AnimatePresence initial={false}>{more && <motion.div className="bd-extras" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={glide}>
      <h3>Languages you speak, up to 3</h3><div className="fchips" role="group" aria-label="Languages you speak">{Object.entries(LANGS).map(([id, l]) => <button key={id} translate="no" className="fchip ripple" aria-pressed={x.langs.includes(id)} onClick={() => flip(id)}><span>{l}</span></button>)}</div>
      <h3>Part of the world</h3><Chips label="Part of the world" value={x.region} onChange={(region) => set({ region })} options={[{ id: "", label: "Don't show" }, ...Object.entries(REGIONS).map(([id, label]) => ({ id, label }))]} />
      <h3>What you're learning</h3><Chips label="What you're learning" value={x.topic} onChange={(topic) => set({ topic })} options={[{ id: "", label: "Don't show" }, ...TRACKS.map((t) => ({ id: t.id, label: t.name }))]} />
    </motion.div>}</AnimatePresence>
    <Warn />
    <Btn full onClick={() => { play("go"); void startLooking(); }}><People size={20} /> Start looking</Btn>
    <p className="bd-fine">For 18 and over. Ages are what people told the app, and we can't check them. If you both say yes, they see your profile name, and your devices connect directly and can see each other's network address, which can show your rough area.</p>
  </section>;
}
const Warn = () => <p className="bd-warn"><Shield size={20} /><span>Never share your address, phone number, passwords or money details.</span></p>;

function Looking() {
  const { s, links } = useMeet(), hidden = useSquad((q) => q.hidden), now = useNow(5000), [since] = useState(Date.now), [menu, setMenu] = useState<Seeker | null>(null);
  const people = Object.values(s.people).filter((p) => !(p.name in hidden)), asks = people.filter((p) => s.asks[p.id]), rest = people.filter((p) => !s.asks[p.id]).sort((a, b) => Number(!!s.met[b.id]) - Number(!!s.met[a.id]) || (a.name < b.name ? -1 : 1));
  const line = (p: Seeker) => [`Level ${p.level}`, topicName(p.topic) && `learning ${topicName(p.topic)}`, REGIONS[p.region]].filter(Boolean).join(", ");
  const item = (p: Seeker, acts: ReactNode) => <motion.li key={p.id} layout={!isCalm()} className="bd-seeker" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.94 }} transition={glide}><Face look={p.look} size={60} mood="happy" /><div className="sq-grow"><b translate="no">{p.name}</b><small>{line(p)}</small>{p.langs.length > 0 && <small translate="no">{p.langs.map((l) => LANGS[l]).join(", ")}</small>}</div>{acts}</motion.li>;
  return <section className="card bd-look">
    <div className="bd-lookhead"><h2 className="sq-grow">Looking for friends</h2><Btn small tone="white" onClick={() => { play("off"); stopLooking(); }}>Stop</Btn></div>
    <p className="muted" role="status">{links ? "You're on the list while this screen is open." : now - since > 15_000 ? "Can't connect. Check your internet, then stop and start again." : "Connecting"}</p><Warn />
    {asks.length > 0 && <><h3>They want to be friends</h3><ul className="bd-people"><AnimatePresence initial={false}>{asks.map((p) => item(p, <div className="bd-two"><Btn small onClick={() => sayYes(p.id)}>Say yes</Btn><Btn small tone="white" onClick={() => hideSeeker(p.id)}>Not now</Btn><Btn small tone="ghost" onClick={() => hideSeeker(p.id, true)}>Hide for good</Btn></div>))}</AnimatePresence></ul></>}
    {rest.length > 0 && <><h3>Looking right now</h3><ul className="bd-people"><AnimatePresence initial={false}>{rest.map((p) => item(p, <div className="bd-asks">{s.met[p.id] ? <small>Said yes</small> : s.agreed[p.id] ? <small>You said yes. Connecting</small> : s.asked[p.id] ? <small>Asked</small> : <Btn small label={`Ask ${p.name} to be friends`} onClick={() => askSeeker(p.id)}>Ask</Btn>}<IconBtn label={`Hide ${p.name}`} onClick={() => setMenu(p)}><Close size={18} /></IconBtn></div>))}</AnimatePresence></ul></>}
    {!people.length && <div className="bd-alone"><MyFace size={104} mood="think" /><h3>Nobody else is looking right now</h3><p className="muted">Leave this open for a bit, or invite someone you know with the card on this page.</p></div>}
    <Sheet open={!!menu} onClose={() => setMenu(null)} title={menu?.name}>{menu && <><p className="muted">They won't be told.</p><Btn full tone="white" onClick={() => { hideSeeker(menu.id); setMenu(null); }}>Hide for now</Btn><Btn full tone="bad" onClick={() => { hideSeeker(menu.id, true); setMenu(null); }}>Hide for good</Btn></>}</Sheet>
  </section>;
}
