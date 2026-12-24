import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./m3/base.css";
import "@fontsource-variable/google-sans-flex/rond.css";
import "@material/web/labs/gb/styles/shape/md-shape-tokens.css";
import "@material/web/labs/gb/styles/typography/md-typography-tokens.css";
import "@material/web/labs/gb/styles/elevation/md-elevation-tokens.css";
import "@material/web/labs/gb/components/ripple/ripple.css";
import "@material/web/labs/gb/components/focus/focus-ring.css";
import "@material/web/labs/gb/components/button/button.css";
import "@material/web/labs/gb/components/iconbutton/icon-button.css";
import "@material/web/labs/gb/components/switch/switch.css";
import "./styles.css";
import "./mind/mind.css";
import "./look/glass.css";
import { App } from "./App";
import { useGame } from "./store";
import { setLanguage } from "./i18n";
import { comeBack, keepSynced } from "./people/cloud";
import { arrive } from "./people/arrive";
import { edit, me } from "./people/people";
import { useHero } from "./hero/store";
import { joinShell } from "./look/shell";
import { trapBack } from "./nav";
import { Safe, watchReleases } from "./components/Safe";
import { registerOffline } from "./ai/offline";
import { watchInstall } from "./look/install";
import { installShapes } from "./m3/shapes";
import { installTouch } from "./m3/touch";
import { warmUp } from "./lib/juice";
import { letRest } from "./look/rest";
import { markCopies } from "./look/home";
import { installTooltips } from "./m3/kit";

watchInstall();
watchReleases();
installShapes();
installTouch();
installTooltips();
letRest();
markCopies();
// Records the sound effects once the first screen has settled.
setTimeout(() => (window.requestIdleCallback ?? setTimeout)(() => { if (useGame.getState().settings.volume > 0) warmUp(); }), 1800);

/** Comes back from Google or Apple if that's how the page was opened, then loads the language, then draws. */
async function start() {
  try { const s = await comeBack(); if (s) await arrive(s, "google"); } catch { /* the sign-in page is still there */ }
  try { await setLanguage(useGame.getState().settings.lang); } catch { /* English still works */ }
  createRoot(document.getElementById("root")!).render(<StrictMode><Safe><App /></Safe></StrictMode>);
  keepSynced();
  joinShell(); trapBack();
  // The profile card always shows the hero as it is now.
  let wait = 0; useHero.subscribe((h) => { clearTimeout(wait); wait = window.setTimeout(() => { const m = me(); if (m && (m.name !== h.name || m.look !== h.look) && h.name.trim()) edit({ look: h.look, ...(m.name !== h.name ? { name: h.name } : {}) }); }, 700); });
}
void start();

if (import.meta.env.PROD) registerOffline();
