/**
 * Avsnitt 49b i `check-skalyta.mjs`: passerade dagar går att läsa, och titlar bryts i stället för att kapas (cllp/lifehub.app#1907).
 *
 * Det som varit tonades med 50 procent, och pillrens text på 10 px gick inte att läsa. Mätningen är det en person ser: texten fotograferas i fyra gångers täthet, den vanligaste färgen är underlaget och
 * den färg som skiljer mest från den är texten. Så räknas tonen, pillrets yta och rutans opacitet med utan att mätningen vet hur de är gjorda. Krav:
 *   (a) minst 4,5:1 för siffran och, från 640 px, varje piller och "+N" på varje dag som varit, i ljust och mörkt,
 *   (b) en passerad dag är ändå svagare än samma dag framåt: den 6 mot den 21 oktober,
 *   (c) pillrets text är minst 12 px, och en lång titel står på två eller tre rader i stället för att kapas på den första,
 *   (d) snabbtitten (ett långt tryck) kapar varken titeln eller raden under den,
 *   (e) siffran säger om dagen har varit: den 6 har högst 70 procent av kontrasten den 26 har, och tunnare siffror, vid alla tre bredderna och i båda teman. Med bara tio procents toning såg
 *       den 1 till den 23 ut som den 25 till den 31 för den som inte visste vad hen skulle leta efter.
 * Golv per tema: 9 texter vid 390 och 15 från 640. Scenen är `kalender-forbi` i `skalyta-entry.jsx`.
 */
import path from "node:path";

/** Textens kontrast mot sitt underlag, läst ur en bild av elementet. @param {import("playwright").Page} page @param {import("playwright").Locator} ruta @returns {Promise<number>} */
async function kontrasten(page, ruta) {
  await ruta.scrollIntoViewIfNeeded();
  const bild = (await ruta.screenshot({ animations: "disabled" })).toString("base64");
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = Object.assign(document.createElement("canvas"), { width: img.width, height: img.height });
    const x = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
    x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    /** @type {Map<number, number>} */
    const antal = new Map();
    // Utan kantens färgstreck till vänster och rundningarna: bara det inre av elementet.
    for (let yy = 8; yy < c.height - 8; yy++)
      for (let xx = 16; xx < c.width - 8; xx++) {
        const i = (yy * c.width + xx) * 4;
        const n = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
        antal.set(n, (antal.get(n) ?? 0) + 1);
      }
    const lum = (/** @type {number} */ n) => {
      const f = [n >> 16, (n >> 8) & 255, n & 255].map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : Math.pow((v / 255 + 0.055) / 1.055, 2.4)));
      return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2];
    };
    const bas = lum([...antal].sort((a, b) => b[1] - a[1])[0][0]);
    // Minst tio pixlar av färgen: en ensam pixel i en kant är inte texten.
    return Math.max(...[...antal].filter(([, k]) => k >= 10).map(([n]) => (Math.max(lum(n), bas) + 0.05) / (Math.min(lum(n), bas) + 0.05)));
  }, bild);
}

/** @param {{ oppna: Function, krav: (ok: boolean, text: string) => void, matt: string[], bildmapp?: string | null }} verktyg */
export async function kalenderForbi({ oppna, krav, matt, bildmapp }) {
  for (const tema of /** @type {const} */ (["light", "dark"])) {
    for (const vp of [{ width: 390, height: 844 }, { width: 640, height: 900 }, { width: 1280, height: 900 }]) {
      const namn = `förbi ${tema} ${vp.width}`;
      const brett = vp.width >= 640;
      const fil = (/** @type {string} */ vad) => path.join(String(bildmapp), `${vad}-${vp.width}-${tema === "dark" ? "morkt" : "ljust"}.png`);
      const { page, context } = await oppna("kalender-forbi", vp, tema, 4);
      try {
        await page.waitForSelector('section[aria-label="Kalender"] [data-veckorad]');
        await page.waitForTimeout(300);
        const dag = (/** @type {string} */ d) => page.locator(`[data-cal-day="2026-10-${d}"]`);
        const pillren = (/** @type {string} */ d) => dag(d).locator("[data-kalender-piller] > span");
        /** @type {[string, import("playwright").Locator][]} */
        const mal = ["05", "06", "07", "08", "09", "10", "11", "12", "13"].map((d) => [`siffran ${d}`, dag(d).locator("[data-dagnummer]")]);
        if (brett) for (const d of ["06", "07", "08", "12"]) for (const p of await pillren(d).all()) mal.push([`"${await p.textContent()}" den ${d}`, p]);
        krav(mal.length >= (brett ? 15 : 9), `${namn}: ${mal.length} texter mättes, väntat minst ${brett ? 15 : 9} (golv).`);
        let samst = Infinity;
        for (const [vad, ruta] of mal) {
          const k = await kontrasten(page, ruta);
          samst = Math.min(samst, k);
          krav(k >= 4.5, `${namn} (a): ${vad} har ${k.toFixed(2)}:1, väntat minst 4,5:1.`);
        }
        const siffran = async (/** @type {string} */ d) => {
          const n = dag(d).locator("[data-dagnummer]");
          return { k: await kontrasten(page, n), vikt: Number(await n.evaluate((/** @type {Element} */ e) => getComputedStyle(e).fontWeight)) };
        };
        const [varit, kommer] = [await siffran("06"), await siffran("26")];
        krav(varit.k >= 4.5 && varit.k <= kommer.k * 0.7 && varit.vikt < kommer.vikt, `${namn} (e): siffran den 6 har ${varit.k.toFixed(2)}:1 i vikt ${varit.vikt} och den 26 ${kommer.k.toFixed(2)}:1 i vikt ${kommer.vikt}, väntat högst 70 procent av kontrasten och tunnare siffror.`);
        let mer = `, siffran ${varit.k.toFixed(2)}:1 i vikt ${varit.vikt} mot ${kommer.k.toFixed(2)}:1 i vikt ${kommer.vikt}`;
        if (brett) {
          const [forbi, framat] = [await kontrasten(page, pillren("06").first()), await kontrasten(page, pillren("21").first())];
          krav(forbi < framat - 0.3, `${namn} (b): den 6 har ${forbi.toFixed(2)}:1 och den 21 ${framat.toFixed(2)}:1, väntat att det som varit är svagare.`);
          const t = await pillren("12").first().evaluate((/** @type {Element} */ n) => ({ px: parseFloat(getComputedStyle(n).fontSize), rader: Math.round(n.getBoundingClientRect().height / parseFloat(getComputedStyle(n).lineHeight)) }));
          krav(t.px >= 12 && t.rader >= 2 && t.rader <= 3, `${namn} (c): en lång titel står på ${t.rader} rader i ${t.px} px, väntat 2 till 3 rader i minst 12 px.`);
          mer += `, piller den 6 ${forbi.toFixed(2)}:1 mot den 21 ${framat.toFixed(2)}:1, lång titel ${t.rader} rader i ${t.px} px`;
        }
        matt.push(`${namn}: ${mal.length} texter, sämsta kontrast ${samst.toFixed(2)}:1${mer}`);
        if (bildmapp) await page.screenshot({ path: fil("kalender-forbi") });
        await dag("12").scrollIntoViewIfNeeded();
        const r = await dag("12").boundingBox();
        await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
        await page.mouse.down();
        await page.locator("[data-snabbtitt]").waitFor();
        await page.mouse.up();
        const kapat = await page.evaluate(() =>
          [...document.querySelectorAll("[data-titt-rad] *")].filter((n) => n.clientWidth > 0 && n.scrollWidth > n.clientWidth + 1 && getComputedStyle(n).overflowX !== "visible").map((n) => (n.textContent || "").slice(0, 40)),
        );
        const hel = await page.locator("[data-titt-rad]").innerText();
        krav(kapat.length === 0 && hel.includes("andra våningen") && hel.includes("möten och beslut"), `${namn} (d): snabbtitten kapar ${JSON.stringify(kapat)}, texten ${JSON.stringify(hel)}.`);
        if (bildmapp) await page.screenshot({ path: fil("kalender-snabbtitt") });
      } catch (e) {
        krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      }
      await context.close();
    }
  }
}
