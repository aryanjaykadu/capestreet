import { CHAPTERS, STEPS, type Chapter, type PathStep } from "./steps";
type Done = Record<string, number>;
/** The first step still to do, or nothing when all of them are finished. */
export const nextStep = (done: Done): PathStep | undefined => STEPS.find((s) => !done[s.id]);
export const countDone = (done: Done, list: PathStep[] = STEPS) => list.filter((s) => done[s.id]).length;
/** Every chapter starts open, so people who know some Python can skip ahead. Inside a chapter, one step opens the next. */
export function isOpen(done: Done, id: string): boolean { for (const c of CHAPTERS) { const i = c.steps.findIndex((s) => s.id === id); if (i >= 0) return i === 0 || !!done[id] || !!done[c.steps[i - 1].id]; } return false; }
export const ids = (c: Chapter) => c.steps.map((s) => s.id);
/** The step after this one, straight through to the next chapter. */
export const after = (id: string): PathStep | undefined => STEPS[STEPS.findIndex((s) => s.id === id) + 1];
