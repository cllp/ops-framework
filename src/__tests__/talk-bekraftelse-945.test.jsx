import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { OpsAppShell } from "../components/OpsAppShell.jsx";
import { ROST_TYSTNAD_MS, SLUTORD_VANTA_MS, slutordSist, talkBekraftelse, talkrostUr, upplasningsdel, utanLankar, utanSlutord } from "../lib/talkrost.js";

/*
 * TALK: bekräftelse i rutan, svaret i chatten, och slutord avslutar turen (cllp/lifehub.app#945). CP 2026-11-22: "Lilla textrutan blir för
 * kluddig när man pratar och det är lång text. Vidare skulle jag kunna säga med ord om när jag är klar så att jag slipper klicka på att vara
 * klar." Kör 2026-12-01.
 *
 * ⛔ IGENKÄNNINGEN OCH UPPLÄSNINGEN ÄR FALSKA OCH INJICERADE, som i `talk-rost.test.jsx` (regel 4): proven går genom skalet, och det som mäts är vad
 * fältet visar, läser upp och lämnar vidare, aldrig att en funktion finns.
 */

function falskInspelare() {
  return {
    starta: vi.fn(() => Promise.resolve()),
    stoppa: vi.fn(() => Promise.resolve({ blob: new Blob(["ljud"], { type: "audio/webm" }), mimeType: "audio/webm", sekunder: 2 })),
    kasta: vi.fn(),
    niva: () => 0.5,
  };
}

/** En igenkänning som provet pratar i. `stoppa` ger det som senast sades. @param {string} forsta */
function falskIgenkanning(forsta) {
  /** @type {((t: string) => void) | null} */
  let onText = null;
  let senast = forsta;
  return {
    starta: vi.fn((/** @type {{ onText: (t: string) => void }} */ o) => {
      onText = o.onText;
    }),
    stoppa: vi.fn(() => {
      const t = senast;
      senast = "";
      return Promise.resolve(t);
    }),
    kasta: vi.fn(),
    /** @param {string} t */
    saga: (t) => {
      senast = t;
      onText?.(t);
    },
  };
}

function falskUpplasning() {
  /** @type {{ losa: () => void, text: string } | null} */
  let pagar = null;
  return {
    las: vi.fn((/** @type {string} */ text) => new Promise((losa) => {
      pagar = { losa: () => losa(undefined), text };
    })),
    stoppa: vi.fn(),
    forbered: vi.fn(),
    pagar: () => pagar,
  };
}

const fasta = { idag: { href: "/" }, kalender: { href: "/kalender" }, hub: { href: "/hub" } };
const flush = () => act(async () => {});
const tick = (/** @type {number} */ ms) => act(async () => {
  await vi.advanceTimersByTimeAsync(ms);
});
const falt = () => screen.queryByRole("dialog", { name: "TALK" });
const lage = () => falt()?.getAttribute("data-lage") ?? "vila";
const huvudMikrofon = () => /** @type {HTMLElement} */ (document.querySelector("[data-talk-huvud]"));
const rutan = () => document.querySelector("[data-talk-rost-svar] p")?.textContent ?? null;
const helaSvaret = () => screen.queryByRole("button", { name: "Hela svaret i chatten" });

/** @param {{ talk?: any, igenkanning?: any, upplasning?: any }} [val] */
function Skal({ talk = {}, igenkanning, upplasning } = {}) {
  const t = { onTalk: vi.fn(async () => {}), onMeddelande: vi.fn(), inspelare: falskInspelare(), igenkanning, upplasning, ...talk };
  render(
    <OpsAppShell brand="Ops" fasta={fasta} moduler={[]} activeHref="/" talk={t}>
      <p>innehåll</p>
    </OpsAppShell>,
  );
  return t;
}

/** Pratar in (det igenkänningen redan har), trycker Klar och väljer Agent. */
async function tillAgenten() {
  fireEvent.click(huvudMikrofon());
  await flush();
  fireEvent.click(screen.getByRole("button", { name: /^(Klar|Done)/ }));
  await flush();
  fireEvent.click(screen.getByRole("button", { name: "Agent" }));
  await flush();
}

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("talkBekraftelse och upplasningsdel", () => {
  it("bekräftelsen är första hela meningen, och mer säger om något står efter den", () => {
    expect(talkBekraftelse("Jag har grupperat 24 rader i tre projekt.\n- Kravmatris: 5\n- GSEMS: 3")).toEqual({ text: "Jag har grupperat 24 rader i tre projekt.", mer: true });
    // Ett svar på en mening, med eller utan punkt, är hela bekräftelsen.
    expect(talkBekraftelse("Det är 200 kilometer.")).toEqual({ text: "Det är 200 kilometer.", mer: false });
    expect(talkBekraftelse("Mötet är flyttat till fredag")).toEqual({ text: "Mötet är flyttat till fredag", mer: false });
    // En kort första mening följer med nästa, som i uppläsningen.
    expect(talkBekraftelse("Klart. Jag har flyttat mötet. Lars är meddelad.")).toEqual({ text: "Klart. Jag har flyttat mötet.", mer: true });
    expect(talkBekraftelse("  ")).toEqual({ text: "", mer: false });
  });

  it("⛔ en lista läses inte upp: bara det före listan, och lista säger att den fanns", () => {
    expect(upplasningsdel("Jag har grupperat 24 rader.\n- Kravmatris\n- GSEMS")).toEqual({ las: "Jag har grupperat 24 rader.\n", lista: true });
    expect(upplasningsdel("Tre saker:\n1. Boka\n2. Ring")).toEqual({ las: "Tre saker:\n", lista: true });
    // Börjar svaret med listan läses första raden.
    expect(upplasningsdel("- Kravmatris har fem rader\n- GSEMS har tre")).toEqual({ las: "- Kravmatris har fem rader", lista: true });
    // Ett bindestreck i en mening är ingen lista.
    expect(upplasningsdel("Mötet är 10-11 i morgon.")).toEqual({ las: "Mötet är 10-11 i morgon.", lista: false });
  });
});

describe("slutordSist och utanSlutord", () => {
  it("⛔ bara sist: klar, tack och över till dig sist i det sagda, på svenska och engelska", () => {
    for (const t of ["Gruppera per projekt. Tack. Klar.", "Gruppera per projekt, över till dig.", "Boka mötet, tack", "Book the meeting, over to you.", "Group by project. Done.", "Är rapporten klar", "Tack, det var allt."]) {
      expect(slutordSist(t), t).toBe(true);
    }
    for (const t of ["Skicka ett tack till Lars och boka mötet", "Är rapporten klar i morgon", "", "Över till dig och sedan Lars"]) expect(slutordSist(t), t).toBe(false);
  });

  it("⛔ överlämningen tas bort ur texten, tack står kvar, ett klar som kan höra till meningen står kvar, och texten töms aldrig", () => {
    expect(utanSlutord("Gruppera per projekt, över till dig.")).toBe("Gruppera per projekt");
    expect(utanSlutord("Gruppera per projekt. Tack. Klar.")).toBe("Gruppera per projekt. Tack.");
    expect(utanSlutord("Boka mötet jag är klar")).toBe("Boka mötet");
    expect(utanSlutord("Group by project, over to you.")).toBe("Group by project");
    expect(utanSlutord("Group by project. Done.")).toBe("Group by project.");
    // Utan skiljetecken kan "klar" höra till meningen.
    expect(utanSlutord("Är rapporten klar")).toBe("Är rapporten klar");
    expect(utanSlutord("Skicka ett tack till Lars, tack")).toBe("Skicka ett tack till Lars, tack");
    // Hela yttrandet är slutord: det är en avslutning och lämnas helt.
    expect(utanSlutord("Tack. Klar.")).toBe("Tack.");
    expect(utanSlutord("Över till dig")).toBe("Över till dig");
    expect(utanSlutord("Klar.")).toBe("Klar.");
  });

  it("talkrostUr bär oppna när appen ger den, och utelämnar en felformad", () => {
    const svar = async () => "";
    const vidare = () => {};
    const oppna = () => {};
    expect(talkrostUr({ svar, vidare, oppna })?.oppna).toBe(oppna);
    expect(talkrostUr({ svar, vidare })).toEqual({ svar, vidare });
    expect(talkrostUr({ svar, vidare, oppna: "nej" })).toEqual({ svar, vidare });
  });
});

describe("rutan bär bekräftelsen (#945)", () => {
  it("⛔ ett långt svar: rutan visar första meningen, och Hela svaret i chatten öppnar samtalet och avslutar", async () => {
    const u = falskUpplasning();
    const oppna = vi.fn();
    const svaret = "Jag har grupperat 24 rader i tre projekt.\n- Kravmatris: 5 rader\n- GSEMS: 3 rader\n- Utan projekt: 16 rader";
    Skal({ talk: { onAgent: async () => ({ svar: async () => svaret, vidare: vi.fn(), oppna }) }, igenkanning: falskIgenkanning("Gruppera inkorgen per projekt"), upplasning: u });
    await tillAgenten();
    expect(rutan()).toBe("Jag har grupperat 24 rader i tre projekt.");
    expect(document.querySelector("[data-talk-rost-svar]")?.textContent).not.toContain("Kravmatris");
    fireEvent.click(/** @type {HTMLElement} */ (helaSvaret()));
    await flush();
    expect(oppna).toHaveBeenCalledTimes(1);
    expect(u.stoppa).toHaveBeenCalled();
    expect(falt()).toBeNull();
  });

  it("utan oppna avslutar knappen samtalet, och chatten som appen visar syns", async () => {
    const u = falskUpplasning();
    Skal({ talk: { onAgent: async () => ({ svar: async () => "Klart, mötet är flyttat. Lars och Mia är meddelade.", vidare: vi.fn() }) }, igenkanning: falskIgenkanning("Flytta mötet"), upplasning: u });
    await tillAgenten();
    expect(rutan()).toBe("Klart, mötet är flyttat.");
    fireEvent.click(/** @type {HTMLElement} */ (helaSvaret()));
    await flush();
    expect(falt()).toBeNull();
  });

  it("ett svar på en mening visas helt, utan knapp: det finns inget mer i chatten", async () => {
    Skal({ talk: { onAgent: async () => ({ svar: async () => "Det är 200 kilometer.", vidare: vi.fn() }) }, igenkanning: falskIgenkanning("Hur långt är det?"), upplasning: falskUpplasning() });
    await tillAgenten();
    expect(rutan()).toBe("Det är 200 kilometer.");
    expect(helaSvaret()).toBeNull();
  });

  it("⛔ ett svar med en lista: bekräftelsen läses upp, och sedan att resten står i chatten, aldrig listan", async () => {
    const u = falskUpplasning();
    Skal({ talk: { onAgent: async () => ({ svar: async () => "Jag har grupperat 24 rader i tre projekt.\n- Kravmatris: 5 rader\n- GSEMS: 3 rader", vidare: vi.fn() }) }, igenkanning: falskIgenkanning("Gruppera per projekt"), upplasning: u });
    await tillAgenten();
    expect(u.las).toHaveBeenCalledTimes(1);
    expect(u.pagar()?.text).toBe("Jag har grupperat 24 rader i tre projekt.");
    await act(async () => u.pagar()?.losa());
    await flush();
    expect(u.las).toHaveBeenCalledTimes(2);
    expect(u.pagar()?.text).toBe("Resten står i chatten.");
    expect(u.las.mock.calls.map((c) => c[0]).join(" ")).not.toContain("Kravmatris");
  });
});

describe("slutord avslutar turen (#945)", () => {
  it("⛔ i första turen: över till dig sist skickar utan tryck, och agenten får det sagda utan överlämningen", async () => {
    const igk = falskIgenkanning("");
    const onAgent = vi.fn(async () => ({ svar: async () => "Klart.", vidare: vi.fn() }));
    Skal({ talk: { onAgent }, igenkanning: igk, upplasning: falskUpplasning() });
    fireEvent.click(huvudMikrofon());
    await flush();
    expect(lage()).toBe("lyssnar");
    act(() => igk.saga("Gruppera inkorgen per projekt, över till dig."));
    await tick(SLUTORD_VANTA_MS - 50);
    expect(lage()).toBe("lyssnar");
    await tick(100);
    await flush();
    // Som ett tryck på Klar: valen står, med det sagda utan "över till dig".
    expect(lage()).toBe("hort");
    expect(document.querySelector("[data-talk-text]")?.textContent).toBe("Gruppera inkorgen per projekt");
    fireEvent.click(screen.getByRole("button", { name: "Agent" }));
    await flush();
    expect(onAgent).toHaveBeenCalledWith("Gruppera inkorgen per projekt");
  });

  it("⛔ ett tack mitt i det sagda avslutar ingenting, och ett ord som igenkänningen rättar skickar inget", async () => {
    const igk = falskIgenkanning("");
    Skal({ talk: { onAgent: vi.fn() }, igenkanning: igk, upplasning: falskUpplasning() });
    fireEvent.click(huvudMikrofon());
    await flush();
    act(() => igk.saga("Skicka ett tack till Lars och boka mötet"));
    await tick(SLUTORD_VANTA_MS * 3);
    expect(lage()).toBe("lyssnar");
    act(() => igk.saga("Jag är klar"));
    await tick(SLUTORD_VANTA_MS - 100);
    act(() => igk.saga("Jag är klar med rapporten men"));
    await tick(SLUTORD_VANTA_MS * 3);
    expect(lage()).toBe("lyssnar");
  });

  it("⛔ i ett röstsamtal går turen vidare på slutordet, före tystnaden", async () => {
    const igk = falskIgenkanning("Hur långt är det till Visby?");
    const u = falskUpplasning();
    const vidare = vi.fn(async () => ({ svar: async () => "Färjan går klockan nio.", vidare }));
    Skal({ talk: { onAgent: async () => ({ svar: async () => "Det är 200 kilometer.", vidare }) }, igenkanning: igk, upplasning: u });
    await tillAgenten();
    await act(async () => u.pagar()?.losa());
    await flush();
    expect(lage()).toBe("lyssnar");
    act(() => igk.saga("Och färjan i morgon, över till dig"));
    await tick(SLUTORD_VANTA_MS + 50);
    await flush();
    expect(SLUTORD_VANTA_MS + 50).toBeLessThan(ROST_TYSTNAD_MS);
    expect(vidare).toHaveBeenCalledWith("Och färjan i morgon");
  });
});

describe("utanLankar och upplasningsdel utan länkar (0.306.2, cllp/lifehub.app#1250)", () => {
  it("tar bort nakna adresser, vinkeladresser och Markdown-länkens adress, och städar det som blir kvar", () => {
    expect(utanLankar("Mötet är flyttat till fredag: https://my.life-hub.app/kalender?handelse=abc123.")).toBe("Mötet är flyttat till fredag.");
    expect(utanLankar("Se [Mötet med Lars](https://my.life-hub.app/k?h=1) i kalendern.")).toBe("Se Mötet med Lars i kalendern.");
    expect(utanLankar("Länken (https://a.se/x) står här.")).toBe("Länken står här.");
    expect(utanLankar("Öppna <https://a.se/b> för mer.")).toBe("Öppna för mer.");
    expect(utanLankar("Klart. www.life-hub.app\nVill du mer?")).toBe("Klart.\nVill du mer?");
  });

  it("rör inte text utan länkar", () => {
    for (const t of ["Klart, det tog 3.5 timmar.", "Kl. 10:30 i morgon.", "Tre saker:\n1. Boka\n2. Ring", "e-post: lars@example.se."]) expect(utanLankar(t)).toBe(t);
  });

  it("upplasningsdel läser utan länken men talkBekraftelse, rutans text, behåller den", () => {
    const svar = "Jag har lagt in mötet: https://my.life-hub.app/kalender?handelse=x. Vill du något mer?";
    expect(upplasningsdel(svar)).toEqual({ las: "Jag har lagt in mötet. Vill du något mer?", lista: false });
    expect(talkBekraftelse(svar).text).toContain("https://my.life-hub.app/kalender?handelse=x");
    expect(upplasningsdel("Jag har grupperat raderna: https://a.se/x.\n- Kravmatris\n- GSEMS")).toEqual({ las: "Jag har grupperat raderna.\n", lista: true });
  });
});
