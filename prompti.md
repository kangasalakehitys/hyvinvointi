# Palvelukuvaus
Rakenna GitHubiin verkkosivusto, joka toimii myös mobiililaitteilla ja tukee Kangasalan kaupungin hyvinvointityötä. Sivusto näyttää valittuja hyvinvointi-indikaattoreita ja mahdollistaa Kangasalan hyvinvointityön kehittymisen seurannan vuositasolla.

Käytä indikaattoreiden, niiden ryhmittelyn, tietolähteiden, indikaattorinumeroiden, kohderyhmien ja tiedonhaun määrittelyyn liitteenä olevaa Word-tiedostoa. Word-tiedosto on ensisijainen lähde sille, mitä indikaattoreita palveluun tuodaan ja mistä niiden tiedot haetaan. Älä lisää uusia indikaattoreita tai muuta niiden määrittelyä ilman erillistä ohjetta.

Sivustolla tulee voida vertailla Kangasalan tietoja soveltuvin osin myös seuraaviin Tampereen kaupunkiseudun kuntiin:
•	Lempäälä
•	Nokia
•	Orivesi
•	Pirkkala
•	Tampere
•	Vesilahti
•	Ylöjärvi

Kaupungin omassa Excel-aineistossa on vain Kangasalan tietoja

Tee Word-tiedostossa automaattiseen tiedonhakuun määriteltyjen indikaattorien tiedonhausta automaattisesti päivittyvää. Käytä aina uusinta saatavilla olevaa tietoa ja säilytä aiempien vuosien tiedot aikasarjoja varten

Kaupungin omat tiedot, Nyssen tiedot ja muut Word-tiedostossa käsin päivitettäviksi määritellyt tiedot tuodaan Excelin kautta. Näitä tietoja ei haeta automaattisesti verkosta.
Rakenna palvelu siten, että uusia tietolähteitä ja indikaattoreita voidaan tarvittaessa lisätä myöhemmin ilman, että koko palvelun rakennetta täytyy muuttaa.

Jos automaattisesti haettavaa tietoa ei saada Word-tiedostossa määritellystä lähteestä tai määritellyllä rajauksella luotettavasti, älä päättele, arvioi tai hae korvaavaa tietoa muualta, vaan jätä tieto puuttuvaksi ja ilmoita siitä.

Hyvinvointityön verkkosivusto kaupungin sivuilla löytyy osoitteesta:
https://www.kangasala.fi/koe-viihdy-ja-ela/hyvinvoinnin-ja-terveyden-edistaminen/

## Sivuston visuaalinen ilme
Käytä visuaalisena ilmeenä Kangasalan brändi-ilmettä. Tee sivustosta ammattimainen ja organisaation näköinen.

Käytä julkaisussa tyylikkäästi ja Kangasalan ilmeeseen sopivasti valokuvia @Photos/images-kansiosta. Voit lisäksi käyttää Kangasalan hyvinvointityön verkkosivujen teemaan sopivia valokuvia.

Myös @Documents/Hyvinvointityon-vuosiraportti-2025-2.pdf sisältää valokuvia, joita voi käyttää, jos niiden laatu on riittävä.

Voit käyttää valokuvia ja indikaattoreita samalla sivulla, jotta sivut eivät koostu pelkästään indikaattoreista ja kokonaisuus säilyy kiinnostavana ja luettavana.

Käytä indikaattorisivuilla kahden tai kolmen palstan rakennetta muilla kuin mobiilinäytöillä.

## Indikaattorien esittäminen
Muodosta sivuston yläluokat, alateemat ja niiden alle kuuluvat indikaattorit liitteenä olevan Word-tiedoston @HYTE_indikaattorit_alateemoittain_suomi.docx mukaisesti.
Jokainen alateema on omassa taulukossaan. Tyhjä tietolähde tarkoittaa, ettei lähdettä ole vielä vahvistettu käytettävissä olevassa aineistossa.

Pidä jokaisella sivulla yläluokkavalikko näkyvissä, jotta käyttäjä voi helposti siirtyä luokasta toiseen.

Näytä yläluokan kaikki indikaattorit samalla sivulla, jotta käyttäjä saa kokonaisuudesta hyvän käsityksen.

Esitä indikaattorit pääosin pylväsdiagrammeina, jos se soveltuu kyseiseen tietoon. Näytä aikasarja silloin, kun tietoa on saatavilla usealta vuodelta.
Tuo mukaan lyhyt, aineistoon perustuva yhteenveto indikaattorin kehityksestä. Älä tee syy-seurauspäätelmiä tai muita tulkintoja, joita aineisto ei tue.

## Tietojen päivitys

Palvelussa on kaksi päivitystapaa:
1. Automaattisesti päivitettävät tiedot
Hae tiedot automaattisesti niiden indikaattorien osalta, joille Word-tiedostossa on määritelty automaattisesti hyödynnettävä tietolähde ja tiedonhakua varten tarvittavat tiedot.
Noudata Word-tiedostossa määriteltyjä:
•	tietolähteitä
•	indikaattorinumeroita
•	alueita
•	kohde- ja ikäryhmiä
•	muita tiedonhaun rajauksia.
Käytä uusinta saatavilla olevaa tietoa ja tuo mahdollisuuksien mukaan myös aiemmat vuodet aikasarjaa varten.

2. Excelillä päivitettävät tiedot
Hae kaupungin omat tiedot, Nyssen tiedot ja muut Word-tiedostossa käsin päivitettäviksi määritellyt tiedot tiedostosta:
@data\hyte_data_kangasala.xlsx
Excelissä on vain Kangasalan tietoja.
Lue Excel-tiedosto seuraavasti:
•	Kunta = kuntavalinta
•	Alakategoria = indikaattorin nimi
•	Vuosi = ajanjakso/x-akseli
•	Arvo = kuvaajassa näytettävä y-arvo.
Mahdollista myös omien tietojen lukeminen suoraan GitHubista. Excel voidaan tarvittaessa tallentaa GitHubiin, josta palvelu lukee tiedot verkkosivulle.

Excel-tiedoston päivittämisen tulee päivittää palvelussa näkyvät tiedot ilman, että verkkosivuston rakennetta tai koodia tarvitsee muuttaa.

Tietojen laadunvarmistus
Tarkista tiedonhaussa, että:
•	haettava indikaattori vastaa Word-tiedostossa määriteltyä indikaattoria
•	alue, kohderyhmä, ikäryhmä ja yksikkö ovat oikein
•	käytetään uusinta saatavilla olevaa tietoa
•	aiemmat vuosiarvot säilyvät aikasarjassa
•	samaa tietoa ei haeta tai tallenneta tarpeettomasti useaan kertaan
•	puuttuvia tietoja ei korvata arvioilla tai oletuksilla

Jos Word-tiedoston tietolähde tai hakuohje ei riitä tiedon luotettavaan hakemiseen, merkitse kyseinen indikaattori tarkistettavaksi sen sijaan, että valitsisit itse toisen tietolähteen.

## Aineiston lataaminen
Tuo palveluun:
1.	nappi, jolla voi ladata palvelun materiaalin PPTX-muodossa
2.	nappi, jolla voi ladata kaikki indikaattoritulokset XLSX-muodossa.
XLSX-tiedostossa säilytetään mahdollisuuksien mukaan ainakin indikaattorin nimi, arvo, yksikkö, vuosi, alue ja tietolähde.

## Saateteksti etusivulle
Hyvinvoinnin ja terveyden edistäminen

Miten kangasalaiset voivat ja miten hyvinvointi kehittyy? Tälle sivustolle on koottu keskeisiä indikaattoreita, joiden avulla voidaan seurata asukkaiden hyvinvointia, terveyttä ja arjen olosuhteita.

Indikaattorit ovat osa Kangasalan kaupungin lakisääteistä hyvinvoinnin ja terveyden edistämisen raportointia. Tietoa hyödynnetään kaupungin hyvinvointityön suunnittelussa, seurannassa ja arvioinnissa.

Tuloksia voi tarkastella eri vuosilta ja soveltuvin osin verrata Kangasalan tilannetta Tampereen kaupunkiseudun muihin kuntiin.

