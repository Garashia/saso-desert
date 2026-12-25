import * as T from 'three'
import {V,add,group,mesh,flat,material,oval,box,rod,line,halo,seed} from './geometry.js'
const hide=material(0x654131)
const dark=material(0x261814)
const bridle=material(0x381812)
const cloth=material(0xb81a12,{side:T.DoubleSide})
const brass=material(0xce9251,{metalness:.42,roughness:.38})
const bone=material(0xc3a272)
const gums=material(0x320f0d,{roughness:.24})
const random=seed(573)
function fur(parent,geo,density,len){
  const pos=geo.attributes.position,norm=geo.attributes.normal
  const strand=[],colors=[]
  for(let i=0;i<pos.count;i++){
    const n=V().fromBufferAttribute(norm,i),v=V().fromBufferAttribute(pos,i)
    for(let j=0;j<density;j++){
      const a=v.clone().addScaledVector(n,-.003)
      a.x+=(random()-.5)*.019;a.z+=(random()-.5)*.019
      const b=a.clone().addScaledVector(n,len*(.28+random()*.65))
      b.y-=len*random()*.92;b.z+=len*random()
      const c=new T.Color(0xc59a71).multiplyScalar(.13+.7*random())
      strand.push(...a.toArray(),...b.toArray())
      colors.push(...c.toArray(),...c.toArray())
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(strand,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  add(parent,new T.LineSegments(g,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.18,depthWrite:false})))
}
function headModel(root,assets){
  const head=group(root)
  const face=mesh(head,assets.head,hide)
  fur(face,assets.head,2,.012)
  const jaw=group(head,0,-.079,-.07)
  oval(jaw,hide,0,-.071,-.146,.105,.07,.21).rotation.x=-.12
  oval(jaw,dark,0,-.092,-.306,.099,.031,.085)
  oval(jaw,gums,0,-.051,-.2,.094,.031,.16)
  oval(jaw,gums,0,-.025,-.233,.068,.021,.11)
  oval(head,gums,0,-.132,-.27,.103,.031,.171)
  for(let j=-3;j<=3;j++){
    const x=j*.022,z=x*x*3.6
    oval(head,bone,x,-.165,-.416+z,.012,.03+random()*.007,.017)
    oval(jaw,bone,x,-.055,-.368+z,.012,.031,.014)
  }
  const pupil=flat(0xff3510)
  for(const s of [-1,1]){
    const ear=group(head,.11*s,.101,.068)
    ear.rotation.z=-s*.55
    ear.rotation.x=.41
    oval(ear,hide,0,.059,0,.044,.092,.035)
    oval(ear,dark,0,.069,-.019,.03,.069,.019)
    const eye=group(head,.128*s,.059,-.116)
    eye.rotation.y=-s*.53
    oval(eye,material(0x0d0301,{roughness:.09}),0,0,0,.052,.044,.041)
    oval(eye,pupil,0,0,-.036,.019,.02,.009)
    oval(eye,flat(0xffe4aa),-.004,.007,-.046,.004,.006,.002)
    halo(eye,0,0,-.047,.25,0xff1800,.75)
    line(eye,dark,.005,[[-.047,.006,-.022],[0,.032,-.026],[.046,.006,-.022]])
    for(let k=-5;k<=5;k++)rod(eye,dark,V(.007*k,.027,-.025),V(.009*k,.052+random()*.009,-.05),.0019,.0006,4)
    oval(head,dark,.091*s,-.05,-.436,.017,.026,.01).rotation.z=s*.69
    rod(head,bone,V(s*.085,-.14,-.34),V(s*.084,-.224,-.345),.015,.002)
    line(head,bridle,.012,[[0,.104,.153],[s*.147,.02,.065],[s*.159,-.028,-.048],[s*.119,-.063,-.26],[s*.09,-.147,-.29]])
    mesh(head,new T.TorusGeometry(.029,.006,7,20),brass,.15*s,-.034,-.06).rotation.y=Math.PI/2
  }
  line(head,bridle,.012,[[-.12,-.092,-.27],[-.102,.011,-.29],[0,.041,-.288],[.102,.011,-.29],[.12,-.092,-.27]])
  oval(head,cloth,0,-.137,.092,.174,.073,.163).rotation.x=.48
  const scarf=group(head,0,-.119,.173)
  const strips=[]
  for(let i=0;i<2;i++){
    const g=new T.PlaneGeometry(1.4-i*.36,.104-i*.04,24,2).translate(0,0,0)
    const strip=mesh(scarf,g,cloth)
    strip.rest=g.attributes.position.array.slice()
    strips.push(strip)
  }
  return {head,jaw,strips}
}
function neckModel(root){
  const res=24,cols=20
  const geo=new T.PlaneGeometry(1,1,cols,res)
  const p=geo.attributes.position
  const obj=mesh(root,geo,hide)
  obj.frustumCulled=false
  const curve=new T.CatmullRomCurve3([V(0,1.54,-.62),V(),V(),V()])
  return function shape(end){
    curve.points[1].set(0,1.52,-1.14)
    curve.points[2].copy(end).lerp(V(0,1.5,-1.42),.54)
    curve.points[2].z-=.12
    curve.points[3].copy(end)
    for(let i=0;i<=res;i++){
      const t=i/res,center=curve.getPoint(t),up=curve.getTangent(t)
      const horizontal=V(1,0,0).cross(up).normalize(),across=up.clone().cross(horizontal)
      const r=.131+.217*(1-t)**2
      for(let k=0;k<=cols;k++){
        const a=k/cols*Math.PI*2
        const point=center.clone().addScaledVector(across,Math.cos(a)*r*.88).addScaledVector(horizontal,Math.sin(a)*r*1.12)
        p.setXYZ(i*(cols+1)+k,...point.toArray())
      }
    }
    p.needsUpdate=true
    geo.computeVertexNormals()
  }
}
function person(root){
  // The collar serves as the attachment point for the camel's bite.
  const collar=group(root)
  const fabric=material(0xa8916d),linen=material(0xd1bfa0),coat=material(0x5c5140)
  oval(collar,fabric,0,-.258,-.045,.248,.323,.159)
  oval(collar,linen,0,.154,-.066,.131,.166,.143)
  oval(collar,coat,0,.163,-.155,.117,.08,.084)
  for(let i=0;i<3;i++)oval(collar,linen,0,.21+.031*i,-.072,.144-i*.009,.057,.165-i*.013).rotation.z=(i-1)*.13
  oval(collar,linen,0,.054,-.064,.159,.076,.159)
  oval(collar,cloth,0,0,-.043,.16,.053,.146)
  box(collar,coat,0,-.29,.107,.317,.347,.128)
  rod(collar,bridle,V(0,-.528,-.04),V(0,-.459,-.04),.187,.192,18)
  const limbs=[]
  for(const s of [-1,1]){
    const arm=group(collar,s*.212,-.081,-.054)
    oval(arm,fabric,0,-.127,0,.081,.203,.083)
    const elbow=group(arm,0,-.276,0)
    rod(elbow,fabric,V(),V(0,-.265,0),.081,.062)
    oval(elbow,dark,0,-.311,0,.059,.083,.071)
    if(s===1){
      rod(elbow,dark,V(0,-.31,.09),V(0,-.31,-.18),.026,.036)
      rod(elbow,flat(0xffdc96),V(0,-.31,-.18),V(0,-.31,-.193),.037)
    }
    const leg=group(collar,s*.115,-.547,-.045)
    oval(leg,coat,0,-.154,0,.112,.256,.111)
    const knee=group(leg,0,-.374,0)
    rod(knee,coat,V(),V(0,-.321,0),.096,.067)
    rod(knee,dark,V(0,-.283,0),V(0,-.422,0),.078)
    oval(knee,dark,0,-.425,-.064,.078,.069,.145)
    limbs.push({s,arm,elbow,leg,knee})
  }
  const pose=(mount,panic,t)=>{
    for(const {s,arm,elbow,leg,knee} of limbs){
      arm.rotation.z=s*(.19+panic*(1.05+.58*Math.cos(10*t+s)))
      arm.rotation.x=mount*1.19+panic*Math.sin(t*8+s)
      elbow.rotation.x=.38+.5*panic
      leg.rotation.x=mount*1.1+.62*panic*Math.sin(8*t+s)
      leg.rotation.z=s*(.14+.66*mount+.25*panic)
      knee.rotation.x=-.16-1.12*mount-.69*panic
    }
  }
  return {collar,pose}
}
export function camel(scene,assets){
  const root=group(scene),body=group(root)
  // Object-space grain follows both the modeled muzzle and flexing neck.
  for(const m of [hide,bridle,cloth]){
    m.onBeforeCompile=shader=>{
      shader.uniforms.grain={value:assets.sand}
      shader.uniforms.mottle={value:assets.rock}
      shader.vertexShader='varying vec3 surface;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsurface=position;')
      shader.fragmentShader='varying vec3 surface; uniform sampler2D grain, mottle;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 q=surface.xy+surface.z*vec2(.735,.33);
        float fur=texture2D(grain,q*vec2(1.1,.55)).r;
        float tint=texture2D(mottle,q*.58).r;
        diffuseColor.rgb*=clamp(.69+1.03*(tint-.4)+4.8*(fur-.37),.28,1.32);`)
    }
  }
  mesh(body,assets.body,hide)
  fur(body,assets.body,3,.033)
  const {head,jaw,strips}=headModel(body,assets)
  const shape=neckModel(body)
  const {collar,pose}=person(body)
  const legs=[]
  for(const s of [-1,1]){
    for(const f of [-1,1]){
      const leg=group(body,.23*s,1.34,.702*f)
      oval(leg,hide,0,-.212,0,.143,.382,.172)
      rod(leg,hide,V(0,-.38,0),V(0,-.683,0),.126,.066)
      const knee=group(leg,0,-.653,0)
      oval(knee,hide,0,0,0,.092,.11,.1)
      rod(knee,hide,V(),V(0,-.587,0),.071,.042)
      oval(knee,dark,0,-.612,-.054,.098,.081,.164)
      oval(knee,hide,0,-.563,0,.072,.066,.07)
      legs.push({leg,knee,s,f})
    }
  }
  line(body,dark,.037,[[0,1.78,1.04],[0,1.52,1.16],[.08,.86,1.09]])
  oval(body,dark,.08,.795,1.08,.073,.18,.068)
  oval(body,cloth,0,1.989,-.429,.411,.168,.371)
  oval(body,bridle,0,2.12,-.428,.337,.103,.319)
  // Keep the mouth and collar in one coordinate system throughout the lift.
  function animate(t,run){
    const cycle=t*14
    body.position.y=run*(.048+.094*Math.sin(cycle))
    for(const {leg,knee,s,f} of legs){
      const phase=cycle+s*1.43+f*.39
      leg.rotation.x=.066*f+run*.75*Math.sin(phase)
      knee.rotation.x=f*(.11+run*(.52+.47*Math.cos(phase)))
    }
    shape(head.position)
    for(const [j,strip] of strips.entries()){
      const p=strip.geometry.attributes.position
      for(let i=0;i<p.count;i++){
        const u=i%25/24,a=8*u-9*t+j
        p.setXYZ(i,(.27+j*.14+Math.sin(a)*.123)*u,strip.rest[i*3+1]-u*(.42-.27*run+Math.cos(a)*.104+j*.29),u*(1.34-j*.27))
      }
      p.needsUpdate=true
      strip.frustumCulled=false
    }
  }
  return {root,body,head,jaw,animate,collar,pose}
}
