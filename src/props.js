import * as T from 'three'
import {V,add,group,mesh,flat,material,oval,box,rod,line,halo,seed,canvasTexture,sat} from './geometry.js'
import {height,PIT} from './terrain.js'
import {rooms,markers,onPlot,stone} from './story.js'

const brass=material(0x8b5939,{roughness:.53,metalness:.44})
const dark=material(0x1f1b1a,{roughness:.54,metalness:.31})
const metal=material(0x56616c,{roughness:.4,metalness:.55})
const red=material(0x99231b,{side:T.DoubleSide})
const bones=material(0xc1aa83)
const leather=material(0x36271d)
const random=seed(767)
const range=n=>(random()*2-1)*n
function flag(parent,x,y,z,length,width){
  const geom=new T.PlaneGeometry(length,width,15,3).translate(length/2,0,0)
  const f=mesh(parent,geom,red,x,y,z)
  f.rest=geom.attributes.position.array.slice()
  f.flutter=t=>{
    const p=geom.attributes.position
    for(let i=0;i<p.count;i++){
      const s=p.getX(i)/length,a=s*9-t*5
      p.setY(i,f.rest[i*3+1]*(1-.45*s)+s*(Math.sin(a)*.07-.17))
      p.setZ(i,Math.cos(a)*.18*s)
    }
    p.needsUpdate=true
  }
  return f
}
export function props(scene,assets) {
  const rock=material(0x68696d,{map:assets.rock,bumpMap:assets.rock,bumpScale:.33})
  const dummy=new T.Object3D()
  function place(ob,i,x,y,z,a,b,c,rx,ry,rz){
    dummy.position.set(x,y,z)
    dummy.scale.set(a,b,c)
    dummy.rotation.set(rx,ry,rz,'YXZ')
    dummy.updateMatrix()
    ob.setMatrixAt(i,dummy.matrix)
  }
  const count=3400
  const stones=add(scene,new T.InstancedMesh(new T.IcosahedronGeometry(1,0),rock,count))
  for(let i=0;i<count;i++){
    let x=range(65),z=-113+range(156)
    const side=Math.sign(x)
    if(i<1200){x=range(20);z=range(46)-29}
    const size=(Math.pow(random(),6)*.55+.045)*(Math.abs(x)>33?4:Math.abs(x)>17?1.9:.66)
    if(z<-58&&Math.abs(x)<8)x+=side*9
    place(stones,i,x,height(x,z)-(onPlot(x,z)?6:size*.2),z,size*1.45,size*(.5+random()),size,range(.3),range(3),range(.44))
  }
  const shadow=canvasTexture((c,n)=>{
    const g=c.createRadialGradient(64,64,0,64,64,63)
    g.addColorStop(0,'rgba(0,0,0,.5)');g.addColorStop(1,'rgba(0,0,0,0)')
    c.fillStyle=g;c.fillRect(0,0,n,n)
  })
  const footprint=canvasTexture(c=>{
    for(let k=0;k<2;k++){
      c.fillStyle=k?'rgba(10,9,8,.92)':'rgba(235,211,173,.5)'
      for(let j=0;j<2;j++){
        c.beginPath();c.ellipse(64+(j===0?4:-2)-4*k,35+j*57+4*k,40-j*8,28-j*6,j*.05,0,Math.PI*2);c.fill()
      }
    }
    c.globalCompositeOperation='destination-out'
    for(let i=0;i<10;i++)c.fillRect(0,12+i*11,128,2)
  })
  const footprints=add(scene,new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),flat(0xffffff,{map:footprint,transparent:true,depthWrite:false,opacity:.76}),280))
  let start=V(0,0,4),index=0
  const flags=[],lamps=[],stations=[]
  function trail(x,z,double=false){
    const end=V(x,0,z),d=end.clone().sub(start),l=d.length()
    for(let i=0;i<l-.25;i+=.66){
      const a=i/l,p=start.clone().lerp(end,a)
      p.x+=Math.sin(a*6)*.23+(index%2?.108:-.108)
      const y=height(p.x,p.z)
      place(footprints,index++,p.x,y+.054,p.z,.161,.312,1,(height(p.x,p.z+.1)-y)/-.1,Math.atan2(-d.x,-d.z)+range(.09),(height(p.x+.1,p.z)-y)/.1)
    }
    if(double){
      for(let i=2;i<l-2;i+=.98){
        const a=start.clone().lerp(end,i/l)
        a.x+=1.42+(index%2?.2:-.2)
        place(footprints,index++,a.x,height(a.x,a.z)+.07,a.z,.235,.236,1,0,-.53,0)
      }
    }
    start=end
  }
  markers.forEach(([x,z],k)=>{
    const r=rooms[k]
    trail(r.x,r.z+r.d+.33,k===2)
    start=V(r.x,0,r.z-r.d-.4)
    const station=group(scene,x,height(x,z),z)
    stations.push(station)
    const lamp=group(station,0,1.32,0)
    rod(station,leather,V(-.72,-.25,.05),V(-.55,2.38,0),.073,.043)
    rod(station,leather,V(-.85,1.92,0),V(.21,1.86,0),.035)
    flags.push(flag(station,-.54,2.26,0,1.25,.22))
    for(let j=0;j<7;j++)rod(station,brass,V(-.594,1.8+j*.029,0),V(-.594,1.83+j*.029,0),.071)
    line(lamp,dark,.01,[[-.11,.16,0],[-.13,.37,0],[0,.54,0],[.13,.37,0],[.11,.16,0]])
    for(const j of [-1,1]){
      rod(lamp,dark,V(0,j*.15,0),V(0,j*.22,0),.16,.107,18)
      rod(lamp,brass,V(0,j*.136,0),V(0,j*.15,0),.137,.149,18)
      line(lamp,dark,.018,[[.09*j,-.16,0],[.17*j,-.08,0],[.14*j,.12,0],[.08*j,.18,0]])
    }
    const bulb=oval(lamp,flat(0xffc87a),0,0,0,.102,.16,.102)
    const fire=halo(lamp,0,0,.12,2.9,0xff5317,.93)
    const light=add(scene,new T.PointLight(0xff6127,4,7),x,height(x,z)+1.32,z+.24)
    const ash=mesh(station,new T.PlaneGeometry(1.38,1.15).rotateX(-Math.PI/2),flat(0xffffff,{map:shadow,transparent:true}),-.42,.065,0)
    ash.rotation.z=(height(x+.1,z)-height(x,z))*10
    lamps.push({light,fire,bulb,lamp})
    const ribs=group(station,-1.59,.12,-.05)
    ribs.rotation.y=k
    for(let j=0;j<8;j++){
      const b=.31-.004*j*j
      line(ribs,bones,.017,[[j*.091,b,-.3],[j*.093,b*1.13,0],[j*.103,b*.67,.24],[j*.11,-.13,.31]])
    }
    rod(ribs,bones,V(-.3,.34,-.1),V(1,.1,-.1),.046)
  })
  trail(stone.x,stone.z+1)
  footprints.count=index
  const twigs=add(scene,new T.InstancedMesh(new T.CylinderGeometry(.002,.023,1,5),leather,1440))
  for(let i=0;i<120;i++){
    const x=range(29),z=range(130)-109,y=height(x,z)-(onPlot(x,z)?4:0)
    for(let j=0;j<12;j++){
      const a=range(Math.PI),b=.42+random()*.8,l=.24+random()*.76
      place(twigs,i*12+j,x+Math.sin(a)*l*.32,y+l*.28,z+Math.cos(a)*l*.32,1,l,1,b,a,0)
    }
  }
  const pos=new Float32Array(450*3)
  for(let i=0;i<pos.length;i++)pos[i]=range(12)
  const dustGeo=new T.BufferGeometry()
  dustGeo.setAttribute('position',new T.BufferAttribute(pos,3))
  const dust=add(scene,new T.Points(dustGeo,new T.PointsMaterial({color:0xffddaa,size:.023,opacity:.36,transparent:true,depthWrite:false})))
  return function update(t,camera,lit,hideLamps){
    for(const station of stations)station.visible=!hideLamps
    lamps.forEach(({light,fire,bulb,lamp},i)=>{
      const f=lit.getComponent(i),intensity=.92+.05*Math.sin(t*12)+.03*Math.sin(17*t+5*i)
      light.intensity=hideLamps?0:f*intensity*6
      bulb.material.color.setHex(f<.5?0x732010:0xffda8a)
      fire.material.opacity=f*intensity
      fire.scale.setScalar(2.5+camera.position.distanceTo(lamp.parent.position)*.107)
      flags[i].flutter(t)
    })
    dust.position.copy(camera.position)
    dust.position.x+=Math.sin(t*.37)*4
    dust.position.y+=.56*Math.sin(t*.81)
  }
}

export function flashlight(camera){
  const root=group(camera)
  const grip=group(root,0,0,0)
  function ring(z,len,r,s,m){
    rod(grip,m,V(0,0,z),V(0,0,z-len),r,s,28)
  }
  ring(.19,.32,.037,.037,dark)
  ring(-.104,.075,.038,.069,metal)
  for(let i=0;i<7;i++)ring(-.17-i*.009,.006,.07,.07,dark)
  ring(-.22,.026,.071,.07,metal)
  ring(-.24,.016,.072,.072,dark)
  ring(-.20,.006,.071,.07,brass)
  const power=flat(0xffc467)
  ring(-.25,.004,.072,.072,power)
  const glow=halo(grip,-.038,.03,-.263,.33,0xffd989,.23)
  for(let i=0;i<6;i++)ring(-.026-i*.011,.006,.04,.04,metal)
  oval(grip,leather,.023,-.009,.062,.062,.076,.095)
  for(let i=0;i<4;i++)oval(grip,leather,-.002,-.005,.002+i*.032,.061,.053,.022).rotation.z=.42
  oval(grip,leather,.042,.028,.004,.026,.032,.072).rotation.x=.26
  rod(grip,dark,V(.09,-.14,.28),V(.04,-.04,.06),.084,.058,18)
  const spot=add(camera,new T.SpotLight(0xffe4b0,37,27,.415,.7,1.75),.18,-.14,-.18)
  spot.target=add(camera,new T.Object3D(),0,-.59,-5)
  const bounce=add(camera,new T.PointLight(0xffd5a0,.044,.63))
  return (on,sway,bob,roll,visible,mounted=false,inside=false)=>{
    const aspect=Math.min(1,camera.aspect*.88)
    root.visible=visible
    root.scale.setScalar(Math.max(.58,aspect))
    root.position.set(.284*aspect+sway,(camera.aspect<.76?-.249:-.275)+bob,-.35)
    root.rotation.set(.065+bob*2,.31+sway,roll)
    power.color.setHex(on?0xffe79c:0x21252b)
    glow.visible=!!on
    root.updateMatrix()
    bounce.position.set(-.14,.15,-.15).applyMatrix4(root.matrix)
    bounce.intensity=visible?(on?.044:.015):0
    spot.intensity=on&&visible&&!mounted?(inside?6.5:30):0
  }
}

export function antlion(scene){
  const root=group(scene,0,-11.4,PIT)
  const shell=material(0x2a1914,{roughness:.48})
  const tip=material(0xb59976,{roughness:.51})
  const pupil=flat(0xff4109)
  oval(root,shell,0,-.95,0,4.8,2.6,4.1)
  const face=group(root,0,1,0)
  oval(face,dark,0,.15,0,2.48,.62,2.12)
  const gum=material(0x611410,{roughness:.27})
  for(let i=0;i<4;i++){
    const lip=mesh(face,new T.TorusGeometry(1.04+i*.33,.18,8,36),gum,0,.73+.04*i,0)
    lip.rotation.x=Math.PI/2
    lip.scale.y=.86
  }
  oval(face,flat(0x060203),0,.79,0,1.1,.06,1.05)
  for(let i=0;i<15;i++){
    const a=i*2*Math.PI/15
    const tooth=V(Math.sin(a),0,.9*Math.cos(a))
    rod(face,tip,tooth.clone().multiplyScalar(1.26).setY(.86),tooth.multiplyScalar(.8).setY(1.27+random()*.27),.14,.012)
  }
  const jaws=[]
  for(let s of [-1,1]){
    const jaw=group(face,2.7*s,0,0)
    jaws.push(jaw)
    const points=[[0,0,0],[1.1,2,.42],[1.32,4,.36],[.75,5.3,0],[-.5,6,-.2]]
    for(let j=0;j<4;j++){
      const a=V(...points[j]),b=V(...points[j+1]);a.x*=s;b.x*=s
      const r=1.05-.25*j
      oval(jaw,shell,a.x,a.y,a.z,r,r,r)
      rod(jaw,j>2?tip:shell,a,b,r,j===3?.014:r-.23,16)
      if(j>0)rod(jaw,tip,a,V(a.x-1.56*s,a.y+.63,a.z+.1),.34,.027)
      const eye=V((1.1+j*.49)*s,1.22,1.49-j*.1)
      oval(face,pupil,...eye.toArray(),.21,.19,.25)
      halo(face,eye.x,eye.y+.19,eye.z,2,0xff3200)
    }
  }
  for(let j=0;j<24;j++){
    const a=j/24*Math.PI*2
    rod(face,tip,V(2.1*Math.sin(a),.7,1.78*Math.cos(a)),V(1.42*Math.sin(a),1.66+random()*.55,1.24*Math.cos(a)),.22,.013)
  }
  const lamp=add(scene,new T.PointLight(0xff4a12,180,20),0,-6.4,PIT+2)
  halo(root,0,4,0,14,0xe53f0a,.24)
  root.visible=false
  return (t,close)=>{
    root.visible=t>12
    face.position.y=1+Math.sin(t*4)*.28+close*1.3
    lamp.intensity=88+Math.sin(t*15)*14
    jaws.forEach((jaw,i)=>jaw.rotation.z=(i===0?-1:1)*(.1*Math.sin(t*6)+sat(close)*.64))
  }
}
