import { begin, change, switchTo, usePeople, type Person } from "./people";
import { pull, putIn, type Session } from "./cloud";

/** What someone chose before leaving for Google or Apple, so it's still there when they come back. */
const NOTE = "capestreet-arriving";
export type Draft = Partial<Pick<Person, "name" | "look" | "age" | "handle">>;
export const keepDraft = (d: Draft) => { try { sessionStorage.setItem(NOTE, JSON.stringify(d)); } catch { /* private mode */ } };
const draft = (): Draft => { try { return JSON.parse(sessionStorage.getItem(NOTE) ?? "{}") as Draft; } catch { return {}; } finally { try { sessionStorage.removeItem(NOTE); } catch { /* private mode */ } } };

/** Puts a cloud account onto this device: the saved progress if there is some, or a new profile. */
export async function arrive(s: Session, via: Person["via"], d: Draft = draft()) {
  const known = usePeople.getState().list.find((p) => p.email && p.email === s.email); if (known) { switchTo(known.id); return; }
  if (usePeople.getState().now) change(localStorage, "", Date.now());
  const saved = await pull().catch(() => null); begin({ name: s.email.split("@")[0].replace(/[._]/g, " "), ...d, email: s.email, via });
  if (saved) { putIn(saved); location.reload(); }
}
