// byggYta lägger ingången i en tillfällig mapp direkt under repots rot.
import { createRoot } from "react-dom/client";
import { OpsProfil, OpsHubTillbaka, OpsSprakProvider } from "OPS_DIST";
import { BibliotekRepoLat } from "../dist/components/BibliotekRepoLat.js";
const person = { id: "profilprov", namn: "Provperson", epost: "ett.mycket.langt.namn.for.ett.separat.provkonto@exempel.invalid", sprak: "en", tema: "system", bild: "", telefon: "", stad: "", presentation: "", lankar: [] };
createRoot(document.getElementById("root")).render(<OpsSprakProvider sprak="en"><div className="mx-auto max-w-3xl p-4"><OpsHubTillbaka hubHref="/verktyg" etikett="Profile" /><OpsProfil anvandare={person} falt={["sprak"]} onSpara={async () => {}} kontoUrl="https://konto.example.invalid/konto" raderaKontoUrl="https://konto.example.invalid/konto#radera" /><BibliotekRepoLat plats="prov" lasare={async () => ({ lage: "klart", poster: [] })} /></div></OpsSprakProvider>);
