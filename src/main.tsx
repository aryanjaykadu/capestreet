import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/onest";
import "@fontsource/dela-gothic-one/latin-400.css";
import "./styles.css";
import "./look.css";
import { App } from "./App";
import { registerOffline } from "./ai/offline";

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);

if (import.meta.env.PROD) registerOffline();
