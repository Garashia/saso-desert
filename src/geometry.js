import * as T from 'three'
export const V = (x,y,z) => new T.Vector3(x,y,z)
export const sat = v => Math.min(1,Math.max(0,v))
export const ease = x => (x=sat(x), x*x*(3-2*x))
export const mix = (a,b,x) => a+(b-a)*x
export const material = (color,extra) => new T.MeshStandardMaterial({color,roughness:.9,...extra})
export const flat = (color,extra) => new T.MeshBasicMaterial({color,...extra})
export function add(parent,object,x=0,y=0,z=0) {
  object.position.set(x,y,z)
  parent.add(object)
  return object
}
export const group = (p,...a)=>add(p,new T.Group(),...a)
export const mesh = (p,g,m,...a)=>add(p,new T.Mesh(g,m),...a)
const sphere=new T.SphereGeometry(1,18,14)
const cube=new T.BoxGeometry()
export function oval(p,m,x,y,z,a,b,c) {
  const o=mesh(p,sphere,m,x,y,z)
  o.scale.set(a,b,c)
  return o
}
export function box(p,m,x,y,z,a,b,c) {
  const o=mesh(p,cube,m,x,y,z)
  o.scale.set(a,b,c)
  return o
}
export function rod(p,m,a,b,r,s=r,n=10) {
  const d=b.clone().sub(a), c=a.clone().lerp(b,.5)
  const o=mesh(p,new T.CylinderGeometry(s,r,d.length(),n),m,c.x,c.y,c.z)
  o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())
  return o
}
export function line(p,m,r,points) {
  const curve=new T.CatmullRomCurve3(points.map(t=>V(...t)))
  return mesh(p,new T.TubeGeometry(curve,points.length*4,r,7),m)
}
export function canvasTexture(draw,size=128) {
  const cv=document.createElement('canvas')
  cv.width=cv.height=size
  draw(cv.getContext('2d'),size)
  return new T.CanvasTexture(cv)
}
const glow=canvasTexture((c,n)=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  for(const [x,a] of [[0,1],[.07,.65],[.22,.28],[.5,.09],[1,0]])g.addColorStop(x,'rgba(255,255,255,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,n,n)
})
export function halo(p,x,y,z,size,color,alpha=1,shadow=false) {
  const m = new T.SpriteMaterial({map:glow,color,opacity:alpha,transparent:true,depthWrite:false,blending:shadow?T.NormalBlending:T.AdditiveBlending})
  const obj=add(p,new T.Sprite(m),x,y,z)
  obj.scale.setScalar(size)
  return obj
}
export function seed(n) {
  return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)
}
export async function loadAssets(){
  const loader=new T.TextureLoader(), assets={}
  await Promise.all(['damaged_plaster.webp','weathered_brown_planks.webp','rusty_corrugated_iron.webp','rock.webp','sand.webp','sky.jpg','luna.webp','head.bin','body.bin'].map(async name=>{
    const key=name.split('.')[0]
    if(name.endsWith('.bin')){
      const data=await (await fetch('./'+name)).arrayBuffer()
      const n=new DataView(data).getUint32(0,true)
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.BufferAttribute(Float32Array.from(new Int16Array(data,4,n*3),x=>x*.0001),3))
      geo.setIndex(new T.BufferAttribute(new Uint16Array(data,4+n*6),1))
      geo.computeVertexNormals()
      assets[key]=geo
    }else{
      const tex=await loader.loadAsync('./'+name)
      tex.wrapS=tex.wrapT=T.RepeatWrapping
      tex.anisotropy=4
      assets[key]=tex
    }
  }))
  return assets
}
