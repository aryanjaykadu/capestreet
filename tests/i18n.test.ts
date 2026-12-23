import { beforeEach, describe, expect, it } from "vitest";
import hi from "../src/i18n/words/hi";
import hinglish from "../src/i18n/words/hinglish";
import es from "../src/i18n/words/es";
import { join, sane, setLanguage, showEnglish, split, t, wordy } from "../src/i18n";

describe("languages", () => {
  beforeEach(() => setLanguage("en"));
  it("have the same phrases, and none lost a number", () => { for (const w of [hi, hinglish, es]) { expect(Object.keys(w)).toEqual(Object.keys(hi)); for (const [a, b] of Object.entries(w)) expect((b.match(/\{\d\}/g) ?? []).sort(), a).toEqual((a.match(/\{\d\}/g) ?? []).sort()); } expect(Object.values(hi).filter((x) => /[\u0900-\u097f]/.test(x)).length / Object.keys(hi).length).toBeGreaterThan(0.95); });
  it("treat the same sentence with other numbers as one phrase", () => { expect(split("7 of 1,920 levels")).toEqual({ key: "{0} of {1} levels", nums: ["7", "1,920"] }); expect(join("{1} में से {0}", ["7", "9"])).toBe("9 में से 7"); });
  it("translate, keep spacing, and leave unknown text and figures alone", async () => { expect(t("Continue")).toBe("Continue"); await setLanguage("hi"); expect(t(" Continue ")).toBe(" आगे बढ़ो "); expect(t("Level 12")).toBe("लेवल 12"); expect(t("$4.20")).toBe("$4.20"); expect(t("A sentence nobody translated")).toBe("A sentence nobody translated"); showEnglish(true); expect(t("Continue")).toBe("Continue"); showEnglish(false); expect(t("Continue")).toBe("आगे बढ़ो"); });
  it("only call real words words", () => { for (const x of ["P/E", "+15", "₹10,00,000", "TCS", "Q4"]) expect(wordy(x), x).toBe(false); for (const x of ["Play", "of 96", "Buy now"]) expect(wordy(x), x).toBe(true); });
  it("refuse a translation that lost or changed a number", () => { expect(sane("You bought 40 shares at $25.50", "Compraste 40 acciones a $25.50")).toBe(true); expect(sane("sold them at $31. What's your profit?", "menjualnya seharga $39")).toBe(false); expect(sane("Up 5%", "Sube")).toBe(false); expect(sane("Hello there", "la la la la la")).toBe(false); });
});
