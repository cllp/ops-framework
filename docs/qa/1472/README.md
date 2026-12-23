# Raderna glider undan i kalenderns månad (cllp/lifehub.app#1472)

På telefon glider toppraden och bottenraden undan när man rullar ned i kalenderns månad. De kommer tillbaka när man rullar upp. På dator ändras inget.
Det är ett val per vy: `OpsCalendar navigeringVidSkroll`, eller `useOpsNavigeringVidSkroll(ref, pa)` för en annan vy med en egen rullyta.

## Mätt i den byggda appen

Appens mätbygge med det här ramverket, Chromium, 390 x 844, riktiga fingerdrag, säker yta 47 px upptill och 34 px nedtill. Ljust och mörkt gav samma tal.

| Läge | Toppraden | Bottenraden | Rullytan | Innerhöjd |
|---|---|---|---|---|
| Före | 0 till 103 | 735,6 till 844 | 179 till 844 | 665 |
| Rullat ned | -103 till 0, dold | 844 till 952,4, dold | 123 till 844 | 721 |
| Rullat upp | 0 till 103 | 735,6 till 844 | 179 till 844 | 665 |

Ytan växer med 56 px, hela toppraden utom den säkra zonen. Ett lägesbyte per gest. Ingen tom remsa i någon bildruta.

![Före, ned och upp i ljust, före och ned i mörkt](app-390-fore-ned-upp.png)

## Fel i den första versionen, nu rättade

Mätt på samma sätt mot 81d289b4:

- Ytan växte bara 22 px av 56. Den slutade ovanför den säkra zonen, och där stod en tom remsa på 34 px.
- Medan raderna rörde sig stod en tom remsa på 56 px längst ned, som sedan fylldes i ett ryck.
- I listans slut låg sista dagen under det flytande plusset, och raderna gick undan fast det inte fanns mer att läsa.
- Hade man öppnat och stängt gruppmenyn gick raderna inte undan alls. Knappen i toppraden hade kvar fokus.
- Ett långsamt musklick i ett smalt fönster hamnade bredvid. Vyn flyttade sig 56 px medan musknappen var nere.
- Med spelraden synlig stod en tom yta under den, där bottenraden satt.

## Prov

- `npm run check:navigering-skroll` mäter mot byggt ramverk i Chromium: ljust, mörkt, långsamt, snabbt, reducerad rörelse, den klassiska raden, spelraden,
  listans slut, fält, meny, tryck och dator. 11 fall gröna. Mot 81d289b4 är 9 av 11 röda (de två för dator är gröna).
- `navigering-skroll-1472.test.jsx` och `fullhojd-elementbyte-525.test.jsx`: 17 gröna. Mot 81d289b4 är 6 röda.

## Inte provat

En fysisk iPhone, Safari och skärmläsare. Webbläsaren här är Chromium med påslagen säker yta.
