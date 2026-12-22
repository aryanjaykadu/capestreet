import { motion } from "motion/react";
import { useBrain, wakeBrain } from "./index";
import { CHAT_MODEL } from "./models";
import { Btn } from "../components/ui";
import { Check } from "../components/Icons";
import { buzz, confetti, play } from "../lib/juice";
import "./brain.css";

const wake = async () => { play("whoosh"); buzz(12); try { await wakeBrain(); play("level"); confetti(0.6); } catch { play("wrong"); } };

/** A little glass brain that lights up as the model loads. */
function Orb({ state, progress }: { state: string; progress: number }) {
  const on = state === "ready", busy = state === "loading";
  return (
    <span className={`br-orb ${on ? "on" : ""} ${busy ? "busy" : ""}`} style={{ "--p": on ? 1 : progress } as never} aria-hidden="true">
      <svg viewBox="0 0 64 64" width="100%" height="100%">
        <path className="br-lobe" d="M31 12c-4-5-13-4-15 2-6 0-9 6-7 11-5 3-5 11 0 14-1 7 5 11 10 10 3 5 10 5 12 0Z" /><path className="br-lobe" d="M33 12c4-5 13-4 15 2 6 0 9 6 7 11 5 3 5 11 0 14 1 7-5 11-10 10-3 5-10 5-12 0Z" />
        <path className="br-fold" d="M24 20c-5 0-7 4-6 8M17 36c4-1 7 1 7 5M31 27c-4 0-6 2-6 5M40 20c5 0 7 4 6 8M47 36c-4-1-7 1-7 5M33 27c4 0 6 2 6 5" />
      </svg>
    </span>
  );
}

/** Explains the on-device model, downloads it on a tap and shows how that's going. */
export function BrainCard({ compact }: { compact?: boolean }) {
  const b = useBrain(), ready = b.chat === "ready", busy = b.chat === "loading", none = b.chat === "unsupported";
  const pct = Math.round(b.progress * 100);
  const title = ready ? "The brain is awake" : busy ? (b.saved ? "Waking up" : "Downloading the brain") : none ? "This browser can't run it" : b.saved ? "The brain is asleep" : "Wake the brain";
  const line = ready ? `${CHAT_MODEL.name} is running on this device${b.speed ? ` at about ${b.speed} tokens a second` : ""}. Nothing you type leaves it.`
    : none ? "The language model needs WebGPU, which Chrome, Edge and recent Safari have. Everything else works here."
    : b.saved ? "It's already on this device, so it starts without a download."
    : `An open-source language model that runs on your device. It's ${CHAT_MODEL.mb} MB once, then it works offline. No account, no key.`;
  return (
    <section className={`br-card ${compact ? "br-compact" : ""} ${ready ? "br-ready" : ""}`} aria-label="On-device AI">
      <Orb state={b.chat} progress={b.progress} />
      <div className="br-body">
        <h3>{title}</h3>
        <p>{b.chat === "error" ? b.note : line}</p>
        {busy && (
          <div className="br-load">
            <div className="br-bar" role="progressbar" aria-label="Brain loading" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><motion.i animate={{ width: `${Math.max(4, pct)}%` }} transition={{ type: "spring", stiffness: 90, damping: 20 }} /></div>
            <small><span>{b.note}</span><span className="num">{pct}%</span></small>
          </div>
        )}
        {!compact && !none && <ul className="br-facts">
          <li><Check size={13} />Runs on your device</li><li><Check size={13} />Works offline</li><li><Check size={13} />{CHAT_MODEL.licence}, by {CHAT_MODEL.by}</li>
        </ul>}
        {!ready && !busy && !none && <Btn small quiet onClick={() => void wake()}>{b.chat === "error" ? "Try again" : b.saved ? "Wake it" : `Download ${CHAT_MODEL.mb} MB`}</Btn>}
      </div>
    </section>
  );
}
