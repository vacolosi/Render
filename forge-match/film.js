import { RenderPipeline } from "three/webgpu";
import { pass, vec4, vec3, uniform, screenUV, mix, float } from "three/tsl";
import { ssgi } from "three/addons/tsl/display/SSGINode.js";
import { bloom } from "three/addons/tsl/display/BloomNode.js";
import { dof } from "three/addons/tsl/display/DepthOfFieldNode.js";
export const lensDefaults = {
  enabled: true,
  indirect: 1.5,
  bounce: 0.56,
  contact: 0.66,
  glow: 0.17,
  vignette: 0.31,
  warmth: 0,
  focus: 0,
  blur: 0,
};
export function film(renderer, scene, camera) {
  const view = pass(scene, camera);
  const rgb = view.getTextureNode(),
    depth = view.getTextureNode("depth");
  const gi = ssgi(rgb, depth, null, camera);
  gi.useTemporalFiltering = false;


  gi.resolutionScale = 0.67;
  gi.radius.value = 2.1;
  gi.thickness.value = 0.32;
  gi.useScreenSpaceSampling.value = false;
  gi.giIntensity.value = 1.25;
  const contact = uniform(0.5),
    bounce = uniform(0.5),
    edge = uniform(0.3),
    warm = uniform(0),
    focal = uniform(5),
    radius = uniform(0),
    fall = uniform(6);
  const surface = rgb.rgb
    .mul(mix(1, gi.getAONode().r, contact))
    .add(gi.getGINode().rgb.mul(bounce).mul(rgb.rgb.add(0.05).min(1)));
  const glow = bloom(rgb, 0.16, 0.54, 0.86);
  const lit = surface.add(glow.rgb);
  const vignette = screenUV
    .sub(0.5)
    .length()
    .mul(1.41)
    .pow(2.38)
    .mul(edge)
    .oneMinus();
  const grade = vec3(
    float(1).add(warm.mul(0.26)),
    1,
    float(1).sub(warm.mul(0.27)),
  ).mul(vignette);
  const pipeline = new RenderPipeline(renderer, vec4(lit.mul(grade), 1));
  let lens;
  return (cfg, aim, pub = false) => {
    gi.sliceCount.value = pub ? 4 : 3;
    gi.stepCount.value = pub ? 10 : 8;
    contact.value = cfg.contact;
    bounce.value = cfg.bounce;
    edge.value = cfg.vignette;
    glow.strength.value = cfg.glow;
    warm.value = cfg.warmth;
    if (cfg.blur > 0) {
      if (!lens)
        lens = new RenderPipeline(
          renderer,
          vec4(
            dof(vec4(lit, 1), view.getViewZNode(), focal, fall, radius).rgb.mul(
              grade,
            ),
            1,
          ),
        );
      focal.value = cfg.focus || camera.position.distanceTo(aim);
      fall.value = Math.max(2, focal.value * 0.86);
      radius.value = cfg.blur;
      lens.render();
    } else pipeline.render();
  };
}
