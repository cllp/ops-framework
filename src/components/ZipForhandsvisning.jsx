import { useEffect, useRef, useState } from "react";
import { filadressFel } from "../lib/bibliotek.js";
import { blobBytes } from "../lib/blobbytes.js";
import { ordet } from "../lib/ord.js";
import { tolkaZip, zipRader } from "../lib/zipfil.js";
import { useOpsSprak } from "./OpsSprak.jsx";
import { OpsVantar } from "./OpsVantar.jsx";

/**
 * Ett zip-arkiv i Biblioteket, med innehållet listat i detaljen (cllp/lifehub.app#884 punkt 7).
 *
 * ⛔ SAMMA VÄG SOM DE ANDRA FÖRHANDSVISNINGARNA: byten hämtas med appens `hamtaFil`, bara när detaljen är öppen, och tolkas av `lib/zipfil.js`.
 * ⛔ BARA FÖRTECKNINGEN: ingenting packas upp, så en zip-bomb gör ingen skada och inget namn kan skriva utanför en mapp. Namnen är text.
 * Överst hur många filer arkivet har och hur stort det blir uppackat, sedan filerna med sökväg och storlek. Ladda ned står kvar under.
 *
 * @param {{ hamta: (sokvag: string) => Promise<Blob>, sokvag: string, namn: string }} props
 */
export function ZipForhandsvisning({ hamta, sokvag, namn }) {
  const sprak = useOpsSprak();
  const o = (/** @type {keyof typeof ORD_ZIP} */ k) => ordet(ORD_ZIP, k, sprak);
  const [lage, setLage] = useState(
    /** @type {{ lage: "hamtar" } | { lage: "klar", zip: import("../lib/zipfil.js").Zipinnehall } | { lage: "inte" } | { lage: "stor" } | { lage: "fel", fel: string }} */ ({ lage: "hamtar" }),
  );
  const hamtaRef = useRef(hamta);
  hamtaRef.current = hamta;
  useEffect(() => {
    let kvar = true;
    setLage({ lage: "hamtar" });
    Promise.resolve()
      .then(() => hamtaRef.current(sokvag))
      .then(async (blob) => {
        if (blob.size > ZIP_BYTE) {
          if (kvar) setLage({ lage: "stor" });
          return;
        }
        const t = tolkaZip(new Uint8Array(await blobBytes(blob)));
        if (kvar) setLage(t.ok ? { lage: "klar", zip: t.zip } : { lage: "inte" });
      })
      .catch((e) => {
        if (kvar) setLage({ lage: "fel", fel: filadressFel(e, sprak) });
      });
    return () => {
      kvar = false;
    };
  }, [sokvag]);

  if (lage.lage === "hamtar") return <div data-bibliotek-zip="hamtar" className="m-0 text-etikett text-ink-muted"><OpsVantar text={o("hamtar")} /></div>;
  if (lage.lage === "fel") return <p role="alert" data-bibliotek-zip="fel" className="m-0 text-etikett text-danger">{`${o("fel")} ${lage.fel}`}</p>;
  if (lage.lage === "stor") return <p role="status" data-bibliotek-zip="stor" className="m-0 text-etikett text-ink-muted">{o("stor")}</p>;
  if (lage.lage === "inte") return <p role="status" data-bibliotek-zip="inte" className="m-0 text-etikett text-ink-muted">{o("inte")}</p>;

  const { zip } = lage;
  const { filer, systemfiler, mappar } = zipRader(zip);
  const visas = filer.slice(0, ZIP_VISAS);
  const sammanfattning = (filer.length === 1 ? o("enFil") : o("filer").replace("{antal}", String(filer.length)))
    + (mappar > 0 ? (mappar === 1 ? o("enMapp") : o("mappar").replace("{antal}", String(mappar))) : "")
    + (zip.uppackat !== null ? o("uppackat").replace("{storlek}", storlek(zip.uppackat)) : "");
  return (
    <div data-bibliotek-zip="klar" role="region" aria-label={o("innehall").replace("{namn}", namn)} className="flex min-w-0 flex-col gap-2">
      <p className="m-0 text-etikett text-ink">{`${sammanfattning}.`}</p>
      {zip.krypterat ? <p data-zip-krypterat="" className="m-0 text-meta text-ink-muted">{o("krypterat")}</p> : null}
      {filer.length === 0 ? (
        <p className="m-0 text-meta text-ink-muted">{o("tomt")}</p>
      ) : (
        <ul data-zip-filer="" className="m-0 flex max-h-96 list-none flex-col gap-1 overflow-auto p-0">
          {visas.map((p, i) => (
            <li key={`${p.namn}-${i}`} className="flex min-w-0 items-baseline justify-between gap-3 text-etikett">
              <span className="min-w-0 break-all text-ink">{p.namn}</span>
              <span className="shrink-0 text-meta text-ink-muted tabular-nums">{p.byte === null ? "" : storlek(p.byte)}</span>
            </li>
          ))}
        </ul>
      )}
      {filer.length > visas.length || zip.avkortat ? <p className="m-0 text-meta text-ink-muted">{o("fler")}</p> : null}
      {systemfiler > 0 ? <p className="m-0 text-meta text-ink-muted">{(systemfiler === 1 ? o("enSystemfil") : o("systemfiler").replace("{antal}", String(systemfiler)))}</p> : null}
    </div>
  );
}

/** @param {number} byte */
const storlek = (byte) => (byte >= 1024 * 1024 * 1024 ? `${(byte / 1024 ** 3).toFixed(1).replace(".", ",")} GB` : byte >= 1024 * 1024 ? `${(byte / 1024 / 1024).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(byte / 1024))} kB`);

/** Det största ett arkiv får vara för att listas här: 25 MB, Bibliotekets tak för en fil. */
export const ZIP_BYTE = 25 * 1024 * 1024;

/** Så många filer som listas. Resten finns i arkivet, och det sägs. */
export const ZIP_VISAS = 500;

/** @type {import("../lib/ord.js").Ordbok} */
const ORD_ZIP = {
  hamtar: { sv: "Hämtar arkivet.", en: "Fetching the archive." },
  fel: { sv: "Arkivet gick inte att visa.", en: "The archive could not be shown." },
  stor: { sv: "Arkivet är för stort för att listas här. Ladda ned det.", en: "The archive is too large to list here. Download it." },
  inte: { sv: "Filen går inte att läsa som ett zip-arkiv. Ladda ned den.", en: "The file cannot be read as a zip archive. Download it." },
  innehall: { sv: "Innehållet i {namn}", en: "The contents of {namn}" },
  enFil: { sv: "1 fil", en: "1 file" },
  filer: { sv: "{antal} filer", en: "{antal} files" },
  enMapp: { sv: " i 1 mapp", en: " in 1 folder" },
  mappar: { sv: " i {antal} mappar", en: " in {antal} folders" },
  uppackat: { sv: ", {storlek} uppackat", en: ", {storlek} unpacked" },
  krypterat: { sv: "Arkivet är lösenordsskyddat. Namnen syns, men innehållet går bara att läsa när det packas upp med lösenordet.", en: "The archive is password protected. The names show, but the contents can only be read when it is unpacked with the password." },
  tomt: { sv: "Arkivet är tomt.", en: "The archive is empty." },
  fler: { sv: "Arkivet har fler filer än som visas här. Ladda ned det för att se alla.", en: "The archive has more files than are shown here. Download it to see them all." },
  enSystemfil: { sv: "1 systemfil från en Mac visas inte.", en: "1 system file from a Mac is not shown." },
  systemfiler: { sv: "{antal} systemfiler från en Mac visas inte.", en: "{antal} system files from a Mac are not shown." },
};
