import { useEffect, useRef } from "react";
import { hueSet } from "../theme";
import type { Hue } from "../data/course";
import { BH, BW, building } from "./paint";

/** One painted building on its own, for covers, ads and profiles. */
export function Painted({ id, hue, lit = 0, size = 200, night }: { id: string; hue: Hue; lit?: number; size?: number; night?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), n = Math.round(lit);
  useEffect(() => { const c = ref.current!, k = Math.min(2, devicePixelRatio || 1) * (size / 430), p = building(id, hueSet(hue, false).b, n, k), g = c.getContext("2d")!, x = 40 * k, y = 0; c.width = 500 * k; c.height = 712 * k; if (night) { g.drawImage(p.base, -x, -y); g.globalCompositeOperation = "multiply"; g.fillStyle = "#7079C4"; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = "destination-in"; g.drawImage(p.base, -x, -y); g.globalCompositeOperation = "lighter"; g.drawImage(p.glow, -x, -y); } else g.drawImage(p.base, -x, -y); }, [id, hue, n, size, night]);
  return <canvas ref={ref} className="painted" style={{ width: size * (500 / 430), height: size * (712 / 430) }} aria-hidden="true" />;
}
export { BH, BW };
