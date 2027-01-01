# AR Formula 1

Twaalf bekende F1-inhaalacties als interactieve 3D-scènes in three.js, ook te bekijken in AR: los op de grond of op een geprint vel.

| Scène | Actie |
|---|---|
| Silverstone 2014 | Vettel – Alonso |
| Spa 2015 | Verstappen – Nasr |
| Interlagos 2016 | Verstappen – Rosberg (regen) |
| Bakoe 2017 | Ricciardo langs Massa, Stroll en Hülkenberg |
| Shanghai 2018 | Ricciardo – Bottas |
| Interlagos 2019 | Verstappen – Hamilton |
| Sakhir 2020 | Russell – Bottas (nacht) |
| Monza 2021 | Norris – Leclerc |
| Spielberg 2019 | Verstappen – Leclerc |
| Abu Dhabi 2021 | Verstappen – Hamilton (nacht) |
| Imola 2025 | Verstappen – Piastri |
| Boedapest 2026 | Verstappen – Hamilton |

Live: https://bemmerzaal.github.io/AR-Formula-1-F1/ (elke push naar `main` wordt automatisch gepubliceerd)

## Starten

Er is geen buildstap. Start een lokale server in deze map:

```sh
python3 -m http.server 8000
```

Open daarna http://localhost:8000. De camera voor AR werkt alleen via https of op localhost. three.js, de lettertypes en de QR-code komen van een CDN, dus je hebt internet nodig.

## Bestanden

| Bestand | Inhoud |
|---|---|
| `index.html` | Pagina, renderer, materialen, auto's, effecten, camera en het wisselen van scènes |
| `autos.js` | Red Bull en Toro Rosso per jaar: vorm per reglementperiode, kleuren en opschriften per seizoen |
| `scenes.js` | Per actie: baanvorm, tempo, rijlijnen, auto's, lucht en omgeving |
| `ar.js`, `ar.css` | AR-modus en bediening |
| `ar_grond.js` | Volgen van de vloer zonder vel |
| `ar_zoek.js` | Herkennen van het geprinte vel |
| `ar_vel.js` | Het vel zelf, als SVG en PDF |
| `tools/botsingen.mjs` | Controleert of auto's in een scène niet door elkaar rijden |

## Een scène aanpassen of toevoegen

Voeg een blok toe aan `window.SCENES` in `scenes.js`:

- `baan`: `['-', meters]` is recht, `['L' of 'R', straal, graden]` is een bocht
- `tempo`: snelheid in m/s per punt op de baan
- `autos`: per auto de afstand tot de referentieauto (`gat`) en de plek op de baan (`n`, links is positief)

`verf: ['rb', ...]` of `['str', ...]` kiest een Red Bull of Toro Rosso. Vorm en kleuren volgen dan uit `jaar`. Getekende seizoenen: Red Bull 2014, 2016 t/m 2019, 2021, 2025 en 2026, Toro Rosso 2015.

Controleer daarna de rijlijnen met `node tools/botsingen.mjs`. Een regel met `BOTST` betekent dat twee auto's elkaar raken.

## Goed om te weten

- Baanvorm, afstanden en snelheden zijn op het oog geschat uit videobeelden.
- Spielberg, Abu Dhabi, Imola en Boedapest zijn nagebouwd uit wedstrijdverslagen en telemetrie in artikelen, niet uit de beelden zelf.
- De Red Bulls en de Toro Rosso van 2015 zijn per jaar nagetekend op foto's, met de echte teamkleuren en sponsornamen. Alles is in code getekend, zonder logobestanden, foto's of 3D-modellen van anderen. Namen en merken zijn van hun eigenaren; deze app is niet verbonden aan Red Bull, de sponsors of Formula 1.
- Bij de andere teams en op de reclameborden zijn de sponsors verzonnen.
- De QR-code op het AR-vel verwijst naar het adres in `ar_vel.js` (`ADRES`). Pas dat aan als je de pagina zelf host.

Beelden als bron: [Best of 2014 - 2021: Incredible overtakes](https://www.formula1.com/en/video/best-of-2014-2021-incredible-overtakes.1723827949130419757) op F1.com.

Bronnen voor de vier nieuwste acties:
- Imola 2025: [video](https://www.formula1.com/en/video/2025-emilia-romagna-grand-prix-verstappen-takes-the-lead-on-the-race-start-with-stunning-move-on-piastri.1832464325975929447), [telemetrie](https://www.motorsport.com/f1/news/analysis-verstappen-impressive-overtake-piastri-imola-f1-gp/10724412/), [analyse](https://www.the-race.com/formula-1/what-piastri-shouldve-done-against-verstappens-win-or-bin-move)
- Boedapest 2026: [video](https://www.formula1.com/en/video/2026-hungarian-grand-prix-verstappen-breathtaking-overtake-on-hamilton.1871784821247212824), [verslag](https://www.gpblog.com/en/news/verstappens-stunning-overtake-leaves-hamilton-helpless)
- Spielberg 2019: [video](https://www.formula1.com/en/video/austrian-gp-contact-as-verstappen-passes-leclerc-for-the-lead.6060939848001), [oordeel stewards](https://www.formula1.com/en/latest/article/verstappen-keeps-austrian-grand-prix-victory-after-stewards-investigation.63E1CoX0wclcdgYxfBsnPn)
- Abu Dhabi 2021: [video](https://www.formula1.com/en/video/2021-abu-dhabi-grand-prix-verstappen-overtakes-hamilton-in-epic-last-lap-to-win-formula-1-world-championship.1718951895219638541), [verslag](https://www.formula1.com/en/latest/article/explained-understanding-one-of-the-most-chaotic-controversial-title.4B98awxwP7JPgBWxIt5KnL)

Foto's als voorbeeld voor de auto's (Wikimedia Commons, alleen bekeken, niet overgenomen):
- [Toro Rosso STR10, 2015](https://commons.wikimedia.org/wiki/Category:Toro_Rosso_STR10_of_Max_Verstappen)
- Red Bull [RB10](https://commons.wikimedia.org/wiki/Category:Red_Bull_RB10), [RB12](https://commons.wikimedia.org/wiki/Category:Red_Bull_RB12_of_Max_Verstappen), [RB13](https://commons.wikimedia.org/wiki/Category:Red_Bull_RB13), [RB14](https://commons.wikimedia.org/wiki/Category:Red_Bull_RB14), [RB15](https://commons.wikimedia.org/wiki/Category:Red_Bull_RB15_of_Max_Verstappen), [RB16B](https://commons.wikimedia.org/wiki/Category:Red_Bull_RB16B_of_Max_Verstappen), [RB21](https://commons.wikimedia.org/wiki/Category:Red_Bull_RB21_of_Max_Verstappen) en [RB22](https://commons.wikimedia.org/wiki/Category:Red_Bull_Racing_RB22_of_Max_Verstappen)
