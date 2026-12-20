# The Culpeper · Arc

Open Culpeper-Arc.html alongside the Meridian Studio library and press Play. The launcher uses a separate autosave. Load Culpeper-Arc.world.json to restore this version. Older movies are unchanged. Earlier pub projects use the shared updated renderer when opened.

## Ground floor

Culpeper-Layout.svg shows the modeled ground floor and the camera route. The U-shaped serving counter, hand pumps and curved profile follow the pub description and the venue's brochure. The dimensions, partition positions, return, bottle island and route are estimates from IMG_7787.MOV and photos. The exterior remains an illustrative night panorama. The original building has an irregular footprint that the model simplifies.

- [The Culpeper brochure, page 2](https://www.theculpeper.com/wp-content/uploads/2025/03/Culpeper-Brochure-2025.pdf#page=2)
- [Pubs Galore, The Culpeper](https://www.pubsgalore.co.uk/pubs/25310/)

## Motion

The paired gestures are adapted from Carnegie Mellon Graphics Lab Motion Capture Database subjects 18 and 19, take 08. The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. BVH conversions retrieved from the [CMU mirror](https://github.com/una-dinosauria/cmu-mocap). The renderer uses torso-relative arm directions, shoulder roll and head movement sampled at 24 Hz, with offsets and looping. Seated poses, walks, glass grips and head turns have additional constraints.

Seven short tracks were estimated locally from IMG_7787.MOV using MediaPipe Pose Landmarker. Only smoothed relative motion values ship with this project. Single-view occlusions and camera moves limit accuracy. The performances do not reconstruct the conversations or match the audio word by word.

## Character details

The skin shader adds fine normal variation, color variation and variable roughness. The gaze shader offsets painted iris regions in the texture atlas with staggered fixations, down-glances and catchlights. Fingers use individual timed bone rotations where available and independently weighted deformation shapes elsewhere. The pint grip uses wrist and elbow constraints. Contact can still clip, especially in close-ups.

See Culpeper-Live.md and Culpeper assets.md for the underlying character rigs, scans and photographic background.
