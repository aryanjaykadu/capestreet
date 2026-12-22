import { useEffect, useRef } from "react";
import { isCalm } from "../lib/juice";

const FRAG = `precision mediump float;
uniform vec2 r; uniform float t; uniform vec2 m; uniform vec3 a, b, c, d; uniform float dark;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., w = .5; for (int i = 0; i < 4; i++) { s += w*n(p); p = p*2.03 + 7.1; w *= .5; } return s; }
void main(){
  vec2 u = gl_FragCoord.xy / r, p = u * vec2(r.x/r.y, 1.) * 1.35;
  vec2 q = vec2(fbm(p + t*.035), fbm(p + vec2(4.2, 1.7) - t*.028));
  float k = fbm(p + 1.7*q + (m-.5)*.35 + t*.02), l = fbm(p*1.3 - q*1.4 + 9.);
  vec3 col = mix(a, b, smoothstep(.22, .72, k)); col = mix(col, c, smoothstep(.4, .82, l)*.85); col = mix(col, d, smoothstep(.55, .95, q.x + u.y*.25)*.6);
  vec3 rich = clamp(mix(vec3(dot(col, vec3(.333))), col, 2.8), 0., 1.2);
  col = mix(col, mix(vec3(.085,.062,.16), rich*.4, .46), dark);
  // Comic-book halftone that thickens towards the corners.
  vec2 g = mat2(.866,-.5,.5,.866) * gl_FragCoord.xy / (r.y/ 92.); float dots = length(fract(g)-.5);
  float edge = smoothstep(.35, 1.05, distance(u, vec2(.5,.55))) * .42 + smoothstep(.62,.9,k)*.12;
  col = mix(col, mix(b*.86, vec3(1.), .0), smoothstep(edge, edge-.09, dots) * mix(.42, .16, dark));
  gl_FragColor = vec4(col, 1.);
}`;
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

/** A slow liquid backdrop with comic halftone dots, drawn on the GPU at low resolution. */
export function Aurora({ colors, dark }: { colors: string[]; dark: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ colors, dark }); live.current = { colors, dark };
  useEffect(() => {
    const cv = ref.current!, gl = cv.getContext("webgl", { antialias: false, powerPreference: "low-power" });
    if (!gl) return;
    const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const p = gl.createProgram()!;
    gl.attachShader(p, sh(gl.VERTEX_SHADER, "attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }")); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return; gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(p, "p"), 2, gl.FLOAT, false, 0, 0);
    const u = Object.fromEntries(["r", "t", "m", "a", "b", "c", "d", "dark"].map((k) => [k, gl.getUniformLocation(p, k)]));
    const size = () => { const s = Math.min(1, 900 / Math.max(innerWidth, innerHeight)); cv.width = Math.round(innerWidth * s); cv.height = Math.round(innerHeight * s); gl.viewport(0, 0, cv.width, cv.height); };
    size(); addEventListener("resize", size);
    let mx = 0.5, my = 0.5, tx = 0.5, ty = 0.5, raf = 0, last = 0, sig = "";
    const move = (e: PointerEvent) => { tx = e.clientX / innerWidth; ty = 1 - e.clientY / innerHeight; };
    addEventListener("pointermove", move, { passive: true });
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const now2 = live.current, s = now2.colors.join() + now2.dark + cv.width + cv.height;
      if (document.hidden || now - last < 33 || (isCalm() && s === sig)) return;
      last = now; sig = s; mx += (tx - mx) * 0.04; my += (ty - my) * 0.04;
      gl.uniform2f(u.r, cv.width, cv.height); gl.uniform1f(u.t, isCalm() ? 12 : now / 1000 + 12); gl.uniform2f(u.m, mx, my); gl.uniform1f(u.dark, now2.dark ? 1 : 0);
      ["a", "b", "c", "d"].forEach((k, i) => gl.uniform3fv(u[k], rgb(now2.colors[i])));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", size); removeEventListener("pointermove", move); };
  }, []);
  return <canvas ref={ref} className="aurora" aria-hidden="true" style={{ background: `linear-gradient(160deg, ${colors.join(",")})` }} />;
}
