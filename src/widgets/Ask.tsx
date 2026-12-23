import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useGame } from "../store";
import { buzz, play } from "../lib/juice";
import { pop } from "../components/ui";
import { quickDeck } from "../mind/review";

/** One question at a time, forever. The same card sits on the Learn page and in the floating window. */
export function Ask() {
  const [n, setN] = useState(0), [picked, setPicked] = useState<number | null>(null);
  const c = useMemo(() => { const g = useGame.getState(), now = Date.now(); return quickDeck(g, now, 1, 1 + ((Math.floor(now / 1000) + n * 101) % 1_000_000))[0]; }, [n]);
  if (!c) return null;
  const right = picked === c.a;
  const answer = (i: number) => {
    if (picked !== null) return;
    const ok = i === c.a, g = useGame.getState();
    setPicked(i); play(ok ? "right" : "wrong"); buzz(ok ? 12 : [20, 40, 20]);
    g.study([{ key: c.key, right: ok }]);
    if (ok) g.reward({ xp: 2 });
  };
  return (
    <div className="ask-w">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={n} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={pop}>
          <small>{c.skill}</small><p className="ask-q">{c.q}</p>
          <div className={`ask-opts ${c.opts.some((o) => o.length > 22) ? "long" : ""}`}>{c.opts.map((o, i) => <button key={o} disabled={picked !== null} className={picked === null ? "" : i === c.a ? "yes" : i === picked ? "no" : "off"} onClick={() => answer(i)}>{o}</button>)}</div>
          {picked !== null && <motion.div className="ask-why" role="status" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={pop}><p><b>{right ? "Right." : "Not quite."}</b> {c.why}</p><button onClick={() => { play("tap"); setN(n + 1); setPicked(null); }}>Next</button></motion.div>}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
