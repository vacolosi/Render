import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {CatmullRomCurve3,Vector3} from 'three'
const scene=JSON.parse(readFileSync(new URL('../Culpeper-Match.world.json',import.meta.url)))
const {path,duration}=scene
assert.equal(path.length,165)
const { walk, phoneGain } = await import('./walk.js')
const marks = walk(v=>v)
assert.equal(marks.length,path.length)
marks.forEach(([x,z,yaw,pitch,fov,y],i)=>{
  const key=path[i]
  assert.deepEqual(key.eye,[x,y,z])
  assert.equal(key.fov,fov)
  const a=yaw*Math.PI/180
  assert(Math.abs(key.aim[0]-x-3.4*Math.sin(a))<1e-6)
  assert(Math.abs(key.aim[1]-y-.059*pitch)<1e-6)
  assert(Math.abs(key.aim[2]-z+3.4*Math.cos(a))<1e-6)
})
for(let i=1;i<=1224;i++){
 const exposure=phoneGain(i/30)
 assert(exposure>.6 && exposure<1.8)
 assert(Math.abs(exposure-phoneGain((i-1)/30))<.025)
}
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
for(const [sec,expected] of [[0,218],[2,166],[4,114],[8,12],[21,92],[24,34],[26,164],[28,222],[30,284],[34,181],[40,156]]){
 const actual=heading[sec*30]
 console.log(sec+'s',actual.toFixed(1)+'�')
 assert(Math.abs(actual-expected)<10)
}
assert(max<8)
console.log('Duration',duration,'Maximum angular step before handheld movement',max.toFixed(2))


// The widescreen route uses its own keys and has no handheld offsets.
const sweepScene = JSON.parse(readFileSync(new URL('../Culpeper-Sweep.world.json',import.meta.url)))
assert.equal(sweepScene.duration, 24)
assert.equal(sweepScene.path.length, 97)
assert.deepEqual(sweepScene.view, sweepScene.path[0])
assert.equal(sweepScene.tour, true)
assert.equal(sweepScene.ease, false)
const track = field => new CatmullRomCurve3(sweepScene.path.map(k=>new Vector3(...k[field])))
const dolly = track('eye'), target = track('aim')
let previous, previousAim, maxStep = 0, maxRotation = 0
for (let n=0; n<720; n++) {
  const t=n/719
  const point=dolly.getPoint(t)
  const direction=target.getPoint(t).sub(point)
  assert(direction.length()>3.9)
  if(previous) {
    maxStep=Math.max(maxStep, point.distanceTo(previous))
    maxRotation=Math.max(maxRotation, direction.angleTo(previousAim)*180/Math.PI)
  }
  if(point.x < -1.55 && point.z > -4.1) {
    assert(Math.abs(point.x+2.12)<.36)
    assert(point.y>1.4 && point.y<2.1)
  }
  previous=point
  previousAim=direction
}
console.log('Sweep maximum frame step', maxStep.toFixed(3),'m',maxRotation.toFixed(3),'degrees')
assert(maxStep < .05 && maxRotation < .6)

// A sealed, unlit room must stay black. Later bounces should add decreasing energy.
const { bakePub } = await import('./pub-bake.js')
const dark = bakePub([], 1)
const lit = bakePub(sweepScene.nodes)
assert.equal(lit.stats.passes, 5)
assert(lit.stats.probes > 70000)
assert.equal(lit.stats.rays, 96*lit.stats.probes)
assert(lit.stats.energies.every((e,i,a)=>e>0 && (!i || e<a[i-1])))
let valid=0, litSamples=0
for (let i=0; i<lit.data.length; i+=4) {
  assert.equal(dark.data[i] | dark.data[i+1] | dark.data[i+2], 0)
  if(lit.data[i+3]) valid++
  if(lit.data[i+1]) litSamples++
}
assert.equal(valid, 6*lit.stats.probes)
assert(litSamples > valid*.7)
console.log('Culpeper diffuse lighting',lit.stats)
