# The Culpeper · Scans

Open Culpeper-Scan.html in a WebGPU-capable desktop browser, press Play or scrub the timeline. Import Culpeper-Scan.world.json to restore the saved composition. The Scan launcher uses its own autosave and renderer. Leave library and scan-world.js alongside the launcher.

## Evidence and estimates

Culpeper-Survey.html is an offline inspector containing 50 stills from IMG_7787.MOV. The original contains identifiable guests. Keep this and the sound from the phone recording private unless cleared to share.

The strongest COLMAP reconstruction of the 4 Hz samples ties frames 25–74 together. It has 2,145 sparse points and 16,387 observations. Culpeper-Survey.json contains Y-up camera positions, axes, RGB points and fitted Studio keys. The monocular solution has arbitrary scale. The aisle uses samples 38, 49, 55, 60, 65, 69 and 74, scaled horizontally to the model, with reduced head motion and clearance for seated guests. Other sections use the previously authored tour. The entrance depth is estimated from the separation of door and window features in frame 55, allowing for background points through the glass.

The [venue photographs](https://www.theculpeper.com/pub) guided the window furniture, glazing, bar finish and shelf detailing. They did not register as a reliable continuous scan. The horseshoe, outer walls, street panorama, furniture and spacing remain interpretations. No measured architectural plan was recovered.

## Performers

[3DPeople](https://3dpeople.com/en/free-3dpeople/) supplied 30017 Vivian, a skinned FBX with facial and hand bones, and 17510 Camilo, a posed OBJ. The runtime uses four influences per vertex, 4096-pixel colour and 2048-pixel normal maps. Vivian has procedural gaze, lids, jaw, brows, lip corners, torso, arms and fingers. Camilo has nine custom deformation channels including separate lids and brows, mouth, cheeks, gaze, nod and raised arm. His phone hand is baked into the scan. Motion is procedural, without facial capture or audio alignment. Other diners retain their previous models. These are stock scans and do not represent the people in the recording.

Keep the asset pack local. Review the supplier's terms before redistribution. Credits for the other materials and performances are in Culpeper assets.md and Culpeper-Arc.md.

## Rebuild

With the existing Studio dependencies and library installed, run node forge-scan/build.mjs scan in Meridian Studio. This produces scan-world.js. The MP4s use Studio's portrait export with four shutter samples and the original location audio.
