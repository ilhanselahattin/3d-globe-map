# 3D globe map: a free Claude skill

Show your data on a globe that people can rotate, zoom and click. Turn a table into an interactive 3D globe. You get one HTML file that opens in any modern browser. No API key, no account, no paid map service.

![Trade routes on a dark globe](docs/routes.png)

| Country values | Offices and flights | Events by year |
|---|---|---|
| ![Countries coloured by value](docs/countries.png) | ![Offices and flights on a light globe](docs/offices.png) | ![Earthquakes as dots on a dark globe](docs/events.png) |

- **Routes:** trade, shipping, flights, supply chains. Click a place to see where its routes go, and follow one along its way.
- **Places and events:** offices, customers, trips, earthquakes, with icons and sizes. Thousands of points stay fast.
- **Countries and regions:** any number per country, province or state, with a legend.
- **Time:** a year slider with a play button.
- **Your file as it is:** CSV or Excel. Common column names are recognised, and Claude converts the rest.
- **Accurate:** misplaced, swapped and duplicate coordinates stop the build. Missing city coordinates are looked up. Sea routes go over water.
- **Clear:** shared routes merge into one line, and the map stays behind the data.
- **Your look:** describe a style or show a picture. Claude turns it into colours, surface, typeface, lines and panel.
- **Yours:** search, data table, CSV download, GeoJSON for QGIS, phone layout, country names in any language.

The same engine in six looks:

![Six globe designs: old atlas, neon, satellite, 3D bars, night lights and white dots](docs/looks.jpg)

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
- "Make my trips into a globe that looks like this picture."
- "Show renewable energy by country on a globe, with a year slider."
- "Here is a list of earthquakes. Make a globe I can play year by year."
- "Colour the states of my GeoJSON by sales."

Not sure what you want? Give Claude the table and say "What could I show with this?" It looks at your data, suggests two or three ideas, recommends one and builds a first version.

## Use it without an agent

You need Node 20 or later.

```
cd plugin/skills/3d-globe-map/template
npm install
npm run all
```

Open `globe.html`. To use your own data, change the files in `data/` and run `npm run all` again. [SKILL.md](plugin/skills/3d-globe-map/SKILL.md) describes the steps, and [references](plugin/skills/3d-globe-map/references) the columns, settings and looks. More samples are in [examples](plugin/skills/3d-globe-map/examples).

## When to use something else

For one city or one country, a flat map is clearer. For driving directions or spatial analysis, use a routing service or QGIS. For an exact ranking, use a bar chart.

## Limits

- The check cannot tell that a point is the wrong place inside the right country. Compare your points with a second source.
- Calculated sea routes are shortest paths, not the tracks of real ships. Road and rail need your own lines. Without them, they are drawn as arcs.
- Hill shading, and streets if you turn them on, load from the internet. Everything else is in the file.

## Sources and license

Map engine: [MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js). Coast and borders: [Natural Earth](https://www.naturalearthdata.com/) through [world-atlas](https://github.com/topojson/world-atlas). City coordinates: [GeoNames](https://www.geonames.org/) (CC BY 4.0) through all-the-cities. Sea network: Eurostat SeaRoute through searoute-js. Relief: [Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/). Optional streets: [OpenFreeMap](https://openfreemap.org/), OpenMapTiles, OpenStreetMap contributors. Typeface: Outfit (OFL). Optional satellite and night pictures: NASA, through [three-globe](https://github.com/vasturiano/three-globe).

The code is under the MIT license, see `LICENSE`.

## Türkçe

Yer, rota veya ülke verisini, tarayıcıda açılan etkileşimli bir 3 boyutlu dünyaya çevirir. Ücretsizdir; hesap, API anahtarı veya ücretli harita servisi istemez. Eksik şehir koordinatlarını bulur, deniz rotalarını su üzerinden hesaplar ve yanlış yere düşen noktaları sayfa kurulmadan yakalar. Görünüm sana bağlıdır: istediğin tarzı anlat veya örnek bir görsel göster.

Kurmak için yukarıdaki iki satırı Claude Code'a yaz, sonra isteğini kendi cümlenle söyle: "Bu tablodaki rotaları 3 boyutlu dünyada göster." Ne istediğinden emin değilsen tabloyu ver ve "Bununla ne gösterebilirim?" diye sor.
