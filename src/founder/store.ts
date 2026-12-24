import { kept } from "../lib/kept";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Co } from "./engine";
interface Kept { co: Co | null; name: string; best: number; stars: number; runs: number; }
export const useFounder = create<Kept>()(persist((): Kept => ({ co: null, name: "", best: 0, stars: 0, runs: 0 }), { name: "capestreet-founder", merge: kept }));
