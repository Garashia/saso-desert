import * as T from 'three'
import {V,mesh,seed,ease,mix} from './geometry.js'
export const PIT=-236
import {markers,rooms} from './story.js'
export const moonDir=V(.338,.265,-1).normalize()
// Shape the ridges asymmetrically, with a smoother corridor between the lamps.
function dunes(x,z){
  const r=Math.hypot(x,z-PIT)
  const u=x+.18*z+3*Math.sin(.19*z),w=z-.38*x+4*Math.sin(.093*x)
  const dune= 4.8*Math.sin(.077*u+.064*w)+1.6*Math.sin(.21*u-.035*w)+1.9*Math.sin(.093*w-.068*x)
  const land= .42*Math.sin(u*.33)+.48*Math.cos(.26*w)+.52*Math.sin(x*.22+z*.12)
    +(.15+.85*ease((Math.abs(x)-16)/23))*dune
  if(r>29)return land
  return mix(-12.6+.68*Math.min(21,r)+.14*Math.sin(5*r),land,ease((r-19)/10))
}

const plots=rooms.map(r=>({...r,y:dunes(r.x,r.z)}))
export function height(x,z){
  for(const r of plots){
    const d=Math.max(Math.abs(x-r.x)-r.w,Math.abs(z-r.z)-r.d)
    if(d<=1.8)return r.y
    if(d<6)return mix(r.y,dunes(x,z),ease((d-1.8)/4.2))
  }
  return dunes(x,z)
}

const vertexShader=`
varying vec3 pos, norm;
void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  pos=p.xyz;
  norm=normalize(mat3(modelMatrix)*normal);
  gl_Position=projectionMatrix*viewMatrix*p;
}`
export function environment(scene,camera,assets){
  const random=seed(42)
  const uniforms={
    dawn:{value:0},sun:{value:moonDir},skyMap:{value:assets.sky},luna:{value:assets.luna},sand:{value:assets.sand},
    torch:{value:1},eye:{value:V()},beam:{value:V()},pit:{value:PIT},time:{value:0},
    lamps:{value:markers.map(([x,z])=>V(x,height(x,z)+1.25,z))},lit:{value:V(1,.12,.12)},
    shadow:{value:V(0,-100,0)},rider:{value:V(0,-100,0)}
  }
  const sky=mesh(scene,new T.SphereGeometry(290,40,24),new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthWrite:false,vertexShader,
    fragmentShader:`
    varying vec3 pos;
    uniform vec3 sun;
    uniform float dawn;
    uniform sampler2D skyMap,luna;
    float hash(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){
      vec2 f=fract(p);p=floor(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(p),hash(p+vec2(1,0)),f.x),mix(hash(p+vec2(0,1)),hash(p+1.),f.x),f.y);
    }
    void main(){
      vec3 d=normalize(pos-cameraPosition);
      float h=max(0.,d.y);
      float a=atan(d.x,-d.z),b=asin(d.y);
      float r=length(d-sun);
      vec3 col=mix(vec3(.012,.026,.062),vec3(.121,.194,.266),exp(-7.*h));
      col+=vec3(.24,.32,.4)*exp(-6.5*r)+.05*exp(-1.8*r);
      vec3 s=vec3(d.x,.8*d.y-.6*d.x,.8*d.x+.6*d.y);
      vec3 galaxy=texture2D(skyMap,vec2(atan(s.x,-d.z)/6.283+.5,asin(s.y)/3.142+.49)).rgb;
      col+=max(galaxy-.047,0.)*vec3(.63,.8,1.05)*smoothstep(.0,.28,h);
      vec2 g=vec2(a,b)*210.;
      float star=hash(floor(g));
      col+=smoothstep(.981,1.,star)*exp(-24.*dot(fract(g)-.5,fract(g)-.5))*smoothstep(.025,.35,h);
      vec2 q=d.xz/(h+.085)*vec2(2.3,4.7);
      float cloud=noise(q)*.45+noise(q*2.3)*.27+noise(q*5.7)*.18+noise(q*13.)*.1;
      vec3 axis=normalize(cross(sun,vec3(0,1,0)));
      vec2 uv=vec2(dot(axis,d),dot(cross(axis,sun),d))/.086;
      float z=sqrt(max(0.,1.-dot(uv,uv)));
      float rock=texture2D(luna,.5+vec2(atan(uv.x,z)/6.283,asin(clamp(uv.y,-1.,1.))/3.142)).r;
      col+=vec3(.36,.4,.46)*exp(-13.*abs(r-.086));
      col=mix(col,vec3(.41+rock*.88)*vec3(1.,.977,.91),1.-smoothstep(.084,.086,r));
      col=mix(col,vec3(.3,.42,.56)*(.24+exp(-2.4*r)),smoothstep(.46,.84,cloud)*.49);
      col=mix(vec3(.115,.171,.226),col,smoothstep(-.06,.062,h));
      vec3 day=mix(vec3(.97,.53,.31),vec3(.24,.49,.64),smoothstep(.0,.58,h));
      day+=vec3(.5,.39,.15)*exp(-5.*length(d-vec3(.0,.03,-1.)));
      gl_FragColor=vec4(mix(col,day,dawn),1.);
    }`
  }))
  sky.renderOrder=-2
  const sandMaterial=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:`
    varying vec3 pos,norm;
    uniform sampler2D sand;
    uniform vec3 sun,eye,beam,lamps[3],lit,shadow,rider;
    uniform float torch,pit,time,dawn;
    float spot(vec3 p, vec2 scale){
      vec2 s=(pos.xz-p.xz)*scale;
      return 1.-.82*exp(-dot(s,s))*exp(-abs(pos.y-p.y)*.32);
    }
    void main(){
      vec2 p=pos.xz;
      float d=distance(cameraPosition,pos);
      vec2 uv=p*.175;
      vec3 fine=texture2D(sand,uv*2.4).rgb;
      vec3 broad=texture2D(sand,uv*.23).rgb;
      float w=p.y*25.+sin(p.x*3.+p.y)*1.25+3.*sin(p.x*1.43+p.y*.72)+7.*sin(p.x*.72-p.y*.91)+14.*broad.g;
      float rip=(sin(w)+.46*sin(w*2.+1.))*(1.-smoothstep(6.,24.,d))*.115;
      float grain=clamp((fine.r-.37)*2.6,-.28,.65);
      vec3 n=normalize(norm+vec3(rip*.21+grain,.0,rip+grain*.48));
      float shade=clamp(dot(n,sun)*1.58,0.,1.);
      vec3 c=mix(vec3(.023,.033,.054),vec3(.235,.325,.426),shade);
      c*=.86+.15*rip+.25*grain;
      vec3 ray=pos-eye;
      float l=length(ray);
      float dotBeam=dot(normalize(ray),beam);
      float cone=smoothstep(.873,.98,dotBeam)*.32+smoothstep(.939,.998,dotBeam)*.68;
      cone+=.05*exp(-260.*abs(dotBeam-.937));
      float falloff=clamp(5./(2.+l*.72+l*l*.015),0.,1.);
      c+=vec3(.87,.745,.55)*torch*falloff*(cone+.075)*(.45+.7*max(0.,dot(n,-normalize(ray))))*(1.-smoothstep(12.,28.,l));
      for(int i=0;i<3;i++){
        float dist=distance(pos,lamps[i]);
        c+=vec3(1.,.32,.07)*lit[i]*(1.97/(dist*dist+.7))*(1.-smoothstep(3.,7.,dist));
      }
      c*=spot(shadow,vec2(1.28,.62))*spot(rider,vec2(2.6,2.1));
      float r=length(p-vec2(0.,pit));
      if(r<23.){
        float a=atan(p.y-pit,p.x);
        c=mix(c,vec3(.24,.058,.014)*(.72+.21*sin(7.*r-5.*a+time*3.+broad.r*8.))+.02,1.-smoothstep(6.,21.,r));
        c+=vec3(.49,.1,.025)*exp(-r*.2);
      }
      c*=clamp(.98+grain+(broad.r-.36)*1.55,.58,1.32);
      c=mix(c,vec3(.12,.178,.233),1.-exp(-d*d*.000086));
      c=mix(c,c*vec3(1.65,1.,.63)+vec3(.42,.21,.095),dawn);
      gl_FragColor=vec4(c,1.);
    }`})
  // Tile the terrain for frustum culling. Match border normals across LODs.
  for(let zi=-5;zi<3;zi++)for(let xi=-3;xi<=3;xi++){
    const res=xi===0?72:Math.abs(xi)===1?36:18
    const tile=new T.PlaneGeometry(72,72,res,res).rotateX(-Math.PI/2).translate(xi*72,0,zi*72)
    const {position:p,normal:n}=tile.attributes
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i)
      const edge=Math.abs(x-xi*72)>35.99
      const spacing=Math.abs(x)>=108?4:2
      const a=Math.floor(z/spacing)*spacing
      const y=edge?mix(height(x,a),height(x,a+spacing),(z-a)/spacing):height(x,z)
      p.setY(i,y)
      n.setXYZ(i,height(x-.4,z)-height(x+.4,z),.8,height(x,z-.4)-height(x,z+.4))
    }
    mesh(scene,tile,sandMaterial)
  }
  scene.fog=new T.FogExp2(0x223243,.009)
  // Silhouettes at the rim break up the horizon without extra textures.
  const peaks=new T.PlaneGeometry(1,1,840,1)
  const pp=peaks.attributes.position
  for(let i=0;i<=840;i++){
    const a=i/840*Math.PI*2
    const x=152*Math.sin(a),z=208*Math.cos(a)-97
    const y=14+4*Math.sin(a*15)+8*Math.sin(a*9)+2*Math.sin(a*60)+random()*4
    pp.setXYZ(i,x,y,z);pp.setXYZ(i+841,x,-12,z)
  }
  mesh(scene,peaks,new T.MeshBasicMaterial({side:T.DoubleSide,color:0x0a1826,fog:false}))
  return {uniforms,sky}
}
