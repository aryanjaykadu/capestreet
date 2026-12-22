import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Btn, Sheet } from "../components/ui";
import { buzz, confetti, isCalm, play } from "../lib/juice";
import { Hero } from "./Hero";
import { PhotoError, heroFromPhoto, toCanvas, warmUp, type PhotoResult, type Step } from "./fromPhoto";
import type { HeroLook } from "./types";

const STEPS: Record<Step, string> = { load: "Warming up the scanner. The first time takes a few seconds.", face: "Finding your face", hair: "Measuring your hair", draw: "Drawing your hero" };
type Stage = "pick" | "camera" | "scan" | "done";

export function PhotoSheet({ open, onClose, look, onUse }: { open: boolean; onClose: () => void; look: HeroLook; onUse: (p: Partial<HeroLook>) => void }) {
  const [stage, setStage] = useState<Stage>("pick"), [step, setStep] = useState<Step>("load"), [error, setError] = useState("");
  const [shot, setShot] = useState(""), [got, setGot] = useState<PhotoResult | null>(null);
  const file = useRef<HTMLInputElement>(null), video = useRef<HTMLVideoElement>(null), stream = useRef<MediaStream | null>(null), run = useRef(0);

  const stop = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; };
  const reset = () => { run.current++; stop(); setStage("pick"); setShot(""); setGot(null); };
  useEffect(() => { if (open) { setError(""); warmUp(); } else reset(); return () => { run.current++; stop(); }; }, [open]);
  useEffect(() => { if (stage === "camera" && video.current && stream.current) { video.current.srcObject = stream.current; void video.current.play().catch(() => {}); } }, [stage]);

  const scan = async (src: Blob) => {
    const mine = ++run.current;
    setError("");
    try {
      const c = await toCanvas(src);
      if (mine !== run.current) return;
      setShot(c.toDataURL("image/jpeg", 0.85)); setStep("load"); setStage("scan"); play("tick");
      const [r] = await Promise.all([heroFromPhoto(c, (s) => mine === run.current && setStep(s)), new Promise((ok) => setTimeout(ok, isCalm() ? 0 : 1800))]);
      if (mine !== run.current) return;
      setGot(r); setStage("done"); play("level"); buzz([12, 40, 20]); confetti(0.5);
    } catch (e) {
      if (mine !== run.current) return;
      reset(); play("wrong");
      setError(e instanceof PhotoError ? e.message : "The scan didn't work. Try a different photo.");
    }
  };
  const chosen = (e: ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void scan(f); };
  const camera = async () => {
    setError("");
    const mine = ++run.current;
    try {
      if (!navigator.mediaDevices) throw new Error("none");
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 960 } }, audio: false });
      if (mine !== run.current) return s.getTracks().forEach((t) => t.stop());
      stream.current = s; setStage("camera");
    } catch (e) { setError((e as Error).name === "NotAllowedError" ? "The camera is blocked. Allow it in your browser, or choose a photo." : "We couldn't open a camera. Choose a photo instead."); }
  };
  const snap = () => {
    const v = video.current;
    if (!v?.videoWidth) return;
    const c = document.createElement("canvas"); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext("2d")!.drawImage(v, 0, 0);
    play("tap"); buzz(14);
    c.toBlob((b) => { stop(); if (b) void scan(b); }, "image/jpeg", 0.92);
  };

  return (
    <Sheet open={open} onClose={onClose} title={stage === "done" ? "Meet your hero" : "Turn a photo into a hero"}>
      <input ref={file} type="file" accept="image/*" hidden onChange={chosen} data-testid="hero-file" />
      {error && <p className="hero-error" role="alert">{error}</p>}
      {stage === "pick" && <>
        <div className="hero-pick" aria-hidden><Hero look={look} size={132} bust sticker mood="happy" /></div>
        <p className="muted center">Pick a bright photo of one person, looking at the camera.</p>
        <Btn full onClick={() => file.current?.click()}>Choose a photo</Btn>
        <Btn full tone="white" onClick={() => void camera()}>Use the camera</Btn>
        <p className="hero-private">The scan runs on this device. Your photo isn't uploaded or saved.</p>
      </>}
      {stage === "camera" && <>
        <div className="hero-shot"><video ref={video} playsInline muted /><i className="hero-oval" /></div>
        <Btn full onClick={snap}>Take the photo</Btn><Btn full tone="ghost" onClick={reset}>Back</Btn>
      </>}
      {stage === "scan" && <>
        <div className="hero-shot"><img src={shot} alt="Your photo" /><i className="hero-grid" /><i className="hero-beam" /></div>
        <AnimatePresence mode="wait"><motion.p key={step} className="center hero-step" role="status" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>{STEPS[step]}</motion.p></AnimatePresence>
      </>}
      {stage === "done" && got && <>
        <div className="hero-reveal">
          <div className="hero-shot hero-small"><img src={shot} alt="Your photo" /><svg viewBox="0 0 100 100" preserveAspectRatio="none">{got.dots.map(([x, y], i) => <circle key={i} cx={x * 100} cy={y * 100} r=".7" />)}</svg></div>
          <motion.div initial={isCalm() ? false : { scale: 0.3, rotate: -14 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 15 }}><Hero look={{ ...look, ...got.look }} size={190} sticker mood="happy" /></motion.div>
        </div>
        <ul className="hero-saw" aria-label="What the scan picked">{got.saw.map((s) => <li key={s}>{s}</li>)}</ul>
        <Btn full onClick={() => { onUse(got.look); onClose(); }}>Use this hero</Btn>
        <Btn full tone="ghost" onClick={reset}>Try another photo</Btn>
        <p className="hero-private">Lighting can fool the scan. You can change anything next.</p>
      </>}
    </Sheet>
  );
}
