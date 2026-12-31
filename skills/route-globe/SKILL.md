---
name: route-globe
description: Use when someone wants routes, trade flows or distances on an interactive 3D globe they can zoom, click and follow, built from their table as one HTML file with checked coordinates.
---

# Route globe

Turn a table of places and routes into one HTML file with a 3D globe. People click a place, see where its routes go and how far, follow a route and read or download the data. The code is in `template/` next to this file. The engine is MapLibre GL JS.

## Steps

1. Copy `template/` to a new folder and run `npm install` there (Node 20 or later).
2. Turn the user's file into `data/points.csv` and `data/routes.csv`, and fill in `data/settings.json`. Leave their originals as they are. If the route lines exist, put them in `data/lines.geojson`.
3. Run `npm run all`. It converts, checks and builds `globe.html`. It stops if it finds coordinate errors. Fix the data, not the check. See "Coordinates".
4. For harbour-level zoom, build with a finer coast: `node build.js data.json 10m`.
5. Open the file in a browser. Click a place, click a route, follow it, open the data table and try a phone width. Look at a screenshot of each.
6. If the user works in QGIS or another GIS program, run `node export.js` and give them `points.geojson` and `routes.geojson`.
7. Give the user the file, a list of the corrections you made and what you could not verify.

Ask a question only if the data does not show what the globe is for. Leave out anything that does not serve that purpose.

## Data

- `points.csv`: `id,name,type,lon,lat`, in decimal degrees (WGS84). `type` is a key from `types` in the settings.
- `routes.csv`: `from,to,mode,km,source`. Without `km`, the length of the line is shown.
- `lines.geojson`: LineStrings with the properties `from`, `to` and `mode`. A route without a line is drawn as a great circle, which is only right for air.
- Both CSV files may use comma, semicolon or tab. With semicolon or tab, a comma is read as the decimal mark.
- `settings.json`: title, unit, modes, types, sources. `factor` is in kg CO2e per tonne-km. Never fill in a factor from memory. Look up a published one, name its source and year in `sources`, and leave `null` if there is none.
- `"relief": false` turns off the hill shading, which is the only thing the page loads from the internet.

## Coordinates

A wrong point looks convincing on a globe, so check before you style.

- `check.js` finds invalid and duplicate coordinates, route ends away from their point, sea routes over land and distances shorter than the great circle. A swapped lon and lat usually shows up as one of these.
- It cannot tell that a valid point is the wrong place. Compare each point with a second source, such as OpenStreetMap or Natural Earth, and list every point that is more than 1 km off.
- Coordinates with two decimals can be about 1 km off, and official port lists often have them. Move a port to its harbour, not to the city centre.
- Sea-route tools often join a port to the nearest network node with a straight line, which can cross land or end in the wrong bay. Reroute the ends through water.
- Coarse coast data closes narrow straits and harbours. An error there may come from the coast data. Check it on a detailed map before you change the route.
- When you change a route, compare the old and new length and report both.
- Say which lines are real paths and which are only illustrative.

## Pitfalls

- `projection: 'globe'` turns flat when you zoom in. `vertical-perspective` stays round.
- Raster images blur when people zoom in past their resolution. Keep land, coast, borders and routes as vectors.
- `world-atlas` joins shapes over the 180° meridian. Without `unwrap`, they draw bands round the whole globe.
- Wait for `style.load`. `load` waits for every tile and may never come.
- Set padding on the map or in `cameraForBounds`, not both, or the view ends up too far out.
- Without a `glyphs` URL, MapLibre 6 draws labels with the fonts of the page. Do not add a font server.

## Street-level detail

The template shows coast, borders, relief and country names. If people need streets and harbours, add vector tiles:

- With a network: a hosted OpenStreetMap vector tile service. Check its terms and show its attribution.
- Without one: cut the area from Overture Maps (GeoParquet on public S3), make PMTiles with `tippecanoe`, and give them to the `pmtiles` protocol from memory. Set `--simplification-at-maximum-zoom=1`, or the coast turns angular. Take sea polygons and coast lines separately, because land polygons are cut into grid cells whose edges would show.
- Cut only the areas around the points. A page over about 100 MB is hard to share.
