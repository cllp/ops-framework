/**
 * Ikonlexikonet: vilken Lucide-ikon som betyder vad. En betydelse, en ikon, och en ikon, en betydelse.
 *
 * ── ⛔ HÄNDELSEN ────────────────────────────────────────────────────────────
 *
 * Claudes designgenomgång 2026-11-04 (lifehub.app i 390 och 1280 px) och Groks granskning (cllp/lifehub.app#633)
 * fann samma sak från två håll: samma ikon betydde olika saker. Skjutreglaget (`SlidersHorizontal`) var filter i Idag
 * och Inkorgen, Inställningar i Menyn och platsväljaren i Biblioteket. Kugghjulet (`Settings`) var OCKSÅ Inställningar,
 * i Meddelanden, Biblioteket och Ekonomi. `Inbox` var både Inkorgen och Ärenden. CP: "Gör en sprint ... så att det blir
 * snyggt och användarvänligt och rent." (sprinten cllp/lifehub.app#634).
 *
 * En ikon är ett ord utan text. Betyder samma bild två saker måste användaren läsa etiketten för att veta vilken, och
 * då gör bilden ingenting. Betyder två bilder samma sak lär sig användaren två ord för en sak.
 *
 * ── ⛔ VARFÖR EN KARTA PÅ ETT STÄLLE ────────────────────────────────────────
 *
 * Felet uppstod för att varje yta valde sin ikon själv, med en direkt import ur `lucide-react` mitt i komponenten.
 * Ingen av dem var fel i sin fil; felet syntes först när två filer stod bredvid varandra på samma skärm (regel 2: en
 * sanning per faktum). Kartan är det enda stället där en betydelse får en bild. `icons.jsx` hämtar sina omslag härifrån,
 * och appen importerar samma karta ur paketets index, så att ramverk och app ritar samma ord med samma bild.
 *
 * `scripts/check-ikonlexikon.mjs` blir röd om två betydelser delar ikon, och om en fil i `src/components` eller
 * `src/lib` importerar en ikon ur kartan direkt ur `lucide-react` i stället för genom kartan.
 *
 * ── ⛔ VAD SOM INTE HÖR HIT ─────────────────────────────────────────────────
 *
 * Gruppikonkatalogen (`gruppikonkatalog.generated.*`) är bilder användaren VÄLJER åt sin grupp. De bär ingen betydelse
 * i ramverkets mening, och en grupp får gärna ha en inkorg som märke. Profilikonerna (`PROFILIKONER`) likaså.
 *
 * ── Betydelserna ────────────────────────────────────────────────────────────
 *
 * - `installningar`: kugghjulet, överallt där något ställs in. Aldrig skjutreglaget.
 * - `filter`: skjutreglaget, och BARA filter. En väljare, en inställning eller en sortering får inte låna det.
 * - `sortering`: i vilken ordning raderna ligger (se `SortIcon` i `icons.jsx` för varför den är ramverkets).
 * - `sok`: förstoringsglaset.
 * - `inkorg`: Inkorgen, det som kommit in och väntar på att hanteras.
 * - `arende`: ett ärende, något att göra. ⛔ `ListChecks` och inte `Inbox`: ett ärende är en uppgift, inte en låda. Inte
 *   `SquareCheckBig` heller, för en kryssruta läses som "klar" eller "vald", och bocken (`Check`) betyder redan vald.
 * - `nyttArende`: skapa ett ärende. `ListPlus`, skild från `arende`: pluset säger att något nytt läggs till, listan med bockar är ärendet som redan finns.
 * - `nyHandelse`: skapa en händelse. `CalendarPlus`, samma bild som plusmenyns Ny händelse. Skild från kalenderns egna ikoner, som inte är betydelser här.
 * - `meddelande`, `notiser`, `agent`: samma bilder som SessionStudio (se respektive omslag i `icons.jsx`).
 * - `hjalp`: frågetecknet i en ring. Ramverket ritar det inte själv i dag, men appen gör det, och då ska det stå här.
 * - `gruppval`: byt vilken grupp eller vilket bibliotek vyn visar. `ChevronsUpDown`, "välj en annan", och skild från
 *   filter: en väljare byter vad man tittar på, ett filter smalnar av det man redan tittar på.
 * - `mer`: tre punkter, en meny med sällanåtgärder.
 * - `temaLjust`, `temaMorkt`, `temaSystem`: de tre lägena i `OpsThemeToggle`. ⛔ `Monitor` betyder "följ systemet",
 *   inte "tema". Knappen i topplisten visar NUVARANDE läge och läses därför som "dator" när läget är systemets; det är en
 *   fråga om var växlaren sitter (CP:s beslut om toppen), inte om vilken bild ett läge har.
 * - `klistraIn`: urklipp med en pil, att ta in det som ligger i urklipp. Inte gemet: ett gem är en bilaga som redan finns.
 * - `slappBild`: en bild med ett plus, att släppa eller lägga in en bild eller fil. Inte `Image` ensam: pluset säger att
 *   något läggs till.
 * - (0.185.0) Ny händelse i snabbmenyn är `nyHandelse` ovan. En egen nyckel `handelse` med samma `CalendarPlus` hade varit två
 *   namn på en betydelse, och vakten hade inte sett det eftersom bilden är densamma.
 * - `projekt`: ett projekt (`FolderKanban`).
 * - `bokning`: en bokning (`CalendarCheck`).
 * - `bibliotek`: Biblioteket (`Library`).
 * - `ekonomi`: Ekonomi (`Wallet`).
 * - `laddaUpp`: ladda upp en fil (`Upload`).
 * - `appar`: fliken Appar och en app utan egen bild (`LayoutGrid`). Nyckeln är appar, inte hubb: hubb är instansen, appar är listan.
 * - `stang`: stäng (`X`).
 * - `skapa`: skapa, plusknappen (`Plus`).
 * - `omrostning`: en omröstning (`Vote`).
 * - `grupp`: Ny grupp (`Users`), samma bild som plusets rad och `GruppIkon`.
 * - (0.187.0, cllp/lifehub.app#653) `nal`: nålen (`Pin`), överst för alla på platsen. Samma betydelse som "Fäst" ett meddelande i ett samtal, så `FastIkon` hämtar den härifrån. Inte stjärnan.
 * - (0.187.0) `stjarna`: stjärnan (`Star`), personens egen markering som bara hen ser. Skild från `nal`: en stjärna är mitt, en nål är allas. `StjarnaIkon` (en bild i profil- och kalenderikonernas urval) hämtar den härifrån.
 * - (0.192.0) `oversikt`: översikten för en gruppgäst (`LayoutDashboard`). Inte hemmet: en hemikon läses som den privata hemgruppen.
 * - (0.192.0, #529) `zoomaIn` och `zoomaUt`: zooma i ett HTML-dokument (`ZoomIn`, `ZoomOut`). Inte `skapa`: ett plus läses som något nytt som läggs till.
 * - (0.196.0) `helskarm`: helskärm (`Maximize2`), samma bild i appens helskärmsknapp (`HelskarmIkon`) och i dokumentradens Helskärm. ⛔ Inte `Maximize`: helskärmsknappen
 *   hade redan `Maximize2` (SessionStudios bild), och en andra bild för samma sak är precis det kartan finns för att stoppa.
 * - (0.196.0) `laddaNed`: ladda ned en fil (`Download`), skild från `laddaUpp`.
 * - (0.198.0, cllp/ops-framework#536) `hemskarm`: lägg till på hemskärmen (`SquarePlus`), raden i gästens översikt. Inte `skapa`: inget nytt skapas i gruppen.
 * - (0.198.0) `integritet`: integritet och dina uppgifter (`Shield`), raden i gästens översikt.
 * - (0.280.0, cllp/lifehub.app#1036) Sensorernas mätvärden står i en egen karta i en egen fil, `SENSORIKON_FOR` i `sensorikoner.js`, så att de inte hamnar i appens startbunt.
 * - (0.291.0, cllp/ops-framework#682) `streamhub`: StreamHub, gruppens sensorer och enheter live (`Activity`, pulslinjen). CP 2026-12-02: "Activity". Förut lånade
 *   appen `temaSystem` (`Monitor`), och då betydde skärmen både "följ systemet" och StreamHub. Inte `matvarde` (`Gauge`) i `SENSORIKON_FOR`: det är ett enskilt
 *   mätvärde, StreamHub är platsen där alla syns.
 * - (0.329.0, cllp/lifehub.app#1343) `meny`: Menyn (`Menu`, tre streck), knappen sist i toppkapseln som öppnar skalets meny. Inte profilbilden: den lästes som
 *   "min profil", så den som letade efter Inställningar eller Logga ut hittade inte dit. Inte `mer` (tre punkter): det är en meny med sällanåtgärder för en sak.
 * - (0.329.0, cllp/lifehub.app#1343) `utseende` (nyckeln finns sedan 0.326.0, se nedan) ritar också raden Utseende i menyn (`Palette`), där ljust, mörkt
 *   eller systemets läge väljs. Inte `temaSystem` eller ett annat läges bild: raden är valet, och en sol eller en skärm hade sagt att ett läge redan är valt.
 * - (0.249.0, cllp/lifehub.app#921) `oppna`: öppna detaljen (`ArrowUpRight`), ikonen på Tavlans kort. Inte `helskarm`: en annan vy, inte samma yta större.
 * - (0.326.0, cllp/lifehub.app#1341) Gruppens inställningar som en lista med en sida per del ritade två delar med direkta importer, och appens vakt mot
 *   dem blev röd: betydelserna saknade nyckel här. `utseende`: gruppens namn, ikon och färg (`Palette`). `kopplingar`: det en grupp hämtar från och skickar
 *   till andra program, GitHub och händelseströmmen (`Plug`). ⛔ INTE `kalender` OCH `aktivitet`: de provades och fälldes av appens vakt, eftersom appen
 *   redan ritar `CalendarDays` för Viktiga datum, Idag och Bokning och `History` för projektets tidslinje. Verktygen Kalender och Aktivitet ritas med
 *   `KalenderIkon` och `AktivitetIkon`, samma bilder som skalets egna rader för dem.
 * - (cllp/lifehub.app#1763, #1759) Det appen saknade för projekt och process. `granskat`: granskat arbete (`ShieldCheck`), inte `integritet` (`Shield` utan
 *   bock) och inte bocken, som redan betyder vald. `aterkommande`: något som kommer igen (`Repeat`). `tomBorjan`: börja tom, utan mall (`SquareDashed`).
 *   `stopp`: stoppa det som pågår (`CircleStop`). `aterstall`: få tillbaka det som tagits bort eller arkiverats (`RotateCcw`). `person`: en person (`User`),
 *   inte `grupp`. `fallUt`: fäll ut en lista, eller ihop det utfällda (`ChevronDown`). Inte `gruppval` (`ChevronsUpDown`), som byter vad vyn visar.
 */

import { ShieldCheck, Repeat, SquareDashed, CircleStop, RotateCcw, User, ChevronDown, Activity, ArrowDownUp, Bell, Bot, CalendarCheck, CalendarPlus, ChevronsUpDown, CircleHelp, ClipboardPaste, FolderKanban, GitBranch, ImagePlus, Inbox, LayoutDashboard, LayoutGrid, Library, Menu, Palette, Plug, ListChecks, ListPlus, MessageSquare, Monitor, Moon, MoreHorizontal, Pin, Plus, Search, Settings, Shield, SlidersHorizontal, SquarePlus, Star, Sun, Upload, Users, Vote, Wallet, X, ZoomIn, ZoomOut, Maximize2, Download, GripVertical, ArrowUpRight, LocateFixed, KeyRound } from "lucide-react";

/**
 * Betydelse till ikon. Fryst: en app som vill ha en annan bild för en betydelse ska ändra den här, inte skriva över den.
 *
 * @type {Readonly<{
 *   installningar: import("lucide-react").LucideIcon,
 *   filter: import("lucide-react").LucideIcon,
 *   sortering: import("lucide-react").LucideIcon,
 *   sok: import("lucide-react").LucideIcon,
 *   inkorg: import("lucide-react").LucideIcon,
 *   arende: import("lucide-react").LucideIcon,
 *   nyttArende: import("lucide-react").LucideIcon,
 *   nyHandelse: import("lucide-react").LucideIcon,
 *   meddelande: import("lucide-react").LucideIcon,
 *   notiser: import("lucide-react").LucideIcon,
 *   agent: import("lucide-react").LucideIcon,
 *   program: import("lucide-react").LucideIcon,
 *   hjalp: import("lucide-react").LucideIcon,
 *   gruppval: import("lucide-react").LucideIcon,
 *   mer: import("lucide-react").LucideIcon,
 *   temaLjust: import("lucide-react").LucideIcon,
 *   temaMorkt: import("lucide-react").LucideIcon,
 *   temaSystem: import("lucide-react").LucideIcon,
 *   klistraIn: import("lucide-react").LucideIcon,
 *   slappBild: import("lucide-react").LucideIcon,
 *   projekt: import("lucide-react").LucideIcon,
 *   bokning: import("lucide-react").LucideIcon,
 *   bibliotek: import("lucide-react").LucideIcon,
 *   ekonomi: import("lucide-react").LucideIcon,
 *   laddaUpp: import("lucide-react").LucideIcon,
 *   appar: import("lucide-react").LucideIcon,
 *   stang: import("lucide-react").LucideIcon,
 *   skapa: import("lucide-react").LucideIcon,
 *   omrostning: import("lucide-react").LucideIcon,
 *   grupp: import("lucide-react").LucideIcon,
 *   repoDokument: import("lucide-react").LucideIcon,
 *   nal: import("lucide-react").LucideIcon,
 *   stjarna: import("lucide-react").LucideIcon,
 *   oversikt: import("lucide-react").LucideIcon,
 *   zoomaIn: import("lucide-react").LucideIcon,
 *   zoomaUt: import("lucide-react").LucideIcon,
 *   helskarm: import("lucide-react").LucideIcon,
 *   laddaNed: import("lucide-react").LucideIcon,
 *   hemskarm: import("lucide-react").LucideIcon,
 *   integritet: import("lucide-react").LucideIcon,
 *   grepp: import("lucide-react").LucideIcon,
 *   oppna: import("lucide-react").LucideIcon,
 *   minPosition: import("lucide-react").LucideIcon,
 *   streamhub: import("lucide-react").LucideIcon,
 *   utseende: import("lucide-react").LucideIcon,
 *   kopplingar: import("lucide-react").LucideIcon,
 *   meny: import("lucide-react").LucideIcon,
 *   granskat: import("lucide-react").LucideIcon,
 *   aterkommande: import("lucide-react").LucideIcon,
 *   tomBorjan: import("lucide-react").LucideIcon,
 *   stopp: import("lucide-react").LucideIcon,
 *   aterstall: import("lucide-react").LucideIcon,
 *   person: import("lucide-react").LucideIcon,
 *   fallUt: import("lucide-react").LucideIcon,
 * }>}
 */
export const IKON_FOR = Object.freeze({
  installningar: Settings,
  filter: SlidersHorizontal,
  sortering: ArrowDownUp,
  sok: Search,
  inkorg: Inbox,
  arende: ListChecks,
  nyttArende: ListPlus,
  nyHandelse: CalendarPlus,
  meddelande: MessageSquare,
  notiser: Bell,
  agent: Bot,
  // ⛔ ETT PROGRAM, EN API-NYCKEL (cllp/lifehub.app#1437). CP: en nyckel är aldrig en medlem, ritas aldrig som en agent och aldrig med initialer.
  program: KeyRound,
  hjalp: CircleHelp,
  gruppval: ChevronsUpDown,
  mer: MoreHorizontal,
  temaLjust: Sun,
  temaMorkt: Moon,
  temaSystem: Monitor,
  klistraIn: ClipboardPaste,
  slappBild: ImagePlus,
  projekt: FolderKanban,
  bokning: CalendarCheck,
  bibliotek: Library,
  ekonomi: Wallet,
  laddaUpp: Upload,
  appar: LayoutGrid,
  stang: X,
  skapa: Plus,
  omrostning: Vote,
  grupp: Users,
  repoDokument: GitBranch,
  nal: Pin,
  stjarna: Star,
  oversikt: LayoutDashboard,
  zoomaIn: ZoomIn,
  zoomaUt: ZoomOut,
  helskarm: Maximize2,
  laddaNed: Download,
  hemskarm: SquarePlus,
  integritet: Shield,
  // ⛔ GREPPET SOM DRAR ETT KORT (0.242.0, `useKortdragning` i 0.241.0). Appens ärendetavla ritade det med en egen import av `GripVertical`, och appens
  // vakt mot direkta lucide-importer blev röd, eftersom betydelsen saknade nyckel här. Samma bild för varje grepp som drar något.
  grepp: GripVertical,
  // ⛔ ÖPPNA DETALJEN (0.249.0, cllp/lifehub.app#921). CP 2026-11-21 om Tavlans kort: "Ja till öppna ikonen." Kortet fälls ut med rubriken och öppnas med den
  // här: posten eller ärendets detalj. Inte `helskarm` (`Maximize2`): det som öppnas är en annan vy, inte samma yta större.
  oppna: ArrowUpRight,
  // ⛔ MIN POSITION PÅ KARTAN (0.263.0, cllp/lifehub.app#967). CP 2026-11-25 om MapLibres egna knappar, bland dem positionens ikon med ett rött snedstreck
  // när platsen saknas: "Ser bara lite 90-tal buggigt ut." Kartan ritar nu knappen själv. En position som saknas är samma ikon, dämpad och med ett namn som
  // säger varför, aldrig en egen ikon med ett streck.
  minPosition: LocateFixed,
  // ⛔ STREAMHUB (0.291.0, #682). CP 2026-12-02 20.14: "Activity". Appen ritade StreamHub med `temaSystem`, så samma skärm betydde två saker.
  streamhub: Activity,
  // ⛔ GRUPPENS INSTÄLLNINGAR (0.326.0, cllp/lifehub.app#1341): två betydelser som appen ritade med direkta importer. Se listan ovanför importen.
  // `utseende` ritar också raden Utseende i menyn (0.329.0, cllp/lifehub.app#1343).
  utseende: Palette,
  kopplingar: Plug,
  // ⛔ MENYN (0.329.0, cllp/lifehub.app#1343). CP 2026-12-15: Meny-ikonen i stället för profilbilden i toppen, och "Utseende får en ikon som de
  // andra raderna". Menyn hade redan sin bild i `MenuIcon` med en direkt import; den går nu genom kartan som de andra.
  meny: Menu,
  // ⛔ PROJEKT OCH PROCESS (cllp/lifehub.app#1763, #1759). Se listan ovanför importen.
  granskat: ShieldCheck,
  aterkommande: Repeat,
  tomBorjan: SquareDashed,
  stopp: CircleStop,
  aterstall: RotateCcw,
  person: User,
  fallUt: ChevronDown,
});

