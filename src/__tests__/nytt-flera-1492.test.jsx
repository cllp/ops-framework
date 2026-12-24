import { useState } from "react";
import { describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { OpsMeddelanden } from "../components/OpsMeddelanden.jsx";
import { createMemorySource } from "../data/adapters.js";
import { createSamtalskalla } from "../data/samtalskalla.js";

const MEDLEMMAR = [
  { userId: "anna", namn: "Anna Ek", typ: "person", status: "aktiv" },
  { userId: "bo", namn: "Bo Lind", typ: "person", status: "aktiv" },
  { userId: "cecilia", namn: "Cecilia Berg", typ: "person", status: "aktiv" },
  { userId: "ny", namn: "", epost: "ny@exempel.se", typ: "person", status: "aktiv" },
  { userId: "agent_1", namn: "Claude", typ: "agent", status: "aktiv", agentAv: "anna" },
];

function Vy({ kalla }) {
  const [valt, setValt] = useState(/** @type {string | null} */ (null));
  const [nytt, setNytt] = useState(true);
  return (
    <OpsMeddelanden
      kalla={kalla}
      uid="anna"
      groupId="g"
      gruppNamn="Alfa"
      medlemmar={MEDLEMMAR}
      valt={valt}
      nytt={nytt}
      onValj={(id, val) => {
        setNytt(Boolean(val?.nytt));
        setValt(id);
      }}
    />
  );
}

describe("Nytt meddelande med flera (#1492)", () => {
  it("inget skrivfält före valet, två valda ger ett samtal med tre, och namnet syns", async () => {
    const samtal = createSamtalskalla({ kalla: createMemorySource({}), flera: true });
    render(<Vy kalla={samtal} />);
    expect(screen.queryByRole("textbox", { name: "Skriv ett meddelande" })).toBeNull();
    expect(screen.getByText("Välj en eller flera. Skrivfältet kommer när du valt.")).toBeInTheDocument();
    expect(screen.getByText("ny@exempel.se")).toBeInTheDocument();
    expect(screen.getByText("AI")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Claude" })).toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByRole("checkbox", { name: "Bo Lind" }));
    await user.click(screen.getByRole("checkbox", { name: "Cecilia Berg" }));
    expect(screen.getByText("Bara ni 3 ser samtalet.")).toBeInTheDocument();
    // Namnet frågas aldrig vid start, bara under Döp om.
    expect(screen.queryByLabelText("Namn (valfritt)")).toBeNull();
    await user.type(screen.getByRole("textbox", { name: "Skriv ett meddelande" }), "Hej");
    await user.click(screen.getByRole("button", { name: "Skicka" }));
    await waitFor(() => expect(document.querySelector('[data-ops-samtal="flera"]')).not.toBeNull());
    const rader = await samtal.lista({ groupId: "g", uid: "anna" });
    expect(rader.some((s) => s.slag === "flera" && s.rubrik === undefined)).toBe(true);
    expect(screen.getByRole("heading", { name: "Bo Lind, Cecilia Berg" })).toBeInTheDocument();
  });
});
