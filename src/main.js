import {game} from './game.js'
import {rooms,tape} from './story.js'
import {AudioScene} from './audio.js'

const $=id=>document.getElementById(id)
const canvas=$('world'),modal=$('sheet'),title=$('title'),end=$('end')
const audio=new AudioScene()
let playing=false,paused=false,loading=false,last=0,instance
const keys=new Set()
const mobile=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
document.body.classList.toggle('mobile',mobile)
const pad=$('pad')
let stick=null,view=null,x=0,y=0
const input={
  dx:0,dy:0,mobile,
  steady:()=>$('steady').checked,
  sprint:()=>keys.has('ShiftLeft')||keys.has('ShiftRight')||Math.hypot(x,y)>.92,
  move:()=>[x+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft')),
          y+Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'))],
  clear(){
    keys.clear()
    x=y=this.dx=this.dy=0
    stick=view=null
    pad.firstElementChild.style.transform=''
    pad.style.left=pad.style.top=''
  }
}
$('steady').checked=matchMedia('(prefers-reduced-motion: reduce)').matches
const notebook=$('notebook')
const active=()=>playing&&!paused&&!notebook.open
function sound(on){
  audio.muted=!on
  audio.volume()
  $('sound').querySelector('use').setAttribute('href',on?'#i-volume':'#i-mute')
  $('sound').setAttribute('aria-label',on?'音を消す':'音を出す')
}
$('sound').onclick=()=>{
  if(audio.muted&&audio.level===0){audio.level=.55;$('level').value=55}
  sound(audio.muted)
}
$('level').oninput=e=>{
  audio.level=e.target.value/100
  sound(audio.level>0)
  audio.start()
  audio.burst(.065,492,.38,0,0,false,true)
}
$('screen').hidden=!document.fullscreenEnabled
$('screen').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch{$('screen').hidden=true}
}
document.addEventListener('fullscreenchange',()=>{
  const full=document.fullscreenElement
  $('screen').querySelector('use').setAttribute('href',full?'#i-shrink':'#i-expand')
  $('screen').setAttribute('aria-label',full?'全画面を終了':'全画面')
})
const unlock=()=>document.exitPointerLock?.()
function lock(){
  if(!mobile&&!document.pointerLockElement&&canvas.requestPointerLock){
    try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
  }
}
document.addEventListener('pointerlockchange',()=>{
  if(!document.pointerLockElement&&active()&&!loading)settings()
})
function settings(){
  if(modal.open||loading||notebook.open)return
  if(playing){
    paused=true
    input.clear()
    unlock()
    audio.ctx?.suspend()
  }
  $('resume').hidden=$('quit').hidden=!playing
  $('sheetTitle').textContent=playing?'一時停止':'遊び方'
  modal.showModal()
  modal.scrollTop=0
}
function resume(){
  modal.close()
  if(playing){
    audio.start()
    last=performance.now()
    paused=false
    lock()
  }
}
modal.oncancel=e=>{e.preventDefault();resume()}
$('close').onclick=$('resume').onclick=resume
$('help').onclick=$('pause').onclick=settings
$('torch').onclick=()=>instance?.toggle()
function stop(){
  playing=paused=false
  unlock()
  audio.bed(0,0,0)
  input.clear()
  document.body.classList.remove('playing')
  $('hud').hidden=$('pause').hidden=true
  $('words').style.opacity='0'
}
function home(){
  modal.close()
  stop()
  end.hidden=true;title.hidden=false
  title.querySelector('button').focus({preventScroll:true})
  title.querySelector('button').blur()
}
$('quit').onclick=$('home').onclick=home
function finish(escaped=false){
  stop()
  end.classList.toggle('sunrise',escaped)
  end.querySelector('.latin').textContent=escaped?'ENDING II':'ENDING I'
  end.querySelector('h2').textContent=escaped?'夜明け':'砂葬'
  $('epilogue').textContent=escaped?
    '朝のバスで、窓を二度叩いた。\n空っぽの隣の席から、一度だけ返ってきた。':
    'ラクダは、ひとりで帰っていった。\n翌朝、母の無線に僕の声が届いた。\n「迎えに来て」'
  end.hidden=false
}
let journal,opened,sideB
const leaf=$('leaf')
function checkOverflow(){
  $('more').hidden=leaf.scrollHeight-leaf.scrollTop<=leaf.clientHeight+2
}
leaf.onscroll=checkOverflow
new ResizeObserver(checkOverflow).observe(leaf)
$('more').onclick=()=>leaf.scrollBy({top:Math.max(80,leaf.clientHeight-40),behavior:input.steady()?'instant':'smooth'})
function showPage(page,b=false){
  opened=page
  sideB=b
  const entry=b?tape:rooms[page]
  $('entryTag').textContent=entry.name+'　／　'+entry.date
  $('entryTitle').textContent=entry.title
  $('entryTime').textContent=entry.time
  const icons=['bunk','bell','cassette']
  icons.forEach((id,i)=>$(id).style.display=i===page?'':'none')
  $('entryBody').replaceChildren(...entry.entries.map(text=>{
    const p=document.createElement('p')
    p.textContent=text
    return p
  }))
  $('signature').textContent=b?'録音終了　■':'澪'
  $('flip').hidden=page!==2
  $('flip').querySelector('span').textContent=b?'日記に戻る':'テープを裏返す'
  const pages=[...journal.read].sort()
  const position=pages.indexOf(page)
  $('pageNo').textContent=(position+1)+' / '+pages.length
  $('prev').disabled=position===0
  $('next').disabled=position===pages.length-1
  leaf.scrollTop=0
  checkOverflow()
  if(b){
    journal.flipped=true
    audio.tape()
    audio.knock(1,.08,.38)
  }else audio.paper()
}
function read(archive=false){
  if(!active())return
  const found=instance.inspect(archive)
  if(!found)return
  journal=found.story
  input.clear()
  notebook.showModal()
  unlock()
  showPage(found.index)
  $('fold').focus({preventScroll:true})
}
function turnPage(offset){
  const pages=[...journal.read].sort()
  const dest=pages[pages.indexOf(opened)+offset]
  if(dest!==undefined)showPage(dest)
}
function fold(){
  if(!notebook.open)return
  notebook.close()
  audio.paper()
  input.clear()
  last=performance.now()
  instance.putAway()
  lock()
}
$('read').onclick=()=>read()
$('journal').onclick=()=>read(true)
$('prev').onclick=()=>turnPage(-1)
$('next').onclick=()=>turnPage(1)
$('flip').onclick=()=>showPage(2,!sideB)
$('fold').onclick=fold
notebook.oncancel=e=>{e.preventDefault();fold()}
async function begin(){
  if(loading||playing)return
  loading=true
  const button=(end.hidden?$('begin'):$('retry'))
  const label=button.firstElementChild.textContent
  button.disabled=true
  button.firstElementChild.textContent='読み込み中…'
  try{
    audio.start()
    lock()
    instance??=await game(canvas,audio,input,finish)
    instance.start()
    end.hidden=title.hidden=true
    playing=true
    document.body.classList.add('playing')
    $('pause').hidden=false
    last=performance.now()
    if(document.hidden)setTimeout(settings)
  }catch(e){
    unlock()
    console.error(e)
    document.querySelector('.line').textContent=canvas.getContext('webgl2')?'読み込みに失敗しました。もう一度お試しください。':'WebGL 2 対応ブラウザが必要です。'
  }finally{
    loading=false
    button.firstElementChild.textContent=label
    button.disabled=false
  }
}
$('begin').onclick=$('retry').onclick=begin
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active())settings()})
window.addEventListener('blur',()=>{if(active())settings()})
window.addEventListener('keydown',e=>{
  if(notebook.open){
    if(e.repeat)return
    if(e.code==='KeyE'||e.code==='KeyJ')fold()
    if(e.code==='ArrowLeft')turnPage(-1)
    if(e.code==='ArrowRight')turnPage(1)
    return
  }
  if(!active())return
  if(!e.repeat&&(e.code==='KeyE'||e.code==='KeyJ')){read(e.code==='KeyJ');return}
  if(e.code==='Escape'){settings();return}
  keys.add(e.code)
  if(!e.repeat&&e.code==='KeyF')instance.toggle()
})
window.addEventListener('keyup',e=>keys.delete(e.code))
function look(dx,dy,factor){
  const gain=Number($('speed').value)*factor/100
  input.dx+=dx*gain;input.dy+=dy*gain
}
canvas.onpointerdown=e=>{
  if(!active())return
  if(e.pointerType==='mouse'){
    if(!document.pointerLockElement)lock()
    return
  }
  canvas.setPointerCapture(e.pointerId)
  const p={id:e.pointerId,x:e.clientX,y:e.clientY}
  if(p.x<innerWidth*.48&&!stick){
    stick=p
    pad.style.left=(p.x-56)+'px'
    pad.style.top=(p.y-56)+'px'
  }else if(!view)view=p
}
document.addEventListener('mousemove',e=>{
  if(active()&&(document.pointerLockElement||(e.target===canvas&&e.buttons===1)))look(e.movementX,e.movementY,.0024)
})
canvas.onpointermove=e=>{
  if(!active())return
  if(e.pointerId===stick?.id){
    const dx=e.clientX-stick.x,dy=e.clientY-stick.y,r=Math.max(44,Math.hypot(dx,dy))
    x=dx/r;y=-dy/r
    pad.firstElementChild.style.transform='translate('+x*36+'px,'+(-y*36)+'px)'
  }else if(e.pointerId===view?.id){
    look(e.clientX-view.x,e.clientY-view.y,2.8/Math.max(380,Math.min(innerWidth,innerHeight)))
    view.x=e.clientX;view.y=e.clientY
  }
}
canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=e=>{
  if(e.pointerId===stick?.id){
    stick=null;x=y=0
    pad.firstElementChild.style.transform=''
    pad.style.left=pad.style.top=''
  }
  if(e.pointerId===view?.id)view=null
}
const sparks=$('sparks'),context=sparks.getContext('2d')
const embers=Array.from({length:50},()=>[Math.random(),Math.random(),Math.random()])
function menu(time){
  if(sparks.width!==innerWidth||sparks.height!==innerHeight){
    sparks.width=innerWidth;sparks.height=innerHeight
  }
  const w=innerWidth,h=innerHeight
  context.clearRect(0,0,w,h)
  for(const [i,j,k] of embers){
    const t=(i+time*(.000048+k*.00005))%1
    context.fillStyle='rgba(255,102,42,'+Math.sin(t*Math.PI)*k*.79+')'
    context.fillRect(w*(.86+j*.2-t*.19)+18*Math.sin(t*7+j*63),h*(.82-.46*t+j*.12),.8+k*2,.5+k*1.3)
  }
}
let menuFrame=0
function loop(time){
  if(active()){
    const dt=Math.min(.1,Math.max(0,(time-last)*.001))
    instance.frame(dt)
    last=time
  }else if(!title.hidden&&!input.steady()&&time-menuFrame>40){
    menu(time);menuFrame=time
  }
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
