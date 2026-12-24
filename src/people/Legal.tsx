import { Sheet } from "../components/ui";

export type Paper = "terms" | "privacy";
const TEXT: Record<Paper, { title: string; parts: [string, string][] }> = {
  privacy: { title: "Privacy notes", parts: [
    ["What stays with you", "Your name, hero, progress, trades and chats are saved on this device. We don't have a copy unless you sign in with an account that syncs."],
    ["If you sign in to save online", "We store your email address or phone number and a copy of your progress, so another device can load it. If you use Google, Apple or another company, they also send us the name and picture on that account. Codes are sent through a messaging company. Delete my online data, in Settings, removes all of it from our database."],
    ["Children", "We ask for an age band, not a birthday. Under 13, everything stays on the device, no ads are loaded and nobody can message the player. A grown-up can set a daily time limit and decide whether voice input is on."],
    ["Voice", "Pip's voice comes from your device. When you talk to Pip, your browser turns speech into text. In Chrome and Edge that happens on Google's or Microsoft's servers. We never record or keep audio."],
    ["Photos", "A photo you use for your hero is read on this device and never uploaded."],
    ["AI", "Every AI model runs on this device. What you type to Pip or the coach isn't sent anywhere."],
    ["Prices", "Market prices come through our server, which sees which symbols you look at and not who you are."],
    ["Friends", "Chats and duels go straight between browsers. A friend you accept can see your network address."],
    ["Ads", "Some ads only play when you choose to watch one. Companies can also pay for a few spaces, always marked Ad. We count how often an ad is shown, not who saw it. If we show ads from Google, Google handles them under its own policy and may use cookies."],
    ["Deleting", "Settings, then Profile, then Delete profile removes everything about you from this device."],
  ] },
  terms: { title: "Terms", parts: [
    ["This is a game for learning", "Cape Street teaches how money and markets work. Nothing in it is financial, tax or legal advice."],
    ["Practice money", "Trading here uses pretend money and can't be cashed out. Cheddar and hearts have no value outside the app."],
    ["Prices can be late or wrong", "Don't use the numbers here to make real trades."],
    ["Age", "Anyone can play. If you're under 13, a grown-up has to say yes first, and there are no ads, purchases, chat or online accounts. If you're under 18, check with a parent before buying anything."],
    ["Who owns it", "© 2026 Cape Street. All rights reserved. The lessons, games, art, characters as drawn here, sounds, code and name belong to its maker. You can play, and share screenshots, videos and links. You can't copy it, sell it, put it online yourself, build another product from it, or use it to train AI without written permission."],
    ["Other people's work", "Some parts are open source and belong to the people who made them. Settings, then About, lists them all with their licences."],
    ["Be decent", "Don't use chat to hurt, trick or harass anyone."],
    ["Your progress", "It lives on your device, so clearing your browser clears it. Save a backup in Settings."],
  ] },
};
export function Legal({ paper, onClose }: { paper: Paper | null; onClose: () => void }) {
  const p = paper ? TEXT[paper] : null;
  return <Sheet open={!!p} onClose={onClose} title={p?.title} wide><div className="legal">{p?.parts.map(([a, b]) => <section key={a}><h3>{a}</h3><p>{b}</p></section>)}</div></Sheet>;
}
