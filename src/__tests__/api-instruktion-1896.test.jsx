import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OpsApiInstruktion, OpsSprakProvider, apiInstruktion } from "../index.js";

/**
 * Den som kopierat en nyckel ser adressen och får en färdig text till sin AI (cllp/lifehub.app#1896). Händelsen: en riktig person kopierade sin nyckel och fick inte veta vart den
 * ska skickas. ⛔ Nyckeln står aldrig i texten.
 */
const HUBB = "https://hubb.exempel.se";
/** @type {ReturnType<typeof vi.fn>} */
let skriv;
beforeEach(() => {
  skriv = vi.fn(async () => {});
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: skriv } });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Reflect.deleteProperty(navigator, "clipboard");
});

describe("texten till AI:n", () => {
  for (const sprak of /** @type {const} */ (["sv", "en"])) {
    it(`säger adressen, rubrikerna, var nyckeln ligger och första anropen (${sprak})`, () => {
      const t = apiInstruktion(HUBB, sprak);
      for (const del of [
        `${HUBB}/api/v1\n`,
        `${HUBB}/api/v1/openapi.json`,
        "LIFEHUB_API_KEY",
        "Authorization: Bearer ",
        "Content-Type: application/json",
        `POST ${HUBB}/api/v1/grupper`,
        `POST ${HUBB}/api/v1/jag`,
        "groupId",
        '"hubb"',
        '"fel"',
      ])
        expect(t).toContain(del);
      expect(t.indexOf("/grupper")).toBeLessThan(t.indexOf("/api/v1/jag"));
      expect(t).not.toMatch(/\{api\}|undefined|[–—]/);
    });
    it(`bär ingen nyckel, bara vad den börjar med (${sprak})`, () => {
      const t = apiInstruktion(HUBB, sprak);
      expect(t).not.toMatch(/lha?_[0-9a-z]/i);
      expect(t).toMatch(/lh_/);
      expect(t).toMatch(/lha_/);
    });
  }
  it("ber om lov före ändringar och ber aldrig om nyckeln", () => {
    expect(apiInstruktion(HUBB, "sv")).toMatch(/Be mig aldrig om den i chatten/);
    expect(apiInstruktion(HUBB, "sv")).toMatch(/Ändra inget innan jag har sagt till/);
    expect(apiInstruktion(HUBB, "en")).toMatch(/Never ask me for it in the chat/);
    expect(apiInstruktion(HUBB, "en")).toMatch(/Change nothing until I say so/);
  });
  it("tål ett snedstreck sist i adressen", () => {
    expect(apiInstruktion(`${HUBB}/`, "sv")).toBe(apiInstruktion(HUBB, "sv"));
  });
});

describe("OpsApiInstruktion", () => {
  it("visar adressen och kopierar den", async () => {
    render(<OpsApiInstruktion adress={HUBB} />);
    expect(screen.getByText(`${HUBB}/api/v1`)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Kopiera adressen" }));
    expect(skriv).toHaveBeenCalledWith(`${HUBB}/api/v1`);
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Adressen är kopierad."));
  });
  it("Kopiera instruktionen ger hela texten, på det språk man läser", async () => {
    render(<OpsApiInstruktion adress={HUBB} />);
    fireEvent.click(screen.getByRole("button", { name: "Kopiera instruktionen" }));
    expect(skriv).toHaveBeenCalledWith(apiInstruktion(HUBB, "sv"));
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Instruktionen är kopierad."));
    cleanup();
    render(
      <OpsSprakProvider sprak="en">
        <OpsApiInstruktion adress={HUBB} />
      </OpsSprakProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Copy the instructions" }));
    expect(skriv).toHaveBeenLastCalledWith(apiInstruktion(HUBB, "en"));
    await screen.findByText("The instructions are copied.");
  });
  it("säger att nyckeln inte följer med och var den läggs", () => {
    render(<OpsApiInstruktion adress={HUBB} />);
    expect(screen.getByText(/Nyckeln står inte i den/).textContent).toContain("den säger var nyckeln ska läggas");
  });
  it("nekar urklippet: texten visas så att den går att kopiera för hand", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    skriv.mockRejectedValue(new Error("nej"));
    render(<OpsApiInstruktion adress={HUBB} />);
    fireEvent.click(screen.getByRole("button", { name: "Kopiera instruktionen" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/Det gick inte att kopiera/);
    expect(document.querySelector("[data-api-instruktion-text]")?.textContent).toBe(apiInstruktion(HUBB, "sv"));
  });
  it("flera hubbar: en rad per hubb med dess namn, och förklaringen en gång", async () => {
    render(<OpsApiInstruktion adress={[{ adress: HUBB, namn: "LifeHub" }, { adress: "https://demo.exempel.se", namn: "DemoHub" }]} />);
    expect(document.querySelectorAll("[data-api-hubb]")).toHaveLength(2);
    expect(screen.getByText("Adress för anropen: LifeHub")).toBeTruthy();
    expect(screen.getAllByText(/Nyckeln står inte i den/)).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Kopiera instruktionen: DemoHub" }));
    expect(skriv).toHaveBeenCalledWith(apiInstruktion("https://demo.exempel.se", "sv"));
    await screen.findByText("Instruktionen är kopierad.");
  });
  it("en lista med en hubb är en adress, och en tom lista är ingenting", () => {
    const { rerender, container } = render(<OpsApiInstruktion adress={[{ adress: HUBB, namn: "LifeHub" }]} />);
    expect(screen.getByRole("button", { name: "Kopiera instruktionen" })).toBeTruthy();
    expect(screen.getByText("Adress för anropen")).toBeTruthy();
    rerender(<OpsApiInstruktion adress={[]} />);
    expect(container.textContent).toBe("");
  });
});
