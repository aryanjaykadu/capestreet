import { useEffect, useState } from "react";
import { hueVars } from "../components/ui";
import { Pic } from "../components/Pic";
import { play } from "../lib/juice";
import { useGame } from "../store";
import type { Hue } from "../data/course";
import type { Card } from "./deck";
import { seedOf, useCardsToday, useFeed } from "./store";
import "./feed.css";

/** The way in, on Learn. It shows the card that really comes first. The cards themselves load once the page has settled. */
export function FeedCard({ onOpen }: { onOpen: () => void }) {
  const n = useCardsToday(), seed = useFeed(seedOf), done = useGame((g) => g.done), mem = useGame((g) => g.mem), kid = useGame((g) => g.kid), [first, set] = useState<{ c: Card; hue: Hue; line: string } | null>(null);
  useEffect(() => { let on = true; const t = setTimeout(() => void Promise.all([import("./now"), import("./deck")]).then(([{ dealNow }, { hueOf, lineOf }]) => { const c = dealNow(1)[0]; if (on && c) set({ c, hue: hueOf(c.skill), line: lineOf(c) }); }).catch(() => {}), first ? 0 : 350); return () => { on = false; clearTimeout(t); }; }, [seed, done, mem, kid]);
  return <button className="fd-enter ripple" style={hueVars(first?.hue ?? "pink")} onClick={() => { play("open"); onOpen(); }}>
    <span className="fd-peek" aria-hidden="true"><i /><i /><span>{first && (first.c.k === "story" ? <><Pic key={first.c.id} is={first.c.steps[0][1]} /><em>{first.line}</em></> : <strong>{first.line}</strong>)}</span></span>
    <span className="fd-say"><b>Scroll to learn</b><small>{n ? (n === 1 ? "1 card done today" : `${n} cards done today`) : "Quick cards. Swipe, tap, learn something."}</small></span></button>;
}
