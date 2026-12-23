import { HATS } from "./legends";
/** Everything needed to draw a hero. Plain JSON, so it can be saved and sent to friends. */
export interface HeroLook {
  skin: string; hair: string; hairStyle: string; brows: string; eyes: string; mouth: string; glasses: string; glassesColor: string;
  facial: string; ears: boolean; blush: number; headW: number; suit: string; suitColor: string; trim: string; emblem: string; cape: string; capeColor: string; extra: string; bg: string;
  eyeColor?: string; volume?: number; freckles?: boolean; pose?: string;
}

export interface Opt { id: string; name: string; }
const o = (s: string): Opt[] => s.split(",").map((x) => { const [id, name] = x.trim().split(":"); return { id, name }; });

export const SKINS = ["#FBE0CF", "#F5CDB2", "#EDBB97", "#DFA57C", "#C98A60", "#A96C47", "#7F4D33", "#5B3526"];
export const HAIR_COLORS = ["#241C22", "#3E2A27", "#5F3F31", "#8A5F42", "#B98A55", "#E3C27E", "#B4553A", "#9A9AA6", "#D9849F", "#6F7FC4", "#5FA48D", "#8F6BB5"];
export const EYE_COLORS = ["#3B2A26", "#6E4A2F", "#5C7A4F", "#4E7DB0", "#7A6BB0", "#5E636E"];
export const HAIR_STYLES = o("bald:Bald,buzz:Buzz,crop:Crop,quiff:Quiff,side:Side part,spiky:Spikes,curtain:Curtains,bob:Bob,long:Long waves,bangs:Bangs,curly:Curls,afro:Afro,bun:Top bun,pony:Ponytail,locs:Locs,hijab:Hijab");
export const BROWS = o("soft:Soft,thick:Thick,thin:Thin,arch:Arched,fierce:Fierce,worried:Worried");
export const EYES = o("dot:Ink,bright:Bright,lash:Lashes,happy:Smiling,wink:Wink,focus:Focused,wide:Wide,pie:Pie cut");
export const MOUTHS = o("smile:Smile,grin:Grin,smirk:Smirk,small:Small,laugh:Laugh,calm:Calm,tongue:Cheeky");
export const GLASSES = o("none:None,round:Wire,clear:Chunky,square:Square,cat:Cat eye,shades:Shades,goggles:Goggles,mask:Hero mask");
export const FACIAL = o("none:None,stubble:Stubble,moustache:Moustache,goatee:Goatee,beard:Beard");
export const EMBLEMS = o("star:Star,bolt:Bolt,bull:Bull,bear:Bear,candle:Candle,sigma:Sigma,delta:Delta,infinity:Infinity");
export const CAPES = o("none:None,long:Long,short:Short,split:Split,royal:Royal");
export const POSES = o("stand:Stand,power:Power,fly:Fly");
export const EXTRAS = o("none:None,headset:Headset,crown:Crown,halo:Halo,cap:Cap,flower:Flower,ticker:Ticker band");
export const BACKGROUNDS = ["#F8DDE6", "#DCE9F8", "#E4DDF3", "#FAEFCB", "#D9F0E4", "#F9D9CC", "#D2ECEB", "#3A3158"];
export const METALS = ["#D9A94A", "#C9CEDA", "#D58E7C", "#4A4250", "#8FB8DE", "#B5527F"];
export const FABRICS = ["#8FB8DE", "#E79AB8", "#B5527F", "#9A86CF", "#6FB59A", "#E2B04E", "#D9694F", "#3C4D83", "#3B3247", "#F4EFE6"];

export interface Suit extends Opt { base: string; trim: string; cape: string; price: number; /** The cape it takes to wear it. */ plus?: 1 | 2 | 3; line: string; }
export const SUITS: Suit[] = [
  { id: "classic", name: "Sky", base: "#8FB8DE", trim: "#F3D27A", cape: "#B5527F", price: 0, line: "The suit everyone starts in." },
  { id: "rose", name: "Rose", base: "#E79AB8", trim: "#F1CF85", cape: "#D77FA3", price: 0, line: "Soft color. Hard returns." },
  { id: "street", name: "Street", base: "#3C4668", trim: "#D9C6A0", cape: "#7F2F50", price: 0, line: "Pinstripes with a cape." },
  { id: "leaf", name: "Leaf", base: "#8A6B47", trim: "#7DB36A", cape: "#5D8E54", price: 0, line: "Grows slowly. Never stops." },
  { id: "tide", name: "Tide", base: "#5FB3AE", trim: "#F0A08C", cape: "#3E8A93", price: 80, line: "In when others are out." },
  { id: "frost", name: "Frost", base: "#A9CDEB", trim: "#FFFFFF", cape: "#D7E9F7", price: 80, line: "Cool heads win crashes." },
  { id: "ember", name: "Ember", base: "#B8453A", trim: "#F2A94B", cape: "#E2703C", price: 120, line: "For hot streaks." },
  { id: "steam", name: "Steampunk", base: "#80604A", trim: "#CF9F56", cape: "#5B4436", price: 120, line: "Built by hand, gear by gear." },
  { id: "solar", name: "Solar", base: "#F6F0E2", trim: "#EBA94A", cape: "#F0B45E", price: 160, line: "Every day compounds." },
  { id: "crystal", name: "Crystal", base: "#A98BD6", trim: "#8FD6EA", cape: "#7E62B8", price: 160, line: "Total clarity." },
  { id: "cosmic", name: "Cosmic", base: "#34427E", trim: "#F3D27A", cape: "#2A3364", price: 200, line: "Thinks in decades." },
  { id: "night", name: "Night", base: "#4A3F6B", trim: "#C7CEE6", cape: "#372F56", price: 200, line: "Trades after hours." },
  { id: "foil", name: "Holo foil", base: "#C9B8E8", trim: "#FFFFFF", cape: "#9FD3E6", price: 0, plus: 2, line: "Comes with the Gold Cape." },
  { id: "ruby", name: "Red Cape", base: "#D93A4A", trim: "#FFD9A0", cape: "#E8344E", price: 0, plus: 1, line: "Comes with the Red Cape." },
  { id: "chip", name: "Gold Cape", base: "#E0A21B", trim: "#FFF3C4", cape: "#F2B318", price: 0, plus: 2, line: "Comes with the Gold Cape." },
  { id: "nova", name: "Nova", base: "#3A2A7E", trim: "#8FF0E6", cape: "#6A45E0", price: 0, plus: 3, line: "Comes with the Cosmic Cape." },
];
export const suitById = (id: string) => SUITS.find((s) => s.id === id) ?? SUITS[0];

export const DEFAULT_LOOK: HeroLook = {
  skin: "#EDBB97", hair: "#3E2A27", hairStyle: "curtain", brows: "soft", eyes: "dot", mouth: "smile", glasses: "round", glassesColor: "#D9A94A",
  facial: "none", ears: true, blush: 0.45, headW: 0.5, suit: "classic", suitColor: "#8FB8DE", trim: "#F3D27A", emblem: "star", cape: "long", capeColor: "#B5527F", extra: "none", bg: "#DCE9F8",
  eyeColor: "#3B2A26", volume: 0.5, freckles: false, pose: "stand",
};

const HEX = /^#[0-9a-f]{6}$/i;
/** Looks arrive from storage and from friends, so anything unknown falls back to a safe default. */
export function cleanLook(x: unknown): HeroLook {
  const v = (x && typeof x === "object" ? x : {}) as Record<string, unknown>, d = DEFAULT_LOOK;
  const hex = (k: keyof HeroLook) => (typeof v[k] === "string" && HEX.test(v[k] as string) ? (v[k] as string) : (d[k] as string));
  const pick = (k: keyof HeroLook, list: Opt[]) => (list.some((q) => q.id === v[k]) ? (v[k] as string) : (d[k] as string));
  const num = (k: keyof HeroLook) => (typeof v[k] === "number" && Number.isFinite(v[k]) ? Math.max(0, Math.min(1, v[k] as number)) : (d[k] as number));
  return {
    skin: hex("skin"), hair: hex("hair"), hairStyle: pick("hairStyle", HAIR_STYLES), brows: pick("brows", BROWS), eyes: pick("eyes", EYES), mouth: pick("mouth", MOUTHS),
    glasses: pick("glasses", GLASSES), glassesColor: hex("glassesColor"), facial: pick("facial", FACIAL), ears: v.ears !== false, blush: num("blush"), headW: num("headW"),
    suit: pick("suit", SUITS), suitColor: hex("suitColor"), trim: hex("trim"), emblem: pick("emblem", EMBLEMS), cape: pick("cape", CAPES), capeColor: hex("capeColor"),
    extra: pick("extra", [...EXTRAS, ...HATS]), bg: hex("bg"), eyeColor: hex("eyeColor"), volume: num("volume"), freckles: v.freckles === true, pose: pick("pose", POSES),
  };
}

const any = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
/** A random look from suits the player can wear. */
export function randomLook(suits: string[] = SUITS.filter((s) => !s.price && !s.plus).map((s) => s.id)): HeroLook {
  const s = suitById(any(suits));
  const long = any(HAIR_STYLES.slice(1)).id;
  return {
    skin: any(SKINS), hair: any(HAIR_COLORS), hairStyle: long, brows: any(BROWS).id, eyes: any(EYES.slice(0, 6)).id, mouth: any(MOUTHS).id,
    glasses: Math.random() < 0.5 ? "none" : any(GLASSES.slice(1)).id, glassesColor: any(METALS), facial: Math.random() < 0.75 ? "none" : any(FACIAL.slice(1)).id,
    ears: long !== "hijab", blush: Math.random() * 0.8, headW: 0.25 + Math.random() * 0.5, suit: s.id, suitColor: s.base, trim: s.trim, emblem: any(EMBLEMS).id,
    cape: any(CAPES.slice(1)).id, capeColor: s.cape, extra: Math.random() < 0.7 ? "none" : any(EXTRAS.slice(1)).id, bg: any(BACKGROUNDS.slice(0, 7)), eyeColor: any(EYE_COLORS), volume: 0.3 + Math.random() * 0.5, freckles: Math.random() < 0.2, pose: any(POSES).id,
  };
}
/** The disc behind a small portrait: the card's colour, deepened with the suit's, so a pale card doesn't look like a bonnet. */
export const backing = (l: Pick<HeroLook, "bg" | "suitColor">) => `color-mix(in oklab, ${l.bg} 38%, ${l.suitColor})`;
