import { parseLevelId } from "./index";

export const GENTLE = 3;
/** Early levels never cost a heart. They're for finding your feet. */
export const isGentle = (id: string) => { const p = parseLevelId(id); return p ? p.level <= GENTLE : id.startsWith("u1l"); };
