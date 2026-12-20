import * as T from 'three/webgpu'
import {std} from './alpine.js'
export function corner({box,wire,oak,timber,dark,turn,emit,r,finish}){
 // Recessed panels and a trailing fig in front of the joinery.
 box(timber,-4.71,1.96,8.385,1.74,3.92,.136)
 for(let j=0;j<3;j++)for(let k=0;k<4;k++){
 const x=-5.26+j*.55,y=.48+k*.958
 box(dark,x,y,8.304,.505,.883,.04,.01)
 box(oak,x,y,8.278,.454,.823,.036,.016)
 for(const s of [-1,1]){
 box(timber,x+s*.234,y,8.244,.021,.857,.026,.009)
 box(timber,x,y+s*.42,8.244,.467,.025,.026,.008)
 }}
 turn(dark,-4.76,0,7.91,[[.17,0],[.25,.44],[.27,.46],[.27,.51],[.23,.51]])
 const leaves=[0x39552c,0x294023,0x566e32,0x305333].map(c=>std(c,.47))
 for(let i=0;i<13;i++){
 let a=[-4.76,.45,7.91],h=.5+r()*1.54,dx=r()*1.39-.68
 for(let j=1;j<=10;j++){
 const b=[-4.76+dx*j/10+.056*Math.sin(i+j*.91),.45+h*j/10,7.9+.102*Math.cos(i+j*.68)]
 wire(a,b,dark,.011-.00066*j)
 if(j>3){
 const angle=(j%2?1:-1)*(.49+r()*.96)
 const leaf=new T.SphereGeometry(1,10,8).scale(.042,.107,.003)
 const p=leaf.attributes.position
 for(let k=0;k<p.count;k++)p.setZ(k,p.getZ(k)+2*p.getY(k)**2)
 leaf.computeVertexNormals()
 emit(leaf.rotateY(i*.81).rotateZ(angle),leaves[(i+j)%4],b[0]+.088*Math.sin(angle),b[1]-.078,b[2]-.051)
 }
 a=b
 }}
 finish()
}
