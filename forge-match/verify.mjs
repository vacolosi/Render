import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {CatmullRomCurve3,Vector3} from 'three'
const scene=JSON.parse(readFileSync(new URL('../Culpeper-Match.world.json',import.meta.url)))
const {path,duration}=scene
assert.equal(path.length,165)
assert.equal(scene.ease,false)
assert.deepEqual(scene.view,path[0])
const curve=key=>new CatmullRomCurve3(path.map(k=>new Vector3(...k[key])))
const eye=curve('eye'),aim=curve('aim')
let last,max=0
const heading=[]
for(let n=0;n<1225;n++){
 const t=n/1224
 const dir=aim.getPoint(t).sub(eye.getPoint(t))
 assert(dir.length()>2.8)
 if(last)max=Math.max(max,last.angleTo(dir)*180/Math.PI)
 last=dir
 heading.push((Math.atan2(dir.x,-dir.z)*180/Math.PI+360)%360)
}
for(const [sec,expected] of [[0,227],[2,166],[4,114],[8,12],[21,92],[24,34],[26,164],[28,222],[30,284],[34,192],[40,156]]){
 const actual=heading[sec*30]
 console.log(sec+'s',actual.toFixed(1)+'°')
 assert(Math.abs(actual-expected)<10)
}
assert(max<8)
console.log('Duration',duration,'Maximum angular step before handheld movement',max.toFixed(2))

