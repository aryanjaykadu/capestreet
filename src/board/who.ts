import { me, young, type Person } from "../people/people";
import { useGame } from "../store";

type Who = Pick<Person, "age"> | undefined;
/** The world board is for 13 and over. People from before we asked had already said they were at least 13. */
export const mayRank = (p: Who, kid: boolean) => !!p && !kid && !young(p as Person);
/** Meeting strangers is for people who said they're 18 or over. No answer counts as no. */
export const mayMeet = (p: Who, kid: boolean) => !kid && (p?.age === "18" || p?.age === "25");
export const iMayRank = () => mayRank(me(), useGame.getState().kid);
export const iMayMeet = () => mayMeet(me(), useGame.getState().kid);
