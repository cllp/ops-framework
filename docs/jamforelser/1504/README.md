# TALK och källvarningen, #1504

Före: på 390 × 667 px ligger TALK mellan y=226,6 och y=587. Varningen ligger mellan y=537 och y=583. Knapparna Kopiera och Stäng ligger mellan y=522 och y=570, och varningen täcker deras nedersta 33 px. Detta är mätt i Chrome med ramverkets byggda komponenter och påhittad text, inte en ritad skiss.

Efter: varningen ligger överst medan TALK är öppet. Arket begränsas till skärmens tillgängliga höjd och rullar när innehållet är högre. Vid 390 × 400 px är arket 244 px högt och innehållet 360 px, så hela valraden går att nå genom rullning. Samtliga knappar kontrolleras med elementFromPoint efter att de rullats fram.

Provet `node scripts/check-talk-kallfel.mjs` mäter 390 × 667, 390 × 400 och 1280 × 800 i ljust och mörkt läge. Före-sidan sparas separat och kan matas in med --html för att samma krav ska vara röda. På den gamla sidan kan varningen även blockera Klar innan valen har öppnats. På den rättade sidan är samtliga sex fall gröna, också med Försök igen i varningen.

Detta bevisar kollisionen och layoutens rättning. Det säger inte vilket verkligt produktionsanrop som gav CP:s ursprungliga källfel. Den utredningen hör till appens del av #1504 och är fortfarande öppen. Mikrofon och riktig taligenkänning provas inte här.
