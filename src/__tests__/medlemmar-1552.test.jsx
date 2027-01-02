import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { medlemsraknare, medlemsTidText, arNyckelmedlem, medlemslistanUr, medlemsinfo } from "../lib/gruppmedlemmar.js";
import { OpsMedlemsrad } from "../components/OpsMedlemsrad.jsx";
import { OpsMedlemslista } from "../components/OpsMedlemslista.jsx";
import { OpsPersonDetalj, OpsAgentDetalj } from "../components/OpsMedlemsdetalj.jsx";

/**
 * Medlemsraden och detaljvyn (cllp/lifehub.app#1552 skiva 1).
 * Proven är röda utan ändringen: räknaren, den kompakta raden, detaljvyerna och nyckelfiltret fanns inte.
 */

const NU = Date.parse("2026-12-23T08:12:00");

describe("räknartexten (cllp/lifehub.app#1552)", () => {
  it("en person heter 1 person, flera heter personer, noll AI skrivs inte ut", () => {
    expect(medlemsraknare(1, 0)).toBe("1 person");
    expect(medlemsraknare(2, 0)).toBe("2 personer");
    expect(medlemsraknare(2, 2)).toBe("2 personer · 2 AI");
    expect(medlemsraknare(1, 1)).toBe("1 person · 1 AI");
  });

  it("engelska: 1 person, 2 people, med AI", () => {
    expect(medlemsraknare(1, 0, "en")).toBe("1 person");
    expect(medlemsraknare(2, 0, "en")).toBe("2 people");
    expect(medlemsraknare(2, 2, "en")).toBe("2 people · 2 AI");
  });
});

describe("API-nyckeln är ingen medlem", () => {
  it("känns igen på typen agent och prefixet api_", () => {
    expect(arNyckelmedlem({ typ: "agent", userId: "api_abc" })).toBe(true);
    expect(arNyckelmedlem({ typ: "agent", userId: "agent_g1" })).toBe(false);
    expect(arNyckelmedlem({ typ: "person", userId: "api_abc" })).toBe(false);
  });

  it("medlemsinfo och medlemslistanUr lämnar nyckeln utanför", () => {
    const rader = [
      { userId: "kim", groupId: "g", roll: "agare", typ: "person", status: "aktiv", namn: "Kim" },
      { userId: "agent_claude", groupId: "g", roll: "medlem", typ: "agent", status: "aktiv", namn: "Claude", agentAv: "kim" },
      { userId: "api_chatgpt", groupId: "g", roll: "medlem", typ: "agent", status: "aktiv", namn: "ChatGPT" },
    ];
    expect(medlemsinfo(rader).agenter.map((a) => a.id)).toEqual(["agent_claude"]);
    expect(medlemslistanUr(rader).agenter.map((a) => a.id)).toEqual(["agent_claude"]);
    expect(medlemslistanUr(rader).personer.map((p) => p.id)).toEqual(["kim"]);
  });

  it("listan ritar ingen API-nyckel som medlem", () => {
    render(
      <OpsMedlemslista
        personer={[{ id: "kim", namn: "Kim", roll: "agare" }]}
        agenter={[
          { id: "agent_claude", namn: "Claude", undertext: "Kims AI · svarade nyss" },
          { id: "api_chatgpt", namn: "ChatGPT", userId: "api_chatgpt", typ: "agent" },
        ]}
      />,
    );
    expect(screen.getByText("Kim")).toBeTruthy();
    expect(screen.getByText("Claude")).toBeTruthy();
    expect(screen.queryByText("ChatGPT")).toBeNull();
    expect(screen.queryByText("API")).toBeNull();
  });
});

describe("den kompakta raden", () => {
  it("personen har rollen under namnet och inget piller, agenten har AI och ingen växel", () => {
    render(
      <OpsMedlemslista
        personer={[
          { id: "kim", namn: "Kim", roll: "agare" },
          { id: "bo", namn: "Bo", roll: "medlem" },
        ]}
        agenter={[{ id: "agent_claude", namn: "Claude", undertext: "Kims AI · svarade nyss", agentDok: { lage: "skriver", sedan: Date.now(), text: "svarade nyss" } }]}
        visaRaknare
      />,
    );
    expect(screen.getByText("Ägare")).toBeTruthy();
    expect(screen.getByText("Medlem")).toBeTruthy();
    expect(document.querySelector('[data-pill="agare"]')).toBeNull();
    expect(screen.getByText("AI")).toBeTruthy();
    expect(screen.getByText("Kims AI · svarade nyss")).toBeTruthy();
    expect(screen.queryByText("svarade nyss", { exact: true })).toBeNull();
    expect(document.querySelector('[data-medlemslist-rad="agent_claude"] [data-agent-vaken-punkt="arbetar"]')).toBeTruthy();
    expect(screen.queryByRole("switch")).toBeNull();
    expect(screen.queryByText(/Andra i gruppen får skriva privat/)).toBeNull();
    expect(screen.getByText("2 personer · 1 AI")).toBeTruthy();
  });

  it("OpsMedlemsrad utan kompakt är som förut: Ägare som piller, Medlem utan piller", () => {
    const { rerender } = render(<OpsMedlemsrad name="Kim" seed="kim" roll="agare" />);
    expect(document.querySelector('[data-pill="agare"]')?.textContent).toBe("Ägare");
    rerender(<OpsMedlemsrad name="Bo" seed="bo" roll="medlem" />);
    expect(document.querySelector("[data-pill]")).toBeNull();
    expect(document.querySelector("[data-medlemsrad-under]")).toBeNull();
  });

  it("en agent utan känd status har statusraden men ingen punkt", () => {
    render(<OpsMedlemslista agenter={[{ id: "agent_grok", namn: "Grok Lead", undertext: "Kims AI · vilande" }]} />);
    expect(screen.getByText("Kims AI · vilande")).toBeTruthy();
    expect(document.querySelector("[data-agent-vaken-punkt]")).toBeNull();
  });

  it("ett tryck på raden öppnar detaljen", () => {
    const onOppnaPerson = vi.fn();
    render(<OpsMedlemslista personer={[{ id: "bo", namn: "Bo", roll: "medlem" }]} onOppnaPerson={onOppnaPerson} />);
    fireEvent.click(screen.getByRole("button", { name: /Bo/ }));
    expect(onOppnaPerson).toHaveBeenCalledWith("bo");
  });
});

describe("personens detalj", () => {
  it("visar e-post och senast aktiv, och Gick med bara när tiden finns", () => {
    const { rerender } = render(
      <OpsPersonDetalj namn="Bo" id="bo" epost="bo@exempel.se" roll="medlem" senastAktiv={NU} nu={NU} onTillbaka={() => {}} onTaBort={() => {}} />,
    );
    expect(screen.getByText("bo@exempel.se")).toBeTruthy();
    expect(screen.getByText("I dag 08.12")).toBeTruthy();
    expect(screen.queryByText("Gick med")).toBeNull();
    expect(screen.getByRole("button", { name: "Ta bort ur gruppen" })).toBeTruthy();
    rerender(
      <OpsPersonDetalj namn="Bo" id="bo" epost="bo@exempel.se" roll="medlem" gickMed={NU} senastAktiv={NU} nu={NU} onTillbaka={() => {}} />,
    );
    expect(screen.getByText("Gick med")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Ta bort ur gruppen" })).toBeNull();
  });

  it("saknad aktivitet säger Ingen aktivitet sparad, och vyn hittar inte på ett datum", () => {
    render(<OpsPersonDetalj namn="Bo" id="bo" epost="bo@exempel.se" roll="medlem" onTillbaka={() => {}} />);
    expect(screen.getByText("Ingen aktivitet sparad")).toBeTruthy();
    expect(medlemsTidText(undefined)).toBe("");
  });
});

describe("agentens detalj", () => {
  it("växeln syns bara för den som får styra, Hantera i Identity bara för ägaren", () => {
    const { rerender } = render(
      <OpsAgentDetalj namn="Claude" id="agent_claude" agareNamn="Kim" roll="medlem" statusrad="Svarade nyss" onTillbaka={() => {}} />,
    );
    expect(screen.queryByRole("switch")).toBeNull();
    expect(screen.queryByText("Hantera i Identity")).toBeNull();
    expect(screen.getByText("Har inte svarat i gruppen än")).toBeTruthy();
    // ⛔ UTAN `typ` RITAS INGEN RAD (cllp/lifehub.app#1954), och med den står appens ord där.
    expect(document.querySelector("[data-medlemsdetalj-falt=typ]")).toBeNull();
    rerender(<OpsAgentDetalj namn="Claude" id="agent_claude" typ="Gruppens assistent" agareNamn="Kim" roll="medlem" onTillbaka={() => {}} />);
    expect(document.querySelector("[data-medlemsdetalj-falt=typ]")?.textContent).toBe("TypGruppens assistent");
    rerender(
      <OpsAgentDetalj
        namn="Claude"
        id="agent_claude"
        agareNamn="Kim"
        roll="medlem"
        farStyraPrivat
        andraFarSkrivaPrivat={false}
        onAndraPrivat={() => {}}
        onTillbaka={() => {}}
      />,
    );
    expect(screen.getByRole("switch", { name: /Andra i gruppen får skriva privat till agenten/ })).toBeTruthy();
    expect(screen.queryByText("Hantera i Identity")).toBeNull();
    rerender(
      <OpsAgentDetalj
        namn="Claude"
        id="agent_claude"
        agareNamn="Kim"
        roll="medlem"
        farStyraPrivat
        onAndraPrivat={() => {}}
        arAgare
        onHanteraIIdentity={() => {}}
        senastAktiv={NU}
        nu={NU}
        onTillbaka={() => {}}
        onTaBort={() => {}}
      />,
    );
    expect(screen.getByText("Hantera i Identity")).toBeTruthy();
    expect(screen.getByText("I dag 08.12")).toBeTruthy();
    expect(screen.queryByText(/Rotera/)).toBeNull();
    expect(screen.queryByText(/webhook/i)).toBeNull();
  });
});

describe("Skriv till på kortet (cllp/lifehub.app#1856)", () => {
  it("⛔ knappen bär namnet, står före fakta och öppnar samtalet, för en person och för en agent", () => {
    for (const Kort of [OpsPersonDetalj, OpsAgentDetalj]) {
      const onSkrivTill = vi.fn();
      const { unmount } = render(<Kort namn="Anna Ek" id="anna" roll="medlem" onTillbaka={() => {}} onSkrivTill={onSkrivTill} />);
      const knapp = screen.getByRole("button", { name: "Skriv till Anna Ek" });
      expect(knapp.compareDocumentPosition(/** @type {Element} */ (document.querySelector("[data-medlemsdetalj-falt]"))) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      fireEvent.click(knapp);
      expect(onSkrivTill).toHaveBeenCalledTimes(1);
      unmount();
    }
  });

  it("utan onSkrivTill finns ingen knapp, och på engelska heter den Write to", () => {
    const { rerender } = render(<OpsPersonDetalj namn="Anna" id="anna" onTillbaka={() => {}} />);
    expect(screen.queryByRole("button", { name: /Skriv till/ })).toBeNull();
    rerender(<OpsPersonDetalj namn="Anna" id="anna" sprak="en" onTillbaka={() => {}} onSkrivTill={() => {}} />);
    expect(screen.getByRole("button", { name: "Write to Anna" })).toBeTruthy();
  });
});
