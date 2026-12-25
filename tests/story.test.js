import test from 'node:test'
import assert from 'node:assert/strict'
import {rooms,stone,Story,walk,waypoint,shelter,distance} from '../src/story.js'

function collected(){
  const story=new Story()
  for(const i of rooms.keys())story.read.add(i)
  return story
}

for(const [i,r] of rooms.entries()){
  test(r.name+' has two usable doors, and solid walls and furniture',()=>{
    for(const dir of [1,-1]){
      const p={x:r.x,z:r.z+dir*(r.d+2)}
      assert.equal(shelter(p),-1)
      walk(p,0,r.z-p.z)
      assert.equal(shelter(p),i)
      walk(p,0,-dir*(r.d+2))
      assert.equal(shelter(p),-1)
      assert.ok(Math.abs(p.z-r.z)>r.d+1)
      const wall={x:r.x+2,z:r.z+dir*(r.d+3)}
      walk(wall,0,-dir*20)
      assert.ok((wall.z-r.z)*dir>r.d)
      const flank={x:r.x+dir*(r.w+3),z:r.z}
      walk(flank,-dir*20,0)
      assert.ok((flank.x-r.x)*dir>r.w)
    }
    const desk={x:r.x,z:r.z}
    walk(desk,5,0)
    assert.ok(desk.x<r.x+1.15)
    assert.equal(shelter(desk),i)
  })
  test(r.name+' stays safe after collecting every page, even with a scare pending',()=>{
    const story=collected()
    for(const dir of [-1,1]){
      for(const offset of [0,r.d-.1,r.d+.2]){
        const p={x:r.x,z:r.z+dir*offset}
        assert.equal(shelter(p),i)
        assert.equal(story.finishAt(stone,true,story.wait-.01),undefined)
        for(let n=0;n<2400;n++){
          assert.equal(story.finishAt(p,n%2===0,.1),undefined)
        }
        assert.equal(story.exposure,0)
      }
    }
  })
}

test('Following the door hints leads to each desk from the last exit',()=>{
  const p={x:0,z:3}
  for(const [i,r] of rooms.entries()){
    for(let j=0;j<350&&distance(p,r)>1;j++){
      const w=waypoint(p,i)
      const step=.18/Math.max(.18,distance(w,p))
      walk(p,(w.x-p.x)*step,(w.z-p.z)*step)
    }
    assert.equal(shelter(p),i)
    assert.ok(distance(p,r)<1)
    walk(p,r.x-p.x,0)
    walk(p,0,r.z-r.d-1-p.z)
    assert.equal(shelter(p),-1)
  }
})
test('Reading out of order and revisiting a page cannot skip a clue',()=>{
  const story=new Story()
  assert.equal(story.next,0)
  for(const i of [2,0,2]){
    story.read.add(i)
    assert.equal(story.finishAt(stone,true,500),undefined)
    assert.equal(story.complete,false)
  }
  assert.equal(story.next,1)
  story.read.add(1)
  assert.equal(story.next,-1)
  assert.equal(story.complete,true)
  assert.equal(waypoint(rooms[2],story.next),stone)
  assert.equal(new Story().read.size,0)
})
test('Backing away from the marker before the attack cancels the timer',()=>{
  const story=collected()
  const near={...stone,z:stone.z+6.8}
  assert.equal(story.finishAt(near,true,story.wait-.05),undefined)
  assert.equal(story.finishAt({...stone,z:stone.z+7.2},true,.1),undefined)
  assert.equal(story.finishAt(near,true,.1),undefined)
  assert.equal(story.finishAt(near,true,story.wait),'grab')
})
test('The ending depends on both the tape and the state of the lamp',()=>{
  for(const flipped of [false,true])for(const flash of [false,true]){
    const story=collected()
    story.flipped=flipped
    assert.equal(story.finishAt({x:3,z:stone.z},flash,story.wait),flipped&&!flash?'dawn':'grab')
  }
})
