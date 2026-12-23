import { Suspense, lazy, useEffect, useMemo, type ReactNode } from "react";
import { ThemeProvider } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import Snackbar from "@mui/material/Snackbar";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { applyLook, muiTheme } from "./theme";
import { Logo } from "./components/Logo";
import { Loading } from "./m3/shapes";
import { Hero } from "./hero/Hero";
import { useHero } from "./hero/store";
import { heartsNow, isPlus, streakNow, useGame } from "./store";
import { TABS, followHash, useNav, type Tab } from "./nav";
import { confirmCheckout, getStatus } from "./lib/ai";
import { confetti, play, setJuice } from "./lib/juice";
import { Bag, Book, Brain, Cheddar, Chip, Floor as FloorIcon, Heart, Cape, Joystick, Lab as LabIcon, Mask, People, Stats, Streak } from "./components/Icons";
import { Count, Sheet, glide, pop, useNow } from "./components/ui";
import { MarginCall } from "./components/MarginCall";
import { SideRail, Quests } from "./components/Rail";
import { Learn } from "./screens/Learn";
import { LessonScreen } from "./screens/Lesson";
import { Safe } from "./components/Safe";
import { Onboarding } from "./screens/Onboarding";
import { Paywall } from "./screens/Paywall";
import { SettingsSheet } from "./screens/Settings";
import { Floater } from "./widgets/Floater";
import { watchDesk } from "./widgets/desk";

const Arcade = lazy(() => import("./games/Arcade").then((m) => ({ default: m.Arcade })));
const Trade = lazy(() => import("./trade/Trade").then((m) => ({ default: m.Trade })));
const TradeWatch = lazy(() => import("./trade/Watch").then((m) => ({ default: m.Watch })));
const SquadService = lazy(() => import("./squad/SquadService").then((m) => ({ default: m.SquadService })));
const Lab = lazy(() => import("./lab/Lab").then((m) => ({ default: m.Lab })));
const Squad = lazy(() => import("./squad/Squad").then((m) => ({ default: m.Squad })));
const Mind = lazy(() => import("./mind/Mind").then((m) => ({ default: m.Mind })));
const Teach = lazy(() => import("./mind/Teach").then((m) => ({ default: m.Teach })));
const Place = lazy(() => import("./mind/Placement").then((m) => ({ default: m.Place })));
const Calls = lazy(() => import("./calls/Calls").then((m) => ({ default: m.Calls })));
const Larp = lazy(() => import("./screens/Larp").then((m) => ({ default: m.Larp })));
const Shop = lazy(() => import("./screens/Shop").then((m) => ({ default: m.Shop })));
const Profile = lazy(() => import("./screens/Profile").then((m) => ({ default: m.Profile })));
const Studio = lazy(() => import("./hero/Studio").then((m) => ({ default: m.Studio })));

/** The phone dock. Everything else is one tap away from the top bar. */
const DOCK: Tab[] = ["learn", "arcade", "trade", "mind", "squad"];
const WIDE: Tab[] = ["arcade", "trade", "lab", "squad", "hero", "larp"];

const NAV: Record<Tab, { label: string; icon: ReactNode }> = {
  learn: { label: "Learn", icon: <Book size={24} /> },
  arcade: { label: "Play", icon: <Joystick size={24} /> },
  mind: { label: "Mind", icon: <Brain size={24} /> },
  trade: { label: "Trade", icon: <FloorIcon size={24} /> },
  larp: { label: "LARP", icon: <Mask size={24} /> },
  lab: { label: "Lab", icon: <LabIcon size={24} /> },
  squad: { label: "Squad", icon: <People size={24} /> },
  hero: { label: "Hero", icon: <Cape size={24} /> },
  shop: { label: "Shop", icon: <Bag size={24} /> },
  me: { label: "Stats", icon: <Stats size={24} /> },
};

export function App() {
  const s = useGame((g) => g.settings);
  const onboarded = useGame((g) => g.onboarded);
  const nav = useNav();
  const system = useMediaQuery("(prefers-color-scheme: dark)");
  const dark = s.mode === "dark" || (s.mode === "auto" && system);
  const theme = useMemo(() => muiTheme(s.palette, dark, s.own), [s.palette, dark, s.own]);
  useMemo(() => { applyLook(s.palette, dark, s.own); setJuice(s); }, [s, dark]);

  useEffect(() => { void getStatus().then((status) => nav.open({ status })); }, []);
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const id = q.get("session_id");
    if (!q.has("checkout")) return;
    history.replaceState(null, "", "/");
    if (q.get("checkout") !== "success" || !id) return nav.open({ toast: "Checkout cancelled. Nothing was charged." });
    confirmCheckout(id).then((r) => {
      if (!r.paid) return nav.open({ toast: "That payment hasn't gone through yet." });
      if (useGame.getState().grant(id, r.kind, r.cheddar)) { confetti(1.4); play("level"); nav.open({ toast: r.kind === "plus" ? "Welcome to Blue Chip!" : `${r.cheddar} cheddar added.` }); }
    }).catch((e) => nav.open({ toast: (e as Error).message }));
  }, []);
  useEffect(() => { if (!onboarded) return; followHash(); addEventListener("hashchange", followHash); return () => removeEventListener("hashchange", followHash); }, [onboarded]);
  useEffect(watchDesk, []);
  useEffect(() => {
    const t = setTimeout(() => void import("./calls/settle").then((m) => m.settleAll()).then((d) => { if (d.length) { play("coin"); nav.open({ toast: d.length === 1 ? `Your call on ${d[0].name.replace(/^The/, "the")} settled. You scored ${d[0].score}.` : `${d.length} of your calls settled.` }); } }).catch(() => {}), 6000);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => { if (nav.tab !== "learn") scrollTo(0, 0); }, [nav.tab]);

  const Screen = { learn: Learn, arcade: Arcade, mind: Mind, trade: Trade, larp: Larp, lab: Lab, squad: Squad, hero: Studio, shop: Shop, me: Profile }[nav.tab];
  return (
    <ThemeProvider theme={theme}>
      <MotionConfig reducedMotion={s.calm ? "always" : "user"}>
        {!onboarded ? <Onboarding /> : (
          <>
            <div className={`app tab-${nav.tab} ${WIDE.includes(nav.tab) ? "wide" : ""}`}>
              <aside className="left">
                <Logo />
                <nav aria-label="Main">{TABS.map((t) => <NavBtn key={t} t={t} />)}</nav>
              </aside>
              <div className="mid">
                <TopStats />
                <motion.main key={nav.tab} initial={{ opacity: 0, x: nav.from * 36 }} animate={{ opacity: 1, x: 0 }} transition={{ x: glide, opacity: { duration: 0.18 } }}><Safe of={nav.tab}><Suspense fallback={<div className="loading"><Loading size={56} /></div>}><Screen /></Suspense></Safe></motion.main>
              </div>
              {!WIDE.includes(nav.tab) && <SideRail />}
            </div>
            <nav className="tabbar" aria-label="Main">{DOCK.map((t) => <NavBtn key={t} t={t} dock />)}</nav>
          </>
        )}
        <AnimatePresence>{nav.run && <LessonScreen key={nav.run.n} run={nav.run} onExit={nav.end} onPaywall={() => nav.open({ paywall: true })} />}</AnimatePresence>
        <Safe of={String(nav.teach)} onFail={(toast) => nav.open({ teach: false, toast })}><Suspense fallback={null}><AnimatePresence>{nav.teach && onboarded && <Teach key="teach" first={nav.topic} onClose={() => { if (location.hash === "#teach") history.replaceState(null, "", "#mind"); nav.open({ teach: false, topic: "" }); }} />}</AnimatePresence></Suspense></Safe>
        <Safe of={String(nav.calls)} onFail={(toast) => nav.open({ calls: false, toast })}><Suspense fallback={null}><AnimatePresence>{nav.calls && onboarded && <Calls key="calls" onClose={() => { if (location.hash === "#call") history.replaceState(null, "", "#learn"); nav.open({ calls: false }); }} />}</AnimatePresence></Suspense></Safe>
        <Safe of={String(nav.place)} onFail={(toast) => nav.open({ place: "", toast })}><Suspense fallback={null}><AnimatePresence>{nav.place && onboarded && <Place key="place" trackId={nav.place} onClose={() => nav.open({ place: "" })} />}</AnimatePresence></Suspense></Safe>
        <MarginCall open={nav.hearts} onClose={() => nav.open({ hearts: false })} onFixed={() => nav.open({ hearts: false })} onPaywall={() => nav.open({ hearts: false, paywall: true })} />
        <Paywall open={nav.paywall} onClose={() => nav.open({ paywall: false })} />
        <SettingsSheet open={nav.settings} onClose={() => nav.open({ settings: false })} />
        <QuestSheet />
        <Floater />
        {onboarded && nav.tab !== "trade" && <Safe onFail={() => {}}><Suspense fallback={null}><TradeWatch /></Suspense></Safe>}
        {onboarded && <Safe onFail={() => {}}><Suspense fallback={null}><SquadService /></Suspense></Safe>}
        <Snackbar open={!!nav.toast} autoHideDuration={3600} onClose={(_, why) => { if (why !== "clickaway") nav.open({ toast: "" }); }} anchorOrigin={{ vertical: "top", horizontal: "center" }}><div className="toast" role="status">{nav.toast}</div></Snackbar>
      </MotionConfig>
    </ThemeProvider>
  );
}

function NavBtn({ t, dock }: { t: Tab; dock?: boolean }) {
  const tab = useNav((n) => n.tab), go = useNav((n) => n.go);
  const on = tab === t, ico = <motion.span initial={false} animate={{ scale: on ? [1, 0.82, 1] : 1 }} transition={{ duration: 0.35 }} style={{ position: "relative" }}>{NAV[t].icon}</motion.span>;
  return (
    <button className={`nav ${on ? "on" : ""}`} aria-current={on ? "page" : undefined} onClick={() => { if (!on) { play("whoosh"); go(t); } }}>
      {dock ? <span className="nav-ico"><NavPill on={on} />{ico}</span> : <><NavPill on={on} /><span className="nav-ico">{ico}</span></>}<b>{NAV[t].label}</b>
    </button>
  );
}

/** The active pill opens from the middle, as Material draws it. */
const NavPill = ({ on }: { on: boolean }) => <motion.i className="nav-blob" initial={false} animate={{ scaleX: on ? 1 : 0.3, opacity: on ? 1 : 0 }} transition={{ scaleX: pop, opacity: { duration: 0.12 } }} />;

function TopStats() {
  const g = useGame();
  const nav = useNav(), look = useHero((h) => h.look);
  const now = useNow(1000);
  const { hearts } = heartsNow(g, now);
  const plus = isPlus(g, now), streak = streakNow(g);
  return (
    <header className="top">
      <button className="stat me-chip" aria-label="Your hero" onClick={() => { play("whoosh"); nav.go("hero"); }}><span style={{ background: look.bg }}><Hero look={look} size={50} bust /></span></button>
      <button className="stat" aria-label={`${streak} day streak`} onClick={() => { play("tap"); nav.open({ quests: true }); }}><Streak size={22} off={!streak} /><b className="num">{streak}</b></button>
      <button className="stat" aria-label={`${g.cheddar} cheddar`} onClick={() => { play("tap"); nav.go("shop"); }}><motion.i key={g.cheddar} initial={{ scale: 1.5, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={pop}><Cheddar size={22} /></motion.i><b><Count to={g.cheddar} from={g.cheddar} /></b></button>
      <button className="stat" aria-label={plus ? "Unlimited hearts" : `${hearts} hearts`} onClick={() => { play("tap"); nav.open({ hearts: true }); }}><motion.i key={hearts} initial={{ scale: 1.4 }} animate={{ scale: 1 }} transition={pop}><Heart size={22} empty={!plus && hearts === 0} /></motion.i><b className="num">{plus ? "∞" : hearts}</b></button>
      <button className={`stat stat-plus ${plus ? "on" : ""}`} aria-label="Blue Chip membership" onClick={() => { play("tap"); nav.open({ paywall: true }); }}><Chip size={22} /><b>{plus ? "Member" : "Blue Chip"}</b></button>
    </header>
  );
}

function QuestSheet() {
  const open = useNav((n) => n.quests), nav = useNav((n) => n.open);
  return <Sheet open={open} onClose={() => nav({ quests: false })} title="Today"><Quests /></Sheet>;
}
