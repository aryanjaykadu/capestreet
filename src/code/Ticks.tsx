/** Words between backticks are code. */
export const Ticks = ({ s }: { s: string }) => <>{s.split("`").map((x, i) => (i % 2 ? <code key={i} translate="no">{x}</code> : x))}</>;
