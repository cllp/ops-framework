# Telefonens navigering vid kalenderskroll, del av lifehub.app#1472

OpsCalendar har opt-in `navigeringVidSkroll`, av som förval och aktivt endast i månadsläge. Kalenderns verkliga interna rulle registreras med samma exporterade `useOpsNavigeringVidSkroll(ref, pa)` som andra vyer kan använda senare. Skalet äger synligheten; detaljläget vinner. Ingen kalenderbubbla, dagcell eller innehållslayout är ombyggd.

Riktningen kommer från wheel- och touchgester, inte från scrollTop-differenser som en växande rullyta själv kan skapa. Toppradens verkliga höjd mäts. Dess negativa marginal frigör den upptagna platsen medan transform flyttar den visuellt. Dold bottenrad räknas inte som synlig kant av useFullHeight. Höjd och rörelse använder befintlig rulle, säker yta och duration/easing-tokens. Reduced motion tar bort övergången.

Fokus och tangentbord visar navigeringen. Redigeringsfält och öppna dialoger hindrar döljning. Skalets menyer, gruppanel och kalenders dagpanel avaktiverar läget. När vyn lämnas eller opt-in tas bort återställs raderna. Dator påverkas inte.

Prov: samma tre syntetiska API-/skalprov mot ren main: två röda, ett grönt. Efter: tre gröna. Befintliga detaljlägets sju prov fortsatt gröna. Typecheck och ramverksbygge gröna. Ingen tung fullsvit körd. Första provstarten utan dependencies föll på nät, och en första baslinjeuppsättning föll på setup-sökväg; inget av dessa räknas som produktprov. Slutlig baslinje kördes med rätt isolerad setup och fellägena gäller uteblivet döljt skal.

Byggd app måste dessutom verifiera att kalenderns faktiska innerhöjd ökar utan tom headerplats, att scroll inte oscillerar och att öppna bubblor, focus och vybyte återställer korrekt. Denna QA görs separat före publicering. Inte verifierat på fysisk iPhone här.

Efter oberoende läsning: skalets befintliga usePanelOppen används som huvudkälla för panelblockering. Observern bevakar html också, och öppna portalmenyer/listboxar håller raderna synliga. Ctrl-wheel (pinchzoom) ignoreras. Tre nya regressioner täcker portalmeny/pinchzoom, html-bladmarke och panelregistrering utan portaländring. Totalt 13 riktade prov gröna inklusive detaljlägets sju. Typkontroll, tokenkontroll och exportdokumentation gröna. Dold navigering frigör även main-elementets reserverade bottenpadding, medan säker yta och eventuell spelrad behålls.

Byggd app-QA hittade att dold navigering inte ökade kalenderns verkliga höjd: negativ huvudmarginal flyttade geometrin utan att observerade parent/body-storlekar ändrades. Rättat i gemensam useFullHeight, inte i kalenderns CSS. Skalet meddelar efter sitt DOM-layoutbyte (även reduced motion), och mätningen upprepas när navigeringens övergång avslutas eller avbryts. Ny syntetisk regression flyttar ytans faktiska mätrektangel utan resize: röd före, grön efter. Totalt 15 riktade prov gröna. Byggd app måste därefter mätas om; den första QA-körningen var inte grön.
