import { Suspense, lazy, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { applyLook } from "./theme";
import { Toast, useMedia } from "./components/Sheet";
import { Logo } from "./components/Mark";
import { Loading } from "./m3/shapes";
import { Hero } from "./hero/Hero";
import { backing } from "./hero/types";
import { useHero } from "./hero/store";
import { MAX_HEARTS, capeOf, heartsNow, isPlus, streakNow, useGame } from "./store";
import { levelOf } from "./data/items";
import { flyTo } from "./components/Fly";
import { TABS, followHash, useNav, type Tab } from "./nav";
import { tierOf } from "./data/capes";
import { confirmCheckout, getStatus } from "./lib/ai";
import { confetti, play, setJuice } from "./lib/juice";
import { Bag, Book, Brain, Cheddar, Floor as FloorIcon, Heart, Cape, Joystick, Lab as LabIcon, Mask, Me, People, Streak } from "./components/Icons";
import { Count, Sheet, glide, pop, useNow } from "./components/ui";
import { MarginCall } from "./components/MarginCall";
import { SideRail, Quests } from "./components/Rail";
import { Learn } from "./screens/Learn";
import { Safe } from "./components/Safe";

import { Paywall } from "./screens/Paywall";
import { Locked, Welcome } from "./welcome/Welcome";
import { useMe } from "./people/people";
import { SettingsSheet } from "./screens/Settings";
import { Floater } from "./widgets/Floater";
import { watchDesk } from "./widgets/desk";
import { useSquad } from "./squad/store";
import { dueCount } from "./mind/review";
import { Badge } from "./m3/kit";
import { AdLayer } from "./ads/Ad";
import { SponsorSlot } from "./ads/Sponsor";
import { Landing } from "./grown/Grown";
import { wearSkin } from "./look/shell";

/* The home page comes first. Lessons follow a moment later, so they're ready by the time anyone taps one. */
const lesson = () => import("./screens/Lesson"), LessonScreen = lazy(() => lesson().then((m) => ({ default: m.LessonScreen })));
if (typeof window !== "undefined") setTimeout(() => (window.requestIdleCallback ?? setTimeout)(() => void lesson().catch(() => {})), 900);
const Arcade = lazy(() => import("./games/Arcade").then((m) => ({ default: m.Arcade })));
const Trade = lazy(() => import("./trade/Trade").then((m) => ({ default: m.Trade })));
const TradeWatch = lazy(() => import("./trade/Watch").then((m) => ({ default: m.Watch })));
const SquadService = lazy(() => import("./squad/SquadService").then((m) => ({ default: m.SquadService })));
const Lab = lazy(() => import("./lab/Lab").then((m) => ({ default: m.Lab })));
const Squad = lazy(() => import("./squad/Squad").then((m) => ({ default: m.Squad })));
const Mind = lazy(() => import("./mind/Mind").then((m) => ({ default: m.Mind })));
const Ask = lazy(() => import("./ask/Ask").then((m) => ({ default: m.Ask })));
const Teach = lazy(() => import("./mind/Teach").then((m) => ({ default: m.Teach })));
const Place = lazy(() => import("./mind/Placement").then((m) => ({ default: m.Place })));
const Feed = lazy(() => import("./feed/Feed").then((m) => ({ default: m.Feed })));
const GraphGym = lazy(() => import("./sharp/GraphGym").then((m) => ({ default: m.GraphGym }))), FocusGym = lazy(() => import("./sharp/FocusGym").then((m) => ({ default: m.FocusGym }))), CodePath = lazy(() => import("./code/path/CodePath").then((m) => ({ default: m.CodePath })));
const CalmClock = lazy(() => import("./sharp/timer").then((m) => ({ default: m.CalmClock })));
const Bell = lazy(() => import("./bell/Bell").then((m) => ({ default: m.Bell })));
const Calls = lazy(() => import("./calls/Calls").then((m) => ({ default: m.Calls })));
const Act = lazy(() => import("./screens/Act").then((m) => ({ default: m.Act })));
const Shop = lazy(() => import("./screens/Shop").then((m) => ({ default: m.Shop })));
const Profile = lazy(() => import("./screens/Profile").then((m) => ({ default: m.Profile })));
const Studio = lazy(() => import("./hero/Studio").then((m) => ({ default: m.Studio })));

/** The phone dock. Everything else is one tap away from the top bar. */
const DOCK: Tab[] = ["learn", "arcade", "trade", "mind", "squad"];
const WIDE: Tab[] = ["arcade", "trade", "lab", "squad", "hero", "act"];

/** Profiles already unlocked since the app was opened. */
const opened = new Set<string>();
const NAV: Record<Tab, { label: string; icon: ReactNode }> = {
  learn: { label: "Learn", icon: <Book size={24} /> },
  arcade: { label: "Play", icon: <Joystick size={24} /> },
  mind: { label: "Mind", icon: <Brain size={24} /> },
  trade: { label: "Trade", icon: <FloorIcon size={24} /> },
  act: { label: "Role play", icon: <Mask size={24} /> },
  lab: { label: "Lab", icon: <LabIcon size={24} /> },
  squad: { label: "Squad", icon: <People size={24} /> },
  hero: { label: "Hero", icon: <Cape size={24} /> },
  shop: { label: "Shop", icon: <Bag size={24} /> },
  me: { label: "Profile", icon: <Me size={24} /> },
};

/** Changing the language builds the page afresh, so every label is read again. */
export function App() { const lang = useGame((g) => g.settings.lang); return <Street key={lang} />; }

function Street() {
  const s = useGame((g) => g.settings), who = useMe(), [shut, setShut] = useState(!!who?.key && !opened.has(who.id));
  const onboarded = useGame((g) => g.onboarded), kid = useGame((g) => g.kid);
  const nav = useNav();
  const system = useMedia("(prefers-color-scheme: dark)");
  const dark = s.mode === "dark" || (s.mode === "auto" && system);
  useMemo(() => { applyLook(s.palette, dark, s.own); wearSkin(s.skin); setJuice(s); }, [s, dark]);

  useEffect(() => { void getStatus().then((status) => nav.open({ status })); }, []);
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const id = q.get("session_id");
    if (!q.has("checkout")) return;
    history.replaceState(null, "", "/");
    if (q.get("checkout") !== "success" || !id) return nav.open({ toast: "Checkout cancelled. Nothing was charged." });
    confirmCheckout(id).then((r) => {
      if (!r.paid) return nav.open({ toast: "That payment hasn't gone through yet." });
      if (useGame.getState().grant(id, r.kind, r.cheddar, r.cape)) { confetti(1.4); play("level"); nav.open({ toast: r.kind === "plus" ? `Your ${tierOf(r.cape ?? 2)!.name} is on. Fly.` : `${r.cheddar} cheddar added.` }); }
    }).catch((e) => nav.open({ toast: (e as Error).message }));
  }, []);
  useEffect(() => { if (!onboarded) return; followHash(); addEventListener("hashchange", followHash); return () => removeEventListener("hashchange", followHash); }, [onboarded]);
  useEffect(watchDesk, []);
  useEffect(() => {
    const t = setTimeout(() => void import("./calls/settle").then((m) => m.settleAll()).then((d) => { if (d.length) { play("coin"); nav.open({ toast: d.length === 1 ? `Your call on ${d[0].name.replace(/^The/, "the")} settled. You scored ${d[0].score}.` : `${d.length} of your calls settled.` }); } }).catch(() => {}), 6000);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => { if (nav.tab !== "learn") scrollTo(0, 0); }, [nav.tab]);

  const Screen = { learn: Learn, arcade: Arcade, mind: Mind, trade: Trade, act: Act, lab: Lab, squad: kid ? Studio : Squad, hero: Studio, shop: Shop, me: Profile }[nav.tab];
  return (
    <>
      <MotionConfig reducedMotion={s.calm ? "always" : "user"}>
        {who && shut ? <Locked who={who} onOpen={() => { opened.add(who.id); setShut(false); }} /> : !who || !onboarded ? <Welcome /> : (
          <>
            <div className={`app tab-${nav.tab} ${WIDE.includes(nav.tab) ? "wide" : ""}`}>
              <aside className="left">
                <Logo />
                <nav aria-label="Main">{TABS.filter((t) => !kid || t !== "squad").map((t) => <NavBtn key={t} t={t} />)}</nav>
              </aside>
              <div className="mid">
                <TopStats />
                <motion.main key={nav.tab} initial={{ opacity: 0, x: nav.from * 36 }} animate={{ opacity: 1, x: 0 }} transition={{ x: glide, opacity: { duration: 0.18 } }}><Safe of={nav.tab}><Suspense fallback={<div className="loading"><Loading size={56} /></div>}><Screen /></Suspense></Safe></motion.main>
              </div>
              {!WIDE.includes(nav.tab) && <SideRail />}
            </div>
            <nav className="tabbar" aria-label="Main">{(kid ? DOCK.map((t) => (t === "squad" ? "hero" : t)) : DOCK).map((t) => <NavBtn key={t} t={t} dock />)}</nav>
          </>
        )}
        <Safe of={String(nav.run?.n)} onFail={(toast) => { nav.end(); nav.open({ toast }); }}><Suspense fallback={null}><AnimatePresence>{nav.run && <LessonScreen key={nav.run.n} run={nav.run} onExit={nav.end} onPaywall={() => nav.open({ paywall: true })} />}</AnimatePresence></Suspense></Safe>
        <Safe of={String(nav.teach)} onFail={(toast) => nav.open({ teach: false, toast })}><Suspense fallback={null}><AnimatePresence>{nav.teach && onboarded && <Teach key="teach" first={nav.topic} onClose={() => { if (location.hash === "#teach") history.replaceState(null, "", "#mind"); nav.open({ teach: false, topic: "" }); }} />}</AnimatePresence></Suspense></Safe>
        <Safe of={nav.gym} onFail={(toast) => nav.open({ gym: "", toast })}><Suspense fallback={null}><AnimatePresence>{onboarded && nav.gym === "graphs" && <GraphGym key="graphs" onClose={() => nav.open({ gym: "" })} />}{onboarded && nav.gym === "focus" && <FocusGym key="focus" onClose={() => nav.open({ gym: "" })} />}{onboarded && nav.gym === "code" && <CodePath key="code" onClose={() => nav.open({ gym: "" })} />}</AnimatePresence>{onboarded && <CalmClock onOpen={() => nav.open({ gym: "focus" })} />}</Suspense></Safe>
        <Safe of={String(nav.feed)} onFail={(toast) => nav.open({ feed: false, toast })}><Suspense fallback={null}><AnimatePresence>{nav.feed && onboarded && <Feed key="feed" between={() => <SponsorSlot place="feed" />} onClose={() => { if (location.hash === "#scroll") history.replaceState(null, "", "#learn"); nav.open({ feed: false }); }} />}</AnimatePresence></Suspense></Safe>
        <Safe of={String(nav.bell)} onFail={(toast) => nav.open({ bell: false, toast })}><Suspense fallback={null}><AnimatePresence>{nav.bell && onboarded && <Bell key="bell" onClose={() => { if (location.hash === "#bell") history.replaceState(null, "", "#learn"); nav.open({ bell: false }); }} />}</AnimatePresence></Suspense></Safe>
        <Safe of={String(nav.calls)} onFail={(toast) => nav.open({ calls: false, toast })}><Suspense fallback={null}><AnimatePresence>{nav.calls && onboarded && <Calls key="calls" onClose={() => { if (location.hash === "#call") history.replaceState(null, "", "#learn"); nav.open({ calls: false }); }} />}</AnimatePresence></Suspense></Safe>
        <Safe of={String(nav.place)} onFail={(toast) => nav.open({ place: "", toast })}><Suspense fallback={null}><AnimatePresence>{nav.place && onboarded && <Place key="place" trackId={nav.place} onClose={() => nav.open({ place: "" })} />}</AnimatePresence></Suspense></Safe>
        <Safe of={nav.ask} onFail={(toast) => nav.open({ ask: "", toast })}><Suspense fallback={null}><AnimatePresence>{nav.ask && onboarded && <Ask key="ask" first={nav.ask.trim()} onClose={() => { if (location.hash === "#ask") history.replaceState(null, "", "#mind"); nav.open({ ask: "" }); }} />}</AnimatePresence></Suspense></Safe>
        <MarginCall open={nav.hearts} onClose={() => nav.open({ hearts: false })} onFixed={() => nav.open({ hearts: false })} onPaywall={() => nav.open({ hearts: false, paywall: true })} />
        <Paywall open={nav.paywall} onClose={() => nav.open({ paywall: false })} />
        <SettingsSheet open={nav.settings} onClose={() => nav.open({ settings: false })} />
        <QuestSheet />
        {s.film && <div className="film" aria-hidden="true" />}
        <AdLayer />
        <Floater />
        {onboarded && nav.tab !== "trade" && <Safe onFail={() => {}}><Suspense fallback={null}><TradeWatch /></Suspense></Safe>}
        {onboarded && !kid && <Safe onFail={() => {}}><Suspense fallback={null}><SquadService /></Suspense></Safe>}
        {onboarded && <Landing />}
        <Toast text={nav.toast} onDone={() => nav.open({ toast: "" })} />
      </MotionConfig>
    </>
  );
}

function NavBtn({ t, dock }: { t: Tab; dock?: boolean }) {
  const tab = useNav((n) => n.tab), go = useNav((n) => n.go);
  const due = useGame((g) => (t === "mind" ? dueCount(g, Date.now()) : 0)), unread = useSquad((s) => (t === "squad" ? Object.values(s.unread).reduce((n, v) => n + v, 0) : 0)), on = tab === t, news = on ? 0 : due + unread;
  const ico = <motion.span initial={false} animate={{ scale: on ? [1, 0.82, 1] : 1 }} transition={{ duration: 0.35 }} style={{ position: "relative" }}>{NAV[t].icon}</motion.span>;
  return (
    <button className={`nav ${on ? "on" : ""}`} aria-current={on ? "page" : undefined} onClick={() => { if (!on) { play("nav"); go(t); } }}>
      {dock ? <span className="nav-ico"><NavPill on={on} /><Badge n={news}>{ico}</Badge></span> : <><NavPill on={on} /><span className="nav-ico"><Badge n={news}>{ico}</Badge></span></>}<b>{NAV[t].label}</b>
    </button>
  );
}

/** The active pill opens from the middle, as Material draws it. */
const NavPill = ({ on }: { on: boolean }) => <motion.i className="nav-blob" initial={false} animate={{ scaleX: on ? 1 : 0.3, opacity: on ? 1 : 0 }} transition={{ scaleX: pop, opacity: { duration: 0.12 } }} />;

/** Throws coins, bolts or hearts at a counter whenever its number goes up. */
function useRain(value: number, kind: "coin" | "heart", per: number) {
  const el = useRef<HTMLButtonElement>(null), was = useRef(value);
  useEffect(() => { const up = value - was.current; was.current = value; if (up > 0) flyTo(el.current, kind, up / per); }, [value]);
  return el;
}

function TopStats() {
  const g = useGame();
  const nav = useNav(), look = useHero((h) => h.look);
  const now = useNow(1000);
  const { hearts } = heartsNow(g, now);
  const plus = isPlus(g, now), streak = streakNow(g), lv = levelOf(g.xp), coins = useRain(g.cheddar, "coin", 3), life = useRain(plus ? MAX_HEARTS : hearts, "heart", 0.34);
  return (
    <header className="top">
      <button className="stat me-chip" aria-label={`Your profile, level ${lv.level}`} onClick={() => { play("nav"); nav.go("me"); }}><span style={{ background: backing(look) }}><Hero look={look} size={39} bust /></span><em className="me-lv"><b className="num">{lv.level}</b><i><u style={{ width: `${(lv.into / lv.need) * 100}%` }} /></i></em></button>
      <button className="stat" aria-label={`${streak} day streak`} onClick={() => { play("tap"); nav.open({ quests: true }); }}><Streak size={22} off={!streak} /><b className="num">{streak}</b></button>
      <button ref={coins} className="stat" aria-label={`${g.cheddar} cheddar`} onClick={() => { play("tap"); nav.go("shop"); }}><motion.i key={g.cheddar} initial={{ scale: 1.5, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={pop}><Cheddar size={22} /></motion.i><b><Count to={g.cheddar} from={g.cheddar} /></b></button>
      <button ref={life} className="stat" aria-label={plus ? "Unlimited hearts" : `${hearts} hearts`} onClick={() => { play("tap"); nav.open({ hearts: true }); }}><motion.i key={hearts} initial={{ scale: 1.4 }} animate={{ scale: 1 }} transition={pop}><Heart size={22} empty={!plus && hearts === 0} /></motion.i><b className="num">{plus ? "∞" : hearts}</b></button>
      {!g.kid && <button className={`stat stat-plus ${plus ? "on" : ""}`} aria-label="Capes" onClick={() => { play("tap"); nav.open({ paywall: true }); }}><Cape size={22} /><b>{tierOf(capeOf(g, now))?.name ?? "Get a cape"}</b></button>}
    </header>
  );
}

function QuestSheet() {
  const open = useNav((n) => n.quests), nav = useNav((n) => n.open);
  return <Sheet open={open} onClose={() => nav({ quests: false })} title="Today"><Quests /></Sheet>;
}
