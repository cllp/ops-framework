import { describe, expect, it } from "vitest";
import { MAX_BIBLIOTEKFILNAMN, filInmatningsfel } from "../lib/bibliotek.js";
import { bilagaSomFil, ledigtNamn } from "../lib/bilagefil.js";
import { tolkaEml } from "../lib/mejlfil.js";

const provas = (namn, typ) => {
  const f = bilagaSomFil(namn, typ);
  return { ...f, fel: filInmatningsfel({ ...f, byte: 10 }) };
};

describe("ett opålitligt filnamn", () => {
  it("blir ett bart namn utan sökväg", () => {
    expect(bilagaSomFil("../../etc/hemligt.txt", "text/plain").namn).toBe("hemligt.txt");
    expect(bilagaSomFil("C:\\Users\\a\\..\\bild.png", "image/png").namn).toBe("bild.png");
    expect(bilagaSomFil("..", "application/pdf").namn).toBe("bilaga.pdf");
    expect(bilagaSomFil(".gitignore.txt", "text/plain").namn).toBe("gitignore.txt");
  });

  it("tappar styrtecken och vändande riktningstecken", () => {
    expect(bilagaSomFil("a\u0000b\r\n.pdf", "application/pdf").namn).toBe("ab.pdf");
    // "faktura\u202Efdp.exe" visas som faktura exe.pdf.
    const f = provas("faktura\u202Efdp.exe", "application/pdf");
    expect(f.namn).toBe("fakturafdp.exe");
    expect(f.fel).toBeTruthy();
  });

  it("dubbla ändelser: den sista gäller, och mejlets typ räddar inte en okänd ändelse", () => {
    expect(provas("faktura.pdf.exe", "application/pdf").fel).toBeTruthy();
    expect(provas("installera.exe", "application/pdf").fel).toBeTruthy();
    expect(provas("bild.exe.pdf", "application/octet-stream")).toMatchObject({ mime: "application/pdf", fel: null });
  });

  it("utan ändelse gäller mejlets typ, och utan namn får den ett", () => {
    expect(provas("kallelse", "application/pdf").fel).toBeNull();
    expect(bilagaSomFil("application/pdf", "application/pdf").namn).toBe("bilaga.pdf");
    expect(provas("kör", "application/x-msdownload").fel).toBeTruthy();
  });

  it("ett för långt namn kapas med ändelsen kvar", () => {
    const n = bilagaSomFil(`${"å".repeat(400)}.pdf`, "application/pdf").namn;
    expect(n.length).toBeLessThanOrEqual(MAX_BIBLIOTEKFILNAMN);
    expect(n.endsWith(".pdf")).toBe(true);
  });
});

describe("samma namn i mappen", () => {
  const mapp = [{ namn: "a.pdf", byte: 10 }, { namn: "a (2).pdf", byte: 11 }];
  it("samma innehållsstorlek finns redan, annars en siffra", () => {
    expect(ledigtNamn("a.pdf", 10, mapp)).toBeNull();
    expect(ledigtNamn("a.pdf", 11, mapp)).toBeNull();
    expect(ledigtNamn("a.pdf", 12, mapp)).toBe("a (3).pdf");
    expect(ledigtNamn("b.pdf", 10, mapp)).toBe("b.pdf");
  });
});

it("tolken behåller byten utan att räkna upp dem, och avkodar ett RFC 2231-namn", () => {
  const eml = ["Subject: x", "Content-Type: multipart/mixed; boundary=g", "", "--g", "Content-Type: application/pdf", "Content-Disposition: attachment; filename*=utf-8''m%C3%B6te.pdf", "Content-Transfer-Encoding: base64", "", "aGVq", "--g--"].join("\r\n");
  const t = tolkaEml(new TextEncoder().encode(eml));
  const b = t.ok ? t.mejl.bilagor[0] : null;
  expect(b?.namn).toBe("möte.pdf");
  expect(Array.from(b?.data ?? [])).toEqual([104, 101, 106]);
  expect(Object.keys(b ?? {})).not.toContain("data");
});
