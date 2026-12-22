# Meridian Studio source

## Evening Sweep

Open **Culpeper-Sweep.html** for a separate 24-second widescreen route from the stairs around the bar and down the communal table. Its autosave is independent of the phone-matched walk. Import **Culpeper-Sweep.world.json** to restore the saved camera. Use 1920 × 1080, 16 ∶ 9, 30 fps and two shutter samples for the matching video export. The local MP4 uses pub ambience from the original recording.

## The Culpeper walkthrough

The latest scene is **Culpeper-Match.html**. Open it with the local library and play from the first key. To reset the scene, import Culpeper-Match.world.json. The 40.84 second walk starts facing the panelled wall.

The paired video player in **Culpeper-Review.html** needs Culpeper-Match-Full-Compare.mp4 in the same directory. Use the shot names to jump, loop a shot, change the speed or step by one frame. The local comparison video includes the original audio. Reference footage and exports stay out of version control.

Run npm install, npm run icons, npm run build:match and npm run test:match. This verifies the saved path headings and continuity. Run node forge-match/check.cjs with the assembled library and Chrome for visual checks. The Studio build requires the local library and webm-muxer.js described below.

The camera uses timed landmarks in forge-match/walk.js. The camera motion between landmarks is estimated. The handheld offsets in handheld.js come from optical flow on the phone video. They capture small movements, including some motion from the crowd. They do not provide surveyed camera poses. The interactive tour uses those offsets for the 165-key path. Changing the number of keys disables that layer.

To regenerate the offsets locally, install NumPy and opencv-python-headless and run the following commands from the project folder. Supply the original portrait video at the path shown or substitute its location.

~~~sh
ffmpeg -i IMG_7787.MOV -vf "fps=30,scale=270:480" -an -preset veryfast -crf 13 track.mp4
python forge-match/track.py track.mp4
npm run build:match
~~~

## Previous Cast edition


The earlier Culpeper walkthrough lives in **forge-cast**. Open **Culpeper-Cast.html** in the assembled Studio folder and press Play. Import **Culpeper-Cast.world.json** to restore the lighting and camera keys.

## Building from Git

Run these commands from the repository root using Node 22 or newer.

~~~sh
npm install
npm run icons
npm run build:cast
~~~

The last command produces cast-world.js. Restore the library folder and webm-muxer.js alongside the HTML file from the Meridian Studio working copy before launching a fresh checkout. The Cast edition requires library/identities.js as well as the Gallery packs. Runtime packs, reference footage and exported media remain local. Video links below refer to the assembled folder. See [scan credits](Culpeper-Cast-Credits.md).

The base editor lives in forge. Run node forge/build.mjs ui to bundle it without regenerating assets. The full asset build expects the original Animation workspace as the parent directory or in SETS. The sources folder contains the earlier Sequence editor. Other forge directories preserve scene revisions.

## Culpeper checks

Check the glazed door at 21 seconds, the stairwell at 26 seconds and the lamp beside the tree at 40 seconds. Cars and interiors use metres in the same coordinate system. The exterior is an approximation. The four extra scans are heads on shared body rigs.

# Meridian Studio 3

Open **index.html** in desktop Chrome with graphics acceleration enabled. Keep the entire folder together. Editing works offline. The cinematic pass uses WebGPU. The WebGL fallback has not been verified for all new materials.

Choose **New → Kiri • Rain House** for the furnished example. The editor restores the last project on startup. Save a file with Ctrl S before switching. Open either sample with Ctrl O.

| Project | Camera and lighting | Film |
| --- | --- | --- |
| [Kiri.world.json](Kiri.world.json) | Seven-point approach from the garden to the lounge in the rain | [16 s · 1920 × 1080 · 30 fps](Kiri.mp4) |
| [Blue Hour.world.json](Blue%20Hour.world.json) | Director orbit with a transition to dusk | [10 s · 1920 × 816 · 24 fps](Blue%20Hour.mp4) |

Both demos use four subframes over a 180° shutter and synthesized stereo sound. Meridian exports WebM. The included MP4 copies were transcoded for playback.

## New tools

- Choose **New → Blank world** and open **Landscape**. Pick terrain, trees, garden and maple layers. Adjust the seed, cedar density, ridge height and autumn color. Generate rebuilds the selected layers and removes unchecked landscape layers. Undo restores the previous configuration. The terrain and forest share their initial coordinates. Keep them aligned when moving them.
- Search Assets for Cedar pavilion, Hot spring or Stone lantern. Click to add at the origin or drag to the ground. The example includes separate lights and furniture. Generated assemblies have transforms and fixed materials. The material editor works on imported meshes and primitives.
- In **World → Atmosphere**, try Storm, Dawn, Clear and Dusk. Set End weather to blend toward a preset during playback and export. Escape restores the editing view. Time scale controls environmental motion. The speaker button enables a weather monitor. The export uses a separate stereo mix driven by wind, rain and camera shelter.
- **Cinematic rendering** controls contact occlusion, bounce, glow, color warmth, vignette and depth of field. Focus at zero follows the camera target. Disable Film pass for faster editing. Spotlights offer a cone angle and optional shadows.
- **Director** starts from the viewport camera. Frame your subject with F first. Pick orbit, push, pull, crane, tracking or dolly zoom and set duration and travel. The new nine-point move replaces your path. Undo restores the old path. Edit views in Camera and toggle Ease for smoother starts and stops. Check for obstacles because the path generator does not detect collisions.
- Export stills and movies in viewport, widescreen, square or portrait formats. Select 24, 30 or 60 fps and sharp, two-sample or four-sample shutter. Widths up to 3840 are offered, subject to GPU and encoder capacity. The demos were tested at 1920-pixel width.

## Rendering limits

Contact shading and bounce use visible screen data. Offscreen objects can disappear from indirect lighting. The pool and wet garden use planar reflections. Water, steam, rain and foliage motion are animated approximations. Rain exclusion and sound attenuation use the pavilion envelope. Custom buildings do not automatically block rain. Director uses local geometric rules without an external AI service.

The original cinematic editor is available through **Sequence**. See [Sequence guide](Sequence%20guide.md).


## Build an environment

1. Open **Build**, then click **Ground**. Drag an arch, wall or terrain patch into the viewport. Dropping uses the horizontal plane at Y = 0. Clicking places a new object at the origin with a vertical offset suited to that shape.
2. Open **Assets**. Drag a chair and a plant onto the ground. Scroll horizontally for more assets, including the larger sets. Filter the library with the search box. Each pack loads locally the first time you use it.
3. Click a mesh or use **Hierarchy**. Press **W**, **E** or **R** and drag the 3D handles. Use the magnet for quarter-unit grid increments and 15° rotation. Toggle World / Local for the axes. Enter exact coordinates, Euler angles in degrees or scale factors in the Inspector. The chain button links scale fields. Double-click an object in the hierarchy to frame it.
4. Drop a preset from **Materials** onto a mesh. In the Inspector, adjust base color, roughness, metallic, transmission, emission and UV scale. Load PNG, JPEG or WebP images for albedo, tangent-space normal and roughness maps. Use the reset arrow next to Material to restore the source surfaces. An override covers the selected model as a whole.
5. Select **World** to change the background, haze, exposure, sun and shadow coverage. Add a point light or downward-facing spotlight under Build. Rotate the spotlight to aim it. **Capture reflections** samples the scene at the current camera position into one shared environment map. Capture again after moving objects or changing lighting. The saved position is used to rebuild the map on load.

## Import models

Drop files from Explorer into the viewport, or use **Import**. Supported inputs are static, uncompressed GLB, self-contained glTF 2.0 with embedded images and buffers, and OBJ geometry. Package external textures and buffers into a GLB before importing. OBJ material libraries, rig animation and Draco or Meshopt decompression are outside this version. Large sets and textures can take time and GPU memory. Imported models remain in the world's asset shelf for reuse, even if you remove an instance.

## Compose a camera move

Drag to orbit, right-drag to pan, and scroll to dolly. Use **World → Field of view** for the lens. In **Camera**, choose **Add view**, move the camera, then add another view. The editor interpolates position and aim with centripetal Catmull–Rom splines and uses arc length to even out travel speed. Lens changes ease between points.

Click a view to visit it. The buttons below it move it earlier, edit coordinates and field of view, replace it from the viewport, remove it or move it later. Enable **Show spline** and orbit away from the path to inspect it. Set a duration from 1 to 180 seconds. Scrub the transport, or press Space to preview. Escape restores the editing camera. Export removes editor guides and handles. PNG captures the current view. WebM renders the path frame by frame with the selected export settings. Keep the tab open while rendering.

## Save and restore

The browser keeps one automatic working copy in IndexedDB. Starting or opening a different world replaces it. **Ctrl S** downloads a .world.json file that includes imported geometry and custom texture data. Bundled assets are referenced by name, so keep this app version with the project. **Ctrl O** opens a world file. Use Sequence for old .meridian.json projects.

| Shortcut | Action |
| --- | --- |
| V | Select without transform handles |
| W / E / R | Move / rotate / scale |
| F / G / Tab | Frame selection / grid / enlarge viewport |
| Ctrl D / Delete | Duplicate / delete selection |
| Ctrl Z / Ctrl Y | Undo / redo |
| Space / Esc | Play or pause / leave preview |

## Renderer and limitations

Worlds uses one Three.js WebGPU renderer for the blank canvas and five templates. It shares physically based surfaces, studio image-based lighting, shadow maps, reflection capture and the same export path. The scan streamer selects detail per page by projected geometric error with hysteresis and writes changed index lists to GPU buffers. The scan counter reports selected versus full-detail triangles, excluding other geometry. Source vertices stay resident. The loader fetches local asset packs on demand and caches them for reuse. This is not a general out-of-core streaming solution.

The interactive adaptations use grouped geometry. The station and apartment shell are single assemblies, while furnishings, several jungle scans and other items have independent transforms. The new renderer does not reproduce the individual cinematics' custom GI, volumetrics, animated water, procedural shader effects or simulation. The original Sequence workspace retains those versions.

## Development

The compiled app is ready to run. For source changes use Node, npm install and npm run build from this directory. Keep the original Animation sources alongside Meridian Studio. The build adapts those sources and uses the prepackaged library for additional models. Preserve the library directory when rebuilding. Run node forge/build.mjs ui to rebuild only the interface and renderer. npm test launches Chrome against the editor in a temporary profile. npm run test:sequence checks the original editor. Tests write previews to the working directory.

The forge directory contains the builder, scene templates, renderer, geometry selection, project I/O, export and tests. See the bundled Three.js, Lucide and webm-muxer licenses, [temple asset credits](Temple%20credits.md) and [space imagery credits](Space%20credits.html). The included furniture models and surface maps come from the original project's Poly Haven assets.
