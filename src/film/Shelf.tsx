import { useState } from "react";
import { AnimatePresence } from "motion/react";
import { Play } from "../components/Icons";
import { play } from "../lib/juice";
import { H, W, type Film } from "./engine";
import { FILMS, filmFor } from "./films";
import { FilmSheet } from "./Player";
import "./film.css";

/** Every film, as a row of stills taken from late in each one. */
export function FilmShelf() {
  const [at, set] = useState<Film | null>(null);
  return <section className="page" style={{ padding: 0 }}><div><h2>Ideas that move</h2><p className="muted">Short films you can stop, rewind and change.</p></div><div className="reel-shelf">{FILMS.map((f) => <button key={f.id} onClick={() => { play("open"); set(f); }}><svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">{f.draw(f.secs * 0.8, f.knob.start)}</svg><b>{f.title}</b></button>)}</div><AnimatePresence>{at && <FilmSheet key={at.id} film={at} onClose={() => { play("close"); set(null); }} />}</AnimatePresence></section>;
}
/** The way in from a lesson, when that lesson's idea has a film. */
export function FilmButton({ skill }: { skill: string }) {
  const f = filmFor(skill), [open, set] = useState(false); if (!f) return null;
  return <><button className="reel-open" onClick={() => { play("open"); set(true); }}><Play size={20} /> Watch it move</button><AnimatePresence>{open && <FilmSheet film={f} onClose={() => { play("close"); set(false); }} />}</AnimatePresence></>;
}
