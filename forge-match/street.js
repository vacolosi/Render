import * as T from 'three/webgpu'
import {glow,std} from './alpine.js'
export function consoleTable({box,wire,turn,ball,emit,oak,dark,timber,black,brass,cream,finish}){
 const x=-2.98,z=8.18
 box(oak,x,.862,z,1.48,.068,.53,.015)
 box(timber,x,.738,z,1.38,.19,.445,.01)
 for(const s of [-1,1]){
 const X=x+s*.305
 box(oak,X,.744,z-.23,.587,.147,.035,.008)
 box(timber,X,.744,z-.251,.527,.105,.009,.003)
 ball(brass,X,.74,z-.275,.025)
 for(const t of [-1,1])turn(timber,x+s*.636,0,z+t*.181,[[.037,0],[.043,.035],[.03,.064],[.032,.48],[.049,.53],[.036,.56],[.047,.61],[.047,.82]])
 }
 box(dark,x,.17,z,1.33,.036,.39,.007)
 for(let j=0;j<5;j++)box(j%2?dark:cream,x+.32,.197+j*.031,z,.365,.031,.262,.005,j*.038)
 box(black,x,.989,z+.046,.66,.18,.203,.022)
 box(dark,x,.99,z-.056,.635,.138,.01)
 for(let j=0;j<23;j++)box(black,x-.29+j*.026,.99,z-.063,.011,.124,.008)
 for(let j=0;j<3;j++)box(cream,x+.27,1.082+j*.019,z-.04,.207,.019,.153,.003,-.13+j*.11)
 const X=x-.504
 turn(brass,X,.895,z,[[.108,0],[.108,.022],[.06,.038],[.016,.05]])
 wire([X,.925,z],[X-.085,1.287,z],black,.014)
 wire([X-.085,1.287,z],[X+.097,1.356,z],brass,.013)
 emit(new T.CylinderGeometry(.061,.134,.143,24,1,true).rotateZ(-.58),black,X+.136,1.341,z)
 ball(glow(0xffce81,6),X+.17,1.281,z,.061)
 const green=std(0x30492a)
 turn(cream,x+.53,.894,z,[[.076,0],[.095,.149],[.106,.17]])
 for(let j=0;j<12;j++){
 const u=x+.53+.145*Math.cos(j*4),y=1.13+.021*j,v=z+.125*Math.sin(j*4)
 wire([x+.53,1.05,z],[u,y,v],green,.003)
 emit(new T.SphereGeometry(1,10,6).scale(.045,.094,.022).rotateZ(Math.cos(j*4)).rotateY(j),green,u,y,v)
 }
 finish()
}
export function streetScene({box,emit,finish,r}){
 const night=(c,k=.48)=>glow(c,k),road=night(0x262d39),stone=night(0x575969),slate=night(0x202434),frame=night(0x121725),lit=night(0xffc48a,.85),blue=night(0x7898ae),steel=night(0x738095),black=night(0x080b11),tail=night(0xee391c,1.7),beam=night(0xdce7ff,1.8)
 box(road,2,-.23,0,51,.12,49)
 box(stone,2.9,-.128,0,23.9,.136,23.8)
 const paints=[0x53667c,0x902831,0xe2ded3,0x213040,0x354053].map(c=>night(c))
 for(const [X,Z,a] of [[-5.61,0,0],[11.46,0,Math.PI],[2,-8.44,-Math.PI/2]]){
 const at=(x,y,z)=>[X+x*Math.cos(a)+z*Math.sin(a),y,Z-x*Math.sin(a)+z*Math.cos(a)]
 const b=(m,x,y,z,w,h,d,round=0)=>box(m,...at(x,y,z),w,h,d,round,a)
 b(slate,-13,4,0,.4,10,48)
 for(let i=-9;i<=9;i++){
 const z=i*2.44
 for(let j=0;j<3;j++){
 const y=1.4+j*2.95
 b(stone,-12.76,y,z,.14,2.23,1.83)
 b(frame,-12.66,y,z,.14,2.1,1.7)
 b(r()<.24?lit:r()<.35?blue:slate,-12.57,y,z,.045,1.99,1.57)
 b(frame,-12.53,y,z,.06,1.99,.055)
 b(frame,-12.52,y+.27,z,.06,.054,1.62)
 }
 b(steel,-12.55,2.82,z,.58,.18,2.44)
 if(i%3===0){
 b(frame,-3,1.96,z,.096,4,.096)
 b(beam,-3,3.91,z,.31,.37,.31,.06)
 b(black,-3,4.14,z,.43,.105,.43)
 }
 }
 for(const [index,z] of [-6.1,.3,6.3].entries()){
 const paint=paints[Math.floor(r()*5)],x=-4.85
 b(black,x,-.16,z,1.83,.018,4.34)
 b(paint,x,.424,z,1.79,.69,4.26,.16)
 b(steel,x,.781,z,1.76,.041,3.72,.017)
 const h=index===0?.53:.61
 for(const [m,w,H,d,y] of [[frame,1.69,h,2.93,.76],[paint,1.46,.071,2.13,.76+h]]){
 const geo=new T.BoxGeometry(w,H,d)
 const p=geo.attributes.position
 for(let i=0;i<p.count;i++)if(m===frame&&p.getY(i)>0){
 p.setX(i,p.getX(i)*.85);p.setZ(i,p.getZ(i)*.72)
 }
 emit(geo.rotateY(a),m,...at(x,y+H/2,z))
 }
 for(const s of [-1,1]){
 b(paint,x+s*.791,1.02,z,.125,h,.111)
 b(paint,x+s*.89,.799,z+1.07,.22,.126,.19,.055)
 for(const t of [-1,1]){
 b(steel,x+s*.89,.62,z+t*.61,.026,.033,.175)
 for(const [m,R,offset] of [[black,.321,.813],[steel,.206,.916],[slate,.14,.937]])
 emit(new T.CylinderGeometry(R,R,m===black?.206:.042,20).rotateZ(Math.PI/2).rotateY(a),m,...at(x+s*offset,.153,z+t*1.31))
 }
 b(tail,x+s*.632,.56,z-2.117,.364,.109,.057,.012)
 b(beam,x+s*.632,.54,z+2.117,.38,.097,.048,.01)
 }
 b(lit,x,.39,z-2.134,.51,.114,.024)
 }
 }
 finish()
}

