import path from "node:path";
import { FORVALD_TEXTSTORLEK, TEXTSTORLEK_ATTRIBUT, TEXTSTORLEKAR } from "../../src/lib/textstorlek.js";

/**
 * Avsnitt 71 i check-skalyta: HEM SOM FÖRSTA FLIKEN (cllp/lifehub.app#1743).
 *
 * CP godkände skissen: Hem, Idag, Kalender, Verktyg, i bottenraden på telefon och i toppraden på dator, och inget hus i huvudet. En flik till i en rad
 * som är 320 px bred är en fråga om pixlar, och jsdom har inga (regel 12). Därför mäts, i den flytande raden (LifeHub) och i den klassiska (med Meny),
 * på svenska och engelska och i alla tre textstorlekarna:
 *
 *   (1) TELEFON, 320, 360, 375, 390 och 430 px: de fyra flikarna i ordning, mikrofonen, och Meny i den klassiska. Varje plats är minst 44 × 44 px,
 *       hel inom fönstret och tryckbar i sin mitt, inget ligger på något annat, och inget ord är klippt. Sidan rullar inte i sidled.
 *   (2) TOPPRADEN, 768, 820, 1024 och 1280 px: samma fyra i samma ordning, hela, utan att röra gruppnamnet, märket eller ikonerna, och raden rullar inte.
 *   (3) INGET HUS i huvudet, på någon bredd, och ingen smal rad med pil på startsidan (`data-ops-detaljrad`): huvudmenyn ligger kvar.
 *   (4) VALD: Hem, och bara Hem, är `aria-current` på gruppens start, i den egna gruppen ("/") och i en annan. I den flytande raden ligger ytan
 *       bakom fliken (`data-flik-markering`) på Hem, och följer med till Kalender.
 *   (5) TRYCKEN, 390 px: från Kalender leder Hem till gruppens start. Har sidan rullats rullar ett tryck på Hem den till toppen. Efter ett byte av
 *       grupp i växlaren leder Hem till den nya gruppen, och raden Översikt finns inte där.
 *
 * (1) till (4) mäts också med fyra fästa verktyg i toppraden: det som inte ryms står bakom «, och flikarna får sin plats.
 *
 * Med `--bilder` sparas startsidan vid 320, 390, 768 och 1280 px i båda temana, med den flytande raden i förvald textstorlek, och 320 px i Stor.
 *
 * Kör ensamt: `node scripts/check-skalyta.mjs --bara-hem`. Hela körningen kör det också.
 */

/** @typedef {import("./skalyta0106.mjs").Verktyg} Verktyg */

const TELEFONER = [320, 360, 375, 390, 430];
const BREDA = [768, 820, 1024, 1280];
const ORD = /** @type {const} */ ({ sv: ["Hem", "Idag", "Kalender", "Verktyg"], en: ["Home", "Today", "Calendar", "Tools"] });
/**
 * ⛔ KÄND SKULD, FÅR BARA SJUNKA (samma skuld som `SKULD_TAK` i `huvudmeny-matt.mjs`). Den klassiska raden vid 768 px med ett långt gruppnamn, TALK, tema,
 * profil och fästa verktyg: flikarna låg över gruppnamnet redan med tre flikar och huset, 12,1 px i Mellan och 22,7 i Stor, mätt mot bygget före #1743. Med Hem är
 * det 5,3 och 18,3. Den flytande raden (LifeHub) har ingen skuld.
 */
const SKULD_TAK = /** @type {Record<string, number>} */ ({ mellan: 5.5, stor: 18.5 });
const r1 = (/** @type {number} */ n) => Math.round(n * 10) / 10;

/** @param {import("playwright").Page} page @param {string} storlek */
async function textstorlek(page, storlek) {
  await page.evaluate(([attr, v]) => (v ? document.documentElement.setAttribute(attr, v) : document.documentElement.removeAttribute(attr)), [TEXTSTORLEK_ATTRIBUT, storlek === FORVALD_TEXTSTORLEK ? "" : storlek]);
}

/** Platserna i raden: mått, om mitten går att trycka på, och om ordet är klippt. @param {import("playwright").Page} page @param {"botten" | "topp"} vilken */
const mat = (page, vilken) =>
  page.evaluate((v) => {
    const syns = (/** @type {Element} */ e) => {
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden";
    };
    /** @param {Element} e */
    const m = (e) => {
      const r = e.getBoundingClientRect();
      const topp = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      // Ordet i sin egen ruta: texten mäts med en Range, som ger bråkdelar, och jämförs med rutan den ska rymmas i.
      const ord = [...e.querySelectorAll("span")].findLast((s) => s.childElementCount === 0 && (s.textContent || "").trim() && !s.closest("[data-bottenplatta]"));
      let klippt = 0;
      if (ord) {
        const omfang = document.createRange();
        omfang.selectNodeContents(ord);
        klippt = Math.max(omfang.getBoundingClientRect().width - ord.getBoundingClientRect().width, ord.scrollWidth - ord.clientWidth);
      }
      return { namn: (e.getAttribute("aria-label") ?? e.textContent ?? "").trim(), x: r.left, y: r.top, w: r.width, h: r.height, hoger: r.right, botten: r.bottom, tryckbar: topp !== null && (e === topp || e.contains(topp)), klippt };
    };
    const rad = document.querySelector(v === "botten" ? "nav[data-ops-bottenrad]" : "header > div:not([aria-hidden])");
    const nav = v === "botten" ? rad : rad?.querySelector("nav");
    const flikar = nav && syns(v === "botten" ? nav.firstElementChild?.nextElementSibling ?? nav : nav) ? [...nav.querySelectorAll("a, button")].filter(syns) : [];
    const grannar = v === "topp" && rad ? [...rad.querySelectorAll("a, button")].filter((e) => syns(e) && !nav?.contains(e)) : [];
    const markering = document.querySelector("[data-flik-markering]");
    return {
      flikar: flikar.map(m),
      valda: flikar.filter((e) => e.getAttribute("aria-current") === "page").map((e) => (e.textContent || "").trim()),
      grannar: grannar.map(m),
      markering: markering ? m(markering) : null,
      hus: document.querySelectorAll("[data-hemikon]").length,
      detaljrad: document.querySelector("[data-ops-detaljrad]") !== null,
      radRullar: rad ? rad.scrollWidth - rad.clientWidth : null,
      sidled: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      vw: document.documentElement.clientWidth,
      vh: window.innerHeight,
    };
  }, vilken);

/** @param {{ x: number, hoger: number, y: number, botten: number }} a @param {{ x: number, hoger: number, y: number, botten: number }} b */
const pa = (a, b) => Math.min(a.hoger, b.hoger) - Math.max(a.x, b.x) > 0.5 && Math.min(a.botten, b.botten) - Math.max(a.y, b.y) > 0.5;

/** @param {Verktyg} v @param {boolean} flytande @param {"sv" | "en"} sprak @param {number} [appar] Fästa verktyg i toppraden: ryms de inte ska de stå bakom «. */
async function matBredder(v, flytande, sprak, appar = 0) {
  const form = `${flytande ? "flytande" : "med Meny"}${appar ? ` och ${appar} fästa verktyg` : ""}`;
  const { page, context } = await v.oppna("hem", { width: 390, height: 844 }, "light", 1, JSON.stringify({ flytande, sprak, appar }));
  try {
    // Ytan bakom fliken glider i 250 ms efter varje bredd. Med mindre rörelse ritas den direkt på sin plats, så att platsen mäts och inte glidningen.
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const storlek of TEXTSTORLEKAR) {
      await textstorlek(page, storlek);
      for (const bredd of [...TELEFONER, ...BREDA]) {
        await page.setViewportSize({ width: bredd, height: 844 });
        await page.waitForTimeout(120);
        const telefon = bredd < 768;
        const namn = `Hem ${form} ${sprak} ${storlek} ${bredd} px`;
        const m = await mat(page, telefon ? "botten" : "topp");
        const ord = ORD[sprak];
        const flikar = m.flikar.filter((f) => ord.some((o) => f.namn === o));
        v.matt.push(`${namn}: ${m.flikar.map((f) => `${f.namn.split(/[.,]/)[0] || "pil"} ${r1(f.w)}×${r1(f.h)}`).join(", ")}`);
        v.krav(flikar.map((f) => f.namn).join("|") === ord.join("|"), `${namn}: flikarna är ${m.flikar.map((f) => f.namn).join(", ") || "inga"}, väntat ${ord.join(", ")}.`);
        v.krav(m.flikar.every((f) => f.klippt <= 0.5), `${namn}: ett ord är klippt (${m.flikar.filter((f) => f.klippt > 0.5).map((f) => `${f.namn} ${r1(f.klippt)} px`).join(", ")}).`);
        v.krav(m.hus === 0, `${namn}: ${m.hus} hus i huvudet, och Hem är en flik.`);
        v.krav(m.valda.join("|") === ord[0], `${namn}: vald är ${m.valda.join(", ") || "ingen"}, väntat bara ${ord[0]}.`);
        v.krav(!m.detaljrad, `${namn}: startsidan ritas som en undersida, med smal rad och pil.`);
        v.krav(m.sidled <= 0, `${namn}: sidan rullar ${m.sidled} px i sidled.`);
        if (telefon) {
          v.krav(m.flikar.length === (flytande ? 5 : 6), `${namn}: ${m.flikar.length} platser i raden, väntat ${flytande ? "fyra flikar och mikrofonen" : "fyra flikar, mikrofonen och Meny"}.`);
          v.krav(m.flikar.every((f) => f.w >= 43.9 && f.h >= 43.9 && f.x >= 0 && f.hoger <= m.vw + 0.5 && f.tryckbar), `${namn}: varje plats ska vara minst 44 px, hel inom fönstret och tryckbar (${JSON.stringify(m.flikar.filter((f) => f.w < 43.9 || f.h < 43.9 || f.x < 0 || f.hoger > m.vw + 0.5 || !f.tryckbar))}).`);
          v.krav(!m.flikar.some((a, i) => m.flikar.slice(i + 1).some((b) => pa(a, b))), `${namn}: två platser ligger på varandra.`);
          if (flytande) {
            const h = flikar[0];
            v.krav(!!m.markering && !!h && m.markering.x >= h.x - 0.5 && m.markering.hoger <= h.hoger + 0.5, `${namn}: ytan bakom den valda fliken ligger inte på Hem (${JSON.stringify(m.markering && { x: r1(m.markering.x), hoger: r1(m.markering.hoger) })} mot ${JSON.stringify(h && { x: r1(h.x), hoger: r1(h.hoger) })}).`);
          }
        } else {
          const krock = m.flikar.flatMap((f) => m.grannar.filter((g) => pa(f, g)).map((g) => `${f.namn} på ${g.namn}`));
          const overlapp = Math.max(0, ...m.flikar.flatMap((f) => m.grannar.filter((g) => pa(f, g)).map((g) => Math.min(f.hoger, g.hoger) - Math.max(f.x, g.x))));
          const skuld = !flytande && appar && bredd === 768 ? SKULD_TAK[storlek] ?? 0 : 0;
          v.krav(overlapp <= skuld, `${namn}: ${krock.join(", ")} (${r1(overlapp)} px${skuld ? `, känd skuld högst ${skuld}` : ""}).`);
          v.krav(m.radRullar !== null && m.radRullar <= 0, `${namn}: toppraden rullar ${m.radRullar} px i sidled.`);
          v.krav(m.flikar.every((f) => f.x >= 0 && f.hoger <= m.vw), `${namn}: en flik är utanför fönstret.`);
          v.krav(m.grannar.length >= 3, `${namn}: bara ${m.grannar.length} andra kontroller i huvudet. Golv: annars mäts ingen trängsel.`);
          const mitt = m.vw / 2;
          const fore = m.grannar.filter((g) => g.x < mitt && g.x < flikar[0]?.x);
          const efter = m.grannar.filter((g) => !fore.includes(g));
          v.matt.push(`${namn}: luft före Hem ${r1(flikar[0]?.x - Math.max(0, ...fore.map((g) => g.hoger)))} px, efter Verktyg ${r1(Math.min(m.vw, ...efter.map((g) => g.x)) - m.flikar[m.flikar.length - 1]?.hoger)} px, i huvudet: ${m.grannar.map((g) => `${g.namn.slice(0, 24)} ${r1(g.w)}`).join(", ")}`);
        }
      }
    }
  } catch (e) {
    v.krav(false, `Hem ${form} ${sprak}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
}

/** @param {Verktyg} v @param {boolean} flytande */
async function trycken(v, flytande) {
  const namn = `Hem trycken ${flytande ? "flytande" : "med Meny"} 390 px`;
  const { page, context } = await v.oppna("hem", { width: 390, height: 844 }, "light", 1, JSON.stringify({ flytande }));
  try {
    const rad = page.locator("nav[data-ops-bottenrad]");
    const flik = (/** @type {string} */ n) => rad.getByRole("link", { name: n, exact: true });
    v.krav((await flik("Hem").getAttribute("href")) === "/grupp/g2", `${namn}: Hem ska leda till gruppens start /grupp/g2.`);
    await page.evaluate(() => window.scrollTo(0, 300));
    const fore = await page.evaluate(() => window.scrollY);
    await flik("Hem").click();
    await page.waitForFunction(() => window.scrollY === 0, null, { timeout: 3000 }).catch(() => {});
    const efter = await page.evaluate(() => window.scrollY);
    v.krav(fore > 100 && efter === 0, `${namn}: ett tryck på Hem på en rullad startsida ska rulla den till toppen (från ${fore} till ${efter}).`);
    await flik("Kalender").click();
    await page.locator("[data-annan-sida]").waitFor();
    await page.waitForTimeout(400);
    const k = await mat(page, "botten");
    v.krav(k.valda.join("|") === "Kalender", `${namn}: efter Kalender är ${k.valda.join(", ") || "ingen"} vald.`);
    if (flytande) {
      const f = k.flikar.find((x) => x.namn === "Kalender");
      v.krav(!!k.markering && !!f && k.markering.x >= f.x - 0.5 && k.markering.hoger <= f.hoger + 0.5, `${namn}: ytan bakom den valda fliken följde inte med till Kalender.`);
    }
    await flik("Hem").click();
    await page.locator("[data-gruppsida-rubrik]").waitFor();
    // Bytet av grupp: gruppikonen öppnar listan, och Hem leder till den nya gruppens start.
    await page.locator("header [data-gruppvaxlare]").first().click();
    await page.getByRole("dialog").waitFor();
    v.krav((await page.getByRole("dialog").getByText("Översikt", { exact: true }).count()) === 0, `${namn}: raden Översikt står i listan över grupper.`);
    await page.getByRole("dialog").getByText("Claes Philip", { exact: true }).first().click();
    await page.getByRole("dialog").waitFor({ state: "detached" });
    v.krav((await flik("Hem").getAttribute("href")) === "/", `${namn}: efter bytet till den egna gruppen ska Hem leda till "/".`);
    const e = await mat(page, "botten");
    v.krav(e.valda.join("|") === "Hem", `${namn}: på den egna gruppens start är ${e.valda.join(", ") || "ingen"} vald, väntat Hem.`);
  } catch (e) {
    v.krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
  }
  await context.close();
}

/** @param {Verktyg} v */
async function bilder(v) {
  if (!v.bildmapp) return;
  for (const tema of /** @type {const} */ (["light", "dark"]))
    for (const flytande of [true, false]) {
      const { page, context } = await v.oppna("hem", { width: 390, height: 844 }, tema, 2, JSON.stringify({ flytande }));
      for (const [bredd, storlek] of /** @type {const} */ ([[320, FORVALD_TEXTSTORLEK], [320, "stor"], [390, FORVALD_TEXTSTORLEK], [768, FORVALD_TEXTSTORLEK], [1280, FORVALD_TEXTSTORLEK]])) {
        // Den klassiska raden bara där den är trängst.
        if (!flytande && bredd !== 320 && bredd !== 768) continue;
        await textstorlek(page, storlek);
        await page.setViewportSize({ width: bredd, height: bredd < 768 ? 844 : 800 });
        await page.waitForTimeout(350);
        await page.screenshot({ path: path.join(v.bildmapp, `hem-${bredd}-${tema === "dark" ? "morkt" : "ljust"}${storlek === "stor" ? "-stor-text" : ""}${flytande ? "" : "-med-meny"}.png`) });
      }
      await context.close();
    }
}

/** @param {Verktyg} v */
export async function hemSomFlik(v) {
  for (const flytande of [true, false]) {
    for (const sprak of /** @type {const} */ (["sv", "en"])) await matBredder(v, flytande, sprak);
    await matBredder(v, flytande, "sv", 4);
    await trycken(v, flytande);
  }
  await bilder(v);
}
