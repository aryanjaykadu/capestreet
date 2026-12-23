import { ORDER, PLAYERS, RECIPES, render, renderPlayer, type Kit, type Player } from "./kits";

/** Records the whole kit away from the page, so nothing on screen waits for it. */
const send = (postMessage as (m: unknown, t: Transferable[]) => void);
onmessage = (e: MessageEvent<{ kit?: Kit; band?: boolean }>) => {
  const { kit, band } = e.data;
  if (kit) for (const name of ORDER) for (let take = 0; take < (RECIPES[name].takes ?? 1); take++) { const { L, R } = render(name, kit, take); send({ kit, name, take, L, R }, [L.buffer, R.buffer]); }
  if (band) for (const player of Object.keys(PLAYERS) as Player[]) { const { L, R } = renderPlayer(player); send({ player, L, R }, [L.buffer, R.buffer]); }
};
