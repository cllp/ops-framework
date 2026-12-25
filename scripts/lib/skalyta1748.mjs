import path from "node:path";
import { TEXTSTORLEK_ATTRIBUT, TEXTSTORLEKAR } from "../../src/lib/textstorlek.js";

/**
 * Avsnitt 72 i check-skalyta: INGET VERKTYGSNAMN KAPAS (cllp/lifehub.app#1748).
 *
 * På en 390 px bred telefon stod "Meddelande" i verktygsmenyn: fyra fasta spalter gav en smalare ruta än ordet, och `line-clamp` klippte det utan
 * punkter. jsdom har inga pixlar (regel 12), så de tio namnen mäts i en riktig webbläsare, på svenska och engelska, i alla tre textstorlekarna, från
 * 320 px: i arket (`ark`), i snabbmenyn (`snabb`) och på gruppens sida (`hubb`). Varje ord ska stå helt, på en rad, inne i sin ruta, rutan minst
 * 44 × 44 px, texten i sin roll (arket `--text-liten`, kortet `--text-etikett`, snabbmenyn `--text-meta`), och sidan rullar inte i sidled.
 *
 * Huvudmenyn visar bara appikoner och inga namn, så där finns inget att kapa.
 *
 * Med `--bilder` sparas arket, snabbmenyn och gruppens sida vid 320, 390 och 1280 px, ljust och mörkt, i förvald textstorlek.
 *
 * Kör ensamt: `node scripts/check-skalyta.mjs --bara-verktygsnamn`. Hela körningen kör det också.
 */

/** @typedef {import("./skalyta0106.mjs").Verktyg} Verktyg */

const BREDDER = [320, 360, 375, 390, 430, 1280];
const ROLL = /** @type {const} */ ({ ark: "--text-liten", snabb: "--text-meta", hubb: "--text-etikett" });
const NAMNVAL = /** @type {const} */ ({
  ark: "[data-appar-ark] li > a > span.w-full",
  snabb: "[data-snabbmeny-etikett]",
  hubb: "ul[data-verktygsrutor] a span.w-full > span:first-child",
});

/** @param {import("playwright").Page} page @param {"ark" | "snabb" | "hubb"} yta */
const mat = (page, yta) =>
  page.evaluate(
    ([val, roll]) => {
      const rot = document.documentElement;
      const prov = document.createElement("span");
      prov.style.fontSize = `var(${roll})`;
      document.body.appendChild(prov);
      const rollen = parseFloat(getComputedStyle(prov).fontSize);
      prov.remove();
      const namn = [...document.querySelectorAll(val)].filter((e) => e.getBoundingClientRect().width > 0);
      return {
        rollen,
        sidled: rot.scrollWidth - rot.clientWidth,
        namn: namn.map((e) => {
          const ruta = e.getBoundingClientRect();
          const nod = e.firstChild;
          const text = nod?.textContent ?? "";
          const brutna = [];
          let ut = 0;
          for (const m of text.matchAll(/\S+/g)) {
            const r = document.createRange();
            r.setStart(/** @type {Node} */ (nod), m.index);
            r.setEnd(/** @type {Node} */ (nod), m.index + m[0].length);
            const rader = [...r.getClientRects()];
            if (rader.length > 1) brutna.push(m[0]);
            for (const q of rader) ut = Math.max(ut, q.right - ruta.right, ruta.left - q.left, (q.top + q.bottom) / 2 - ruta.bottom);
          }
          const tryck = /** @type {HTMLElement} */ (e.closest("a, button")).getBoundingClientRect();
          return { text, ut, brutna, font: parseFloat(getComputedStyle(e).fontSize), w: tryck.width, h: tryck.height, vanster: tryck.left, hoger: tryck.right };
        }),
        vw: rot.clientWidth,
      };
    },
    [NAMNVAL[yta], ROLL[yta]],
  );

/** @param {Verktyg} verktyg */
export async function verktygsnamn({ oppna, krav, matt, bildmapp }) {
  for (const yta of /** @type {const} */ (["ark", "snabb", "hubb"])) {
    for (const sprak of ["sv", "en"]) {
      const kapade = /** @type {string[]} */ ([]);
      for (const bredd of BREDDER) {
        // Snabbmenyn är fingrets långtryck och finns inte på datorn.
        if (yta === "snabb" && bredd >= 768) continue;
        const { page, context } = await oppna(`verktygsnamn-${sprak}-${yta}`, { width: bredd, height: 900 });
        try {
          if (yta !== "hubb") {
            if (bredd < 768) await page.locator("[data-ops-bottenrad]").getByRole("button", { name: sprak === "sv" ? "Verktyg" : "Tools" }).click();
            else await page.locator("header nav").getByRole("button", { name: sprak === "sv" ? "Verktyg" : "Tools" }).click();
          }
          await page.waitForSelector(NAMNVAL[yta]);
          for (const storlek of TEXTSTORLEKAR) {
            await page.evaluate(([a, v]) => document.documentElement.setAttribute(a, v), [TEXTSTORLEK_ATTRIBUT, storlek]);
            await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 300)))));
            const m = await mat(page, yta);
            const var_ = `${yta} ${sprak} ${bredd} px ${storlek}`;
            krav(m.namn.length >= 10, `${var_}: ${m.namn.length} namn hittade, väntat minst 10.`);
            for (const n of m.namn) {
              if (n.ut > 0.5 || n.brutna.length) kapade.push(`"${n.text}" ${bredd} ${storlek} (${n.brutna.length ? "bruten" : `${n.ut.toFixed(1)} px utanför`})`);
              krav(n.w >= 44 && n.h >= 44, `${var_}: "${n.text}" har en tryckyta på ${n.w.toFixed(0)}×${n.h.toFixed(0)} px.`);
              krav(Math.abs(n.font - m.rollen) < 0.1, `${var_}: "${n.text}" är ${n.font} px, rollen är ${m.rollen} px.`);
              krav(n.vanster >= -0.5 && n.hoger <= m.vw + 0.5, `${var_}: "${n.text}" står utanför fönstret.`);
            }
            krav(m.sidled <= 0, `${var_}: sidan rullar ${m.sidled} px i sidled.`);
          }
          if (bildmapp && sprak === "sv" && [320, 390, 1280].includes(bredd)) {
            await page.evaluate(([a]) => document.documentElement.removeAttribute(a), [TEXTSTORLEK_ATTRIBUT]);
            for (const tema of ["light", "dark"]) {
              await page.emulateMedia({ colorScheme: /** @type {"light" | "dark"} */ (tema), reducedMotion: "reduce" });
              await page.waitForTimeout(500);
              await page.screenshot({ path: path.join(bildmapp, `verktygsnamn-${yta}-${bredd}-${tema}.png`) });
            }
          }
        } catch (e) {
          krav(false, `${yta} ${sprak} ${bredd} px: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
        }
        await context.close();
      }
      krav(kapade.length === 0, `verktygsnamn ${yta} ${sprak}: ${kapade.length} kapade: ${kapade.join(", ")}.`);
      matt.push(`verktygsnamn ${yta} ${sprak}: ${kapade.length} kapade på ${BREDDER.join(", ")} px i ${TEXTSTORLEKAR.join(", ")}`);
    }
  }

  // Det lugna läget står kvar: med namnen ur bilden i ärendet (det längsta är Meddelanden) har arket fortfarande fyra spalter på telefonen.
  for (const bredd of [375, 390, 430]) {
    const { page, context } = await oppna("verktygsnamn-sv-ark4", { width: bredd, height: 900 });
    try {
      await page.evaluate(([a]) => document.documentElement.removeAttribute(a), [TEXTSTORLEK_ATTRIBUT]);
      await page.locator("[data-ops-bottenrad]").getByRole("button", { name: "Verktyg" }).click();
      await page.waitForSelector(NAMNVAL.ark);
      await page.waitForTimeout(300);
      const spalter = await page.evaluate(() => getComputedStyle(/** @type {Element} */ (document.querySelector("[data-appar-ark] ul"))).gridTemplateColumns.split(" ").length);
      // ⛔ MARGINAL, INTE BARA SPALTANTALET (2026-12-25): samma text ritas någon pixel bredare på en annan dator, och 375 px gav tre spalter på GitHub och fyra här.
      const luft = await page.evaluate(() => {
        const lista = /** @type {HTMLElement} */ (document.querySelector("[data-appar-ark] ul"));
        return Math.min(...[.../** @type {NodeListOf<HTMLElement>} */ (lista.querySelectorAll("[data-verktygsnamn]"))].map((n) => {
          const plats = n.offsetWidth;
          n.style.width = "min-content";
          const ord = n.offsetWidth;
          n.style.width = "";
          return plats - ord;
        }));
      });
      krav(luft >= 3, `ark ${bredd} px: det längsta ordet har ${luft} px kvar i sin ruta, väntat minst 3.`);
      krav(spalter === 4, `ark ${bredd} px, förvald textstorlek, namn upp till "Meddelanden": ${spalter} spalter, väntat 4.`);
      matt.push(`verktygsnamn ark ${bredd} px utan långa sammansättningar: ${spalter} spalter, ${luft} px luft`);
    } catch (e) {
      krav(false, `ark4 ${bredd} px: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    await context.close();
  }
}
