import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { OpsBibliotek } from "../components/OpsBibliotek.jsx";
import { byggPost } from "../lib/bibliotek.js";

/*
 * Händelser ur en kalenderfil till kalendern och en bilaga ur ett mejl till Biblioteket (cllp/lifehub.app#884). Rött före: ingen knapp fanns.
 * ⛔ SYNTETISKA FILER.
 */
const tid = 1_700_000_000_000;
const skapare = { uid: "uid-1", namn: "Kim", typ: "manniska", kalla: "bibliotek" };
const JAG = { uid: "uid-1", roll: "medlem" };
const post = (/** @type {string} */ namn, /** @type {string} */ mime, id = "f1", byte = 100) => ({ ...byggPost({ groupId: "cps-ab", typ: "fil", rubrik: namn, fil: { sokvag: `g/a/${namn}`, namn, mime, byte, klar: true }, skapadAv: skapare, skapad: tid, andrad: tid }), id });
const visa = (/** @type {any} */ p, /** @type {string} */ innehall, extra = {}, poster = [p], jag = JAG) =>
  render(<OpsBibliotek poster={poster} vald={p} jag={jag} onOppna={() => {}} onStang={() => {}} onSkapa={() => {}} onSpara={() => {}} hubHref="/hub" filUrl={() => "https://lagring.example/x"} hamtaFil={vi.fn(async () => new Blob([innehall]))} {...extra} />);

const ICS = ["BEGIN:VCALENDAR", "BEGIN:VEVENT", "UID:a", "SUMMARY:Årsmöte", "DTSTART:20270315T170000Z", "END:VEVENT", "BEGIN:VEVENT", "UID:b", "SUMMARY:Gammalt", "DTSTART:20270316T170000Z", "END:VEVENT", "BEGIN:VEVENT", "UID:c", "SUMMARY:Jour", "DTSTART:20270129T100000Z", "RRULE:FREQ=MONTHLY;BYDAY=-1FR", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
const kalenderImport = (over = {}) => ({ kalender: "Gruppens kalender", typer: [{ value: "mote", label: "Möte" }], forvaldTyp: "mote", finnsRedan: vi.fn(async () => ["ics:b"]), laggIn: vi.fn(async () => {}), ...over });
const oppna = async (imp) => {
  visa(post("kalender.ics", "text/calendar"), ICS, { handelseImport: imp });
  fireEvent.click(await screen.findByRole("button", { name: "Lägg in i kalendern" }));
  await screen.findByRole("checkbox", { name: "Årsmöte" });
};

describe("händelser ur en kalenderfil", () => {
  it("visar hur många, det som finns redan och det som inte stöds går inte att välja, och lägger in resten", async () => {
    const imp = kalenderImport();
    await oppna(imp);
    expect(screen.getByText("1 av 3 läggs in i Gruppens kalender.")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Gammalt" })).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: "Jour" })).toBeDisabled();
    expect(screen.getByText(/upprepningen stöds inte \(sista fredagen i månaden\)/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Lägg in 1" }));
    await screen.findByText("1 inlagda.");
    expect(imp.laggIn).toHaveBeenCalledTimes(1);
    expect(imp.laggIn.mock.calls[0]).toEqual([expect.objectContaining({ nyckel: "ics:a", datum: "2027-03-15", tid: "18:00" }), { typ: "mote" }]);
    // Allt valt är inlagt: ingen tom knapp, bara Klar.
    expect(screen.queryByRole("button", { name: /^Lägg in \d/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Klar" })).toBeEnabled();
  });

  it("frågar igen när man trycker, så det som lagts in under tiden inte blir två", async () => {
    const svar = [[], ["ics:a", "ics:b"]];
    const imp = kalenderImport({ finnsRedan: vi.fn(async () => svar.shift() ?? []) });
    await oppna(imp);
    fireEvent.click(screen.getByRole("button", { name: "Lägg in 2" }));
    await screen.findByText("0 inlagda.");
    expect(imp.laggIn).not.toHaveBeenCalled();
  });

  it("en som väljs bort läggs inte in, och ett fel står på sin rad", async () => {
    const imp = kalenderImport({ finnsRedan: vi.fn(async () => []), laggIn: vi.fn(async () => { throw new Error("Nekad."); }) });
    await oppna(imp);
    fireEvent.click(screen.getByRole("checkbox", { name: "Gammalt" }));
    fireEvent.click(screen.getByRole("button", { name: "Lägg in 1" }));
    await screen.findByText(/lades inte in: Nekad\./);
    expect(imp.laggIn).toHaveBeenCalledTimes(1);
  });

  it("utan handelseImport (den som inte får skapa händelser) finns ingen knapp", async () => {
    const { container } = visa(post("kalender.ics", "text/calendar"), ICS);
    await waitFor(() => expect(container.querySelector("[data-bibliotek-kalenderfil=ics]")).not.toBeNull());
    expect(screen.queryByRole("button", { name: "Lägg in i kalendern" })).toBeNull();
  });
});

const del = (namn, typ, inneh = "aGVq") => ["--g", `Content-Type: ${typ}`, `Content-Disposition: attachment; filename="${namn}"`, "Content-Transfer-Encoding: base64", "", inneh];
const EML = ["From: a@example.com", "Subject: Kallelse", "Content-Type: multipart/mixed; boundary=g", "", ...del("kallelse.pdf", "application/pdf"), ...del("../../kallelse.pdf.exe", "application/pdf"), ...del("budget.csv", "text/csv"), "--g--"].join("\r\n");
const MEJL = () => post("m.eml", "message/rfc822", "m1");

describe("bilagor ur ett mejl", () => {
  it("sparar genom onLaddaUpp, och en otillåten typ får ett besked i stället för en knapp", async () => {
    const onLaddaUpp = vi.fn(async () => {});
    visa(MEJL(), EML, { onLaddaUpp });
    fireEvent.click(await screen.findByRole("button", { name: "Spara kallelse.pdf i samma mapp" }));
    await screen.findByText("Sparad i samma mapp som kallelse.pdf");
    const arg = onLaddaUpp.mock.calls[0][0];
    expect(arg).toMatchObject({ rubrik: "kallelse", behall: true });
    expect([arg.fil.name, arg.fil.type, arg.fil.size]).toEqual(["kallelse.pdf", "application/pdf", 3]);
    expect(screen.getByText("Biblioteket tar inte emot den filtypen.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /kallelse\.pdf\.exe/ })).toBeNull();
  });

  it("samma fil i mappen finns redan, samma namn med annat innehåll får en siffra", async () => {
    const onLaddaUpp = vi.fn(async () => {});
    const m = MEJL();
    visa(m, EML, { onLaddaUpp }, [m, post("kallelse.pdf", "application/pdf", "p1", 3), post("budget.csv", "text/csv", "p2", 99)]);
    await screen.findByText("Finns redan i mappen");
    fireEvent.click(screen.getByRole("button", { name: "Spara budget.csv i samma mapp" }));
    await screen.findByText("Sparad i samma mapp som budget (2).csv");
  });

  it("ett fel från uppladdningen sägs, och knappen står kvar", async () => {
    visa(MEJL(), EML, { onLaddaUpp: vi.fn(async () => { throw new Error("Inte medlem."); }) });
    fireEvent.click(await screen.findByRole("button", { name: "Spara kallelse.pdf i samma mapp" }));
    await screen.findByText("Sparades inte. Inte medlem.");
    expect(screen.getByRole("button", { name: "Spara kallelse.pdf i samma mapp" })).toBeEnabled();
  });

  it("ingen Spara för den som inte får ladda upp", async () => {
    const { container } = visa(MEJL(), EML, { onLaddaUpp: vi.fn() }, undefined, null);
    await waitFor(() => expect(container.querySelector("[data-mejl-bilagor]")).not.toBeNull());
    expect(screen.queryByRole("button", { name: /^Spara .* i samma mapp$/ })).toBeNull();
  });
});
