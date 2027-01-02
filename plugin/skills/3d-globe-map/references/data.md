# Data and settings

Contents: tables and columns, where a route line comes from, `settings.json`.

## Tables

Each table is a CSV file (`points.csv`) or a sheet with that name in one `.xlsx` file. Common other column names work too, such as `lat`, `latitude`, `enlem`, `city` or `amount`.

CSV files may use comma, semicolon or tab. With semicolon or tab, a comma is read as the decimal mark. Only the columns in bold are required.

- `points`: **name**, id, type, country, lon, lat, value, text, url, year. Decimal degrees (WGS84). Without an `id`, the name is the id. Leave lon and lat empty for a city, and `locate.js` finds the city centre. It stops if a name could mean two cities. Give `country` whenever you can, because the check uses it. Codes and names both work (`DE`, `DEU`, `Germany`).
- A value for several years is one row per place and year, with the same name. The place stays one dot, and its size follows the year slider. If the user's table has a column for each year, turn those columns into rows first. The same holds for `countries` and `regions`.
- `routes`: **from**, **to**, **mode**, km, value, text, source, year. `from` and `to` are point ids. Without `km`, the length of the line is used.
- `countries`: **country**, value, text, year.
- `regions`: **region**, value, text, year, with the shapes in `regions.geojson`. `region` is the `id` or `name` of a shape. Free shapes: geoBoundaries or Natural Earth admin 1. Simplify them to under about 3 MB, and name the source.
- `lines.geojson`: LineStrings with the properties `from`, `to` and `mode`, if you have real paths.

## Where a route line comes from

1. `lines.geojson`, if it has the route.
2. Modes with `"water": true`: the shortest way over water, through Suez and Panama, on the Eurostat sea network. It is not the track of a real ship.
3. All other routes: a raised great-circle arc. This is right for flights and for links without a path, such as money or migration. For road and rail it is only illustrative, and its length is not the travel distance. Get a real path (OSRM or Valhalla for roads) or say so in `sources`.

## settings.json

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

- `theme`, `colors`, `look`: see `look.md`.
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
