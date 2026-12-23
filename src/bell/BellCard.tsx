import { hueVars } from "../components/ui";
import { play } from "../lib/juice";
import { dayKey } from "../store";
import { useBell } from "./store";
import "./bell.css";

/** The way in, near the top of Learn. */
export function BellCard({ onOpen }: { onOpen: () => void }) {
  const kept = useBell(), day = dayKey(), done = kept.day === day;
  return <button className={`bell-card ripple ${done ? "done" : ""}`} style={hueVars("butter")} onClick={() => { play("open"); onOpen(); }}><svg viewBox="0 0 200 220" aria-hidden="true"><g stroke="#17122B" strokeWidth="11" strokeLinejoin="round" strokeLinecap="round"><path d="M82 26a18 18 0 1 1 36 0v14H82Z" fill="#E09A12" /><circle cx="100" cy="188" r="17" fill="#B97200" /><path d="M100 38c34 0 50 26 52 62 2 34 8 48 26 62 6 5 3 14-5 14H27c-8 0-11-9-5-14 18-14 24-28 26-62 2-36 18-62 52-62Z" fill="#FFC22E" /></g></svg>
    <span><b>The Bell</b><small>{done ? `You got ${kept.right} of ${kept.of} today. A new one tomorrow.` : "Today's real market, in 90 seconds"}</small></span>{(done ? kept.run > 0 : kept.run > 1) && <em className="num" aria-label={`${kept.run} in a row`}>{kept.run}</em>}</button>;
}
