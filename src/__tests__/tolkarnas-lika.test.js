import { describe, expect, it } from "vitest";
import { githubMarkdown } from "../lib/githubdokument.js";
import { htmlSomText } from "../lib/mejlfil.js";
import { splitInline, splitMarkdown, utanLankar } from "../lib/markdown.js";
import { arDatumformat } from "../lib/officefil.js";
import { lasXml, xmlAttr, xmlForsta, xmlText } from "../lib/xmlnod.js";

/*
 * Knepiga men giltiga fall för de tolkar som fick linjära läsare (cllp/lifehub.app#884). Värdena är de som uttrycken före ändringen gav:
 * en snabbare läsare får inte läsa något annorlunda.
 */

const rot = (s) => {
  const r = lasXml(s);
  if (!r.ok) throw new Error(r.orsak);
  return r.rot;
};

describe("lasXml: attribut", () => {
  it("blanksteg och radbrytningar runt =, båda sorternas citat och > i värdet", () => {
    const r = rot(`<a  x = "1"\n\ty\n=\n'två &amp; tre' z="a>b" w='säger "hej"' v="it's" tom=""/>`);
    expect(r.attr.map((a) => [a.q, a.varde])).toEqual([["x", "1"], ["y", "två & tre"], ["z", "a>b"], ["w", 'säger "hej"'], ["v", "it's"], ["tom", ""]]);
  });

  it("attribut utan blanksteg emellan, ett utan värde och ett utan citat", () => {
    expect(rot('<a x="1"y="2" bara z=3 q="4"/>').attr.map((a) => [a.q, a.varde])).toEqual([["x", "1"], ["y", "2"], ["q", "4"]]);
  });

  it("namnrymder ärvs, skrivs över i ett delträd och gäller inte utanför det", () => {
    const r = rot('<p:a xmlns:p="ett" xmlns="noll"><b xmlns:p="tva"><p:c p:x="1"/></b><p:d/><e/></p:a>');
    expect(r.ns).toBe("ett");
    expect(xmlForsta(r, "b", "c")?.ns).toBe("tva");
    expect(xmlAttr(xmlForsta(r, "b", "c"), "x", "tva")).toBe("1");
    expect(xmlForsta(r, "d")?.ns).toBe("ett");
    expect(xmlForsta(r, "e")?.ns).toBe("noll");
  });

  it("ett prefix som heter som en egenskap hos ett objekt har ingen namnrymd utan deklaration", () => {
    expect(rot("<constructor:a/>").ns).toBe("");
    expect(rot('<__proto__:a xmlns:__proto__="u"/>').ns).toBe("u");
  });

  it("kommentarer, CDATA och tomma taggar", () => {
    const r = rot('<a><!-- <b x="1"> --><![CDATA[<c> & "d"]]><e/><f ></f><g\n/></a>');
    expect(r.barn.map((b) => (typeof b === "string" ? b : b.namn))).toEqual(['<c> & "d"', "e", "f", "g"]);
    expect(xmlText(r)).toBe('<c> & "d"');
  });
});

describe("htmlSomText", () => {
  it("tar bort block, taggar och blanksteg före radbrytning som förut", () => {
    const html = '<HEAD><title>x</title></head><Script>if (a<b) {}</SCRIPT><p a="1">Hej   \t\n<br/>då <> &amp;lt; < 3</p><style>p{}';
    expect(htmlSomText(html)).toBe("Hej\n\ndå <> &lt; p{}");
  });
});

describe("markdown", () => {
  it("två bilder i samma rad utan bilder på blir ! och länk, var och en", () => {
    expect(splitInline("![a](http://x.se/1) ![b](http://x.se/2)").map((b) => [b.kind, b.value])).toEqual([["text", "!"], ["link", "a"], ["text", " !"], ["link", "b"]]);
  });

  it("länk med [ i etiketten, bild med tom alt-text och adress med skiljetecken sist", () => {
    expect(splitInline("[[a](/x) ![](f.png) http://a.se/b).,", { bilder: true })).toEqual([
      { kind: "link", value: "[a", url: "/x" },
      { kind: "text", value: " " },
      { kind: "image", value: "", namn: "f.png" },
      { kind: "text", value: " " },
      { kind: "link", value: "http://a.se/b", url: "http://a.se/b" },
      { kind: "text", value: ").," },
    ]);
  });

  it("en punkt som radbryts över flera rader delas som en text", () => {
    const [lista] = splitMarkdown("- ett **två\n  tre** fyra\n  fem\n- sex");
    expect(lista.kind === "list" && lista.entries.map((e) => e.inline.map((b) => b.value).join("|"))).toEqual(["ett |två tre| fyra fem", "sex"]);
  });

  it("tomma rader efter en borttagen länk försvinner i början och slutet", () => {
    expect(utanLankar("http://a.se\n\n  hej\n \n \nhttp://a.se", ["http://a.se"])).toBe("  hej");
  });
});

describe("githubMarkdown och arDatumformat", () => {
  it("bilder och relativa länkar, med titel och blanksteg i adressen", () => {
    expect(githubMarkdown('![](a.png) ![alt](b "t") [rel](docs/a.md "t") [abs](https://a.se) [x](\ny)')).toBe("bild alt rel [abs](https://a.se) [x](\ny)");
  });

  it("färger och citat i ett talformat räknas inte, ett oavslutat [ gör det", () => {
    expect(arDatumformat('[Red]0.00" dagar"')).toBe(false);
    expect(arDatumformat("[h]:mm")).toBe(true);
    expect(arDatumformat("0[d")).toBe(true);
  });
});
