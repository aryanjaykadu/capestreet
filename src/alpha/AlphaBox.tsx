import { useMemo, useState } from "react";
import { CodeBox, useSettled } from "../code/CodeBox";
import { play } from "../lib/juice";
import type { Oops } from "./lang";
import { alphaHelp, problem, soFar } from "./help";

/** The alpha editor used everywhere: suggestions, a hint, a plain reading of what's there so far, and mistakes in words with a way to fix them. */
export function AlphaBox({ value, onChange, label, keys = [], rows = 2, onRun, err, fields, lines, focus, noFix, quiet }: { value: string; onChange: (v: string) => void; label: string; keys?: string[]; rows?: number; onRun?: () => void; /** A mistake found by running it. */ err?: Oops | null; /** The data that exists here. */ fields?: string[]; lines?: boolean; focus?: boolean; /** Leaves the fixing to the learner. */ noFix?: boolean; /** Hides the reading. */ quiet?: boolean }) {
  const help = useMemo(() => alphaHelp(fields), [fields]), [caret, setCaret] = useState(value.length), read = useMemo(() => soFar(value), [value]), calm = useSettled(value, 1100), live = useMemo(() => (calm === value ? problem(value, caret, fields) : null), [calm, value, caret, fields]), bad = err ?? live, fix = !noFix && bad?.fix;
  return <div className="tp-box"><CodeBox lang="alpha" label={label} value={value} onChange={onChange} help={help} keys={keys} rows={rows} onRun={onRun} lines={lines} focus={focus} onCaret={setCaret} bad={bad ? { at: Math.min(bad.at, value.length), len: bad.len } : null} />
    {bad ? <div className={`al-err ${err ? "" : "soft"}`} role={err ? "alert" : "status"}><p>{bad.message}.</p>{fix && <button type="button" onClick={() => { play("pop"); onChange(value.slice(0, fix.from) + fix.put + value.slice(fix.to)); }}>{fix.say}</button>}</div> : !quiet && read.say && <p className="al-words">{!read.whole && <b>So far: </b>}{read.say}</p>}</div>;
}
