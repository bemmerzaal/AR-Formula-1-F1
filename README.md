# AR Formula 1

Acht bekende F1-inhaalacties als interactieve 3D-scènes in three.js, ook te bekijken in AR: los op de grond of op een geprint vel.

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

Controleer daarna de rijlijnen met `node tools/botsingen.mjs`. Een regel met `BOTST` betekent dat twee auto's elkaar raken.

## Goed om te weten

- Baanvorm, afstanden en snelheden zijn op het oog geschat uit videobeelden.
- Sponsors en reclameborden zijn verzonnen.
- De QR-code op het AR-vel verwijst naar het adres in `ar_vel.js` (`ADRES`). Pas dat aan als je de pagina zelf host.

Beelden als bron: [Best of 2014 - 2021: Incredible overtakes](https://www.formula1.com/en/video/best-of-2014-2021-incredible-overtakes.1723827949130419757) op F1.com.
