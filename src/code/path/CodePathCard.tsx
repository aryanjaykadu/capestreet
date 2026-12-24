import { Bar } from "../../components/ui";
import { buzz, play } from "../../lib/juice";
import { useCode } from "../store";
import { STEPS } from "./steps";
import { countDone, nextStep } from "./progress";
import "./path.css";

/** The way into the Python path, for the Lab and the Learn page. */
export function CodePathCard({ onOpen }: { onOpen: () => void }) {
  const done = useCode((s) => s.path), n = countDone(done), next = nextStep(done);
  return <button type="button" className="pth-card ripple" onClick={() => { play("open"); buzz("open"); onOpen(); }}>
    <svg viewBox="0 0 150 96" aria-hidden="true"><rect width="150" height="96" rx="22" fill="#17132b" /><path d="M18 24h30M56 24h46" stroke="#ff9ec2" strokeWidth="7" strokeLinecap="round" /><path d="M32 42h52" stroke="#8ec5ff" strokeWidth="7" strokeLinecap="round" /><path d="M20 74 44 64 62 70 88 52 106 60 130 38" fill="none" stroke="#ffd21f" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" /></svg>
    <span><strong>Python for money</strong><small>{!n ? "Never coded? Start here. You'll write a small backtest by the end." : next ? `Next: ${next.name}` : "All finished. Go back to any step."}</small>{n > 0 && <span className="pth-meter"><Bar value={n / STEPS.length} label="Python path" /><em className="num">{n}/{STEPS.length}</em></span>}</span></button>;
}
