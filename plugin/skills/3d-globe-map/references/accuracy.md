# Accuracy

A wrong point looks convincing on a globe. Check before you style.

- `check.js` stops at places outside their country, swapped lon and lat, two places on one spot, lines that end away from their place, sea routes over land and impossible distances. Read its warnings too.
- It cannot see a wrong place inside the right country. Compare each point with a second source, such as OpenStreetMap, Wikidata or Natural Earth, and list those more than 1 km off. With more than 50 points, check all that matter most and a sample of the rest, and say how many you checked.
- Coordinates with two decimals can be 1 km off. Official port lists often have them. Move a port to its harbour and an airport to its runway, not to the city centre.
- City coordinates from `locate.js` are city centres. Do not use them for a port, factory or airport.
- Never invent a coordinate, distance or value. Leave it out and say so.
- Coarse coast data closes narrow straits and harbours. Look at a detailed map before you change a route because of a warning near a port.
