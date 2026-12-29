import { Amphora, BatteryCharging, BedDouble, Bike, Binoculars, BookMarked, Building, Bus, Church, CircleDot, CircleParking, CloudRain, CloudSun, FerrisWheel, FireExtinguisher, Footprints, Fuel, GraduationCap, HeartHandshake, Hospital, Landmark, Mountain, Navigation2, PanelLeft, Pill, Plane, Recycle, Route, Scale, Scan, Shapes, Ship, ShipWheel, Siren, Tent, Toilet, TowerControl, ToyBrick, TrainFront, Type, Umbrella, Utensils, Volleyball, Waves, Wind } from "lucide-react";

/**
 * Kartans ikoner (cllp/lifehub.app#1842): ett namn ur kartbeskrivningen (`IKONER` i `kartbeskrivning.js`) till en bild. En karta väljer med namn, aldrig med en egen
 * bild, så att ingenting ur en beskrivning blir kod.
 *
 * ⛔ EN EGEN KARTA I EN EGEN FIL, av samma skäl som `sensorikoner.js`: `IKON_FOR` ligger i appens startbunt och tas med i sin helhet. Bilderna här ritas
 * bara av kartan, som hämtas när den ritas. `check-ikonlexikon` räknar dem med de andra två kartorna: en bild betyder en sak, över alla tre.
 *
 * ⛔ NÅGRA HAR ANDRA BILDER ÄN MAN VÄNTAR SIG. `plats` är en prick i en ring och inte en kartnål (`MapPin` är redan Plats i händelsernas rader), och märket är redan en
 * nål. `bibliotek` är `BookMarked` (`Library` är Life Hubs Bibliotek) och `myndighet` är vågen (`Building2` är redan Företag). `hamn` är ratten och inte ankaret, som en agent kan ha som sin bild.
 *
 * `helaKartan`, `visaPaneler`, `rutt`, `yta` och `vindpil` är inte ikoner en beskrivning kan välja. De hör till kartans knappar och platslistan.
 *
 * @type {Readonly<Record<string, import("lucide-react").LucideIcon>>}
 */
export const KARTIKON_FOR = Object.freeze({
  historia: Landmark,
  natur: Mountain,
  strand: Umbrella,
  by: Building,
  museum: Amphora,
  fyr: TowerControl,
  hamn: ShipWheel,
  motesplats: HeartHandshake,
  familj: FerrisWheel,
  kyrka: Church,
  plats: CircleDot,
  boende: BedDouble,
  mat: Utensils,
  bad: Waves,
  buss: Bus,
  farja: Ship,
  tag: TrainFront,
  flyg: Plane,
  cykel: Bike,
  stig: Footprints,
  laddning: BatteryCharging,
  bensin: Fuel,
  parkering: CircleParking,
  sjukvard: Hospital,
  apotek: Pill,
  polis: Siren,
  raddning: FireExtinguisher,
  skola: GraduationCap,
  bibliotek: BookMarked,
  toalett: Toilet,
  myndighet: Scale,
  atervinning: Recycle,
  lekplats: ToyBrick,
  idrott: Volleyball,
  camping: Tent,
  utsikt: Binoculars,
  vind: Wind,
  regn: CloudRain,
  sol: CloudSun,
  namn: Type,
  helaKartan: Scan,
  visaPaneler: PanelLeft,
  rutt: Route,
  yta: Shapes,
  vindpil: Navigation2,
});

/**
 * Ikonens namn för ett objekt: lagrets ikon ur en beskrivning, annars objektets `typ` när den är ett av namnen (agentens GeoJSON skriver `typ: "hamn"`), annars plats.
 *
 * @param {string | undefined} ikon
 * @param {string} typ
 * @returns {string}
 */
export function ikonNamn(ikon, typ) {
  for (const namn of [ikon, typ.toLowerCase()]) if (namn && Object.prototype.hasOwnProperty.call(KARTIKON_FOR, namn)) return namn;
  return "plats";
}
