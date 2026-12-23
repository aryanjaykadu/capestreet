import { useState } from "react";
import { useGame } from "../store";
import { useNav } from "../nav";
import { buzz, play } from "../lib/juice";
import { Btn } from "../components/ui";
import { Lock } from "../components/Icons";
import { ICONS, unlocked, wearIcon } from "./icons";
import { here, install, useInstall } from "./install";

const AFTER = {
  iphone: "To change it on your Home Screen, remove the old icon, then add Cape Street again from the Share menu.",
  android: "Chrome checks for a new icon when you open the app, and may ask you to approve it.",
  windows: "Your browser checks for a new icon when you open the app, and may ask you to approve it.",
  other: "Your browser checks for a new icon when you open the app, and may ask you to approve it.",
};
export function IconPicker() {
  const g = useGame(), installed = useInstall((i) => i.installed), on = g.settings.icon;
  const [note, setNote] = useState(""), left = ICONS.filter((i) => !unlocked(i, g)).length;
  const pick = (id: string) => {
    const i = ICONS.find((x) => x.id === id)!;
    if (wearIcon(id)) { play("coin"); buzz(12); setNote(installed ? AFTER[here()] : `${i.name} is your icon now. It's in the browser tab, and it's what you'll get when you install.`); }
    else if (i.need === "plus") { play("tap"); useNav.getState().open({ paywall: true }); }
    else { play("wrong"); setNote(`${i.line} to unlock ${i.name}.`); }
  };
  return (
    <>
      <div className="icon-set">{ICONS.map((i) => { const open = unlocked(i, g); return (
        <button key={i.id} className={`${on === i.id ? "on" : ""} ${open ? "" : "shut"}`} aria-pressed={on === i.id} aria-label={open ? i.name : `${i.name}, locked. ${i.line}`} title={i.line} onClick={() => pick(i.id)}><span><img src={`/icons/${i.id}-192.png`} alt="" width={72} height={72} loading="lazy" />{!open && <i><Lock size={26} /></i>}</span>{i.name}</button>); })}</div>
      <p className="icon-note" role="status">{note || (left ? `${left} more to earn. Tap one to see how.` : "You've unlocked every icon.")}</p>
    </>
  );
}

export function InstallRow() {
  const { ask, installed } = useInstall(), place = here();
  const line = installed ? "It opens in its own window, and its icon shows how many skills are due."
    : ask ? "Opens in its own window, works offline and shows how many skills are due on its icon."
    : place === "iphone" ? "In Safari, tap Share, then Add to Home Screen."
    : "Open your browser's menu and choose Install. Chrome and Edge both have it.";
  return (
    <>
      <div className="install"><div><b>{installed ? "Installed" : "Put it on this device"}</b><p className="muted">{line}</p></div>{ask && !installed && <Btn small onClick={() => { play("tap"); void install(); }}>Install</Btn>}</div>
      {place === "windows" && <p className="muted">On Windows 11, install it with Edge and you can add Cape Street to the widget board (Windows key and W). You answer questions right there.</p>}
    </>
  );
}
