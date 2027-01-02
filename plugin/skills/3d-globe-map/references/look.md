# Look

Contents: how to find the look, themes, settings, editing the code.

The look belongs to the user. Do not give everyone the same globe. Work in this order:

1. **They showed a picture, page or brand.** Look at it and write down what makes it look like that: background, globe surface, line style, point style, colours (take the hex values), typeface, panel shape and position, and mood. Turn each into a setting below. Take the style, not someone's logo, name or protected artwork.
2. **They described it in words.** Turn the words into the same list. "Like an old map" is paper colours, a serif typeface, dashed lines and sharp corners.
3. **They said nothing about it.** Choose a look that fits the topic and the audience, and say that it can be changed. `dark` and `light` are safe starts, not the answer to everything.

Build it, take the screenshots and compare them with the picture or the words, side by side. Fix what differs. If two looks are equally likely, build both. It takes a minute, and people choose more easily than they describe.

## Themes and settings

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

## When settings are not enough

Edit the copy of the template: `index.html` for the layout, `style.css`, `app.js` for the map layers and the panel. Charts, a story with steps, a logo or another arrangement are all fine. Keep the data checks, and keep the globe itself MapLibre, so that zoom, clicks and labels go on working. If the user names another engine (Three.js, globe.gl, Cesium, React), use it, and take only the data steps and the accuracy rules from here.

Whatever the look: text must be readable on its background (contrast of at least 4.5), lines must stand out from the surface, and colour must not be the only way to tell things apart.

Six finished looks to copy from are in `../examples/looks/`.

## Lines that stay readable

The template does this already. Keep it in every look.

- Routes that share a path become one line that gets wider, not a stack of lines.
- Lines are crisp and have an edge that separates them from the map. Use `glow` only if the user wants that look and there are few lines.
- Many arcs are thin and faint at rest. Hover or click brings a place's own routes forward and fades the rest.
- Give each mode one clearly different colour. Five modes are the most people can tell apart.
- For thousands of points, use one or two colours and give `value` and `year`, so that people can filter.
- With more than about 300 routes, group them or keep the largest, and say what you left out.
