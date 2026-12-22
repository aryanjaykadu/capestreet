import { useEffect, useMemo, type ReactNode } from "react";
import { ThemeProvider } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import Snackbar from "@mui/material/Snackbar";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { applyLook, muiTheme } from "./theme";
import { heartsNow, isPlus, streakNow, useGame } from "./store";
import { TABS, useNav, type Tab } from "./nav";
import { confirmCheckout, getStatus } from "./lib/ai";
import { confetti, play, setJuice } from "./lib/juice";
import { Bag, Cheddar, Chip, Floor as FloorIcon, Heart, Learn as LearnIcon, Mask, Me, Streak } from "./components/Icons";
import { Count, Sheet, pop, useNow } from "./components/ui";
import { MarginCall } from "./components/MarginCall";
import { SideRail, Quests } from "./components/Rail";
import { Learn } from "./screens/Learn";
import { Floor } from "./screens/Floor";
import { Larp } from "./screens/Larp";
import { Shop } from "./screens/Shop";
import { Profile } from "./screens/Profile";
import { LessonScreen } from "./screens/Lesson";
import { Onboarding } from "./screens/Onboarding";
import { Paywall } from "./screens/Paywall";
import { SettingsSheet } from "./screens/Settings";
import { Pip } from "./components/Pip";

const NAV: Record<Tab, { label: string; icon: ReactNode }> = {
  learn: { label: "Climb", icon: <LearnIcon size={26} /> },
  floor: { label: "Floor", icon: <FloorIcon size={26} /> },
  larp: { label: "LARP", icon: <Mask size={26} /> },
  shop: { label: "Shop", icon: <Bag size={26} /> },
  me: { label: "Fund", icon: <Me size={26} /> },
};

export function App() {
  const s = useGame((g) => g.settings);
  const onboarded = useGame((g) => g.onboarded);
  const nav = useNav();
  const system = useMediaQuery("(prefers-color-scheme: dark)");
  const dark = s.mode === "dark" || (s.mode === "auto" && system);
  const theme = useMemo(() => muiTheme(s.palette, dark), [s.palette, dark]);
  useMemo(() => { applyLook(s.palette, dark); setJuice(s); }, [s, dark]);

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
  useEffect(() => { if (nav.tab !== "learn") scrollTo(0, 0); }, [nav.tab]);

  const Screen = { learn: Learn, floor: Floor, larp: Larp, shop: Shop, me: Profile }[nav.tab];
  return (
    <ThemeProvider theme={theme}>
      <MotionConfig reducedMotion={s.calm ? "always" : "user"}>
        {!onboarded ? <Onboarding /> : (
          <>
            <div className={`app tab-${nav.tab}`}>
              <aside className="left">
                <div className="logo"><Pip bust size={46} gaze={false} /><b>Pipsqueak<br />Capital</b></div>
                <nav aria-label="Main">{TABS.map((t) => <NavBtn key={t} t={t} />)}</nav>
              </aside>
              <div className="mid">
                <TopStats />
                <motion.main key={nav.tab} initial={{ opacity: 0, x: nav.tab === "learn" ? 0 : nav.from * 46 }} animate={{ opacity: 1, x: 0 }} transition={{ type: "spring", stiffness: 420, damping: 36 }}><Screen /></motion.main>
              </div>
              <SideRail />
            </div>
            <nav className="tabbar" aria-label="Main">{TABS.map((t) => <NavBtn key={t} t={t} />)}</nav>
          </>
        )}
        <AnimatePresence>{nav.run && <LessonScreen key={nav.run.n} run={nav.run} onExit={nav.end} onPaywall={() => nav.open({ paywall: true })} />}</AnimatePresence>
        <MarginCall open={nav.hearts} onClose={() => nav.open({ hearts: false })} onFixed={() => nav.open({ hearts: false })} onPaywall={() => nav.open({ hearts: false, paywall: true })} />
        <Paywall open={nav.paywall} onClose={() => nav.open({ paywall: false })} />
        <SettingsSheet open={nav.settings} onClose={() => nav.open({ settings: false })} />
        <QuestSheet />
        <Snackbar open={!!nav.toast} autoHideDuration={3600} onClose={(_, why) => { if (why !== "clickaway") nav.open({ toast: "" }); }} anchorOrigin={{ vertical: "top", horizontal: "center" }}><div className="toast" role="status">{nav.toast}</div></Snackbar>
      </MotionConfig>
    </ThemeProvider>
  );
}

function NavBtn({ t }: { t: Tab }) {
  const tab = useNav((n) => n.tab), go = useNav((n) => n.go);
  const on = tab === t;
  return (
    <button className={`nav ${on ? "on" : ""}`} aria-current={on ? "page" : undefined} onClick={() => { if (!on) { play("tick"); go(t); } }}>
      <motion.span animate={on ? { y: [0, -7, 0], scale: [1, 1.15, 1] } : {}} transition={{ duration: 0.34 }}>{NAV[t].icon}</motion.span><b>{NAV[t].label}</b>
    </button>
  );
}

function TopStats() {
  const g = useGame();
  const nav = useNav();
  const now = useNow(1000);
  const { hearts } = heartsNow(g, now);
  const plus = isPlus(g, now), streak = streakNow(g);
  return (
    <header className="top">
      <button className="stat" aria-label={`${streak} day streak`} onClick={() => { play("tap"); nav.open({ quests: true }); }}><Streak size={26} off={!streak} /><b className="num">{streak}</b></button>
      <button className="stat" aria-label={`${g.cheddar} cheddar`} onClick={() => { play("tap"); nav.go("shop"); }}><motion.i key={g.cheddar} initial={{ scale: 1.5, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={pop}><Cheddar size={26} /></motion.i><b><Count to={g.cheddar} from={g.cheddar} /></b></button>
      <button className="stat" aria-label={plus ? "Unlimited hearts" : `${hearts} hearts`} onClick={() => { play("tap"); nav.open({ hearts: true }); }}><motion.i key={hearts} initial={{ scale: 1.4 }} animate={{ scale: 1 }} transition={pop}><Heart size={26} empty={!plus && hearts === 0} /></motion.i><b className="num">{plus ? "∞" : hearts}</b></button>
      <button className={`stat stat-plus ${plus ? "on" : ""}`} aria-label="Blue Chip membership" onClick={() => { play("tap"); nav.open({ paywall: true }); }}><Chip size={26} /><b>{plus ? "Member" : "Blue Chip"}</b></button>
    </header>
  );
}

function QuestSheet() {
  const open = useNav((n) => n.quests), nav = useNav((n) => n.open);
  return <Sheet open={open} onClose={() => nav({ quests: false })} title="Today"><Quests /></Sheet>;
}
