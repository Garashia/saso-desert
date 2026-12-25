// All distances are in metres. The sand, props, navigation and collision checks
// share these footprints. Doors lie on the north and south ends of each room.
export const rooms = [
  { x:0, z:-16, w:3.65, d:3.6, name:'宿直棟', title:'薄い壁', date:'九月十二日', time:'22:15',
    entries:[
      '家の壁は薄かった。弟の律は、怖い夢を見ると隣の部屋から二度、壁を叩いた。',
      '私は一度だけ叩き返す。「ここにいるよ」。それで、すぐ寝息が聞こえた。',
      'さっき、隣の寝台の下から、トン、トン。',
      'つい、返事をしてしまった。律はまだ、日本にいるのに。'
    ] },
  { x:-11, z:-43, w:4.15, d:4.25, name:'飼育小屋', title:'帰ってきたもの', date:'九月十三日', time:'05:40',
    entries:[
      '昨夜、サミルは「妻が迎えに来た」と言って、懐中電灯ひとつで白い標石まで歩いていった。',
      '今朝、赤い布を巻いたラクダが一頭、帰ってきた。歯の間に、サミルのシャツの襟が挟まっていた。',
      'あれは今も、敷居のすぐ外で待っている。',
      '灯りを右に向けると、壁の向こうで蹄も右に動く。'
    ] },
  { x:4, z:-72, w:3.85, d:3.55, name:'無線室', title:'まだ言っていない', date:'九月十三日', time:'23:08',
    entries:[
      '砂の底から、サミルの声が奥さんを呼んでいた。録音を巻き戻すと、途中から私の声になった。',
      '「律、迎えに来て」',
      '私はまだ、そんなこと言ってない。',
      '律へ。昔の合図を覚えてる？　テープの裏に、私からの返事を残しておく。'
    ] }
]
export const tape = {
  title:'ここにいるよ', date:'録音反訳', time:'23:11', name:'無線室',
  entries:[
    '〔 一度、机を叩く音 〕',
    '……律。あれはね、声は真似できるけど、どっちが何回叩くか、知らないの。',
    '白い標石の先に、朝のバスが来る。私の声がしても立ち止まらないで。',
    '標石に近づく前に、ライトを消して。そのまま暗い道を歩いて。お願い。'
  ]
}
export const stone={x:0,z:-99}
export const door=1.02
export const markers=rooms.map(r=>[r.x-1.63,r.z+r.d+1.36])
export const inRoom=(p,r,pad=0)=>Math.abs(p.x-r.x)<=r.w+pad&&Math.abs(p.z-r.z)<=r.d+pad
export const shelter=p=>rooms.findIndex(r=>inRoom(p,r,.26))
export const distance=(p,b)=>Math.hypot(p.x-b.x,p.z-b.z)
export const onPlot=(x,z)=>rooms.some(r=>inRoom({x,z},r,1.7))

const solids=[]
function solid(x,z,w,d){
  // Inflate geometry by the player radius. Substeps keep corners solid at low FPS.
  solids.push({l:x-w-.27,r:x+w+.27,n:z-d-.27,s:z+d+.27})
}
rooms.forEach(({x,z,w,d},i)=>{
  for(const sign of [-1,1]){
    solid(x+sign*w,z,.13,d)
    for(const side of [-1,1])solid(x+side*(w+door)*.5,z+sign*d,(w-door)*.5,.13)
  }
  solid(x+2.18,z-.33,1.02,.47) // Desk
  solid(x-w+.92,z,.78,d-1.05) // Bunks, stall or console
  if(i===0)solid(x+2.79,z-2.76,.61,.42)
  if(i===1){
    solid(x+2.89,z-3.54,.88,.46)
    solid(x-w-2.23,z+d+.88,2.29,.067)
  }
  const [lx,lz]=markers[i]
  solid(lx-.58,lz,.1,.1)
})
solid(stone.x,stone.z,.29,.28)
export function walk(p,dx,dz){
  const steps=Math.ceil(Math.hypot(dx,dz)/.16)
  let length=0
  for(let i=0;i<steps;i++){
    const x=p.x,z=p.z
    p.x=Math.max(-55,Math.min(55,x+dx/steps))
    for(const b of solids){
      if(z>b.n&&z<b.s&&p.x>b.l&&p.x<b.r)p.x=dx>0?b.l:b.r
    }
    p.z=Math.max(-120,Math.min(24,z+dz/steps))
    for(const b of solids){
      if(p.x>b.l&&p.x<b.r&&p.z>b.n&&p.z<b.s)p.z=dz>0?b.n:b.s
    }
    length+=Math.hypot(p.x-x,p.z-z)
  }
  return length
}
export function waypoint(p,progress){
  const r=rooms[progress]
  if(!r)return stone
  if(inRoom(p,r))return {x:r.x+.62,z:r.z}
  // Guide around the side walls before steering toward an entrance.
  const side=p.z<r.z?-1:1
  if(Math.abs(p.x-r.x)>door-.28){
    const beside=Math.abs(p.z-r.z)<r.d+.41
    return {x:beside?p.x:r.x,z:r.z+side*(r.d+1.5)}
  }
  return r
}

// Only the open ground near the far marker may start a finale. Even a pending
// scare is discarded on retreat. No clock or input while reading advances it.
export class Story {
  constructor(){
    this.read=new Set()
    this.flipped=false
    this.exposure=0
    this.wait=.95+Math.random()*.65
  }
  get next(){return rooms.findIndex((_,i)=>!this.read.has(i))}
  get complete(){return this.read.size===rooms.length}
  finishAt(p,flash,dt){
    const inOpen=!rooms.some(r=>inRoom(p,r,9))
    if(!this.complete||!inOpen||distance(p,stone)>7){
      this.exposure=0
      return
    }
    this.exposure+=dt
    if(this.exposure>=this.wait)return this.flipped&&!flash?'dawn':'grab'
  }
}
