import { describe, expect, it } from "vitest";
import { epostFel } from "../lib/mejl.js";
import { filensNamn } from "../lib/file.js";
import { filInmatningsfel } from "../lib/bibliotek.js";
import { utskriftLage, utskriftPagatText } from "../lib/utskrift.js";
import { createCaseModel } from "../lib/caseModel.js";
import { uppgiftFel } from "../lib/uppgift.js";
import { autonamn, tradensNamn } from "../lib/samtal.js";
import { apparFor } from "../lib/calendar.js";
import { kodFel } from "../lib/delning.js";
import { minnestextFel } from "../lib/minne.js";
import { kommentarbilagaFel } from "../lib/handelsemodell.js";
import { validateRad } from "../lib/beskrivenapp.js";
import { gastnamnPa } from "../lib/gast.js";

// cllp/lifehub.app#1769: det i src/lib som en person ser eller hör följer språket. Utan språk är det svenska, som förut.
const modell = createCaseModel({ kinds: [{ value: "fel", label: "Fel", externalLabel: "bug" }], priorities: [{ value: "hog", label: "Hög", externalLabel: "hog" }], baseLabel: "app" });

describe("src/lib på engelska", () => {
  /** @type {Array<[string, (sprak?: string) => unknown, unknown, unknown]>} */
  const fall = [
    ["e-postadress", (s) => epostFel("", [], s), "Skriv en e-postadress.", "Enter an email address."],
    ["fil utan namn i väljaren", (s) => filensNamn(new Blob([], { type: "image/png" }), s), "Urklipp", "Clipboard"],
    ["fil utan namn i biblioteket", (s) => filInmatningsfel({ namn: "" }, s), "Filen saknar namn.", "The file has no name."],
    ["utskrift som tog för lång tid", (s) => utskriftLage({ utskriftJobb: { status: "pagar", startad: 0 } }, 1e9, s).fel, "Utskriften blev inte klar. Försök igen.", "The transcription did not finish. Try again."],
    ["utskriftens tid", (s) => utskriftPagatText(0, 1000, s), "mindre än en minut", "less than a minute"],
    ["ärende utan rubrik", (s) => modell.missing({ typ: "fel", prio: "hog" }, s), ["Skriv en rubrik."], ["Enter a title."]],
    ["avslut utan text", (s) => modell.missingAtClose("hanterad", {}, s).length, 1, 1],
    ["uppgift utan rubrik", (s) => uppgiftFel({}, s), ["Skriv en rubrik."], ["Enter a title."]],
    ["delningskod", (s) => kodFel("a", s).split(" ")[0], "Koden", "The"],
    ["minnesrad utan text", (s) => minnestextFel(" ", s), "Texten saknas.", "The text is missing."],
    ["bilaga", (s) => kommentarbilagaFel(null, s), "bilagan är inte en bilaga.", "the attachment is not an attachment."],
    ["gäst utan namn", (s) => gastnamnPa("Gäst", s), "Gäst", "Guest"],
    ["tidigare medlem", (s) => gastnamnPa("Tidigare medlem", s), "Tidigare medlem", "Former member"],
    ["ny medlem", (s) => gastnamnPa("Ny medlem", s), "Ny medlem", "New member"],
    ["ett riktigt namn", (s) => gastnamnPa("Åsa", s), "Åsa", "Åsa"],
  ];
  it.each(fall)("%s", (_namn, av, sv, en) => {
    expect(av(undefined)).toEqual(sv);
    expect(av("en")).toEqual(en);
  });

  it("tråden utan text och gruppens egna får anroparens ord", () => {
    expect(autonamn([])).toBe("Tråd utan text");
    expect(tradensNamn({}, [], "Thread without text")).toBe("Thread without text");
    expect(apparFor([], [{}]).map((a) => a.namn)).toContain("Gruppens egna");
    expect(apparFor([], [{}], "en").map((a) => a.namn)).toContain("The group's own");
  });

  it("fältens skäl i ett beskrivet verktyg", () => {
    const beskrivning = { format: 1, id: "prov", namn: "Prov", beskrivning: "", ikon: "book", listor: [{ id: "lista", namn: "Lista", rubrikfalt: "rubrik", falt: [{ id: "rubrik", namn: "Rubrik", typ: "text", krav: true }] }] };
    const sv = validateRad(beskrivning, "lista", {});
    const en = validateRad(beskrivning, "lista", {}, "en");
    expect(sv.ok).toBe(false);
    expect(/** @type {any} */ (sv).faltfel).toEqual({ rubrik: "krävs." });
    expect(/** @type {any} */ (en).faltfel).toEqual({ rubrik: "is required." });
  });
});
