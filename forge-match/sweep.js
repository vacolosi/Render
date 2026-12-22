import { key } from "./worlds.js";

// Dolly controls at two-second intervals. X, Z, height, heading and pitch.
const marks = [
  [7.04, 1.21, 1.99, 185, 6],
  [7.01, .49, 1.91, 193, 4],
  [7.04,-1.21, 1.86, 211, 2],
  [6.75,-3.38, 1.96, 218,-3],
  [5.39,-5.09, 2.02, 206,-5],
  [3.26,-5.40, 2.03, 185,-5],
  [1.02,-5.52, 2.00, 162,-4],
  [-1.17,-5.49,1.91, 153,-4],
  [-2.18,-4.32,1.60, 170,-5],
  [-2.25,-2.12,1.51, 177,-4],
  [-2.12, .31,1.46, 177,-2],
  [-2.07,2.49,1.49, 171, 1],
  [-2.09,3.39,1.60, 170, 2],
];

// Uniform cubic B-spline for continuous velocity and acceleration through turns.
export function sweep(world) {
  const end = marks.length - 1;
  const at = i => marks[Math.max(0,Math.min(i,end))];
  world.name = "The Culpeper · Evening Sweep";
  world.duration = end * 2;
  world.ease = false;
  world.tour = true;
  world.path = Array.from({length:end*8+1},(_,i)=>{
    const j = Math.floor(i/8), u = i/8-j;
    const w = [(1-u)**3, 4-6*u*u+3*u**3, 1+3*u+3*u*u-3*u**3, u**3];
    const [x,z,h,yaw,pitch] = marks[0].map((_,k) =>
      w.reduce((sum,v,index)=>sum + v*at(j+index-1)[k]/6,0));
    const a = yaw*Math.PI/180, y = pitch*Math.PI/180;
    return key([x,h,z],[x+4*Math.sin(a), h+4*Math.tan(y), z-4*Math.cos(a)], 57);
  });
  world.view = structuredClone(world.path[0]);
  return world;
}
