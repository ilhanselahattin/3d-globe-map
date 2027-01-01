---
name: 3d-globe-map
description: Build an interactive 3D globe or 3D world map from the user's own data (CSV, Excel, GeoJSON or a list in the chat) as one free, self-contained HTML file with no API key and no paid map service. Use for a 3D globe, 3D earth, spinning globe, world map, route map, flow map, trade routes, shipping lanes, sea routes, flight map, supply chain map, travel map, office or customer map, data by country or region (choropleth), earthquakes or other events over time, or any request to show places, connections or values on a globe that people can rotate, zoom, click and follow. Checks coordinates, finds missing ones, calculates sea routes over water, and takes its look from the user's description, brand or reference image (minimal, neon, vintage atlas, satellite, dotted, 3D bars). Works in any language. Also use when someone asks for a dünya haritası, 3B dünya, rota haritası, mapa mundi 3D, globe terrestre 3D or 3D-Weltkarte.
---

# 3D globe map

Turn a table into one HTML file with a 3D globe. The code in `template/` is a tested engine, not a fixed design. The user decides what the globe shows and how it looks. Most wishes are settings. Change the code for the rest.

Everything here is free: no account, key, paid tiles or server. Never suggest a paid map service, unless the user asks for one.

## Choose what to show

| The user has | Fill in | Result |
|---|---|---|
| Places (offices, sites, trips, schools) | `points` | Dots with icons. A `value` sets their size |
| Many events (earthquakes, sightings, sales) | `points` with `value` and `year` | Sized dots. Tested with 8,000 |
| Connections (trade, flights, shipping, migration) | `points`, `routes` | Lines on the surface, or raised arcs. Click a place to see where it leads, follow a route |
| A number per country | `countries` | Coloured countries with a legend |
| A number per province, state or other area | `regions`, `regions.geojson` | Coloured areas on the same globe |
| Any of these by year | a `year` column | A year slider with a play button |

They can be combined, but a globe should answer one question. Leave out what does not serve it.

A flat map is better when everything is in one city or country, or when people must compare the whole world at once. Say so before you build, and build the globe if the user still wants it.

## Steps

1. Read the user's data. Work out the question the globe answers, its language and who will look at it. Look for wishes about the look too: words, a brand, a link, a picture. If one of these is unclear, choose the most likely answer and say so. Ask only if there is no data and no topic.
2. Copy `template/` to a new folder. Run `npm install` there (Node 20 or later).
3. Replace the samples in `data/` with the user's data. It can be CSV files or one Excel file with sheets named `points`, `routes`, `countries` and `regions`. If their table has another form, rewrite it to these columns with a script, and check that no row got lost. Delete the files you do not use. Leave the user's originals as they are.
4. Set the look. See "Look".
5. Run `npm run all`. It converts the data, finds missing coordinates, calculates sea routes, checks everything and builds `globe.html`. It stops at errors. Fix the data, not the check.
6. Compare the coordinates with a second source. See "Accuracy".
7. Run `npm i --no-save playwright` and `node shots.js`, then look at every picture in `shots/`. See "Before you hand it over". Without a browser, say that you did not see the page.
8. Give the user the file, what you corrected, what you could not verify, and which lines are illustrative.

## Data

Each table is a CSV file (`points.csv`) or a sheet with that name in one `.xlsx` file. Common other column names work too, such as `lat`, `latitude`, `enlem`, `city` or `amount`.

CSV files may use comma, semicolon or tab. With semicolon or tab, a comma is read as the decimal mark. Only the columns in bold are required.

- `points`: **name**, id, type, country, lon, lat, value, text, url, year. Decimal degrees (WGS84). Without an `id`, the name is the id. Leave lon and lat empty for a city, and `locate.js` finds the city centre. It stops if a name could mean two cities. Give `country` whenever you can, because the check uses it. Codes and names both work (`DE`, `DEU`, `Germany`).
- `routes`: **from**, **to**, **mode**, km, value, text, source, year. `from` and `to` are point ids. Without `km`, the length of the line is used.
- `countries`: **country**, value, text, year.
- `regions`: **region**, value, text, year, with the shapes in `regions.geojson`. `region` is the `id` or `name` of a shape. Free shapes: geoBoundaries or Natural Earth admin 1. Simplify them to under about 3 MB, and name the source.
- `lines.geojson`: LineStrings with the properties `from`, `to` and `mode`, if you have real paths.
- `settings.json`: see below.

Where a route line comes from:

1. `lines.geojson`, if it has the route.
2. Modes with `"water": true`: the shortest way over water, through Suez and Panama, on the Eurostat sea network. It is not the track of a real ship.
3. All other routes: a raised great-circle arc. This is right for flights and for links without a path, such as money or migration. For road and rail it is only illustrative, and its length is not the travel distance. Get a real path (OSRM or Valhalla for roads) or say so in `sources`.

## Settings

`modes` is only needed with routes, and `types` only if places have a type.

```json
{
  "title": "Coffee on the move",
  "language": "en",
  "theme": "dark",
  "modes": { "sea": { "label": "Sea", "color": "#ff7a1a", "water": true }, "air": { "label": "Air", "color": "#58b6ff", "arc": true } },
  "types": { "port": { "label": "Port", "color": "#39ff6a", "icon": "port" } },
  "sources": "Who published the data, and when."
}
```

Optional:

- `theme`, `colors`, `look`: see "Look".
- `language`: any code. Country names follow it. The buttons are in English and Turkish. For another language, translate the words of `text.js` into `text`.
- `icon`: a name from `theme.js` (port, ship, truck, train, plane, capital, office, factory, home, star, camera, bolt, leaf, drop) or an SVG path on a 24 by 24 grid. Without one, the place is a dot.
- `pointUnit`, `routeUnit`: units of `value`. `pointRange`: `[4.5, 8]` gives the values of the smallest and largest dot. Use it when values do not start near zero, such as magnitudes. `countries`, also used for regions: `{ "label", "unit", "breaks", "colors" }`. Without `breaks`, each colour gets about the same number of countries.
- `distance`: `km`, `mi`, or `false` to hide distances where they mean nothing.
- `factor` in a mode: kg CO2e per `unit` (default `t`) and km. Never fill in a factor from memory. Look up a published one and name its source and year in `sources`.
- `years`: `until` (default, adds up over time) or `exact`.
- `streets`: `true` adds roads and buildings from OpenFreeMap when people zoom in. Free, no key, needs internet.
- `relief`: `false` removes the hill shading. Without relief and streets, the page loads nothing from the internet.
- `coast`: `110m`, `50m` (default) or `10m`. Use `10m` if people zoom in to harbours. The file grows by about 3 MB.
- `view`: `{ "center": [lon, lat], "zoom": 2 }` for the first view. `motion`: `false` removes the moving lights.

## Accuracy

A wrong point looks convincing on a globe. Check before you style.

- `check.js` stops at places outside their country, swapped lon and lat, two places on one spot, lines that end away from their place, sea routes over land and impossible distances. Read its warnings too.
- It cannot see a wrong place inside the right country. Compare each point with a second source, such as OpenStreetMap, Wikidata or Natural Earth, and list those more than 1 km off. With more than 50 points, check all that matter most and a sample of the rest, and say how many you checked.
- Coordinates with two decimals can be 1 km off. Official port lists often have them. Move a port to its harbour and an airport to its runway, not to the city centre.
- City coordinates from `locate.js` are city centres. Do not use them for a port, factory or airport.
- Never invent a coordinate, distance or value. Leave it out and say so.
- Coarse coast data closes narrow straits and harbours. Look at a detailed map before you change a route because of a warning near a port.

## Readable lines

The template does this already. Keep it in every look.

- Routes that share a path become one line that gets wider, not a stack of lines.
- Lines are crisp and have an edge that separates them from the map. Use `glow` only if the user wants that look and there are few lines.
- Many arcs are thin and faint at rest. Hover or click brings a place's own routes forward and fades the rest.
- Give each mode one clearly different colour. Five modes are the most people can tell apart.
- For thousands of points, use one or two colours and give `value` and `year`, so that people can filter.
- With more than about 300 routes, group them or keep the largest, and say what you left out.

## Look

The look belongs to the user. Do not give everyone the same globe. Work in this order:

1. **They showed a picture, page or brand.** Look at it and write down what makes it look like that: background, globe surface, line style, point style, colours (take the hex values), typeface, panel shape and position, and mood. Turn each into a setting below. Take the style, not someone's logo, name or protected artwork.
2. **They described it in words.** Turn the words into the same list. "Like an old map" is paper colours, a serif typeface, dashed lines and sharp corners.
3. **They said nothing about it.** Choose a look that fits the topic and the audience, and say that it can be changed. `dark` and `light` are safe starts, not the answer to everything.

Build it, take the screenshots and compare them with the picture or the words, side by side. Fix what differs. If two looks are equally likely, build both. It takes a minute, and people choose more easily than they describe.

Start from the nearest `theme` and override it:

| `theme` | Look |
|---|---|
| `dark` | Quiet dark globe, glass panel |
| `light` | Pale blue sea, daylight |
| `atlas` | Paper, serif typeface, sharp corners |
| `neon` | Dotted land, glowing lines |
| `earth` | Satellite picture, stars |

- `colors`: any colour of `theme.js`: `sea`, `land`, `coast`, `border`, `grid`, `label`, `text`, `halo`, `casing`, `none`, `scale`. The colours of lines and points are in `modes` and `types`.
- `look.surface`: `plain`, `dots` (land as dots), `earth` or `night` (NASA pictures, run `npm i three-globe`), or the name of a 2:1 world picture in `data/`, such as `mars.jpg` or a hand-drawn map.
- `look.tiles`: a tile URL with `{z}/{x}/{y}` for sharper imagery. `look.tilesZoom` is its last zoom level. Check that it is free for this use, needs no key, and is credited in `sources`.
- `look.points`: `dot`, `glow` or `bar` (3D columns, height from `value`, scaled with `look.barHeight`).
- `look.lines`: `solid`, `glow` or `dashed`. `look.lineWidth`: 1 is normal.
- `look.panel`: `glass`, `solid`, `line`, `plain` or `none` (only the globe, for embedding). `look.side`: `left` or `right`. `look.radius`: corner radius in pixels.
- `look.font`: any variable typeface of fontsource.org. Run `npm i @fontsource-variable/<name>`. `atlas` needs `cormorant-garamond`.
- `look.ui`: `{ "ink", "mut", "panel", "accent", "space" }`, the panel colours and the background. `space` is a CSS background or `stars`.
- `look.labels`: `upper`, `normal` or `false`. `look.grid`, `look.borders`, `look.coast`: `false` hides them. `look.atmosphere`: 0 to 1. `look.base`: `dark` or `light`, if you turn a theme around.
- `data/style.css`: your own CSS, added last. Use it for the layout of the panel.

When settings are not enough, edit the copy of the template: `index.html` for the layout, `style.css`, `app.js` for the map layers and the panel. Charts, a story with steps, a logo or another arrangement are all fine. Keep the data checks, and keep the globe itself MapLibre, so that zoom, clicks and labels go on working. If the user names another engine (Three.js, globe.gl, Cesium, React), use it, and take only the data steps and the accuracy rules from here.

Whatever the look: text must be readable on its background (contrast of at least 4.5), lines must stand out from the surface, and colour must not be the only way to tell things apart.

## Before you hand it over

- The look matches what the user asked for or showed. Say what differs.
- First view: the whole globe is visible, and the places that matter face the viewer. If not, set `view`.
- Place, route and follow: labels are readable, lines start and end at their places, numbers match the source.
- Phone: nothing is cut off.
- Table: the number of rows matches the user's data. The page shows the first 1,000, the CSV has all.
- `sources` names every source and says which lines are illustrative.

## Sharing

- The HTML file opens with a double-click. It can be sent by mail or put on any website, for example free on GitHub Pages or in an `<iframe>`.
- Warn the user before publishing if the data is personal, confidential or belongs to others. Anyone with the file can download the table.
- For QGIS or another GIS program, run `node export.js`. It writes `points.geojson` and `routes.geojson`.

## Pitfalls when you change the code

- `projection: 'globe'` turns flat when you zoom in. `vertical-perspective` stays round.
- Raster maps blur when people zoom in. Keep land, coast and routes as vectors.
- `world-atlas` joins shapes over the 180° meridian. Without `unwrap`, they draw bands round the globe.
- Listen for `style.load` before any `await`, or you miss it. `load` waits for every tile and may never come.
- The globe grows by 1/cos(latitude) at the same zoom. `cameraForBounds` is wrong for wide areas, so use `camera()`.
- Without a `glyphs` URL, MapLibre 6 draws labels with the fonts of the page. Do not add a font server.
- The moving lights are on their own canvas, so a resting globe is not redrawn. Do not animate map layers.
