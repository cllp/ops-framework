# Flytande navigering för LifeHub #1313, pågående implementation

CP beställde hela genomförandet natten till 14 december 2026 inför en visning. Oberoende granskning av Muse eller Claude krävs före publicering.

## Besluten som styr

Toppen är gruppikonen till vänster och en kapsel med fästa verktyg och profil till höger. Hela toppraden ska inte bli en flytande panel. Profilen öppnar Meny. Botten har Idag, Kalender och Verktyg i en kapsel med separat mikrofon, och plusknappen som egen knapp ovanför. Verktyg öppnas i blad med Anpassa; fästa verktyg har taken tre på telefon och sex på dator. Kalenderns nuvarande datumkryss, postbubbla, antal, Skapa och lager behålls i både form och funktion. Det tillbakadragna skissutkastet 1317 används inte.

## Första kodskivan

OpsBottomNav kan ritas med uttryckligt flytande läge. Samma befintliga navigationsposter, callbacks, huvudåtgärd, TALK, långtryck, tangentbordshantering och panelernas inert-läge återanvänds. Läget kräver utanMeny så en separat bottenmeny inte blir kvar. Standardläget behåller gamla raden för övriga konsumenter. Skalet kan nu välja läget med flytandeNavigering och profilInnehall. Samma befintliga profilmeny öppnas från toppkapseln på både mobil och dator; appen är ännu inte inkopplad.

Det nya beteendeprovet var rött utan implementationen: kapseln saknades. Första försöket utan pretest saknade genererad versionsfil och räknas inte som produktbevis. Med rätt npm test-kommando och implementation är 44 prov gröna i tre filer, inklusive befintliga bottomnav- och modalprov. Inga timeouter eller assertions sänktes. Efter skalets profilkoppling är 81 prov gröna i fyra filer, inklusive skal-, bottomnav- och modalprov. Detta är riktad verifiering, inte fullgrind eller byggda bildbevis.

## Återstår

Appkoppling, Verktyg-blad och Anpassa, separata plusknappens placering, listornas avtalade förenkling, byggda browserbilder på mobil och dator i båda teman, tester av säkra ytor/tangentbord/paneler och kalenderbubblornas oförändrade geometri. Fulla vakter och CI samt oberoende granskning återstår. Ingen publicering eller testklar-markering påstås.
