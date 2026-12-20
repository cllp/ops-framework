/**
 * Regelprov för samtal med tre eller fler (#1492). Bara deltagarna läser. Namnet får bytas av en deltagare,
 * trimmat och inom taket. Gruppchatt, projektchatt och tvåmannasamtal byter inte namn via den vägen.
 *
 * Kör: npm run test:rules
 */

import { medlemskapsId } from "../../src/lib/grupp.js";
import { samtalsnyckel } from "../../src/lib/samtal.js";
import { after, before, describe, it } from "node:test";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const G = "cps-ab";
const ANNA = "uid-anna";
const BO = "uid-bo";
const CECILIA = "uid-cecilia";
const ERIK = "uid-erik";
const DAVID = "uid-david";
const FRAMLING = "uid-framling";
const nu = () => Date.now();
const sorterat = (/** @type {string[]} */ d) => [...d].sort();
const flera = samtalsnyckel({ groupId: G, slag: "flera", deltagare: [ANNA, BO, CECILIA] });
const par = samtalsnyckel({ groupId: G, slag: "personer", deltagare: [ANNA, BO] });

/** @type {import("@firebase/rules-unit-testing").RulesTestEnvironment} */
let miljo;

before(async () => {
  const regler = path.join(rot, "rules", "provregler.rules");
  if (!fs.existsSync(regler)) throw new Error("rules/provregler.rules saknas. Kör npm run test:rules.");
  miljo = await initializeTestEnvironment({
    projectId: "regelprov-samtal-flera",
    firestore: { rules: fs.readFileSync(regler, "utf8"), host: "127.0.0.1", port: 8080 },
  });
  await miljo.clearFirestore();
  await miljo.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const medlem = (/** @type {string} */ uid, typ = "person", status = "aktiv") =>
      setDoc(doc(db, `memberships/${medlemskapsId(uid, G)}`), { userId: uid, groupId: G, roll: "medlem", typ, status });
    await medlem(ANNA);
    await medlem(BO);
    await medlem(CECILIA);
    await medlem(ERIK);
    await medlem(DAVID, "person", "avslutad");
    await setDoc(doc(db, `memberships/${medlemskapsId(FRAMLING, "annan")}`), { userId: FRAMLING, groupId: "annan", roll: "medlem", typ: "person", status: "aktiv" });
    await setDoc(doc(db, `samtal/${par}`), { groupId: G, slag: "personer", deltagare: sorterat([ANNA, BO]), skapad: nu(), skapadAv: ANNA });
  });
});

after(async () => {
  if (miljo) await miljo.cleanup();
});

const som = (/** @type {string} */ uid) => miljo.authenticatedContext(uid).firestore();
const nytt = (/** @type {string[]} */ deltagare, extra = {}) => ({
  groupId: G,
  slag: "flera",
  deltagare: sorterat(deltagare),
  skapad: nu(),
  skapadAv: ANNA,
  ...extra,
});

describe("samtal med flera (#1492)", () => {
  it("en deltagare skapar samtalet med den härledda nyckeln, och bara deltagarna läser", async () => {
    await assertSucceeds(setDoc(doc(som(ANNA), `samtal/${flera}`), nytt([ANNA, BO, CECILIA], { rubrik: "Kök" })));
    await assertSucceeds(getDoc(doc(som(BO), `samtal/${flera}`)));
    await assertFails(getDoc(doc(som(ERIK), `samtal/${flera}`)));
    await assertFails(getDoc(doc(som(FRAMLING), `samtal/${flera}`)));
  });

  it("⛔ en främling, en borttagen medlem och en osorterad nyckel nekas", async () => {
    await assertFails(setDoc(doc(som(ANNA), `samtal/${samtalsnyckel({ groupId: G, slag: "flera", deltagare: [ANNA, BO, DAVID] })}`), nytt([ANNA, BO, DAVID])));
    await assertFails(setDoc(doc(som(ANNA), `samtal/${G}|flera|${CECILIA}|${BO}|${ANNA}`), nytt([ANNA, BO, CECILIA])));
    await assertFails(setDoc(doc(som(ERIK), `samtal/${flera}`), nytt([ANNA, BO, CECILIA], { skapadAv: ERIK })));
  });

  it("en deltagare byter namn, ett namn med blanksteg i kanten eller över taket nekas", async () => {
    await assertSucceeds(updateDoc(doc(som(BO), `samtal/${flera}`), { rubrik: "Matsalen" }));
    await assertFails(updateDoc(doc(som(BO), `samtal/${flera}`), { rubrik: " Matsalen" }));
    await assertFails(updateDoc(doc(som(BO), `samtal/${flera}`), { rubrik: "x".repeat(81) }));
    await assertFails(updateDoc(doc(som(ERIK), `samtal/${flera}`), { rubrik: "Nej" }));
  });

  it("⛔ ett tvåmannasamtal byter inte namn via samma väg", async () => {
    await assertFails(updateDoc(doc(som(ANNA), `samtal/${par}`), { rubrik: "Nej" }));
  });
});
