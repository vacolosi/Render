# Meridian Studio

Open **index.html** in desktop Chrome with hardware acceleration enabled. Keep the editor folder together. The ready-to-run build works offline and needs no npm install. The first visit to each scene loads its models and shaders. All visited scenes stay in memory until you close the tab.

## First edit

1. Select **After the Rain**. Click the lounge chair or select it in the Outliner.
2. Press **W** and drag the chair. Shift-drag changes depth. Use the Inspector for exact values. Ctrl Z unwinds a gesture.
3. Choose **Scene settings**. Click the diamond beside Daylight. Move the playhead a few seconds inside the apartment shot and lower Daylight. A second key appears automatically.
4. Click the previous key arrow and press Space to preview. Use the repeat button to stay in the current shot.
5. Press Ctrl S to download a portable .meridian.json edit file. Open it with Ctrl O in another copy of this build. The file references the bundled worlds. Keep it with this version of the app.

## Controls

| Key | Action |
| --- | --- |
| V | Pick a prop. Use the Outliner for overlapping objects or lights. |
| W / E / R | Move, rotate or scale the selected object |
| C | Drag to aim the camera, Shift-drag to pan, wheel to zoom |
| G / F | Toggle thirds or enlarge the viewport |
| Space / arrows | Play or pause, step by one 30 fps timeline frame |
| Esc | Leave the large view or return to scene settings |
| Ctrl Z / Ctrl Y | Undo or redo |
| Delete | Remove a newly added object |

The plus button adds a cube, sphere or point light. Original objects can be hidden with the eye icon. Transform axes use object-parent coordinates. The handles are screen controls, not perspective-projected axes. Scene controls work as adjustments to each authored camera path. Focus at zero uses the scene default.

A hollow mint diamond means the property has a track. A filled diamond marks a key at the current time. Change a tracked value to insert or replace a key. The editor eases between keys and holds the first and last values outside them. Click a filled diamond to remove the key. Reset clears the selected item's adjustments and keys. Undo is available until reload.

## Save and render

The editor autosaves one project in this browser profile when local storage is available. Opening another project replaces that local copy. Download JSON for backups and versions. The original scene files stay unchanged.

**Export** can save a PNG, a single shot or the 55-second sequence. Ordered video export uses WebCodecs and writes silent WebM at 30 fps. Leave the tab open and active. Quick recording uses the viewport at playback speed, so performance affects its timing. The included Three Worlds.webm is a 1280 × 544 sequence rendered by the editor.

## Scope and source

This build shares one project, editor, animation system, camera controls, picking, scene bridge and export pipeline across three Three.js/WebGL renderers. The 16, 15 and 24 second shots have a fixed order and length. Filmstrips are original previews. The live viewport shows your changes. There are 22 named original objects and groups. Individual mesh components, arbitrary model import and mesh sculpting are outside this build. Some reflections, occlusion and indirect lighting use the original scene layout. Added lights do not participate in every custom shader or GI pass.

For development, keep this directory inside Animation alongside room.js, The Sun Vault/Monsoon and Far Passage/Deep Field. Run npm install and npm run build here to regenerate the three runtime HTML files. Use npm test with Chrome installed for the editor checks. The scene adapters in sources/build.mjs target these specific source revisions. Recheck the adapters after changing upstream code. The compiled runtimes are included. sources/schema.js defines the project and animation tracks, sources/engine.js bridges Three.js, studio.js controls editing and render.js drives offline export.

## Credits

Three.js, Lucide and webm-muxer license files accompany this build. Apartment furniture uses Poly Haven models from the original apartment project. See Temple credits.md for the jungle assets and Space credits.html for the telescope images and processing credits.
