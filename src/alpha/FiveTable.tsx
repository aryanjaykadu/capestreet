import { useMemo } from "react";
import { motion } from "motion/react";
import { pop } from "../components/ui";
import { five, neat, scores } from "./five";
import type { Panel } from "./market";

/** Five made-up companies and today's score for each. The numbers change as the line does. */
export function FiveTable({ cols, live, label = "Your score", panel, hide }: { cols: [label: string, code: string][]; /** Today's scores, or null while there's nothing to work out. */ live: number[] | null; label?: string; panel?: Panel; /** Leaves the score out, for puzzles. */ hide?: boolean }) {
  const p = panel ?? five(), rest = useMemo(() => cols.map(([k, c]) => [k, scores(c, p)] as const), [cols, p]), ok = live?.some(Number.isFinite) ? live : null, real = (ok ?? []).filter(Number.isFinite), hi = Math.max(...real), lo = Math.min(...real), big = Math.max(1e-12, ...real.map(Math.abs)), split = hi - lo > 1e-12;
  return <div className="tp-five"><table><caption className="sr">Five made-up companies today</caption><thead><tr><th scope="col">Made-up company</th>{rest.map(([k]) => <th key={k} scope="col">{k}</th>)}{!hide && <th scope="col">{label}</th>}</tr></thead>
    <tbody>{p.names.map((n, i) => { const v = ok?.[i], good = v !== undefined && Number.isFinite(v), top = good && split && v === hi, end = good && split && v === lo; return <tr key={n} className={hide ? "" : top ? "top" : end ? "end" : ""}><th scope="row" translate="no">{n}</th>{rest.map(([k, l]) => <td key={k} className="num">{l ? neat(l[i]) : ""}</td>)}
      {!hide && <td className="num tp-score"><i className={good && v < 0 ? "neg" : ""} style={{ transform: `scaleX(${good ? Math.abs(v) / big : 0})` }} />{good ? <motion.b key={neat(v)} initial={{ scale: 1.25 }} animate={{ scale: 1 }} transition={pop}>{neat(v)}</motion.b> : <b aria-label="Nothing yet">·</b>}{(top || end) && <span className="sr">{top ? "highest" : "lowest"}</span>}</td>}</tr>; })}</tbody></table>
    {!hide && <p aria-hidden="true">{split && ok ? <><span className="up">Highest: bought most</span><span className="down">Lowest: bet against most</span></> : <span>{ok ? "Everyone has the same score, so there's nothing to choose" : "The scores appear as you type"}</span>}</p>}</div>;
}
