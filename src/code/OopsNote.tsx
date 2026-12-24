import { play } from "../lib/juice";
import type { Oops } from "./explain";
/** A mistake in plain words. Python's own message is one tap away. `onFix` offers to put the suggested line in. */
export function OopsNote({ e, onFix, plain }: { e: Oops; onFix?: (line: number, fix: string) => void; /** Leaves out the corrected line, for exercises where finding it is the point. */ plain?: boolean }) {
  return <div className="oops" role="alert"><p>{e.line ? <b>Line {e.line}. </b> : null}{e.text}</p>{e.fix && !plain && <div className="oops-fix"><code translate="no">{e.fix.trim()}</code>{onFix && e.line && <button type="button" className="ripple" onClick={() => { play("pop"); onFix(e.line!, e.fix!); }}>Use this</button>}</div>}
    {e.raw && <details><summary onClick={() => play("tick")}>What Python said</summary><pre translate="no">{e.raw}</pre></details>}</div>;
}
