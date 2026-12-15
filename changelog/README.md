# Ändringsfragment

Skriv en egen fil i `kommande/<ärende>.md`, med ändringen beskriven för användaren. Ändra inte version i package.json, package-lock.json eller CHANGELOG.md i arbetsgrenen. Filnamnet ska vara unikt för ärendet.

Utgivaren på main kör `npm run stampla -- X.Y.Z` en gång för omgången. Alla fragment samlas i CHANGELOG.md, de tre versionsfälten uppdateras och fragmenten tas bort. Kontrollera diffen, kör grinden och committa stämpeln före befintliga Publish. Skriptet startar ingen publicering och skapar ingen tagg. `check:lasversion` fortsätter kräva samma version i alla tre fält och `check:changelog-taggar` fortsätter skydda alla utgivna rubriker.

`check:utgivningsgren` jämför mot PR:ens verkliga bas, eller lokalt mot gemensam förfader med origin/main. Utgivning på main är tillåten; en PR med gren namngiven main undantas inte.
