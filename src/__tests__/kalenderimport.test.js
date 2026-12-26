import { describe, expect, it } from "vitest";
import { IMPORT_HOGST, IMPORT_NYCKEL_MAX, tolkaImport } from "../lib/kalenderimport.js";

const NU = new Date("2026-12-26T12:00:00Z");
const ics = (...handelser) => ["BEGIN:VCALENDAR", "VERSION:2.0", ...handelser.flatMap((h) => ["BEGIN:VEVENT", ...h, "END:VEVENT"]), "END:VCALENDAR"].join("\r\n");
const las = (...h) => tolkaImport(ics(...h), { nu: NU });
const en = (...rader) => las(["UID:a@x", "SUMMARY:Möte", ...rader]).handelser[0];
const nar = (h) => [h.datum, h.tid, h.slutDatum, h.slutTid, h.heldag];

describe("tid i svensk tid", () => {
  it("UTC: vintertid är en timme, sommartid två", () => {
    expect(nar(en("DTSTART:20270115T170000Z", "DTEND:20270115T190000Z"))).toEqual(["2027-01-15", "18:00", "", "20:00", false]);
    expect(nar(en("DTSTART:20270715T170000Z", "DTEND:20270715T190000Z"))).toEqual(["2027-07-15", "19:00", "", "21:00", false]);
  });

  it("UTC över årsskiftet byter dag och år", () => {
    expect(nar(en("DTSTART:20261231T233000Z", "DTEND:20270101T003000Z"))).toEqual(["2027-01-01", "00:30", "", "01:30", false]);
  });

  it("en annan TZID räknas om, också när bara den ena sidan har ställt om", () => {
    // USA ställde om 14 mars 2027, Sverige 28 mars.
    const h = en("DTSTART;TZID=America/New_York:20270320T090000", "DTEND;TZID=America/New_York:20270320T100000");
    expect(nar(h)).toEqual(["2027-03-20", "14:00", "", "15:00", false]);
    expect(h.omraknad).toBe(true);
    expect(en("DTSTART;TZID=W. Europe Standard Time:20270701T090000").tid).toBe("09:00");
  });

  it("svensk och zonlös tid står som den är, och en okänd zon sägs", () => {
    expect(en("DTSTART;TZID=Europe/Stockholm:20270701T090000").tid).toBe("09:00");
    expect(en("DTSTART:20270101T090000").omraknad).toBe(false);
    expect(en("DTSTART;TZID=Mars/Olympus:20270101T090000").skal).toBe("zon");
  });
});

describe("heldag och flera dagar", () => {
  it("DTEND är dagen efter den sista", () => {
    expect(nar(en("DTSTART;VALUE=DATE:20270425", "DTEND;VALUE=DATE:20270426"))).toEqual(["2027-04-25", "", "", "", true]);
    expect(nar(en("DTSTART;VALUE=DATE:20261230", "DTEND;VALUE=DATE:20270102"))).toEqual(["2026-12-30", "", "2027-01-01", "", true]);
    expect(nar(en("DTSTART;VALUE=DATE:20270325", "DURATION:P5D"))).toEqual(["2027-03-25", "", "2027-03-29", "", true]);
  });

  it("en tidsatt händelse över flera dygn, och en som slutar vid midnatt", () => {
    expect(nar(en("DTSTART:20270612T100000", "DTEND:20270614T150000"))).toEqual(["2027-06-12", "10:00", "2027-06-14", "15:00", false]);
    expect(nar(en("DTSTART:20270612T220000", "DTEND:20270613T000000"))).toEqual(["2027-06-12", "22:00", "", "23:59", false]);
  });

  it("noll längd ger ingen sluttid, och slut före start sägs", () => {
    expect(en("DTSTART:20270612T100000", "DTEND:20270612T100000").slutTid).toBe("");
    expect(en("DTSTART:20270612T100000", "DTEND:20270612T090000").skal).toBe("slut");
  });
});

describe("upprepningar", () => {
  it("varje vecka håller klockslaget över sommartiden", () => {
    const r = las(["UID:v", "DTSTART;TZID=Europe/Stockholm:20270322T180000", "RRULE:FREQ=WEEKLY;COUNT=3"]).handelser;
    expect(r.map((h) => `${h.datum} ${h.tid}`)).toEqual(["2027-03-22 18:00", "2027-03-29 18:00", "2027-04-05 18:00"]);
  });

  it("en serie i New York flyttar sig en timme de veckor bara USA ställt om", () => {
    const r = las(["UID:n", "DTSTART;TZID=America/New_York:20270308T090000", "RRULE:FREQ=WEEKLY;COUNT=2"]).handelser;
    expect(r.map((h) => h.tid)).toEqual(["15:00", "14:00"]);
  });

  it("BYDAY, UNTIL, EXDATE och ett ändrat och ett inställt tillfälle", () => {
    const r = las(
      ["UID:s", "SUMMARY:Träning", "DTSTART:20270104T180000", "RRULE:FREQ=WEEKLY;BYDAY=MO,TH;UNTIL=20270118T180000", "EXDATE:20270107T180000"],
      ["UID:s", "SUMMARY:Flyttad", "RECURRENCE-ID:20270111T180000", "DTSTART:20270112T190000"],
      ["UID:s", "SUMMARY:Träning", "RECURRENCE-ID:20270114T180000", "DTSTART:20270114T180000", "STATUS:CANCELLED"],
    ).handelser;
    expect(r.map((h) => [h.datum, h.rubrik, h.skal])).toEqual([
      ["2027-01-04", "Träning", ""],
      ["2027-01-12", "Flyttad", ""],
      ["2027-01-14", "Träning", "installd"],
      ["2027-01-18", "Träning", ""],
    ]);
    expect(new Set(r.map((h) => h.nyckel)).size).toBe(4);
  });

  it("varje månad hoppar över månader utan den 31:a", () => {
    const r = las(["UID:m", "DTSTART;VALUE=DATE:20270131", "RRULE:FREQ=MONTHLY;COUNT=3"]).handelser;
    expect(r.map((h) => h.datum)).toEqual(["2027-01-31", "2027-03-31", "2027-05-31"]);
  });

  it("utan slut: ett år framåt från i dag, inte det som varit", () => {
    const r = las(["UID:e", "DTSTART:20200106T120000", "RRULE:FREQ=WEEKLY"]);
    expect(r.utanSlut).toBe(true);
    expect(r.handelser[0].datum >= "2026-12-26").toBe(true);
    expect(r.handelser.at(-1).datum <= "2027-12-28").toBe(true);
    expect(r.handelser.length).toBeGreaterThan(50);
  });

  it("en regel som inte stöds står kvar med regeln, aldrig bortsorterad", () => {
    const h = en("DTSTART:20270129T120000", "RRULE:FREQ=MONTHLY;BYDAY=-1FR");
    expect(h.skal).toBe("upprepning");
    expect(h.regel).toContain("BYDAY=-1FR");
    expect(en("DTSTART:20270129T120000", "RDATE:20270301T120000").skal).toBe("upprepning");
  });
});

describe("nyckeln, så att en fil två gånger inte ger två", () => {
  it("samma fil ger samma nycklar, också en annan dag", () => {
    const fil = ics(["UID:a@x", "DTSTART:20270115T170000Z"], ["UID:r", "DTSTART:20270104T180000", "RRULE:FREQ=WEEKLY;COUNT=2"]);
    const nycklar = (nu) => tolkaImport(fil, { nu }).handelser.map((h) => h.nyckel);
    expect(nycklar(NU)).toEqual(nycklar(new Date("2027-03-01T00:00:00Z")));
    expect(nycklar(NU)).toContain("ics:a@x");
  });

  it("utan UID ur innehållet, en lång UID kortas, och samma UID två gånger sägs", () => {
    expect(las(["SUMMARY:A", "DTSTART:20270101T100000"]).handelser[0].nyckel).toBe(las(["SUMMARY:A", "DTSTART:20270101T100000"]).handelser[0].nyckel);
    const lang = las([`UID:${"x".repeat(900)}`, "DTSTART:20270101T100000"]).handelser[0].nyckel;
    expect(lang.length).toBeLessThanOrEqual(IMPORT_NYCKEL_MAX);
    const r = las(["UID:d", "DTSTART:20270101T100000"], ["UID:d", "SEQUENCE:2", "DTSTART:20270101T110000"]).handelser;
    expect(r.map((h) => [h.tid, h.skal])).toEqual([["10:00", "dubbel"], ["11:00", ""]]);
  });
});

it("⛔ många gamla serier utan slut låser inte sidan, och bara det som kommer tas med", () => {
  const serier = Array.from({ length: 60 }, (_, i) => [`UID:g${i}`, "DTSTART;TZID=Europe/Stockholm:19900101T090000", "RRULE:FREQ=WEEKLY"]);
  const fore = Date.now();
  const r = las(...serier);
  // Utan genvägen räknas 1900 veckor per serie om i tidszon: flera sekunder.
  expect(Date.now() - fore).toBeLessThan(1500);
  expect(r.handelser[0].datum >= "2026-12-26").toBe(true);
  expect(r.handelser.length).toBe(IMPORT_HOGST);
});
