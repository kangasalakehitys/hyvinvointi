# Kangasalan hyvinvointityön indikaattorit

Staattinen verkkosivusto (GitHub Pages), joka näyttää Kangasalan hyvinvoinnin ja terveyden edistämisen indikaattorit ja vertaa niitä soveltuvin osin Tampereen kaupunkiseudun kuntiin (Lempäälä, Nokia, Orivesi, Pirkkala, Tampere, Vesilahti, Ylöjärvi) sekä koko maahan.

Indikaattorit, niiden ryhmittely ja tietolähteet noudattavat tiedostoa `HYTE_indikaattorit_alateemoittain_suomi-new.docx` (palvelukuvaus: `prompti.md`).

- `index.html` on etusivu. Siinä ovat saateteksti, väestön tunnusluvut, yläluokat ja tietojen tila.
- `indikaattorit.html#<yläluokka>` näyttää yläluokan kaikki alateemat samalla sivulla. Jokaisella alateemalla on oma tulostaulukko ja indikaattorikortit. Yläluokkavalikko pysyy näkyvissä.
- **Lataa PPTX** luo selaimessa brändätyn esityksen yläluokittain. Yhdellä dialla on aina neljä indikaattoria (vajaa dia vain yläluokan lopussa). Väestö, TEAviisarin kooste ja prosessi-indikaattorien taulukot ovat omilla dioillaan.
- **Lataa XLSX** tallentaa kaikki tulokset. Jokaisella rivillä on yläluokka, alateema, indikaattori, ryhmä, alue, vuosi, arvo, yksikkö ja tietolähde. Lisäksi tiedostossa ovat yhteenveto, väestö ja tietojen tila.
- Jokaisen kaavion voi ladata PNG-, JPG-, SVG- ja CSV-muodossa.

## Yläluokat

1. Väestö ja hyvinvoinnin yleiskuva
2. Painopiste 1: Hyvinvointia ja terveyttä edistävät valinnat
3. Painopiste 2: Osallisuus, yhteenkuuluvuus ja yhteisöllisyys
4. Painopiste 3: Arjen turvallisuus ja hyvinvointia tukevat elinympäristöt
5. Painopiste 4: Turvallinen ja kestävä liikkuminen
6. HYTE-kerroin (alateemat: HYTE-kerroin tunnusluvut, Prosessi-indikaattorit, Tulosindikaattorit)

Vanhat osoitteet `#hyte-tunnusluvut`, `#hyte-prosessi` ja `#hyte-tulos` avaavat HYTE-kerroin-sivun (configin `aliases`).

## Näyttämisen säännöt

- Aikasarjat näytetään vuodesta 2023 alkaen (`config/indicators.json` → `startYear`). Poikkeus on Kangasalan väkiluku, joka näytetään vuodesta 1972. Datatiedostoissa vanhemmat vuodet säilyvät.
- Jos Kangasalan tietoa ei ole vuodesta 2023 alkaen, näytetään Pirkanmaan tieto (`fallbackRegion`) ja se merkitään kortille. Pirkanmaan tieto ei ole mukana Kangasalan muutoslaskureissa.
- Jos Pirkanmaankaan tietoa ei ole, indikaattori näkyy puuttuvana.
- Seutuvertailun sijoitus kirjoitetaan yhteenvetoon vain, kun Kangasala on sijoilla 1–4 (`assets/js/analysis.js` → `WORST_RANK_SHOWN`).

## Tietolähteet

| Lähde | Mitä | Skripti → tiedosto |
|---|---|---|
| Sotkanet (THL) REST API | Wordin Sotkanet-indikaattorit, mukaan lukien TEAviisarin toimialapisteet ja HYTE-kerroin | `fetch-sotkanet.mjs` → `data/sotkanet.json` |
| Tilastokeskus 11re | Väestö ikäryhmittäin (koko väestö, 0–17, 18–64 ja 65+): lukumäärä ja osuus | `fetch-statfin.mjs` → `data/vaesto.json` |
| Tilastokeskus 14wx | Väestöennuste 2024 ikäryhmittäin (koko väestö, 0–17, 18–64 ja 65+) vuoteen 2045 | `fetch-ennuste.mjs` → `data/ennuste.json` |
| Tilastokeskus 12qh | Tieliikenneonnettomuuksissa loukkaantuneet, vakavasti loukkaantuneet ja kuolleet | `fetch-tieliikenne.mjs` → `data/tieliikenne.json` |
| LIPAS API v2 | Liikuntareittien pituus km (toiminnassa olevat reittimäiset paikat, LineString-geometriat) | `fetch-lipas.mjs` → `data/lipas.json` |
| Liiteri (SYKE) | Lähivirkistysalueiden saavutettavuus, enintään 300 m, % | `fetch-liiteri.mjs` → `data/liiteri.json` |
| Kuntaliitto | Hyvinvointi-indikaattori, kunnan kokonaispiste (julkinen Power BI -visualisointi) | `fetch-kuntaliitto.mjs` → `data/kuntaliitto.json` |
| Pirkanmaan hyvinvointialue | Turvallisuuskysely (PDF): "Elämäni on turvallista" ja "Asuinalueeni on turvallinen" | `fetch-pirha.mjs` → `data/pirha.json` |
| TEAviisari (THL) | Kuntajohdon osallisuuspisteet; kevyen liikenteen väylät, metriä/asukas ja pisteet | `fetch-teaviisari.mjs` → `data/teaviisari.json` |
| THL Kouluterveyskyselyn tulospalvelu (Tableau, CSV-vienti) | Nukkuu arkisin vähintään 8 tuntia (summaindikaattori) | `fetch-thl-ktk.mjs` → `data/thl-ktk.json` |
| Kaupungin oma Excel | Kaupungin omat tilastot, Nysse ja kaupungin paikkatieto | `data/hyte_data_kangasala.xlsx` (luetaan selaimessa) |

## Päivitys

Rajapintatiedot päivitetään vain pyydettäessä. Ajastettua päivitystä ei ole. Päivityksen voi ajaa omalla koneella tai GitHubissa: Actions → "Päivitä indikaattoritiedot" → Run workflow (`.github/workflows/update.yml`). Päivitys omalla koneella:

```bash
npm install         # kerran (pdfjs-dist Pirhan PDF:n lukemiseen)
npm run update      # kaikki lähteet; tai esim. node scripts/update.mjs sotkanet lipas
git add data && git commit -m "Tietojen päivitys" && git push
```

Laadunvarmistus toimii näin:

- Uudet vuodet yhdistetään aiempiin, joten aikasarja säilyy. Esimerkiksi LIPAS kertoo vain nykytilan, joten jokainen ajo tallentaa hakuvuoden arvon.
- Jos lähde ei vastaa, sen vanha tiedosto jää ennalleen, ja virhe kirjataan `data/meta.json`-tiedostoon.
- `data/quality.json` listaa jokaisen indikaattorin tilan: `ok`, `korvattu` (Pirkanmaan tieto), `puuttuu` tai `tarkistettava`.
- Puuttuvaa tietoa ei korvata arvioilla. Ainoa korvaava tieto on saman indikaattorin Pirkanmaan arvo samasta lähteestä.

**Oma Excel** luetaan selaimessa suoraan repon `data/`-kansiosta. Kun Exceliä päivitetään, riittää commit ja push. Sarakkeiden merkitys:

- `Kunta`
- `Kategoria`
- `Alakategoria` (= indikaattorin nimi)
- `Vuosi` (x-akseli)
- `Arvo` (y-akseli)

Indikaattori löytää rivinsä `Alakategoria`-nimen perusteella: configin `variants[].excel` ja Excelin `Alakategoria` vertaillaan kirjainkoosta riippumatta. `Vastuutaho`-saraketta ei näytetä sivulla eikä latauksissa. Excelin voi lukea myös toisesta GitHub-osoitteesta: vaihda `config/indicators.json` → `ownData.url` (esim. `https://raw.githubusercontent.com/<org>/<repo>/main/data/hyte_data_kangasala.xlsx`).

## Uuden indikaattorin lisääminen

Kaikki määritykset ovat tiedostossa `config/indicators.json`: `categories[].sections[].indicators[]`.

- **Sotkanet:** lisää alateemaan rivi `{ "id", "title", "source": "sotkanet", "unit", "better", "sourceText", "variants": [{ "label": "8.–9. lk", "id": 1234 }] }` ja aja `npm run update`.
- **Oma tieto (Excel):** lisää rivi, jossa on `"source": "excel"` ja `"variants": [{ "label": "", "excel": "<Alakategoria>" }]`, ja lisää Exceliin rivit samalla Alakategoria-nimellä.
- **Uusi tietolähde:** tee `scripts/fetch-<lähde>.mjs`, joka kirjoittaa muodon `{ indicators: { <avain>: { values: { <alue>: { <vuosi>: arvo } } } } }`. Lisää se sitten `scripts/update.mjs`-tiedoston `SOURCES`-listaan ja `config/indicators.json` → `sources`-karttaan.
- **Uusi alateema tai yläluokka:** lisää se `categories`- tai `sections`-listaan. Erityisnäkymät valitaan `type`-kentällä: `population`, `tea`, `kpi` tai `process`.

## Tarkistettavat ja puuttuvat tiedot (tilanne 1.12.2026)

- **Tupakointi, humalahakuinen juominen ja alkoholin liikakäyttö (20–64 v ja 65+):** Sotkanetissa ei ole Kangasalan tietoa vuodesta 2023 alkaen, joten näytetään Pirkanmaan tieto.
- **Lähivirkistysalueiden saavutettavuus (Liiteri):** uusin tieto on vuodelta 2018, joten indikaattori näkyy puuttuvana.
- **Pysäkkietäisyys (enintään 1 km):** Excelissä ei vielä ole rivejä tällä Alakategoria-nimellä.
- **Kevyen liikenteen väylät:** koko maalle TEAviisari julkaisee vain pisteet, ei metrejä asukasta kohti.
- **Excel-nimikytkennät, jotka ovat tulkintoja ja kannattaa tarkistaa:**
  - Joukkoliikenteen käyttäjämäärät → "Joukkoliikenteen matkamäärät"
  - Harrastamisen malliin osallistuneita lapsia/nuoria → "Harrastamisen mallin kerhoihin osallistuneet lapset ja nuoret"
  - Yhteisöllisyyttä ja osallisuutta edistävät avustukset → "Avustetut yhdistykset (…)"
- **Kuntaliiton luku** luetaan julkisen Power BI -raportin kyselyrajapinnasta. Se ei ole virallinen avoin rajapinta, joten jos raportin rakenne muuttuu, tieto merkitään tarkistettavaksi.

## Paikallinen esikatselu

```bash
npm run serve   # → http://localhost:8080
```

Century Gothic -fonttia ei julkaista (lisenssi). Sivusto käyttää Century Gothicia, jos se on asennettu käyttäjän koneelle, ja muuten Questrial-fonttia.
