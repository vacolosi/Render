# Culpeper Cast | Additional head scans

Adapted from Sketchfab via Objaverse under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Cropped, remeshed, retextured and animated with custom hair and expressions.

- [Head Scan text](https://sketchfab.com/3d-models/87614eaf3cec4daa9353a14fcf228de7) by Setrakian

- [Regis head scan 3d](https://sketchfab.com/3d-models/6d8050f46e004c52921b74b74f4781e2) by ARmediaLab

- [Bellus3D 3/4 Head Scan Example](https://sketchfab.com/3d-models/6d78a7ffafed472683388fc4cb43d848) by bellus3d

- [Human Face with Teeth](https://sketchfab.com/3d-models/d01569e2602b40a3a3b2f2a7b0f6400f) by thunk3d.scanner
## Rebuilding the head pack

The optional conversion script takes the four Objaverse GLBs listed above. Use these local paths in the same order.

- scout/209.glb
- scout/1363.glb
- scout/437.glb
- scout/822.glb

Run python forge-cast/prepare_heads.py from the Studio folder with NumPy, SciPy, Pillow and trimesh installed. This writes library/identities.js. The converter depends on the original mesh orientations, scales and vertex layouts. The scene references the resulting head pack at runtime.

Run node forge-cast/check.cjs from the assembled Studio folder with Chrome, Playwright Core and WebGPU available. It loads the saved scene and captures seven local review frames.
