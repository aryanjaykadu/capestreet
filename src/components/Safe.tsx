import { Component, type ReactNode } from "react";
import { Pip } from "./Pip";
import { Btn } from "./ui";
import { lastRestore, undoRestore } from "../look/backup";

interface Props { children: ReactNode; /** Changing this gives the screen a fresh start. */ of?: string; /** For pop-ups: close it and say why, and draw nothing. */ onFail?: (line: string) => void; }
const why = () => (navigator.onLine ? "Something broke on our side. Your progress is safe." : "This page isn't saved on this device yet. Open it once with a connection and it will work offline after that.");

/** Keeps one broken or missing screen from taking the whole app down with it. */
export class Safe extends Component<Props, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  componentDidCatch(e: unknown) { console.warn("screen", e); this.props.onFail?.(why()); }
  componentDidUpdate(was: Props) { if (this.state.bad && was.of !== this.props.of) this.setState({ bad: false }); }
  render() {
    if (!this.state.bad) return this.props.children;
    if (this.props.onFail) return null;
    const was = lastRestore();
    return <div className="broke" role="alert"><Pip mood="sad" size={130} /><h1>This page didn't open</h1><p>{why()}</p><Btn onClick={() => location.reload()}>Try again</Btn>{was && <Btn tone="white" onClick={() => undoRestore(was)}>Undo my last restore</Btn>}</div>;
  }
}

/** After a new release, a page left open asks for files that are gone. One reload fetches the new version. */
export function watchReleases() {
  addEventListener("vite:preloadError", (e) => {
    let last = 0;
    try { last = Number(sessionStorage.getItem("cs-reloaded") ?? 0); } catch { return; }
    if (!navigator.onLine || Date.now() - last < 30_000) return;
    e.preventDefault(); sessionStorage.setItem("cs-reloaded", String(Date.now())); location.reload();
  });
}
