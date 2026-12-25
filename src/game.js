import * as T from 'three'
import {V,add,loadAssets,ease,sat,mix} from './geometry.js'
import {height,environment,moonDir,markers,PIT} from './terrain.js'
import {flashlight,props,antlion} from './props.js'
import {camel} from './camel.js'

const $=id=>document.getElementById(id)
const tau=Math.PI*2
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const point=(x,z,y=0)=>V(x,height(x,z)+y,z)
const forward=a=>V(-Math.sin(a),0,-Math.cos(a))
const up=V(0,1,0)
export async function game(canvas,audio,input,finish){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(66,1,.025,330)
  camera.rotation.order='YXZ'
  scene.add(camera)
  const assets=await loadAssets()
  const {uniforms:u,sky}=environment(scene,camera,assets)
  const updateProps=props(scene,assets),light=flashlight(camera),monster=antlion(scene),beast=camel(scene,assets)
  const {root,head,jaw,animate,collar,pose}=beast
  add(scene,new T.HemisphereLight(0xaccff2,0x695e61,1.03))
  const moon=add(scene,new T.DirectionalLight(0xb6deff,1.84),...moonDir.toArray())
  const key=add(scene,new T.PointLight(0xffa55c,0,10))
  const rim=add(scene,new T.PointLight(0xa3dafd,0,10))
  const quest=$('quest'),hud=$('hud'),count=$('count'),words=$('words'),blink=$('blink'),bearing=$('bearing')
  // Compile with all lights present. Visibility changes during the attack
  // only change intensities so the shader variants can be reused.
  if(renderer.extensions.has('KHR_parallel_shader_compile'))await renderer.compileAsync(scene,camera)
  else renderer.compile(scene,camera)
  let t,mode,progress,foot,side,extra,alarm,wait,signal,sayUntil,flash,shiver,moved,capture,origin,turn,runDist,rideYaw
  let player=V(),yaw,pitch,sway,walk,beam,fade
  let width,heightPx,quality=1,frames=0,cost=0
  function resize(){
    width=innerWidth;heightPx=innerHeight
    camera.aspect=width/heightPx
    const x=Math.min(.338,Math.max(.085,camera.aspect*.436))
    moon.position.set(x,.265,-1).normalize()
    u.sun.value.copy(moon.position)
    const ratio=Math.min(devicePixelRatio,input.mobile?1.65:1.5,Math.sqrt(1820000/(width*heightPx)))*quality
    renderer.setPixelRatio(ratio)
    renderer.setSize(width,heightPx,false)
  }
  function say(s,seconds=3){
    words.textContent=s
    sayUntil=t+seconds
  }
  function start(){
    mode='walk';t=progress=foot=extra=alarm=signal=shiver=moved=walk=sway=0
    side=1;wait=3.4+Math.random()*2;fade=1
    player=point(0,3)
    yaw=0;pitch=-.165;capture=undefined
    input.clear()
    resize()
    flash=true
    $('torch').setAttribute('aria-pressed','true')
    root.visible=false
    monster(0,0)
    hud.hidden=false
    quest.textContent='灯りをたどる'
    count.hidden=false
    count.textContent='0 / 3'
    u.lit.value.set(1,.12,.12)
    key.intensity=rim.intensity=0
    u.shadow.value.y=u.rider.value.y=-100
    say(input.mobile?'左で移動　右で見回す':'W A S D で移動　マウスで見回す',4)
    audio.bell()
  }
  function toggle(){
    if(mode!=='walk')return
    flash=!flash
    $('torch').setAttribute('aria-pressed',String(flash))
    audio.burst(.19,2340,.075,.28)
    audio.burst(.19,630,.1,.28,.04)
  }
  function hint(){
    if(progress>=3){bearing.hidden=true;return}
    const [x,z]=markers[progress]
    const delta=wrap(Math.atan2(player.x-x,player.z-z)-yaw)
    const half=Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect)
    bearing.hidden=Math.abs(delta)<half*.79&&Math.abs(pitch)<.6
    const left=delta>0
    const vertical=Math.abs(delta)<half*.79
    bearing.style.left=vertical?'50%':(left?'5%':'95%')
    bearing.style.top=vertical?(pitch<0?'18%':'77%'):'50%'
    bearing.style.transform='translate(-50%,-50%) rotate('+(vertical?(pitch<0?-45:135):(left?-135:45))+'deg)'
  }
  function explore(dt,s){
    const [right,front]=input.move()
    const speed=(input.sprint()?4.15:2.63)*Math.min(1,Math.hypot(right,front))
    const a=Math.atan2(right,front)
    yaw=wrap(yaw-input.dx)
    pitch=T.MathUtils.clamp(pitch-input.dy,-1.32,1.39)
    const stride=speed*dt
    player.addScaledVector(forward(yaw-a),stride)
    // Keep a reachable path around each pole, even if the player walks into it.
    for(const [x,z] of markers){
      const off=V(player.x-x+.56,0,player.z-z)
      if(off.length()<.48)player.addScaledVector(off.normalize(),.48-off.length())
    }
    player.x=T.MathUtils.clamp(player.x,-55,55)
    player.z=T.MathUtils.clamp(player.z,-107,24)
    player.y=height(player.x,player.z)
    moved+=stride
    foot+=stride
    walk=mix(walk,speed/3,1-Math.exp(-dt*9))
    if(foot>.99){
      foot-=.99
      side*=-1;audio.step(side*.22)
      if(extra===0&&moved>4)extra=.46
    }
    if(extra>0){
      extra-=dt
      if(extra<=0){
        if(speed<.09||moved>10){audio.step(-.73,true,.83);extra=-1}
        else extra=0
      }
    }
    sway=Math.sin(moved*3.17)*walk*s
    const bob=.032*Math.cos(moved*6.34)*walk*s+.008*Math.sin(t*1.97)
    camera.position.copy(player).y+=1.63+bob
    camera.rotation.set(pitch,yaw,sway*.013)
    beam=flash
    if(progress<markers.length){
      const [x,z]=markers[progress]
      const dist=Math.hypot(player.x-x,player.z-z)
      if(dist<2.32){
        progress++
        count.textContent=progress+' / 3'
        audio.bell()
        if(progress<3){
          u.lit.value.setComponent(progress,1)
          say(progress===1?'……今、誰か歩いた？':'足跡が、二人分ある。',2.4)
          signal=t+1.7+Math.random()*.9
          extra=0
        }else{
          quest.textContent='帰り道を探す'
          count.hidden=true
          say('……風が止んだ。',2.4)
          wait+=Math.max(0,22-t)
          signal=0
        }
      }
      if(signal>0&&t>signal){
        signal=0
        audio.sample('camel',.55,progress===1?-.83:.7,.76)
        audio.step(.65,true,.79)
        shiver=.37
      }
      if(shiver>0){shiver-=dt;beam=flash&&shiver<.21}
      audio.bed(t,.91,.19+progress*.32)
    }else{
      alarm+=dt
      audio.bed(t,Math.max(0,1-alarm),Math.max(0,1-alarm*.53))
      if(alarm>wait){
        mode='grab';capture=t;turn=yaw
        origin=player.clone().addScaledVector(forward(yaw),-2.39)
        origin.y=height(origin.x,origin.z)
        root.visible=true;hud.hidden=true
        rideYaw=Math.atan2(origin.x,origin.z-PIT)
        runDist=Math.hypot(origin.x,origin.z-PIT)-22.5
        audio.step(.68,true,1.52)
        audio.sample('camel',1,.72,1.23)
        foot=0
      }
    }
    hint()
    light(beam,sway*.013,bob*.75,sway*.035,true)
    fade=1-ease(t/.72)
  }
  // Stage the camera in the same local space as the performer to allow a
  // rear attack from any heading, including when walking away from the lamps.
  function local(x,y,z){
    return V(x,y,z).applyAxisAngle(up,root.rotation.y).add(root.position)
  }
  function look(x,y,z,tx,ty,tz){
    camera.position.copy(local(x,y,z))
    camera.lookAt(local(tx,ty,tz))
  }
  function movie(dt,s){
    const f=t-capture,prev=f-dt,hit=n=>prev<n&&f>=n
    const period=(a,b)=>ease((f-a)/(b-a))
    const runStart=4.6,brake=14.5,toss=14.98
    const run=period(runStart,5.44)*(1-period(brake,14.96))
    const runT=sat((f-runStart)/(14.96-runStart))
    const travelled=runDist*(runT-.048*Math.sin(tau*runT))
    const facing=turn+wrap(rideYaw-turn)*period(3.15,4.77)
    root.rotation.y=facing
    root.position.copy(origin).addScaledVector(forward(rideYaw),travelled)
    root.position.y=height(root.position.x,root.position.z)
    key.position.copy(local(1.35,2.88,-2.85));key.intensity=7.7
    rim.position.copy(local(-1.5,4,1.5));rim.intensity=29
    u.shadow.value.copy(root.position)
    const neck=V(.09*Math.sin(f*10),2.68+.12*run*Math.sin(f*14+.3),-1.58-.12*run)
    head.rotation.set(-.09,.065*Math.cos(5*f),0)
    jaw.rotation.x=-.08
    collar.visible=true
    collar.position.set(0,2.79,-.43)
    collar.rotation.set(.23,0,0)
    pose(1,0,f)
    monster(f,period(17.21,17.59))
    beam=false
    fade=0
    if(hit(.39))audio.shock()
    if(hit(1.11)||hit(3.87)||hit(14.86)||hit(17.53))audio.crunch()
    if(hit(4.18))audio.sample('camel',.78,-.42)
    if(hit(14.72))audio.sample('roar',.56,-.37,.64)
    if(hit(16.8))audio.burst(.49,195,1.28,0,0,false,true,41)
    audio.bed(t,f>17.6?0:run*2.1+.12,f>17.6?0:.77)
    foot+=dt*run*6.65
    if(foot>=1){foot-=1;side*=-1;audio.step(side*.31,true,1.1)}
    if(f<1.19){
      collar.visible=false
      const spin=period(.065,.49),rush=period(.32,.76)
      const y=player.y-origin.y+1.59
      neck.set(.19*(1-rush),mix(y+.43,y+.065,rush),mix(-.96,-1.67,rush))
      head.rotation.set(.086,-.43+.62*rush,-.22*rush)
      jaw.rotation.x=-.82*period(.25,.58)*(1-period(.89,1.1))
      camera.position.copy(local(.04*spin,y,-2.39))
      camera.rotation.set(mix(pitch,.05,spin),turn-Math.PI*spin,.16*s*Math.sin(13*f))
      key.intensity=.8+1.26*rush
      key.position.copy(local(-.29,y-.21,-2.7))
      light(flash&&f<.43,.02,-.04,-.32,f<.6)
      fade=period(.94,1.105)
    }else if(f<runStart){
      u.lit.value.set(0,0,0)
      const lift=period(1.45,2.85),release=period(2.77,3.93)
      neck.set(0,mix(1.68,3.45,lift),mix(-1.942,-1.46,lift))
      neck.lerp(V(0,2.71,-1.61),period(2.83,3.81))
      head.rotation.x=.16+lift*.53-release*.77
      jaw.rotation.x=-.29*Math.sin(period(2.6,3.69)*Math.PI)
      const hold=V(0,-.147,-.409).applyEuler(head.rotation).add(neck)
      collar.position.copy(hold).lerp(V(0,2.79,-.43),release)
      collar.position.y+=Math.sin(release*Math.PI)*1.14
      collar.rotation.x=-.23+.46*release-.39*Math.sin(release*Math.PI)
      pose(release,1-release,f)
      u.rider.value.copy(local(0,0,-2.4))
      u.rider.value.y+=lift*11
      const distance=Math.max(4.22,2.48/camera.aspect)
      look(distance,2.04+lift*.32,-2.19+release*3.32,0,1.4+lift*1.13,-1.48+.89*release)
      fade=1-period(1.19,1.35)
    }else if(f<toss){
      const into=period(6.5,7.5)
      const distance=Math.max(4,2.15/camera.aspect)
      const bob=s*run*Math.sin(f*14)
      const lean=period(13,14.89)
      neck.x+=.22*into
      neck.y-=lean*.53
      collar.rotation.x+=lean*.54
      if(f<7.04){
        look(distance,2.08+.15*Math.sin(f),1.1+(f-runStart)*1.26,0,1.89,-.83)
      }else{
        collar.visible=false
        camera.position.copy(local(-.17,3.11+bob*.088,-.55))
        yaw=T.MathUtils.clamp(yaw-input.dx,-.87,.87)
        pitch=T.MathUtils.clamp(pitch-input.dy,-.38,.42)
        yaw*=Math.exp(-1.7*dt);pitch*=Math.exp(-1.7*dt)
        camera.rotation.set(-.205+pitch-.28*lean+bob*.016,rideYaw+yaw,.06*bob)
        beam=flash
      }
      if(f<7.04)yaw=pitch=0
      fade=Math.max(0,1-Math.abs(f-7.04)*6)
      light(flash,bob*.017,bob*.028,bob*.082,f>=7.04,true)
    }else{
      const u=sat((f-toss)/2.7)
      const y=2.81+12*u-25*u*u
      neck.y-=.66*Math.cos(u*4)
      jaw.rotation.x=-.32
      collar.position.set(0,y,-.49-22*u)
      collar.rotation.x=.88+u*6.18
      pose(0,1,f)
      const follow=period(15.52,16.43)
      if(f<16.28){
        const distance=Math.max(6.5,3.8/camera.aspect)
        look(distance+follow*2,4.5+4*follow,-3-9*follow,0,2.47+1.4*follow,-1-20*u)
      }else{
        collar.visible=false
        camera.position.copy(local(.2,Math.max(-6.12,y+.42),-.49-22*u))
        camera.lookAt(0,-9,PIT)
        camera.rotateZ(s*.35*Math.sin(f*4))
      }
      fade=Math.max(1-Math.abs(f-16.28)*7,period(17.58,17.78))
      key.position.copy(camera.position)
      key.intensity=f>16.28?17:11
      if(f>18.52){mode='end';finish()}
    }
    if(f>=1.19&&(f<runStart||f>=toss))light(false,0,0,0,false)
    head.position.copy(neck)
    animate(f,run)
    return run
  }
  function frame(dt){
    if(!mode||mode==='end')return
    if(innerWidth!==width||innerHeight!==heightPx)resize()
    t+=dt
    if(++frames>=60){
      if(cost>1.65&&quality>.64){quality=Math.max(.64,quality-.12);resize()}
      cost=frames=0
    }
    cost+=dt
    const s=input.steady()?.14:1
    camera.fov=camera.aspect<.85?78:65
    if(mode==='walk')explore(dt,s)
    else camera.fov+=movie(dt,s)*11
    input.dx=input.dy=0
    camera.updateProjectionMatrix()
    sky.position.copy(camera.position)
    u.eye.value.copy(camera.position)
    camera.getWorldDirection(u.beam.value)
    // The hand rests below the sight line so the pool catches nearby tracks.
    u.beam.value.y-=.119
    u.beam.value.normalize()
    u.torch.value=beam?1:0
    u.time.value=t
    updateProps(t,camera,u.lit.value,mode!=='walk'&&t-capture>=1.19)
    words.style.opacity=t<sayUntil?'1':'0'
    blink.style.opacity=String(sat(fade))
    renderer.render(scene,camera)
  }
  return {start,frame,toggle}
}
