import { useMemo } from "react";
import { heldSyms, useLiveFeed, useTrade } from "./store";

/** Keeps waiting orders, regular buys and alerts working while you're on another tab. */
export function Watch() {
  const accounts = useTrade((s) => s.accounts), alerts = useTrade((s) => s.alerts);
  useLiveFeed(useMemo(() => [...accounts.flatMap((a) => (a.orders.length || a.plans?.length || Object.keys(a.pos).some((k) => k.endsWith("~d") || a.pos[k].qty < 0) ? heldSyms(a) : [])), ...alerts.map((a) => a.sym)], [accounts, alerts]));
  return null;
}
