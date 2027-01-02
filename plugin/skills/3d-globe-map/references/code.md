# Changing the code

- `projection: 'globe'` turns flat when you zoom in. `vertical-perspective` stays round.
- Raster maps blur when people zoom in. Keep land, coast and routes as vectors.
- `world-atlas` joins shapes over the 180° meridian. Without `unwrap`, they draw bands round the globe.
- Listen for `style.load` before any `await`, or you miss it. `load` waits for every tile and may never come.
- The globe grows by 1/cos(latitude) at the same zoom. `cameraForBounds` is wrong for wide areas, so use `camera()`.
- Without a `glyphs` URL, MapLibre 6 draws labels with the fonts of the page. Do not add a font server.
- The moving lights are on their own canvas, so a resting globe is not redrawn. Do not animate map layers.
