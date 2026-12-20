import * as T from 'three/webgpu'
export async function heads(pack,animate){
 const kit=await pack("identities")
 return Promise.all(kit.map(async ({r,map})=>{
 const radii=new Uint16Array(Uint8Array.fromBase64(r).buffer),p=[],uv=[],ix=[]
 for(let i=0;i<=92;i++)for(let j=0;j<=112;j++){
 const a=(j/56-1)*Math.PI,k=i*113+j,d=radii[k]/1000
 p.push(Math.sin(a)*d,13.6-i/92*27.4,Math.cos(a)*d)
 uv.push(j/112,1-i/92)
 if(i<92&&j<112)ix.push(k,k+113,k+1,k+1,k+113,k+114)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(ix);geo.computeVertexNormals()
 const tex=await new T.TextureLoader().loadAsync(map);tex.colorSpace=T.SRGBColorSpace
 return new T.Mesh(animate(geo),new T.MeshStandardMaterial({map:tex,roughness:.71}))
 }))
}
export function hair(mount,i,long){
 const mat=new T.MeshStandardMaterial({color:(long?[0x3f2719,0x231718,0x956136,0x66281a]:[0x221c1a,0x301d14,0x1c1614])[i%(long?4:3)],roughness:.64})
 function tuft(x,y,z,w,h,d,t){
 const o=new T.Mesh(new T.SphereGeometry(1,14,10),mat)
 o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.z=t;mount.add(o)
 }
 tuft(0,7.6,-1,8.55,6.8,10,.04);if(long)tuft(0,10,-3.5,8.7,5.7,10,.06)
 if(long){
 tuft(0,0,-7.8,9,15,6,0)
 for(let side of [-1,1])for(let j=0;j<5;j++)
 tuft(side*(7.55+.65*Math.sin(j)),.3-j*.34,4-j*2.2,2.2,11+i%6,3.5,side*.09)
 }else for(let j=-3;j<=3;j++)
 tuft(j*1.94,9.2-j*j*.31,3.7,2.85,3.8+i%3*.52,5.7,(i%2?1:-1)*.67)
}
export function fabric(mat,i){
 const c=document.createElement('canvas');c.width=c.height=256
 const ctx=c.getContext('2d')
 ctx.fillStyle='#fff';ctx.fillRect(0,0,256,256)
 for(let j=0;j<256;j+=32){
 ctx.fillStyle='rgba(12,12,18,.43)';ctx.fillRect(0,j,256,10)
 if(i%2)ctx.fillRect(j,0,10,256)
 ctx.fillStyle='rgba(0,0,0,.62)';ctx.fillRect(0,j+13,256,2)
 }
 mat.map=new T.CanvasTexture(c);mat.map.wrapS=T.RepeatWrapping;mat.map.repeat.x=2
}

