import type { calibration } from "./engine";

type Read = ReturnType<typeof calibration>;
/** There's nothing honest to share until "certain" has been tested a few times. */
export const canShare = (c: Read) => c.n >= 20 && c.rows[2].n >= 5;
export const headline = (c: Read) => ["When I say I'm certain,", `I'm right ${Math.round(c.rows[2].got! * 100)}% of the time.`] as const;

const INK = "#33253F", SOFT = "#6E617C", BLUE = "#3F78BC";
/** Paints a 1080 by 1350 picture: the claim, the three dials behind it, and the hero who made it. */
export async function gutPng(c: Read, hero: SVGSVGElement | null): Promise<Blob> {
  await document.fonts.ready;
  const W = 1080, H = 1350, el = document.createElement("canvas"), g = el.getContext("2d")!, body = `"Google Sans Flex Variable", sans-serif`, show = getComputedStyle(document.querySelector("h1") ?? document.body).fontFamily;
  el.width = W; el.height = H;
  g.fillStyle = "#F8B21C"; g.fillRect(0, 0, W, H);
  const [a, b] = headline(c);
  g.textBaseline = "alphabetic"; g.textAlign = "left"; g.fillStyle = SOFT; g.font = `600 46px ${body}`; g.fillText(a, 80, 168);
  g.fillStyle = INK; let size = 104; const fit = (t: string) => { do g.font = `760 ${size}px ${show}`; while (g.measureText(t).width > W - 160 && (size -= 2) > 40); };
  const [first, rest] = [b.split(" of ")[0], `of ${b.split(" of ")[1]}`]; fit(first); g.fillText(first, 80, 290); g.fillText(rest, 80, 290 + size * 1.14);
  // Three dials: a bar for what the button should mean, a dot for what happened.
  const top = 520, left = 80, wide = 560, card = 470;
  g.fillStyle = "#fff"; g.beginPath(); g.roundRect(left - 10, top, W - 140, card, 48); g.fill();
  c.rows.forEach((r, i) => {
    const y = top + 100 + i * 118, x0 = left + 330, at = (v: number) => x0 + v * (wide - 30);
    g.textAlign = "left"; g.fillStyle = INK; g.font = `700 38px ${body}`; g.fillText(r.label, left + 34, y + 4); g.fillStyle = SOFT; g.font = `550 27px ${body}`; g.fillText(r.n ? `${r.right} of ${r.n} right` : "Not used yet", left + 34, y + 42);
    g.strokeStyle = "#DDD8E5"; g.lineWidth = 5; g.lineCap = "round"; g.beginPath(); g.moveTo(at(0), y + 8); g.lineTo(at(1), y + 8); g.stroke();
    if (r.got !== null) { g.strokeStyle = "rgba(63,120,188,.4)"; g.lineWidth = 13; g.beginPath(); g.moveTo(at(r.said), y + 8); g.lineTo(at(r.got), y + 8); g.stroke(); }
    g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(at(r.said), y - 16); g.lineTo(at(r.said), y + 32); g.stroke();
    if (r.got !== null) { g.fillStyle = "#fff"; g.beginPath(); g.arc(at(r.got), y + 8, 24, 0, 7); g.fill(); g.fillStyle = BLUE; g.beginPath(); g.arc(at(r.got), y + 8, 19, 0, 7); g.fill(); }
  });
  g.fillStyle = SOFT; g.font = `600 27px ${body}`; g.textAlign = "left"; g.fillText("Line: what it should mean. Dot: what happened.", left + 34, top + card - 38);
  if (hero) {
    const copy = hero.cloneNode(true) as SVGSVGElement, img = new Image(); copy.setAttribute("xmlns", "http://www.w3.org/2000/svg"); copy.setAttribute("width", "330"); copy.setAttribute("height", "330");
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`; await img.decode();
    g.drawImage(img, W - 410, H - 330, 330, 330);
  }
  g.fillStyle = INK; g.font = `760 54px ${show}`; g.fillText("How sure are you?", 80, H - 164, 560); g.fillStyle = SOFT; g.font = `600 36px ${body}`; g.fillText("capestreet.vercel.app", 80, H - 100);
  return new Promise((ok, no) => el.toBlob((x) => (x ? ok(x) : no(new Error("no image"))), "image/png"));
}

/** Opens the share menu where pictures can be shared, and saves the file everywhere else. */
export async function shareGut(c: Read, hero: SVGSVGElement | null): Promise<"shared" | "saved" | "closed"> {
  const file = new File([await gutPng(c, hero)], "how-sure-am-i.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [file] }) && matchMedia("(pointer: coarse)").matches) {
    try { await navigator.share({ files: [file], text: `${headline(c).join(" ")} How sure are you? https://capestreet.vercel.app` }); return "shared"; }
    catch (e) { if ((e as Error).name === "AbortError") return "closed"; }
  }
  const url = URL.createObjectURL(file), a = document.createElement("a"); a.href = url; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return "saved";
}
