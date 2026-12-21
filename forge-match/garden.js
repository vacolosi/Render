import * as T from "three/webgpu";
import {canvasMap, inst, std} from "./alpine.js";

// Endpoints along the glazing, inward normal and positions of pots along each sill.
export const bays = [
  [-5.61,-7.21,-5.61,8.42,1,0,[.73,4.38,7.34,11.17,13.79]],
  [-3.50,-8.44,.12,-8.44,0,1,[.38,2.97]],
  [2.03,-8.44,5.87,-8.44,0,1,[.52,2.37,3.52]],
  [5.86,-8.44,6.796,-8.182,-.266,.964,[.44]],
  [8.668,-7.666,9.604,-7.408,-.266,.964,[.52]],
  [9.61,-7.41,11.45,-5.57,-.707107,.707107,[.52,2.02]],
  [11.46,-5.555,11.46,5.165,-1,0,[.42,2.57,5.35,7.92,9.99]]
];

function blade(){
  const geo=new T.PlaneGeometry(1,1,4,8);
  const {position:p,uv}=geo.attributes;
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i)*2-1,t=1-uv.getY(i);
    const width=Math.pow(Math.sin(Math.PI*t),.65)*(1.27-.74*t);
    p.setXYZ(i,u*width*.5,-t,.23*t*t+.09*Math.abs(u)*width);
  }
  geo.computeVertexNormals();
  return geo;
}

export function garden(g,{wire,turn,box,brass,iron,dark,black,r,finish}){
  const leaves=[],stem=std(0x48532b),clay=std(0xa65e3c),glaze=std(0x455447,.28);
  const tones=[0x48662e,0x719340,0x486e3b,0x85a34c,0x658636,0x385c32];
  const drop=(p,yaw,pitch,roll,size,slim=1)=>{
    leaves.push([...p,size*.66*slim,size,size,pitch,yaw,roll,tones[Math.floor(r()*tones.length)]]);
  };
  const map=canvasMap(128,256,c=>{
    const wash=c.createLinearGradient(0,0,128,0);
    for(const [u,v] of [[0,"#e0e7bd"],[.49,"#a3b59d"],[.51,"#cad6bc"],[1,"#fffded"]])wash.addColorStop(u,v);
    c.fillStyle=wash;c.fillRect(0,0,128,256);
    c.strokeStyle="#fcffcc77";c.lineWidth=2;
    c.beginPath();c.moveTo(64,0);c.lineTo(64,256);c.stroke();
    for(let y=7;y<256;y+=21)for(const side of [-1,1]){
      c.beginPath();c.moveTo(64,y);c.quadraticCurveTo(64+side*38,y+13,64+side*64,y+48);c.stroke();
    }
  });
  for(const [x,z,X,Z,nx,nz,pots] of bays){
    const L=Math.hypot(X-x,Z-z),yaw=Math.atan2(nx,nz);
    const at=(u,y,d)=>[x+(X-x)*u/L+d*nx,y,z+(Z-z)*u/L+d*nz];
    const narrow=L<1.1;
    if(nx !== 0 && nz !== 0)box(dark,...at(L/2,.978,.225),L,.066,.42,.008,yaw);
    // Two climbing stems along a tension wire. Keep the centre of the glass open.
    wire(at(.03,3.24,.145),at(L-.03,3.24,.145),iron,.007);
    for(let row=0;row<2;row++){
      let prev=at(.045,3.24,.145);
      for(let u=.065;u<L-.04;u+=.062){
        const p=at(u,3.23-.085*row+.075*Math.sin(5*u+row*3),.19+.041*Math.sin(u*8+row));
        wire(prev,p,stem,.004);prev=p;
        drop(p,yaw+(r()-.5)*2.85,r()*.68-.91,(r()-.5)*3.4,.105+r()*.114);
      }
    }
    for(let u=.18;u<L-.08;u+=.23+r()*.42){
      const length=.23+r()**2*.92,phase=r()*6;
      let prev=at(u,3.23,.18);
      for(let j=1;j<=length/.071;j++){
        const p=at(u+.062*Math.sin(j*.73+phase),3.23-j*.071,.207+.04*Math.sin(j*.61));
        wire(prev,p,stem,.003);
        drop(p,yaw+(r()-.5)*1.65,-r()*.56,(j%2?1:-1)*(.43+r()*.8),(.13+r()*.065)*(1-j*.022));
        prev=p;
      }
    }
    function planter(u,y,hanging){
      const d=hanging ? .31 : .255;
      const m=r()<.55?clay:glaze;
      turn(m,...at(u,y,d),[[.077,0],[.106,.145],[.119,.154],[.118,.187],[.099,.187],[.099,.165]]);
      turn(black,...at(u,y,d),[[0,.169],[.101,.169]]);
      if(hanging)for(const a of [0,2.094,4.189]){
        wire(at(u,3.46,.19),at(u+.106*Math.sin(a),y+.171,d+.106*Math.cos(a)),brass,.0035);
      }
      const root=at(u,y+.162,d);
      for(let j=0;j<12;j++){
        const a=j*2.4+u,b=.07+r()*.11,height=(hanging ? .09 : .17)+r()*(hanging ? .13 : .3);
        let prev=root;
        for(let k=1;k<=4;k++){
          const t=k/4,p=at(u+b*t*Math.sin(a),y+.16+height*t,d+b*t*Math.cos(a));
          wire(prev,p,stem,.003);
          drop(p,a+k*.53,-.9-r()*.82,(k%2?1:-1)*(.4+r()),.104+r()*.093,j%2 ? .73 : 1);
          prev=p;
        }
      }
      if(hanging)for(const side of [-1,1]){
        let prev=root;
        for(let i=0;i<10;i++){
          const p=at(u+side*(.14+.034*Math.sin(i)),y+.184-.063*i,d+.088);
          wire(prev,p,stem,.003);
          drop(p,yaw+r()-.5,-.34,side*(i%2?.89:-.56),.14-i*.005);
          prev=p;
        }
      }
    }
    for(const u of pots)planter(u,1.012,false);
    if(!narrow)for(let u=1.38;u<L-.35;u+=2.5+r()*1.05)planter(u,2.66+r()*.18,true);
  }
  const material=new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.61,emissive:0x142009,emissiveIntensity:.48});
  inst(g,blade(),material,leaves).name="Window vines and potted foliage";
  finish();
}
