import { Vector3 } from "three/webgpu";
export const shots = {
  arc: "Orbit",
  push: "Dolly in",
  rise: "Crane up",
  truck: "Track right",
  pull: "Pull back",
  zoom: "Dolly zoom",
};
export function design(view, move, amount) {
  const center = new Vector3(...view.aim),
    start = new Vector3(...view.eye);
  const axis = new Vector3(0, 1, 0),
    offset = start.clone().sub(center);
  const side = axis
    .clone()
    .cross(offset)
    .normalize()
    .multiplyScalar(offset.length());
  return Array.from({ length: 9 }, (_, i) => {
    const p = i / 8,
      k = p * amount,
      delta = offset.clone(),
      target = center.clone();
    let fov = view.fov;
    if (move === "arc") delta.applyAxisAngle(axis, k * Math.PI * 0.72);
    if (move === "push" || move === "zoom") delta.multiplyScalar(1 - 0.69 * k);
    if (move === "rise") delta.y += k * offset.length() * 0.82;
    if (move === "pull") delta.multiplyScalar(1 + 1.2 * k);
    if (move === "truck") {
      delta.addScaledVector(side, 0.8 * k);
      target.addScaledVector(side, 0.53 * k);
    }
    if (move === "zoom")
      fov = Math.min(
        136,
        (Math.atan(Math.tan((view.fov * Math.PI) / 360) / (1 - 0.69 * k)) *
          360) /
          Math.PI,
      );
    return {
      eye: center.clone().add(delta).toArray(),
      aim: target.toArray(),
      fov,
    };
  });
}
export const layout = { seed: 77, density: 1, relief: 1, autumn: 1 };
export const settings = {
  seed: ["Seed", 1, 9999, 1],
  density: ["Cedar density", 0.1, 1.8, 0.05],
  relief: ["Ridge height", 0.2, 2.4, 0.05],
  autumn: ["Autumn color", 0, 1, 0.01],
};
export function field(id, label, val, min, max, step) {
  return (
    '<label class="tune">' +
    label +
    '<input type="range" id="' +
    id +
    '" value="' +
    val +
    '" min="' +
    min +
    '" max="' +
    max +
    '" step="' +
    step +
    '"><span>' +
    val +
    "</span></label>"
  );
}
export function connectFields() {
  for (const a of document.querySelectorAll(".tune input")) {
    a.oninput = () => {
      a.nextElementSibling.textContent = a.value;
      a.style.setProperty(
        "--v",
        (100 * (a.value - a.min)) / (a.max - a.min) + "%",
      );
    };
    a.oninput();
  }
}
