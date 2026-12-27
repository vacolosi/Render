# The Culpeper in Unreal Engine

This project contains a generated OpenUSD scene and an Unreal Editor bootstrap script. The USD was validated independently. The Unreal import, exposure and movie export still need to be tested in an installed UE5 editor.

## Local project

- SourceArt/Culpeper.usdc contains the room, guests, lamps and camera. Keep the Textures folder next to it.
- SourceArt/Walk.json records the camera basis, position, vertical field of view and exposure reference at 30 fps.
- Saved/stage-check.json records geometry, texture and skeleton checks.
- Launch-Culpeper.ps1 locates a local editor and requests initial setup. Tools/setup.py runs inside Unreal with Python, Sequencer Scripting and USD Importer enabled. It creates /Game/Culpeper/Pub and /Game/Culpeper/PhoneWalk in an empty project. It refuses to overwrite existing assets.
- To inspect the stage independently, open SourceArt/Culpeper.usdc in Unreal's USD Stage window.

## Comparison

Render PhoneWalk with Movie Render Queue at 720 × 1280, 30 fps, frames 0 through 1224 inclusive. Use PNG output, zero padding 4 and file name format UE_{frame_number}. Keep the stage loaded and confirm the sequencer time track animates guests. Check exposure and shadows before committing to the full render.

Run Python with Tools/three_way.py followed by the original phone recording, Culpeper-Night.mp4, the PNG folder and a new MP4 path. The optional --ffmpeg argument specifies the encoder executable. The script requires the real 1,225-frame render and retains phone audio.

## Transfer limits

The stage uses USD Preview Surface approximations of source finishes. The custom WebGPU shaders, screen space effects, HDR street dome, reflection planes, camera exposure curve and facial morph targets need separate treatment in Unreal. Motion uses 10 Hz sampled skeletal and attachment transforms with interpolation. The camera retains the 30 Hz motion reference. Some lower body geometry extends below the floor because of the original seated rigs. Check materials, light intensity and camera orientation in the target editor. This USD is for local use with the original asset library.

## Regeneration

Copy Tools/ue_capture.js and Tools/ue_run.cjs into the Meridian Studio root with the local library and matching npm dependencies. From there run node ue_run.cjs with the absolute Unreal project folder as its argument. This regenerates the Saved capture, binary buffer and PNGs. Run Tools/ue_stage.py and Tools/ue_validate.py with that folder as their argument using Python with usd-core and NumPy installed. Camera metadata in Walk.json comes from the camera array of Saved/capture.json. See Culpeper-Cast-Credits.md for the additional scan attributions.

## Render and assemble

After validating the imported lighting, camera and animation in Unreal Editor, run Tools/render.py using Execute Python Script. This prepares a 720 × 1280 PNG sequence with four temporal samples in Saved/PhoneWalk. The script stops if another job is queued or output files already exist. The local editor must be installed to test this step.

Compare-Culpeper.ps1 checks the original clip and the Meridian export, then invokes the comparison script. Supply -Original, -Studio or -Encoder to change the local paths. It requires UE_0000.png through UE_1224.png and will not replace an existing comparison.

## Short lighting check

Run Tools/test_bar.py in Unreal Editor to request frames 150–152, five seconds into the walk. The check uses the same resolution and samples as the full job and writes to Saved/LightTests/150. Inspect the camera framing, character animation, shelf highlights and any missing texture warnings. Keep the completed test separate and clear its job from the Movie Render Queue before the full run. The queue scripts refuse to replace prior output.

## Street lighting

Run Tools/street_layer.py with the Meridian Studio path and the Unreal project path using the same USD Python environment. It unpacks the local 4096 × 2048 HDR into SourceArt/Textures/Street.hdr and writes a lightweight Night.usda layer. The setup script uses Night.usda when present and otherwise opens the original stage. The dome intensity and heading are initial estimates for the first Unreal test.

## Unreal 5.9 bar lighting preview

Open the local preview with Preview-Culpeper.ps1. PubPreview and BarCheck are separate from the full animation. The camera starts at frame 150. The 32 guests whose bounding boxes intersect the camera frustum are frozen at that time. Moving away from the shot reveals missing guests.

To rebuild in a fresh project with the local USD sources and capture.json, run Tools/bar_preview.py, Tools/bar_shot.py and Tools/bake_tints.py in order with Python, NumPy, Pillow and OpenUSD. This generates a local BarShot.usdc with resolved texture paths. Regenerate it after moving the project. Run Tools/check_in_editor.py in a dedicated Unreal Editor session with -ExecutePythonScript and -RenderOffscreen. The script saves the preview level, renders frames 150 through 152 in Saved/LightTests/150 and exits on success. Archive that directory before a new take. Never run the automated test in an editor containing unsaved work.

Full animated import was stopped for memory pressure on a 32 GB machine. The preview strips skinning data. Unreal also warned about virtual shadow map light overlap. No full Unreal walk has been validated.
