import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {V,group,mesh,add,box,rod,line,oval,halo,flat,material,seed,canvasTexture} from './geometry.js'
import {height} from './terrain.js'
import {rooms,door,stone} from './story.js'

const oxide=material(0x5c2e1c,{metalness:.35})
const bronze=material(0x98713a,{metalness:.44,roughness:.51})
const iron=material(0x292829,{metalness:.5})
const white=material(0xad9c7b)
const wine=material(0x9e1c12)
const leather=material(0x392117)
const olive=material(0x3d433c)
const black=material(0x0f1010)
const copper=material(0xbf5528)
const amber=flat(0xffc075)
const wick=flat(0xffe5aa)
const vermilion=flat(0xe13418)
const random=seed(321)

// Static details share a draw call per surface. Keep near and far groups
// separate so the engine can skip furniture while walking between huts.
function batch(parent){
  const byMaterial=new Map()
  parent.updateWorldMatrix(true,true)
  const inverse=parent.matrixWorld.clone().invert()
  parent.traverse(o=>{
    if(!o.isMesh)return
    const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
    g.applyMatrix4(inverse.clone().multiply(o.matrixWorld))
    if(!byMaterial.has(o.material))byMaterial.set(o.material,[])
    byMaterial.get(o.material).push(g)
  })
  parent.clear()
  for(const [m,parts] of byMaterial)mesh(parent,mergeGeometries(parts),m)
}

function ink(draw){
  const map=canvasTexture((c,n)=>{
    c.scale(n/512,n/512)
    draw(c)
  },512)
  map.colorSpace=T.SRGBColorSpace
  return map
}
function placard(i){
  return flat(0xffffff,{map:ink(c=>{
    c.fillStyle='#241e1a';c.fillRect(0,0,512,512)
    c.lineWidth=6;c.strokeStyle='#a78a59';c.strokeRect(14,14,484,484)
    c.fillStyle='#edcc9a';c.textAlign='center'
    c.font='bold 255px Georgia,serif';c.fillText('0'+(i+1),256,320)
    c.font='bold 52px monospace';c.fillText(['QUARTERS','STABLE','RADIO'][i],256,422)
    for(let j=0;j<6000;j++){
      c.fillStyle=random()<.5?'#1408007a':'#f4e6be30'
      c.fillRect(random()*512,random()*512,random()*7,random()*5)
    }
  })})
}
function paper(){
  return material(0xc8b58e,{map:ink(c=>{
    c.fillStyle='#ffefc8';c.fillRect(0,0,512,512)
    c.fillStyle='#784628';c.fillRect(250,0,10,512)
    for(let j=0;j<2;j++){
      for(let y=59;y<471;y+=26){
        c.fillStyle=y===345?'#aa2b10':'#433127'
        for(let x=35;x<217-random()*36;x+=7)c.fillRect(j*258+x,y+random()*6,8,3+random()*6)
      }
    }
    c.fillStyle='#952717';c.fillRect(352,8,16,116)
  }),emissive:0x472709})
}

function lamp(p,x,y,z){
  const bulb=group(p,x,y,z)
  for(const d of [-1,1]){
    rod(bulb,iron,V(0,d*.121,0),V(0,d*.178,0),.125,.085,18)
    rod(bulb,bronze,V(.11*d,-.13,0),V(.11*d,.14,0),.01)
  }
  oval(bulb,wick,0,0,0,.08,.14,.08)
  line(bulb,iron,.008,[[-.08,.15,0],[-.09,.24,0],[0,.31,0],[.09,.24,0],[.08,.15,0]])
}
function crate(p,x,y,z,a,b,c,plank){
  box(p,plank,x,y+b/2,z,a,b,c)
  for(const s of [-1,1])box(p,leather,x+s*(a*.5-.065),y+b/2,z,.065,b+.024,c+.024)
  box(p,bronze,x,y+b*.69,z+c*.5,.086,.11,.024)
}
function radio(p,x,y,z,size){
  const r=group(p,x,y,z)
  r.scale.setScalar(size)
  box(r,olive,0,.235,0,.82,.47,.4)
  box(r,black,0,.24,.204,.76,.408,.013)
  box(r,amber,.156,.304,.216,.304,.103,.012)
  for(let j=0;j<14;j++)box(r,iron,.024+j*.02,.327,.227,.005,j%3?.025:.044,.007)
  for(let j=0;j<12;j++)box(r,iron,-.193,.109+j*.022,.226,.24,.011,.02)
  for(let j=0;j<3;j++)rod(r,j===2?bronze:iron,V(.036+j*.121,.127,.213),V(.036+j*.121,.127,.279),.045)
  rod(r,iron,V(.341,.45,-.103),V(.52,.97,-.103),.011)
  oval(r,vermilion,.337,.305,.24,.012,.012,.015)
}
// Soft contact shadows around the walls and furniture. One small baked
// opacity map per floor avoids running several shadow maps on phones.
function floorShadows(hut,{w,d},i){
  const map=canvasTexture((ctx,n)=>{
    const layer=ctx.createLinearGradient(0,0,n,0)
    for(const [at,c] of [[0,.82],[.09,.35],[.37,.03],[.65,0],[.87,.16],[1,.78]])
      layer.addColorStop(at,'rgba(0,0,0,'+c+')')
    ctx.fillStyle=layer
    ctx.fillRect(0,0,n,n)
    ctx.translate(n/2,n/2)
    ctx.scale(n/(w*2),n/(d*2))
    ctx.fillStyle='#100904'
    ctx.filter='blur(14px)'
    const shadow=(x,z,b,h)=>ctx.fillRect(x-b/2,z-h/2,b,h)
    shadow(2.18,-.3,2.02,1.08)
    shadow(-w+.85,0,1.28,2*d-2)
    if(i<2)shadow(2.86,-d+.64,1.55,1.28)
    for(const a of [-1,1])for(const b of [-1,1])
      shadow(a*(w+door)*.5,b*d,w-door,.65)
    ctx.filter='none'
    ctx.globalAlpha=.62
    for(const a of [-1,1])for(const b of [-1,1])
      shadow(2.18+a*.92,-.33+b*.39,.18,.18)
  },512)
  const mat=flat(0x27160d,{map,transparent:true,depthWrite:false,opacity:.75})
  mesh(hut,new T.PlaneGeometry(w*2,d*2).rotateX(-Math.PI/2),mat,0,.022,0)
}
// Clues are built into the rooms, readable with the beam even without sound.
function evidence(p,i,w,d){
  if(i===1){
    // A vacant harness peg, a torn shirt collar and an oxidised bell.
    const x=1.98,z=-d+.27
    box(p,leather,x,2.14,z,1.64,.166,.09)
    for(const k of [-1,0,1]){
      const a=x+k*.61
      rod(p,iron,V(a,2.14,z),V(a,2.23,z+.29),.03)
      if(!k)continue
      line(p,k<0?wine:leather,.044,[[a-.055,2.17,z+.152],[a-.159,1.76,z+.153],[a,1.43,z+.21],[a+.11,1.6,z+.2],[a+.025,2.2,z+.18],[a-.055,2.17,z+.152]])
      rod(p,bronze,V(a,1.43,z+.21),V(a,1.21,z+.21),.07,.14,21)
      oval(p,iron,a,1.208,z+.21,.04,.055,.04)
    }
    const scrap=group(p,x,2.21,z+.15)
    scrap.rotation.z=-.23
    for(const sign of [-1,1])
      box(scrap,white,.098*sign,-.124,0,.174,.309,.048).rotation.z=sign*.34
    for(let j=0;j<9;j++)box(scrap,white,(j-4)*.031,-.327,0,.03,.19+random()*.258,.021)
    return
  }
  const map=ink(c=>{
    c.lineWidth=4
    c.lineJoin='round'
    c.lineCap='round'
    if(i===0){
      // One person kept tally until the ink changed hands.
      for(let row=0;row<4;row++){
        c.strokeStyle=row===3?'#741509':'#2c160e'
        for(let j=0;j<(row===3?2:20);j++){
          const x=26+(j+.57*Math.floor(j/5))*21
          const y=55+row*99+random()*8
          c.beginPath()
          if(j%5===4){c.moveTo(x-98,y+55);c.lineTo(x-4,y+19)}
          else{c.moveTo(x,y);c.lineTo(x+random()*10-10,y+60+random()*17)}
          c.stroke()
        }
      }
    }else{
      // Survey chart with contours, marked route and a scribbled-out crater.
      c.fillStyle='#c6ac7a';c.fillRect(0,0,512,512)
      c.strokeStyle='#64563764';c.lineWidth=1.4
      for(let j=0;j<512;j+=32){
        c.strokeRect(j,0,32,512);c.strokeRect(0,j,512,32)
      }
      c.strokeStyle='#663c1bbe';c.lineWidth=1
      for(let j=0;j<23;j++){
        c.beginPath()
        for(let x=-1;x<516;x+=5)c.lineTo(x,28*j-63+32*Math.sin(x/88)*Math.sin(j*.3)+44*Math.cos(x/118+j*.27)+random()*5)
        c.stroke()
      }
      c.strokeStyle='#700e08';c.lineWidth=6;c.setLineDash([8,8])
      c.beginPath();c.moveTo(222,444);c.lineTo(104,324);c.lineTo(274,222);c.lineTo(243,164);c.lineTo(389,93);c.stroke()
      c.setLineDash([])
      for(const [x,y] of [[222,444],[104,324],[274,222]])c.strokeRect(x-17,y-15,34,30)
      c.beginPath()
      c.strokeStyle='#241512';c.lineWidth=4
      for(let a=0;a<91;a+=.19)c.lineTo(389+Math.sin(a)*a*.96+random()*12,93+Math.cos(a)*a*.66+random()*9)
      c.stroke()
      c.font='bold 18px monospace';c.fillStyle='#37221b';c.fillText('SECTOR  09',25,44)
    }
    for(let j=0;j<7500;j++)c.clearRect(random()*512,random()*512,random()*5,random()*3)
  })
  const skin=material(0xffffff,{map,transparent:true,alphaTest:.1})
  mesh(p,new T.PlaneGeometry(1.46,1.22),skin,i===0?-w*.6:w*.6,1.75,-d+.159).rotation.z=i===0?-.036:.067
}

function furnishings(p,i,r,wood,plank){
  const {w,d}=r
  const x=-w+.85
  if(i===0){
    // Empty bunks and a pair of enamel cups.
    for(const z of [-1.38,1.38]){
      const cot=group(p,x,0,z)
      for(const a of [-1,1])for(const b of [-1,1])rod(cot,oxide,V(a*.55,0,b*1.02),V(a*.55,.88,b*1.02),.032)
      box(cot,iron,0,.38,0,1.18,.1,2.16)
      box(cot,white,0,.49,0,1.12,.15,2.11)
      box(cot,olive,0,.58,.37,1.17,.052,1.43)
      oval(cot,white,0,.62,-.741,.468,.123,.258)
      for(let j=0;j<6;j++)rod(cot,oxide,V(-.48+j*.194,.41,-1.02),V(-.48+j*.194,.84,-1.02),.013)
      rod(cot,oxide,V(-.58,.85,-1.02),V(.58,.85,-1.02),.028)
    }
    crate(p,2.79,.03,-2.76,1.21,.68,.83,plank)
    crate(p,2.91,.71,-2.76,.72,.46,.63,wood)
    for(const s of [-1,1]){
      const a=s*.097+2.93
      rod(p,white,V(a,.89,-.37),V(a,1.021,-.37),.055,.069)
      rod(p,iron,V(a,1.02,-.37),V(a,1.025,-.37),.062)
    }
    for(let j=0;j<4;j++){
      const c=group(p,1.45+j*.48,2.38,-d+.22)
      box(c,bronze,0,0,0,.055,.1,.11)
      if(j!==2)box(c,j===1?wine:olive,0,-.48,.055,.38,.98,.082).rotation.z=random()*.19
    }
  }else if(i===1){
    for(let j=0;j<4;j++)box(p,wood,x+.58,.87,-2.94+j*1.98,.14,1.74,.14)
    for(let j=0;j<3;j++)box(p,plank,x+.58,.38+j*.492,0,.095,.166,6.06)
    for(let j=0;j<4;j++){
      const b=group(p,x,.03+j*.56,-1.91)
      box(b,plank,0,.29,0,1.04,.54,1.68)
      for(const a of [-1,1])box(b,leather,0,.29,a*.44,1.06,.56,.048)
    }
    for(let j=0;j<4;j++){
      const y=2.2-j*.036
      const m=j===3?wine:leather
      const z=.45+j*.5
      line(p,m,.033,[[x+.57,y,z],[x+.47,y-.86,z-.13],[x+.87,y-1.03,z+.07],[x+.79,y,z]])
      rod(p,bronze,V(x+.71,y-.98,z),V(x+.71,y-1.21,z),.052,.136,14)
    }
    box(p,wine,x+.695,1.12,2.05,.05,1.12,.174).rotation.x=.24
    box(p,plank,2.89,.34,-3.54,1.75,.49,.91)
    box(p,black,2.89,.59,-3.54,1.6,.02,.76)
    for(let j=0;j<3;j++)rod(p,oxide,V(2.8+j*.23,0,-3.1),V(2.6+j*.31,2.8,-3.9),.029)
  }else{
    for(let j=0;j<2;j++){
      const c=group(p,x,.03,-1.29+j*2.23)
      c.rotation.y=Math.PI/2
      box(c,iron,0,1.185,0,1.49,2.37,.628)
      for(let k=0;k<4;k++){
        box(c,olive,0,.361+.547*k,.32,1.42,.523,.047)
        for(let v=0;v<8;v++)box(c,black,-.6+v*.065,.363+.547*k,.35,.034,.25,.032)
        for(let v=0;v<4;v++)oval(c,v===k?vermilion:bronze,.12+v*.145,.362+.547*k,.38,.038,.038,.038)
      }
      line(c,black,.022,[[-.4,1.77,.39],[-.22,1.21,.65],[.28,.78,.6],[.42,1.17,.39]])
    }
    radio(p,2.68,.89,-.48,1.14)
    for(let j=0;j<2;j++){
      line(p,iron,.017,[[2.77,1,-.5],[3.12,.7,-1],[2.73,.101,-1.68],[1.46,.055,-2],[1.4+j*.55,2.91,-3.2]])
    }
    box(p,black,2.179,.913,-.097,.241,.05,.147)
    box(p,white,2.179,.943,-.097,.209,.012,.125)
    for(const s of [-1,1])oval(p,iron,2.179+s*.054,.95,-.097,.025,.012,.025)
  }
}

export function outpost(scene,a){
  const all=group(scene)
  const surface=(tex,color,bump)=>material(color,{map:tex,bumpMap:tex,bumpScale:bump})
  const wood=surface(a.weathered_brown_planks,0x705849,.17)
  const plaster=surface(a.damaged_plaster,0xc8a579,.16)
  const plank=surface(a.weathered_brown_planks,0xa88b67,.18)
  const sheet=surface(a.rusty_corrugated_iron,0x826154,.13)
  const page=paper()
  const structures=rooms.map((r,i)=>{
    const {x,z,w,d}=r
    const floor=height(x,z)+.095
    const hut=group(all,x,floor,z)
    const shell=group(hut),inside=group(hut)
    const wall=i===1?plank:plaster
    const sign=placard(i)
    // Leave both doors open. Weathered beams frame thick adobe walls.
    for(const s of [-1,1]){
      for(const side of [-1,1]){
        box(shell,wall,side*(w+door)/2,1.38,d*s,w-door,3.24,.265)
        box(shell,wood,side*(door+.066),1.22,d*s,.157,2.61,.383)
        box(shell,wood,side*(w-.06),1.47,d*s,.19,3.15,.34)
      }
      box(shell,wall,0,2.7,d*s,2*door,.61,.268)
      box(shell,wood,0,2.429,d*s,2.7,.184,.369)
      const signObj=mesh(shell,new T.PlaneGeometry(.88,.88),sign,1.84*s,1.85,s*(d+.148))
      signObj.rotation.y=s===1?0:Math.PI
      signObj.rotation.z=s*.035
      for(let j=0;j<4;j++)box(shell,wood,s*w,2.11+j*.081,0,.18,.045,1.94)
      for(const dir of [-1,1]){
        box(shell,wall,s*w,1.42,dir*(d+1)*.5,.26,3.22,d-1)
        box(shell,iron,s*w,1.78,dir*.824,.16,1.21,.047)
      }
      box(shell,wall,s*w,.49,0,.26,1.51,2.02)
      box(shell,wall,s*w,2.77,0,.26,.56,2.02)
      box(shell,wood,s*w,1.215,0,.44,.084,2.25)
      box(shell,wood,s*w,2.48,0,.331,.144,2.25)
      for(let j=0;j<6;j++)rod(shell,iron,V(s*w,1.23,-.71+j*.283),V(s*w,2.43,-.71+j*.283),.015)
      // Broad lintels and splintered, uneven porches
      for(let k=0;k<=7;k++)box(shell,wood,-w+.21+(2*w-.42)*k/7,2.905,d*s,.15,.17,1+random()*.32)
      box(shell,wood,1.16*s,1.26,d+.98,.103,2.78,.106)
      box(shell,wood,1.26*s,2.69,d+.52,.11,.126,1.44).rotation.x=.166
    }
    box(shell,i===2?sheet:plank,0,2.75,d+.54,3.09,.105,1.56).rotation.x=.166
    box(shell,wood,0,-.126,0,2*w,.233,2*d+.5)
    box(shell,wood,0,2.99,0,w*2,.126,d*2)
    for(let j=0;j<7;j++)box(inside,plank,0,2.86,(j-3)*.925,2*w-.12,.165,.148)
    for(let k=0;k<12;k++)box(inside,k%4?plank:wood,0,0,-d+(k+.5)*d/6,2*w,.035,d/6-.009)
    if(i===1){
      for(const s of [-1,1]){
        box(shell,sheet,s*(w*.5+.14),3.52,0,w+.76,.161,d*2+.8).rotation.z=-s*.233
        for(let j=0;j<6;j++)box(shell,plank,0,3.1+j*.166,s*d,2*w*(1-.167*j),.166,.15)
      }
      for(let j=0;j<6;j++){
        const h=1.26+j*.04
        box(shell,wood,-w-j*.89,h/2,d+.88,.115,h,.116)
        if(j<5)for(const y of [.49,.99])box(shell,plank,-w-.442-j*.89,y,d+.88,.96,.128,.067)
      }
    }else{
      box(shell,plaster,0,3.146,0,w*2+.3,.28,d*2+.34)
      for(const s of [-1,1])box(shell,wall,s*w,3.35,0,.29,.41,2*d+.32)
      if(i===0){
        box(shell,plaster,-2.61,3.66,1.95,.73,1.01,.77)
        box(shell,wood,-2.61,4.157,1.95,.85,.125,.88)
        const lineTop=V(-w+.2,3.78,d+.16)
        rod(shell,wood,V(-w+.2,2.61,d+.16),lineTop,.049)
        rod(shell,oxide,lineTop,V(-w-3.75,2.19,d+.16),.012)
        for(let j=0;j<4;j++)box(shell,j===2?wine:plank,-w-.34-j*.734,3.15-j*.297,d+.16,.51,.87,.034).rotation.z=.31
        rod(shell,wood,V(-w-3.75,-2,d+.16),V(-w-3.75,2.34,d+.16),.071)
      }else{
        const x=1.69
        for(const s of [-1,1]){
          rod(shell,iron,V(x+s*.86,3,0),V(x,9.1,0),.071)
          rod(shell,iron,V(x,8.8,0),V(x+s*4,3,.51),.016)
          for(let j=0;j<7;j++){
            const width=.76-j*.1
            rod(shell,oxide,V(x+s*width,3.51+j*.68,0),V(x-s*width,4.19+j*.68,0),.022)
          }
        }
        rod(shell,iron,V(x,8.77,0),V(x,11,0),.035)
        for(let j=0;j<4;j++)box(shell,white,x,9.367+j*.419,0,2.85-j*.61,.037,.038)
        oval(shell,vermilion,x,11,0,.089,.089,.089)
        halo(hut,x,11,0,1.33,0xff2300,.92)
      }
    }
    // Writing table, journal, light and old pencil.
    box(inside,plank,2.18,.826,-.33,2.1,.109,.996)
    for(const s of [-1,1])for(const b of [-1,1])box(inside,wood,2.18+s*.92,.435,-.33+b*.391,.105,.855,.098)
    const book=group(inside,1.603,.923,-.163)
    book.rotation.y=-.386
    box(book,wine,0,0,0,.69,.063,.434)
    box(book,page,0,.046,0,.633,.044,.409)
    box(book,wine,.087,.073,.142,.035,.005,.271)
    rod(inside,copper,V(1.941,.902,.111),V(2.153,.902,-.23),.011)
    lamp(inside,1.46,1.09,-.694)
    const fire=halo(hut,1.45,1.124,-.62,1.47,0xff8828,.81)
    const pin=mesh(hut,new T.OctahedronGeometry(.073),wick,1.59,1.38,-.16)
    const lampLight=add(scene,new T.PointLight(0xffa75c,4,6),x+1.399,floor+1.343,z-.617)
    evidence(inside,i,w,d)
    floorShadows(hut,r,i)
    furnishings(inside,i,r,wood,plank)
    batch(shell)
    batch(inside)
    return {inside,pin,fire,lampLight}
  })
  const beacon=group(all,stone.x,height(stone.x,stone.z),stone.z)
  box(beacon,plaster,0,.82,0,.58,1.85,.51)
  for(const s of [-1,1])box(beacon,wine,0,1.216,.26*s,.59,.147,.023)
  const whiteLight=flat(0xd2edff)
  oval(beacon,whiteLight,0,1.852,0,.103,.164,.103)
  halo(beacon,0,1.89,0,3.75,0xbbdbff,.91)
  return function update(t,p,story,movie){
    all.visible=!movie
    beacon.visible=story.complete
    structures.forEach(({inside,pin,fire,lampLight},i)=>{
      const r=rooms[i],dist=Math.hypot(p.x-r.x,p.z-r.z)
      inside.visible=dist<20
      const pulse=1+Math.sin(t*11+i)*.036+Math.sin(t*7)*.072
      lampLight.intensity=movie?0:(4.55*pulse)
      fire.material.opacity=pulse*.72
      pin.visible=!story.read.has(i)&&dist<8
      pin.position.y=1.38+.083*Math.sin(t*3)
      pin.rotation.y=t*2
    })
  }
}
