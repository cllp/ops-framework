CI-låset (`scripts/ci/las.sh`): ägaren skrivs i ett steg och ett övertaget lås flyttas undan i ett steg.

- **Ägarens id skrivs bredvid och byter namn med `mv`.** `echo > fil` skapar filen före innehållet, och en väntande som läste mellan stegen kunde se ett halvt id, tro att ägaren var död och ta över ett lås som hölls. Det hände i lifehub.apps tåg 49676495182 ("in b, in a, ut a, ut b").
- **Ett dött lås flyttas undan med `mv` innan det tas bort**, så att två väntande inte båda raderar det och den ena tar bort ett lås som den andra just tog.
- Provat lokalt: två samtidiga jobb 30 gånger, inget flätat och inget lås kvar.
