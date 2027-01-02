---
name: 3d-globe-map
description: "Builds an interactive 3D globe (3D world map) from the user's own data as one free HTML file, with no API key and no paid map service. Use when places, routes, flights, shipping lanes, trade or supply chain flows, trips, offices, customers, earthquakes or values per country or region should appear on a globe, 3D earth or world map. Also use when a table holds countries, cities, coordinates or origin and destination pairs around the world and the user only wants something visual or impressive, or does not know how to show it. It helps them choose. Finds missing coordinates, takes ships over water, stops at misplaced points, plays through years, and follows a described look, a brand or a reference picture. Also for dünya haritası, 3B dünya, rota haritası, mapa mundi 3D, globo terráqueo, globe terrestre 3D, 3D-Weltkarte. Not for flat maps of a single city or country, GIS analysis, driving directions or 3D models of objects."
license: MIT
compatibility: Needs Node 20 or later and access to the npm registry to build the page. The finished page needs neither.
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

Filled-in samples to copy from are in `examples/`: `offices`, `country-values`, `events-by-year`, `regions`.

## When the user is not sure

Many people have a table and only say "make this look good" or "show this somehow". Do not send them a list of questions. Look at the data and lead.

1. Say in one sentence what their data can show, with their own names and numbers: "You have 42 customers in 17 countries with yearly sales, so a globe can show where the sales are and how they moved."
2. Offer two or three ideas that this data supports, and say which one you would take and why:

   | In the data | Idea to offer |
   |---|---|
   | Two places in each row | Routes: where does it go, and from where does most of it come |
   | Places with an amount | Sized dots or 3D columns: where is most of it |
   | Country names and a number | Coloured countries: who is high and who is low |
   | A date or year | Add the year slider: how did it change |
   | Only a list of places | Dots with icons, and a text or link for each |
   | No data, only a topic | Look for a published free table, name its source, and show a small first version |

3. Ask at most one question, and only if the answer changes the result. Then build your recommended idea without waiting. A first version helps people say what they want.
4. If the look is open too, build two clearly different ones. Change `data/settings.json`, run `npm run all`, copy `globe.html` to another name, and repeat. Show the pictures side by side.
5. After the first version, offer one next step that the data allows, not a list.

Be honest if a globe is the wrong choice. A bar chart is better for an exact ranking, and a flat map is better when everything is in one city or country or when people must compare the whole world at once. Say so before you build, and build the globe if the user still wants it.

## Steps

1. Read the user's data. Work out the question the globe answers, its language and who will look at it. Look for wishes about the look too: words, a brand, a link, a picture. If one of these is unclear, choose the most likely answer and say so. If the user does not know what they want, see "When the user is not sure".
2. Copy `template/` to a new folder. Run `npm install` there (Node 20 or later).
3. Replace the samples in `data/` with the user's data. It can be CSV files or one Excel file with sheets named `points`, `routes`, `countries` and `regions`. If their table has another form, rewrite it to the columns in [references/data.md](references/data.md) with a script, and check that no row got lost. Delete the files you do not use. Leave the user's originals as they are.
4. Write `data/settings.json`, including the look. Read [references/look.md](references/look.md) first: the look comes from the user's words, brand or picture, not from a default.
5. Run `npm run all`. It converts the data, finds missing coordinates, calculates sea routes, checks everything and builds `globe.html`. It stops at errors. Fix the data, not the check.
6. Compare the coordinates with a second source. Read [references/accuracy.md](references/accuracy.md).
7. Run `npm i --no-save playwright` and `node shots.js`, then look at every picture in `shots/`. See "Before you hand it over". Without a browser, say that you did not see the page.
8. Give the user the file, what you corrected, what you could not verify, and which lines are illustrative.

Read only what you need:

- [references/data.md](references/data.md): columns of each table, where route lines come from, every setting in `settings.json`.
- [references/look.md](references/look.md): turning a picture, brand or description into settings, themes, readable lines.
- [references/accuracy.md](references/accuracy.md): what the check finds, what it cannot find, how to verify coordinates.
- [references/code.md](references/code.md): read it before you change the code of the template.

Three rules hold for every globe:

- Never invent a coordinate, distance or value. Leave it out and say so.
- An arc for road or rail is only illustrative, and its length is not the travel distance. Say so in `sources`.
- Text must be readable on its background, and colour must not be the only way to tell things apart.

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
