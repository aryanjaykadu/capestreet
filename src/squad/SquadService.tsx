import { useEffect } from "react";
import { DuelLayer } from "./Duel";
import { start } from "./net";
import { readCode } from "./protocol";
import { useSquad } from "./store";
import { useNav } from "../nav";

/** Picks up ?add=CODE from an invite link, once, and clears it from the address bar. */
export function readInvite() {
  const q = new URLSearchParams(location.search), raw = q.get("add");
  if (!raw) return;
  q.delete("add");
  history.replaceState(null, "", `${location.pathname}${q.size ? `?${q}` : ""}#squad`);
  const code = readCode(raw);
  if (code) { useSquad.setState({ adding: code, tab: "find" }); useNav.getState().go("squad"); }
  else useNav.getState().open({ toast: "That invite link looks broken. Ask for a new one." });
}

/** Keeps friends connected on every tab, and shows duel invites anywhere. Nobody is connected until they first open Squad. */
export function SquadService() {
  useEffect(() => {
    useSquad.setState({ service: true });
    readInvite();
    const t = setTimeout(() => { if (useSquad.getState().used) void start(); }, 1500);
    // The world board stays off unless this person joined it, and its code isn't even loaded until then.
    const w = setTimeout(() => { if (useSquad.getState().world) void import("../board/worldLive").then((m) => m.startWorld()).catch(() => {}); }, 4000);
    return () => { clearTimeout(t); clearTimeout(w); useSquad.setState({ service: false }); };
  }, []);
  return <DuelLayer />;
}
