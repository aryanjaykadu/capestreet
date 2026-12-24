import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { motion } from "motion/react";
import { Btn, Chips, IconBtn, glide } from "../components/ui";
import { Close, Check, Play as PlayIcon } from "../components/Icons";
import { growth } from "../components/Fly";
import { TextField } from "../m3/kit";
import { play } from "../lib/juice";
import { AD_SECONDS } from "./engine";
import { SpotView, sponsorSpot } from "./Ad";
import { SponsorCard, Why } from "./Sponsor";
import { LONGEST, NEVER, broken, type Campaign, type Where } from "./rules";
import "./booking.css";

const FORM = "https://github.com/aryanjaykadu/capestreet/issues/new?template=advertise.yml";
const COLOURS = [["Green", "#1F4E46", "#FFFFFF"], ["Blue", "#1B3A8A", "#FFFFFF"], ["Red", "#A3182E", "#FFFFFF"], ["Yellow", "#FFC93C", "#2A1B00"], ["Cream", "#FFF3DC", "#3A2412"], ["Black", "#141218", "#FFFFFF"]] as const;
const NAME = "Example Notebooks", LINE = "Write it down and you'll remember it";
const SPACES: { id: Where; label: string; when: string; fits: string }[] = [
  { id: "learn", label: "Learn", when: "On the page where people choose what to learn. It stands like a billboard on the street.", fits: "A picture, a headline, two lines and a button." },
  { id: "results", label: "After a level", when: "Once a level or a game is over and the score is in. Never during one.", fits: "A small picture, a headline and a short line." },
  { id: "arcade", label: "Play", when: "Between the games on the Play page.", fits: "A big headline and a picture, on a lit sign." },
  { id: "trade", label: "Trade", when: "In the market lists, away from the buy and sell buttons.", fits: "A quiet row. Green and red mean something there, so your colours stay in the picture." },
  { id: "feed", label: "Feed", when: "Between cards, one at a time.", fits: "A wide picture with your words under it." },
  { id: "reward", label: "Reward video", when: `People choose to watch this one, for hearts or cheddar. It plays for ${AD_SECONDS} seconds.`, fits: "A picture, a headline and two lines. Your button comes at the end." },
];

/** A phone with grey blocks for the page, and the real ad component in its real place. */
function Phone({ at, c, say }: { at: Where; c: Campaign; say: (s: string) => void }) {
  const [scene, setScene] = useState(0), [why, setWhy] = useState(false), left = AD_SECONDS - scene * (AD_SECONDS / 3);
  useEffect(() => setScene(0), [at]);
  if (at === "reward") {
    const over = scene === 3, s = sponsorSpot(c, Math.min(2, scene));
    return <><div className="bk-phone bk-spot"><div className="ad" style={s.style}><SpotView {...s} scene={scene} left={left}>{over && <button className="ad-skip" onClick={() => say("On a real ad, this opens your site in a new tab.")}>{c.button}</button>}</SpotView></div></div><Btn tone="white" onClick={() => setScene((scene + 1) % 4)}><PlayIcon size={18} /> <span>{over ? "Start again" : "Skip ahead 5 seconds"}</span></Btn></>;
  }
  return <div className="bk-phone"><i className="bk-bar" /><i className="bk-big" />{at === "trade" && <><i className="bk-row" /><i className="bk-row" /></>}<SponsorCard c={c} at={at} go={() => say("On a real ad, this opens your site in a new tab.")} onWhy={() => setWhy(true)} onHide={() => say("Anyone can hide an ad, and that one won't come back for them.")} /><i className="bk-row" /><i className="bk-row" /><Why c={c} at={at} open={why} onClose={() => setWhy(false)} onHide={() => say("Anyone can hide an ad, and that one won't come back for them.")} country="" /></div>;
}
const Part = ({ title, children }: { title: string; children: ReactNode }) => <section className="card bk-part"><h2>{title}</h2>{children}</section>;
const Ticks = ({ of, no }: { of: string[]; no?: boolean }) => <ul className={`bk-list ${no ? "no" : ""}`}>{of.map((x) => <li key={x}>{no ? <Close size={18} /> : <Check size={18} />}<span>{x}</span></li>)}</ul>;

/** The page for companies: what they can book, how it looks, who it reaches and what we won't run. */
export function Advertise({ onClose }: { onClose: () => void }) {
  const [grow] = useState(growth), [at, setAt] = useState<Where>("learn"), [name, setName] = useState(""), [line, setLine] = useState(""), [k, setK] = useState(0), [note, say] = useState(""), space = SPACES.find((s) => s.id === at)!, bad = broken(name) || broken(line), mine = !!(name.trim() || line.trim());
  useEffect(() => { document.body.classList.add("locked"); const key = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector(".MuiModal-root")) onClose(); }; addEventListener("keydown", key); return () => { document.body.classList.remove("locked"); removeEventListener("keydown", key); }; }, []);
  const c: Campaign = { id: "preview", company: (!bad && name.trim()) || NAME, headline: (!bad && line.trim()) || LINE, lines: ["Squared paper for sums.", "Plain paper for plans."], button: "Visit the site", url: "", colours: { back: COLOURS[k][1], text: COLOURS[k][2] }, places: [at], start: "", end: "", countries: [], weight: 1, perDay: 3, category: "shops" };
  const form = FORM + (bad ? "" : `${name.trim() ? `&company=${encodeURIComponent(name.trim())}` : ""}${line.trim() ? `&headline=${encodeURIComponent(line.trim())}` : ""}`);
  return (
    <motion.div className="bk" role="dialog" aria-modal="true" aria-label="Advertise on Cape Street" {...grow}>
      <header className="bk-top"><IconBtn label="Close" onClick={onClose}><Close size={20} /></IconBtn><b>Advertise on Cape Street</b></header>
      <main>
        <div className="bk-hero"><h1>Put your company on the Street</h1><p>Cape Street is a game that teaches how money works. A few spaces are open to companies whose ads we're happy to stand next to.</p></div>
        <section className="bk-try">
          <div className="bk-form">
            <h2>What you can book</h2>
            <Chips value={at} onChange={(x) => { say(""); setAt(x); }} label="Space" options={SPACES} />
            <motion.div key={at} className="bk-about" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={glide}><p>{space.when}</p><p className="muted">{space.fits}</p></motion.div>
            <h3>Try it with your own words</h3>
            <TextField label="Company name" value={name} onChange={setName} max={LONGEST.company} error={broken(name) ? "We don't run ads like that. See the rules below." : undefined} />
            <TextField label="Headline" value={line} onChange={setLine} max={LONGEST.headline} error={broken(line) ? "We don't run ads like that. See the rules below." : undefined} />
            <div className="bk-dyes" role="group" aria-label="Colour">{COLOURS.map(([n, back, ink], i) => <button key={n} aria-label={n} aria-pressed={i === k} style={{ "--sp": back, "--spt": ink } as CSSProperties} onClick={() => { play("pop"); setK(i); }}>{i === k && <Check size={18} />}</button>)}</div>
          </div>
          <div className="bk-show"><Phone at={at} c={c} say={say} /><p className="muted" aria-live="polite">{note || (mine && !bad ? "This is only a preview. Nothing is saved or sent." : `${NAME} isn't a real company. We made it up to show you the space.`)}</p></div>
        </section>
        <div className="bk-grid">
          <Part title="Who sees it"><p>Cape Street is new, so we don't have audience numbers yet, and we won't make any up. This is what we do know.</p><Ticks of={["People learning about money, from complete beginners up.", "Menus are in English, Hindi, Hinglish and Spanish.", "Nobody under 13 sees an ad, and nor do members.", "Ads for financial products only go to people who told us they're 18 or over.", "You can choose countries. We guess them from the device's time zone, so it's close and not exact."]} /></Part>
          <Part title="What we count for you"><Ticks of={["How many times your ad was shown, by day and by space. Half of it has to be on screen for a full second.", "How many reward videos were watched to the end.", "How many times someone tapped through to your site."]} /><p>We can't tell you who those people were, or how many different people it was, because we don't track anyone. Your own site can spot these visits by <b translate="no">utm_source=capestreet</b>.</p></Part>
          <Part title="What we won't run"><Ticks no of={NEVER.map((n) => n.line)} /></Part>
          <Part title="If you sell a financial product"><p>Send us the warning the law asks for, word for word, and your registration details. Both stay on your ad the whole time it's on screen. We look the registration up before anything runs.</p></Part>
          <Part title="How it works"><ol className="bk-steps"><li>Tell us about your ad. The form is public, so leave out prices, phone numbers and anything private.</li><li>We read the ad, open the page it links to, and check both against the rules.</li><li>We agree the dates and the price with you. There's no fixed price list yet.</li><li>It goes live, and leaves by itself after the last day.</li></ol></Part>
        </div>
      </main>
      <footer className="bk-foot"><a className="btn btn-filled btn-md ripple focus-ring-outer" href={form} target="_blank" rel="noopener noreferrer" onClick={() => play("go")}>Ask for a space</a><small>Opens a public form on GitHub. You'll need a free account there.</small></footer>
    </motion.div>
  );
}
