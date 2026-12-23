import { useState } from "react";
import { motion } from "motion/react";
import { isCalm, play } from "../lib/juice";

/** The app's own icon, alive. It blinks now and then (see look/rest.ts), and it squashes and squeaks when you poke it. */
export function Mark({ size = 48 }: { size?: number }) {
  const [n, poke] = useState(0);
  return (
    <motion.svg key={n} className="mark" width={size} height={size} viewBox="0 0 1092 1092" aria-hidden="true" onPointerDown={() => { play("squeak"); poke(n + 1); }}
      animate={n && !isCalm() ? { scaleX: [1, 1.16, 0.93, 1.03, 1], scaleY: [1, 0.82, 1.1, 0.97, 1], rotate: [0, -5, 5, -2, 0] } : undefined} transition={{ duration: 0.55, ease: "easeOut" }} style={{ transformOrigin: "50% 85%" }}>
      <image href="/icons/classic-192.png" width="1092" height="1092" />
      <g className="mark-lids" fill="#B7EECF" stroke="#24493A" strokeWidth="13" strokeLinecap="round"><g><ellipse cx="442" cy="488" rx="39" ry="50" stroke="none" /><path d="M411 497q31 21 62-3" fill="none" /></g><g><ellipse cx="629" cy="468" rx="39" ry="50" stroke="none" fill="#B2EBCB" /><path d="M598 477q31 21 62-3" fill="none" /></g></g>
    </motion.svg>
  );
}
export const Logo = () => <div className="logo"><Mark /><b translate="no">Cape<br />Street</b></div>;
