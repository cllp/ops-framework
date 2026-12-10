import path from "node:path";
import fs from "node:fs";

/**
 * Avsnitt 68 i check-skalyta: GRUPPKOLUMNEN VID 390 PX (cllp/ops-framework#685).
 *
 * CP 2026-12-04 00.10: "fälla ut grupplista från väster som en snabbmeny på väster sida som liksom sticker ut lika bred som bredden på
 * gruppikoner. Och om man trycker någon annan stans på skärmen så fälls den tillbaka." Och: "Den skall i så fall gå hela vägen från top till
 * botten." Beslutet 00.30: långtryck på Meny och "svep till höger nånstans, men inte kanten". jsdom kör ingen CSS och inga riktiga fingrar
 * (regel 12), så formen och gesterna mäts här, med pekskärm och Chromes egna touch-händelser (`Input.dispatchTouchEvent`):
 *
 *   (1) STÄNGD: ingen kolumn i sidan, och Meny bär ett långtryck (`data-langtryck`).
 *   (2) LÅNGTRYCK PÅ MENY (650 ms): kolumnen är öppen, arket Meny är det inte.
 *   (3) FORMEN: kolumnen börjar vid y = 0 och slutar vid fönstrets underkant (högst 1 px ifrån), står vid x = 0, och är lika bred som en
 *       ikon plus 8 px på var sida (ikonens bredd + 16, högst 1 px ifrån). Golv: fem ikoner, alla 40 px.
 *   (4) ORDNINGEN NERIFRÅN OCH UPP: första gruppen i listan står längst ner, och varje följande högre upp. Den nedersta ikonen står i nedre
 *       tredjedelen, inom tummens räckvidd. Den aktiva gruppen bär `aria-current`.
 *   (5) ETT TRYCK PÅ EN GRUPP: kolumnen stängs och gruppknappen i huvudet säger den nya gruppen.
 *   (6) SVEPET: från x = 8 öppnar det inte (kanten), från x = 60 öppnar det högt upp, mitt på och i nedre tredjedelen (0.311.0).
 *   (6b) SIDAN RULLAR UNDER SVEPET, som i Safari på iPhone: 16 px öppnar, 48 px gör det inte. Chromes egen rullning under ett snett svep
 *       står som mått.
 *   (7) ETT TRYCK UTANFÖR stänger kolumnen, och trycket når inte sidan under.
 *   (8) DRAGET på gruppikonen uppe till vänster öppnar kolumnen, och ett vanligt tryck på den öppnar arket Byt grupp och inte kolumnen.
 *
 * Med `--bilder` sparas kolumnen stängd och öppen. Med `--film <mapp>` spelas (2) till (6) in som video (Playwright `recordVideo`).
 *
 * Kör ensamt: `node scripts/check-skalyta.mjs --bara-gruppkolumn`. Hela körningen kör det också.
 */

/** @typedef {import("./skalyta0106.mjs").Verktyg & { film?: string | null }} Verktyg */

const VY = { width: 390, height: 844 };

/** @param {import("playwright").Page} page */
async function kolumnen(page) {
  return page.evaluate(() => {
    const k = /** @type {HTMLElement | null} */ (document.querySelector("[data-gruppkolumn]"));
    if (!k) return null;
    const r = k.getBoundingClientRect();
    const ikoner = [...k.querySelectorAll("[data-gruppkolumn-ikon]")].map((b) => {
      const ir = b.getBoundingClientRect();
      return { namn: b.getAttribute("aria-label"), top: ir.top, bottom: ir.bottom, bredd: ir.width, hojd: ir.height, aktiv: b.getAttribute("aria-current") === "true" };
    });
    return { top: r.top, bottom: r.bottom, left: r.left, bredd: r.width, ikoner, hojd: window.innerHeight };
  });
}

/** @param {import("playwright").Page} page */
const oppenNu = (page) => page.evaluate(() => document.querySelector("[data-gruppkolumn]") !== null);

/** @param {import("playwright").Page} page @param {string} valjare */
async function mitten(page, valjare) {
  const r = await page.locator(valjare).first().boundingBox();
  if (!r) throw new Error(`${valjare} saknas`);
  return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
}

/**
 * Ett finger genom Chromes egen pekskärm: samma händelser (`touch*` och `pointer*` med typen touch) som en telefon skickar.
 * @param {import("playwright").CDPSession} cdp
 */
function finger(cdp) {
  const skicka = (/** @type {string} */ type, /** @type {{ x: number, y: number }[]} */ punkter) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: punkter });
  return {
    /** @param {{ x: number, y: number }} p @param {number} ms */
    async hall(p, ms) {
      await skicka("touchStart", [p]);
      await new Promise((r) => setTimeout(r, ms));
      await skicka("touchEnd", []);
    },
    /** @param {{ x: number, y: number }} p */
    async tryck(p) {
      await skicka("touchStart", [p]);
      await new Promise((r) => setTimeout(r, 60));
      await skicka("touchEnd", []);
    },
    /**
     * `underTiden` körs före varje rörelse: (6b) rullar sidan där, som Safari på iPhone gör när fingret går lite lodrätt.
     * @param {{ x: number, y: number }} fran @param {number} dx @param {number} [dy] @param {() => Promise<unknown>} [underTiden]
     */
    async svep(fran, dx, dy = 0, underTiden) {
      await skicka("touchStart", [fran]);
      for (let i = 1; i <= 8; i += 1) {
        await new Promise((r) => setTimeout(r, 16));
        if (underTiden) await underTiden();
        await skicka("touchMove", [{ x: fran.x + Math.round((dx * i) / 8), y: fran.y + Math.round((dy * i) / 8) }]);
      }
      await skicka("touchEnd", []);
    },
  };
}

/** @param {Verktyg} verktyg */
export async function gruppkolumnen({ oppna, krav, matt, bildmapp, film }) {
  const namn = "68 gruppkolumnen 390";
  const kontext = { isMobile: true, hasTouch: true, ...(film ? { recordVideo: { dir: film, size: VY } } : {}) };
  const { page, context } = await oppna("gruppkolumn", VY, undefined, 1, "g2", 0, { kontext });
  let steg = "start";
  try {
    const cdp = await context.newCDPSession(page);
    const f = finger(cdp);
    const vanta = (/** @type {number} */ ms) => page.waitForTimeout(ms);

    // (1) Stängd.
    steg = "1 stängd";
    krav(!(await oppenNu(page)), `${namn} (1): kolumnen står öppen innan något öppnat den.`);
    const menyLang = await page.evaluate(() => {
      const nav = document.querySelector("nav[data-ops-bottenrad]");
      const knapp = nav ? [...nav.querySelectorAll("button")].find((b) => (b.textContent || "").trim() === "Meny") : null;
      return knapp ? knapp.hasAttribute("data-langtryck") : null;
    });
    krav(menyLang === true, `${namn} (1): Meny i bottenraden bär inget långtryck (data-langtryck: ${menyLang}). Golv: knappen måste finnas.`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, "gruppkolumn-390-stangd.png") });
    await vanta(400);

    // (2) Långtryck på Meny.
    steg = "2 långtryck";
    const meny = await mitten(page, 'nav[data-ops-bottenrad] button:has-text("Meny")');
    await f.hall(meny, 650);
    await vanta(250);
    const menyArk = await page.evaluate(() => [...document.querySelectorAll('[role="dialog"]')].some((d) => (d.textContent || "").includes("Logga ut")));
    krav(await oppenNu(page), `${namn} (2): ett långtryck på Meny (650 ms) öppnade inte kolumnen.`);
    krav(!menyArk, `${namn} (2): långtrycket öppnade arket Meny också.`);

    // (3) Formen och (4) ordningen.
    steg = "3 formen";
    const k = await kolumnen(page);
    if (!k) {
      krav(false, `${namn} (3): ingen kolumn att mäta.`);
    } else {
      const ikonBredd = k.ikoner[0]?.bredd ?? 0;
      matt.push(`${namn}: kolumnen x ${k.left}, y ${k.top} till ${k.bottom} av ${k.hojd}, bredd ${k.bredd} (ikon ${ikonBredd}), ${k.ikoner.length} ikoner`);
      krav(k.ikoner.length === 5, `${namn} (3): ${k.ikoner.length} ikoner i kolumnen, väntade 5 (golv).`);
      krav(k.ikoner.every((i) => Math.abs(i.bredd - 40) <= 0.5 && Math.abs(i.hojd - 40) <= 0.5), `${namn} (3): ikonerna är inte 40 px (${k.ikoner.map((i) => `${i.bredd}x${i.hojd}`).join(", ")}).`);
      krav(Math.abs(k.top) <= 1, `${namn} (3): kolumnen börjar vid y ${k.top}, inte vid skärmens överkant.`);
      krav(Math.abs(k.bottom - k.hojd) <= 1, `${namn} (3): kolumnen slutar vid y ${k.bottom}, inte vid skärmens underkant (${k.hojd}).`);
      krav(Math.abs(k.left) <= 0.5, `${namn} (3): kolumnen står inte mot vänsterkanten (x ${k.left}).`);
      krav(Math.abs(k.bredd - (ikonBredd + 16)) <= 1, `${namn} (3): kolumnen är ${k.bredd} px bred, inte en ikon plus 8 px på var sida (${ikonBredd + 16}).`);
      steg = "4 ordningen";
      const ner = k.ikoner.every((i, n) => n === 0 || i.bottom <= k.ikoner[n - 1].top + 0.5);
      krav(ner, `${namn} (4): ikonerna står inte nerifrån och upp (${k.ikoner.map((i) => `${i.namn} ${Math.round(i.top)}`).join(", ")}).`);
      krav((k.ikoner[0]?.top ?? 0) >= (k.hojd * 2) / 3, `${namn} (4): första gruppen står vid y ${k.ikoner[0]?.top}, inte i nedre tredjedelen.`);
      krav(k.ikoner.filter((i) => i.aktiv).map((i) => i.namn).join() === "Bandet", `${namn} (4): den aktiva gruppen (Bandet) är inte den enda markerade.`);
    }
    // (3b) Halvgenomskinlig panel (CP 2026-12-04 08.40: "lite transparent bakgrund ... själva panelen"), men täckande för den som valt
    // mindre genomskinlighet i telefonen.
    steg = "3b genomskinligheten";
    const yta = () =>
      page.evaluate(() => {
        const el = document.querySelector("[data-gruppkolumn]");
        if (!el) return null;
        const st = getComputedStyle(el);
        const m = st.backgroundColor.match(/[\d.]+/g) || [];
        const alfa = st.backgroundColor.startsWith("rgba") || st.backgroundColor.includes("/") ? Number(m[m.length - 1]) : 1;
        return { alfa, oskarpa: st.backdropFilter || st.webkitBackdropFilter || "", farg: st.backgroundColor };
      });
    const halv = await yta();
    matt.push(`${namn}: panelen ${halv?.farg}, ${halv?.oskarpa || "ingen oskärpa"}`);
    krav(Boolean(halv) && /** @type {any} */ (halv).alfa > 0.5 && /** @type {any} */ (halv).alfa < 1, `${namn} (3b): panelen är inte halvgenomskinlig (${halv?.farg}).`);
    krav(/blur/.test(halv?.oskarpa ?? ""), `${namn} (3b): panelen har ingen oskärpa bakom sig (${halv?.oskarpa || "ingen"}).`);
    await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "reduce" }] });
    const tackt = await yta();
    krav(Boolean(tackt) && /** @type {any} */ (tackt).alfa === 1, `${namn} (3b): med mindre genomskinlighet vald är panelen inte täckande (${tackt?.farg}).`);
    await cdp.send("Emulation.setEmulatedMedia", { features: [] });
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, "gruppkolumn-390-oppen.png") });
    await vanta(700);

    // (5) Ett tryck på en grupp.
    steg = "5 val";
    if (await oppenNu(page)) {
      await f.tryck(await mitten(page, '[data-gruppkolumn-ikon][aria-label="Föreningen"]'));
      await vanta(300);
    }
    const knappNamn = await page.evaluate(() => document.querySelector("header button[aria-label^='Byt grupp']")?.getAttribute("aria-label") ?? null);
    krav(!(await oppenNu(page)), `${namn} (5): kolumnen står kvar efter ett val.`);
    krav(knappNamn === "Byt grupp, nu: Föreningen", `${namn} (5): gruppknappen säger "${knappNamn}" efter valet av Föreningen.`);
    await vanta(500);

    // (6) Svepet.
    steg = "6 svepet";
    await f.svep({ x: 8, y: 700 }, 160);
    await vanta(200);
    krav(!(await oppenNu(page)), `${namn} (6): ett svep från kanten (x 8) öppnade kolumnen. Kanten är Androids och Safaris tillbaka.`);
    // ⛔ 0.311.0: högt upp och mitt på öppnar också (beslutet 00.30: "svep till höger nånstans, men inte kanten"; CP 2026-12-10: "Svep
    // till höger funkar inte"). Till 0.310.0 räknades bara nedre tredjedelen.
    for (const y of [250, 420]) {
      await f.svep({ x: 60, y }, 160);
      await vanta(300);
      krav(await oppenNu(page), `${namn} (6): ett svep åt höger från x 60, y ${y} öppnade inte kolumnen. Svepet räknas på hela höjden.`);
      await f.tryck({ x: 300, y: 300 });
      await vanta(900);
    }
    // (6b) ⛔ SIDAN RULLAR UNDER SVEPET. I Safari på iPhone följer sidan fingrets lodräta del. Här rullas sidan 2 px före varje rörelse,
    // 16 px på hela svepet (under fingrets gräns på 24). Till 0.310.0 släppte en enda pixel svepet. Chromes egen låsning mäts först.
    steg = "6b rullning";
    const rullbar = await page.evaluate(() => {
      const extra = document.createElement("div");
      extra.setAttribute("data-prov-hojd", "");
      extra.style.height = "2000px";
      document.querySelector("main")?.appendChild(extra);
      window.scrollTo(0, 300);
      return window.scrollY;
    });
    krav(rullbar === 300, `${namn} (6b): sidan gick inte att rulla till 300 (${rullbar}). Golv: provet måste kunna rulla.`);
    const chromeFore = await page.evaluate(() => window.scrollY);
    await f.svep({ x: 60, y: 500 }, 160, 12);
    await vanta(300);
    const chromeRull = (await page.evaluate(() => window.scrollY)) - chromeFore;
    matt.push(`${namn}: Chrome rullade ${chromeRull} px under ett svep 160 åt höger och 12 ned (sidan låst i sidled om 0)`);
    if (await oppenNu(page)) {
      await f.tryck({ x: 300, y: 300 });
      await vanta(900);
    }
    await f.svep({ x: 60, y: 500 }, 160, 0, () => page.evaluate(() => window.scrollBy(0, 2)));
    await vanta(300);
    const besked = await page.evaluate(() => document.documentElement.dataset.opsKantsvep ?? null);
    krav(await oppenNu(page), `${namn} (6b): ett svep medan sidan rullade 16 px öppnade inte kolumnen (${besked}).`);
    if (await oppenNu(page)) {
      await f.tryck({ x: 300, y: 300 });
      await vanta(900);
    }
    await f.svep({ x: 60, y: 500 }, 160, 0, () => page.evaluate(() => window.scrollBy(0, 6)));
    await vanta(300);
    krav(!(await oppenNu(page)), `${namn} (6b): ett svep medan sidan rullade 48 px öppnade kolumnen. Det var en rullning.`);
    await page.evaluate(() => {
      document.querySelector("[data-prov-hojd]")?.remove();
      window.scrollTo(0, 0);
    });
    steg = "6 svepet";
    // ⛔ Fladdrar inte upp av misstag (CP 08.40). Med ett riktigt finger: för kort, och för snett.
    await f.svep({ x: 60, y: 700 }, 60);
    await vanta(200);
    krav(!(await oppenNu(page)), `${namn} (6): ett svep på 60 px öppnade kolumnen. Det krävs 72 px.`);
    await f.svep({ x: 60, y: 700 }, 110, 40);
    await vanta(200);
    krav(!(await oppenNu(page)), `${namn} (6): ett snett svep (110 åt höger, 40 ned) öppnade kolumnen.`);
    await f.svep({ x: 60, y: 700 }, 160);
    await vanta(300);
    krav(await oppenNu(page), `${namn} (6): ett svep åt höger från x 60 i nedre tredjedelen öppnade inte kolumnen.`);
    await vanta(600);

    // (7) Ett tryck utanför.
    steg = "7 utanför";
    await f.tryck({ x: 300, y: 300 });
    await vanta(300);
    krav(!(await oppenNu(page)), `${namn} (7): ett tryck utanför stängde inte kolumnen.`);
    const efterUtanfor = await page.evaluate(() => [...document.querySelectorAll('[role="dialog"]')].length);
    krav(efterUtanfor === 0, `${namn} (7): trycket utanför öppnade något under (${efterUtanfor} dialoger).`);
    // Spärren: ett svep direkt efter stängningen öppnar inte.
    await f.svep({ x: 60, y: 700 }, 160);
    await vanta(200);
    krav(!(await oppenNu(page)), `${namn} (7): ett svep direkt efter stängningen öppnade kolumnen igen.`);
    await vanta(900);

    // (8) Draget och trycket på gruppikonen.
    steg = "8 gruppikonen";
    const ikon = await mitten(page, "header button[aria-label^='Byt grupp']");
    await f.tryck(ikon);
    await vanta(300);
    const arket = await page.evaluate(() => document.querySelector('[role="dialog"][aria-label="Byt grupp"], [role="dialog"]') !== null && document.querySelector("[data-gruppkolumn]") === null);
    krav(arket, `${namn} (8): ett vanligt tryck på gruppikonen öppnade inte arket Byt grupp (eller öppnade kolumnen).`);
    await page.keyboard.press("Escape");
    await vanta(300);
    await f.svep(ikon, 90);
    await vanta(300);
    krav(await oppenNu(page), `${namn} (8): draget åt höger på gruppikonen öppnade inte kolumnen.`);
    const dialoger = await page.evaluate(() => document.querySelectorAll('[role="dialog"]').length);
    krav(dialoger === 1, `${namn} (8): efter draget står ${dialoger} dialoger öppna, väntade bara kolumnen.`);
    await vanta(600);
  } catch (err) {
    krav(false, `${namn}: provet avbröts vid "${steg}" (${String(/** @type {Error} */ (err).message).split("\n")[0]}).`);
  }
  const video = page.video();
  await context.close();
  if (film && video) {
    const kalla = await video.path();
    const mal = path.join(film, "gruppkolumn-390.webm");
    fs.renameSync(kalla, mal);
    matt.push(`${namn}: filmen sparad i ${mal}`);
  }
}
