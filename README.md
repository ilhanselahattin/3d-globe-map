# 3D globe map: a free Claude skill

Turn a table into an interactive 3D globe. You get one HTML file that opens in any modern browser. No API key, no account, no paid map service.

![Trade routes on a dark globe](docs/routes.png)

| Country values | Offices and flights |
|---|---|
| ![Countries coloured by value](docs/countries.png) | ![Offices and flights on a light globe](docs/offices.png) |

- **Routes:** trade, shipping, flights, supply chains. Click a place to see where its routes go, and follow one along its way.
- **Places:** offices, customers, trips, projects, with icons and sizes.
- **Countries:** any number per country, with a legend and a year slider.
- **Accurate:** misplaced, swapped and duplicate coordinates stop the build. Missing city coordinates are looked up. Sea routes go over water.
- **Clear:** shared routes merge into one line, and a minimal dark or light design keeps the data in front.
- **Yours:** search, data table, CSV download, GeoJSON for QGIS, any language, phone layout.

The pictures show invented example data.

## Install

In Claude Code:

```
/plugin marketplace add ilhanselahattin/3d-globe-map
/plugin install globesmith@3d-globe-map
```

In any agent that reads skills:

```
npx skills add ilhanselahattin/3d-globe-map
```

Then ask in your own words:

- "Put the routes in ports.xlsx on a 3D globe."
- "Make a 3D world map of our offices, in our colours."
- "Show renewable energy by country on a globe, with a year slider."

## Use it without an agent

You need Node 20 or later.

```
cd plugin/skills/3d-globe-map/template
npm install
npm run all
```

Open `globe.html`. To use your own data, change the files in `data/` and run `npm run all` again. [SKILL.md](plugin/skills/3d-globe-map/SKILL.md) describes the columns and settings. More samples are in [examples](plugin/skills/3d-globe-map/examples).

## Limits

- The check cannot tell that a point is the wrong place inside the right country. Compare your points with a second source.
- Calculated sea routes are shortest paths, not the tracks of real ships. Road and rail need your own lines. Without them, they are drawn as arcs.
- Hill shading, and streets if you turn them on, load from the internet. Everything else is in the file.

## Sources and license

Map engine: [MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js). Coast and borders: [Natural Earth](https://www.naturalearthdata.com/) through [world-atlas](https://github.com/topojson/world-atlas). City coordinates: [GeoNames](https://www.geonames.org/) (CC BY 4.0) through all-the-cities. Sea network: Eurostat SeaRoute through searoute-js. Relief: [Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/). Optional streets: [OpenFreeMap](https://openfreemap.org/), OpenMapTiles, OpenStreetMap contributors. Typeface: Outfit (OFL).

The code is under the MIT license, see `LICENSE`.

## Türkçe

Yer, rota veya ülke verisini, tarayıcıda açılan etkileşimli bir 3 boyutlu dünyaya çevirir. Ücretsizdir; hesap, API anahtarı veya ücretli harita servisi istemez. Eksik şehir koordinatlarını bulur, deniz rotalarını su üzerinden hesaplar ve yanlış yere düşen noktaları sayfa kurulmadan yakalar.

Kurmak için yukarıdaki iki satırı Claude Code'a yaz, sonra isteğini kendi cümlenle söyle: "Bu tablodaki rotaları 3 boyutlu dünyada göster."
