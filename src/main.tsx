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
import { App } from "./App";
import { Safe, watchReleases } from "./components/Safe";
import { registerOffline } from "./ai/offline";
import { watchInstall } from "./look/install";
import { installShapes } from "./m3/shapes";
import { installTouch } from "./m3/touch";

watchInstall();
watchReleases();
installShapes();
installTouch();

createRoot(document.getElementById("root")!).render(<StrictMode><Safe><App /></Safe></StrictMode>);

if (import.meta.env.PROD) registerOffline();
