# globesmith

Makes interactive 3D globes and world maps from your own data. Give Claude a table of places, routes or country values, and you get one HTML file that opens in any modern browser. It needs no API key, no account and no paid map service.

The skill `3d-globe-map` finds missing city coordinates, calculates sea routes over water, checks the data for misplaced points, and builds the page in the look you describe or show in a picture.

Install it in Claude Code:

```
/plugin marketplace add ilhanselahattin/3d-globe-map
/plugin install globesmith@3d-globe-map
```

Ask, for example: "Put our offices and flights on a 3D globe." Or only: "Here is my table. What could I show with it?" Node 20 or later is needed to build the page.

Hill shading, and streets if you turn them on, load from the internet. Everything else is in the file.
