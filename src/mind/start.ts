import { play } from "../lib/juice";
import { useNav } from "../nav";

/** Opens a review, on one skill or on whatever needs it most. */
export function startReview(focus?: string) { play("go"); useNav.getState().start({ mode: "practice", focus }); }
