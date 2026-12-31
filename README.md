# route-globe

Turn a table of places and routes into an interactive 3D globe. You get one HTML file that opens in any modern browser.

- Rotate, tilt and zoom. The coast, borders and routes are vectors, so they stay sharp.
- Click a place to see its routes and distances. Click a route to follow it.
- Read, search and download the data in the page.
- Coordinates are checked before the page is built: swapped or duplicate coordinates, route ends away from their place, sea routes over land and impossible distances.
- Export to GeoJSON for QGIS.

`docs/index.html` is a built example. Its sea route is hand-drawn and only shows how the tool works.

## Use it with Claude Code

```
/plugin marketplace add ilhanselahattin/route-globe
/plugin install route-globe@route-globe
```

Then ask, for example: "Put the routes in ports.xlsx on a 3D globe."

You can also copy `skills/route-globe` to `~/.claude/skills/`.

## Use it without Claude

You need Node 20 or later.

```
cd skills/route-globe/template
npm install
npm run all
```

Open `globe.html`. To use your own data, change the files in `data/` and run `npm run all` again. `SKILL.md` describes the columns. `node export.js` writes the GeoJSON files for QGIS.

## Limits

- The check cannot tell that a valid coordinate is the wrong place. Compare your points with a second source.
- The tool draws the lines you give it. It does not calculate sea, road or rail routes. A route without a line is drawn as a great circle.
- Hill shading loads from the internet. Everything else is in the file.

## Sources and license

Map engine: [MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js) (BSD-3-Clause). Coast and borders: [Natural Earth](https://www.naturalearthdata.com/) through [world-atlas](https://github.com/topojson/world-atlas). Relief: [Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/).

Code: MIT, see `LICENSE`.

## Türkçe

Yer ve rota tablosunu, tarayıcıda açılan etkileşimli bir 3 boyutlu dünyaya çevirir. Bir yere tıklayınca oradan giden rotalar ve mesafeler görünür, rota takip edilebilir, veriler tablo olarak indirilebilir. Sayfa kurulmadan önce koordinatlar denetlenir. Kendi verin için `skills/route-globe/template/data/` içindeki dosyaları değiştirip `npm run all` komutunu çalıştır.
