# Testy do školy

Web s interaktivními testy pro dvě děti: **Mety** a **Andy** (v angličtině she/her). Další podrobnosti o dětech jsou jen lokálně v `docs/KONTEXT.md`, do repozitáře nepatří.
Běží na **GitHub Pages** z tohoto repozitáře. Výsledky se zapisují do **Google tabulky** přes Google Apps Script.
Komunikace s Karlem je česky, stručně. V textech nikdy nepoužívat dlouhou pomlčku „—“ ani „–“, jen obyčejný spojovník „-“.

## Struktura webu
- `index.html`: úvodní stránka se dvěma velkými dlaždicemi **Mety** a **Andy** a malým odkazem **Administrátor** dole.
- `mety/`, `andy/`: seznam testů dítěte, seskupený podle předmětu (angličtina, biologie, chemie, matematika, vlastivěda…).
- `tests/<dite>/<predmet>/<nazev>.html`: samotné testy, každý je samostatná HTML stránka.
- `tests.json`: manifest všech testů (dítě, předmět, název, popis, soubor, datum přidání, případně odkaz na PDF k tisku). Seznamy na webu se generují z něj.
- `admin/`: přehled výsledků. Po zadání PINu načte data z Apps Scriptu (GET `?key=PIN`), zobrazí tabulku pokusů s filtrem podle dítěte, předmětu a testu a vývoj skóre v čase.
- `assets/log.js`: sdílený modul pro zápis výsledků, používají ho všechny testy.

## Zápis výsledků
- Dítě určuje `?dite=andy` v URL, jinak `data-child` testu, takže funguje i přímý odkaz.
- Test při startu zaznamená čas začátku, po dokončení zavolá `log.js`.
- `log.js` pošle POST na adresu Apps Scriptu s `Content-Type: text/plain` (kvůli CORS) a JSONem:
  `{child, subject, test, start, end, durationSec, score, total, wrong}`. `start` a `end` jsou v ISO formátu, `wrong` je text s čísly a zněním chybných otázek.
- Selhání zápisu nesmí test rozbít. Nepovedený zápis se uloží do localStorage a odešle se při příštím otevření webu.
- Adresa Apps Scriptu bude v `assets/config.js`, Karel ji dodá. Skript je v `apps-script/vysledky-testu.gs`, v Google tabulce ho nasadil Karel.

## Zapojení testu do webu
Vzor je v kterémkoli souboru v `tests/`:
- V `<head>` je `<meta name="robots" content="noindex">`, nad `<main id="app">` odkaz zpět na seznam testů dítěte.
- Pod `<main>` se načte `config.js` a `log.js` s atributy `data-child`, `data-subject`, `data-test`.
- Při začátku testu `TestLog.start()`, při výsledku `TestLog.finish({score,total,wrong:[{n,q}]})`.
- Opakování chyb se nezapisuje, `finish` se při něm nevolá.
- PDF k tisku má v `tests.json` místo `file` klíč `pdf`.

## Jak vyrobit nový test (opakovaný postup)
1. Karel pošle fotky zápisů nebo učebnice a řekne, pro koho test je.
2. Přepsat a **ověřit** učivo. Opravit chyby v zápisu, doplnit chybějící podrobnosti potřebné na test a Karlovi vypsat, co bylo opraveno nebo doplněno.
3. Test: 30 náhodných otázek z banky (asi 60 až 90 otázek). Obvykle výběr ze 4 možností, u některých otázek víc správných odpovědí. U angličtiny pro Andy psaní slovíček, výslovnost česky v závorkách a tlačítko 🔊 (speechSynthesis en-GB).
4. Po každé odpovědi hned správně/špatně a vysvětlení. Na konci skóre, známka, seznam chyb s vysvětlením a tlačítko „Procvičit jen chyby“. K tomu stránka „Přehled učiva“ s opraveným zápisem.
5. Mobil na prvním místě: velká tlačítka, jeden sloupec, světlý i tmavý režim. Barvy přes `@media (prefers-color-scheme)`, **ne** přes `light-dark()`.
6. Zapsat do `tests.json`, commitnout a pushnout do `main`. GitHub Pages web nasadí sám.

## Poznámky
- Commity mají autora s adresou `users.noreply.github.com`, nikdy firemní e-mail.
- Repozitář musí být veřejný, aby GitHub Pages fungovaly zdarma. Na webu jsou jen křestní jména dětí, žádné další osobní údaje.
- Na iPhonu se testy otevírají přes odkaz v Safari. Soubor HTML poslaný přes WhatsApp na iPhonu JavaScript nespustí.
