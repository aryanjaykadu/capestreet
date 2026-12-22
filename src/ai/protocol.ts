import type { Msg } from "./index";
export type ChatJob =
  | { type: "load"; id: string; cachedOnly: boolean }
  | { type: "chat"; n: number; messages: Msg[]; maxTokens: number; temperature: number; schema?: string }
  | { type: "abort"; n: number };
export type ChatReply =
  | { type: "progress"; at: number; text: string } | { type: "ready" } | { type: "missing" }
  | { type: "text"; n: number; all: string } | { type: "done"; n: number; all: string; tps: number }
  | { type: "fail"; n: number; error: string };
