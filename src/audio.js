// A quiet, continuous bed makes the gap before the bite audible at low volume.
export class AudioScene {
  constructor(){
    this.muted=false
    this.level=.55
    this.buffers={}
  }
  start(){
    if(!this.ctx){
      const c=this.ctx=new AudioContext()
      const compressor=c.createDynamicsCompressor()
      compressor.threshold.value=-17
      compressor.ratio.value=6
      compressor.attack.value=.004
      compressor.release.value=.22
      compressor.connect(c.destination)
      this.master=c.createGain()
      this.master.connect(compressor)
      this.volume()
      this.noise=c.createBuffer(1,c.sampleRate*4,c.sampleRate)
      const data=this.noise.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
      this.wind=this.burst(0,430,0,0,0,true)
      this.drone=this.burst(0,57,0,0,0,true,true)
      for(const name of ['camel','roar']){
        fetch('./'+name+'.mp3').then(r=>r.arrayBuffer()).then(b=>c.decodeAudioData(b)).then(b=>this.buffers[name]=b).catch(()=>{})
      }
    }
    this.ctx.resume().catch(()=>{})
  }
  volume(){
    if(this.ctx)this.master.gain.setTargetAtTime(this.muted?0:this.level,this.ctx.currentTime,.018)
  }
  route(src,vol,pan){
    const c=this.ctx,gain=c.createGain(),p=c.createStereoPanner()
    gain.gain.value=vol;p.pan.value=pan
    src.connect(gain).connect(p).connect(this.master)
    return gain.gain
  }
  burst(vol,hz,len,pan=0,delay=0,loop=false,tone=false,last=hz){
    const c=this.ctx,at=c.currentTime+delay
    const source=tone?c.createOscillator():c.createBufferSource()
    if(!tone){source.buffer=this.noise;source.loop=loop}
    const filter=c.createBiquadFilter()
    source.connect(filter)
    filter.type='bandpass'
    filter.Q.value=tone?.65:1.16
    const freq=tone?source.frequency:filter.frequency
    if(tone)filter.frequency.value=hz
    freq.setValueAtTime(hz,at)
    freq.exponentialRampToValueAtTime(last,at+len+.01)
    const gain=this.route(filter,0,pan)
    source.start(at)
    if(!loop){
      gain.setValueAtTime(0,at)
      gain.linearRampToValueAtTime(vol,at+.012)
      gain.exponentialRampToValueAtTime(.0001,at+len)
      source.stop(at+len+.03)
    }
    return {gain,freq}
  }
  sample(name,vol,pan,rate=1){
    const c=this.ctx
    if(!this.buffers[name])return
    const s=c.createBufferSource()
    s.buffer=this.buffers[name]
    s.playbackRate.value=rate
    this.route(s,vol,pan)
    s.start()
  }
  bed(t,wind,tension){
    const at=this.ctx.currentTime
    this.wind.freq.setTargetAtTime(380+100*Math.sin(t*.62)+120*wind,at,.23)
    this.wind.gain.setTargetAtTime(wind*(.125+.041*Math.sin(t*1.3)),at,.12)
    this.drone.gain.setTargetAtTime(tension*.066,at,.24)
    this.drone.freq.setTargetAtTime(48+tension*11+Math.sin(t*2),at,.19)
  }
  knock(n,pan=0,delay=0){
    for(let i=0;i<n;i++){
      const start=delay+i*.325
      this.burst(.18,330,.23,pan,start,false,true,204)
      this.burst(.097,154,.31,pan,start,false,true,91)
      this.burst(.103,1270,.09,pan,start)
    }
  }
  floor(pan){
    this.burst(.047,165,.24,pan,0,false,true,87)
    this.burst(.09,342,.28,pan)
    this.burst(.031,392,.39,pan,.08,false,true,524)
  }
  paper(){
    this.burst(.096,3620,.23,.22)
    this.burst(.119,1780,.33,-.25,.091)
  }
  tape(){
    this.burst(.12,764,.14)
    this.burst(.084,2670,3.67,-.18,.07)
    this.burst(.026,780,.76,.17,.24,false,true,986)
    this.burst(.09,1131,1.67,.32,1.84)
  }
  bell(){
    for(const [j,f] of [622,918,1387,2402].entries())this.burst(.074/(1+j),f,2.7,.27,0,false,true,f*.99)
  }
  step(side,hoof=false,gain=1){
    this.burst(gain*.21,hoof?240:980,.21,side)
    this.burst(gain*.07,2210,.28,side,.07)
    this.burst(gain*(hoof?.19:.073),hoof?109:152,.18,side,0,false,true,53)
  }
  shock(){
    this.sample('roar',.76,0,.84)
    this.burst(.43,152,1.6,0,0,false,true,29)
    this.burst(.39,2147,.69)
    this.burst(.16,437,1.74,-.32,.09,false,true,51)
    this.burst(.13,652,1.94,.41,.06,false,true,77)
  }
  crunch(){
    this.burst(.33,116,1.68,0,0,false,true,22)
    for(let j=0;j<11;j++)this.burst(.22,380+Math.random()*3000,.21,Math.sin(j)*.63,j*.046)
  }
}
