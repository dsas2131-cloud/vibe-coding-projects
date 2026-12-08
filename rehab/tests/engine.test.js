import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,stepGame,selectCard,projectPoint,gameFrame,fruitBasket,fireflyJar,insideFireflyJar,jarFireflyPoint,fireflyCount,advanceFirefly,coinBasket,cardGeometry,cardAt,guideAction,guideFrame,gameInstructions,glassGeometry,spaceMeteorPosition,spaceMeteorTiming} from '../src/games/engine.js';
import {MotionCounter,motionConfig} from '../src/motion/rules.js';

const run=(s,extra={})=>stepGame(s,{now:(s.lastFrame??0)+100,active:true,ready:true,...extra});
test('all 17 projects have instructions; pause, missing tracking and duplicate frames never award points',()=>{
  assert.equal(Object.keys(gameInstructions).length,17);
  for(const id of Object.keys(gameInstructions)){
    let s=createGame(id);s=run(s,{rep:true,active:false});assert.equal(s.score,0);assert.equal(s.clock,0);
    s=run(s,{rep:true,ready:false});assert.equal(s.score,0);assert.equal(s.clock,0);
    assert.equal(stepGame(s,{now:s.lastFrame,active:true,ready:true,rep:true}),s);
  }
});
test('mirrored cropped coordinates match the visible video and reject unreliable points',()=>{
  assert.deepEqual(projectPoint({x:.25,y:.5},{width:800,height:600,left:-200,top:0},400,600),{x:1,y:.5});
  assert.equal(projectPoint({x:.2,y:.4,visibility:.1},{width:800,height:600,left:0,top:0},800,600),null);
});
test('hand games follow the selected anatomical hand when both hands are detected',()=>{
  const hand=x=>Array.from({length:21},()=>({x,y:.5}));
  const motion={model:'hand',landmarks:[hand(.2),hand(.8)],handLabels:['Left','Right'],ready:true,timestamp:10};
  const args={motion,layout:{width:100,height:100,left:0,top:0},width:100,height:100,active:true};
  assert.ok(Math.abs(gameFrame({...args,side:'右侧'}).hand.x-.2)<1e-9);
  assert.ok(Math.abs(gameFrame({...args,side:'左侧'}).hand.x-.8)<1e-9);
  assert.equal(gameFrame({...args,side:'左侧',motion:{...motion,handLabels:['Right','Right']}}).hand,null);
});
test('fruit palm positions stay distinct from the wrist through mirrored fullscreen cropping',()=>{
  const points=Array.from({length:33},()=>({x:.5,y:.5}));
  points[16]={x:.4,y:.65};
  const motion={model:'pose',landmarks:[points],interactionHands:[{id:'right',point:{x:.35,y:.5},grip:0}],timestamp:100,ready:true};
  const args={motion,side:'右侧',active:true};
  for(const layout of [{width:800,height:600,left:-200,top:0},{width:400,height:800,left:0,top:-100}]){
    const f=gameFrame({...args,layout,width:400,height:600});
    assert.deepEqual(f.fruitHands[0].point,projectPoint(motion.interactionHands[0].point,layout,400,600));
    assert.ok(f.fruitHands[0].point.y<f.hand.y);
    const missing=gameFrame({...args,layout,width:400,height:600,motion:{...motion,interactionHands:[]}});
    assert.deepEqual(missing.fruitHands,[]);
    assert.ok(missing.hand); // The wrist must not become a fallback palm cursor.
  }
});
test('glass cleaning measures new area, not holding a hand or counted repetitions',()=>{
  let s=run(createGame('cloud'),{hand:{x:.5,y:.5}});
  const score=s.score,trail=s.trail.length;
  assert.ok(score>0&&score<100);assert.deepEqual(s.targets,[]);
  for(let i=0;i<30;i++)s=run(s,{hand:{x:.5,y:.5},rep:true});
  assert.equal(s.score,score);assert.equal(s.trail.length,trail);
  s=run(s,{hand:{x:.8,y:.7}});assert.ok(s.score>score);
  const coverage=s.coverage;
  for(const hand of [{x:0,y:0},{x:1,y:1},{x:NaN,y:.5},null])s=run(s,{hand});
  assert.deepEqual(s.coverage,coverage);assert.deepEqual(s.targets,[]);
});
test('fireflies require a fresh stable grip and a release inside the fixed jar',()=>{
  let s=createGame('firefly');
  const hold=(point,grip,extra={})=>{for(let i=0;i<4;i++)s=run(s,{side:'右侧',hands:[{id:'right',point,grip}],...extra});};
  hold({x:.5,y:.5},0);const fly=s.targets[0];
  hold(fly,0);assert.equal(s.score,0);assert.equal(s.held,false);
  hold(fly,100);assert.equal(s.held,true);assert.equal(s.score,0);
  hold(fireflyJar().mouth,100);assert.equal(s.score,0);
  hold(fireflyJar().mouth,0,{ready:false});assert.equal(s.held,true);
  hold(fireflyJar().mouth,0);assert.equal(s.held,false);assert.equal(s.score,1);
  hold(s.targets[0],0);hold(s.targets[0],100);hold({x:.95,y:.15},0);
  assert.equal(s.score,1);assert.equal(s.held,false);assert.equal(s.targets.length,fireflyCount);
});
test('memory cards cannot be opened by selection alone; mismatches remain visible then close',()=>{
  let s=createGame('flip'),a=0,b=s.deck.findIndex(v=>v!==s.deck[a]);
  s=selectCard(s,a);assert.equal(s.opened.length,0);
  s=run(s,{rep:true});assert.deepEqual(s.opened,[a]);
  s=run(selectCard(s,b),{rep:true});assert.equal(s.opened.length,2);assert.equal(s.score,0);
  for(let i=0;i<15;i++)s=run(s);assert.deepEqual(s.opened,[]);
  s=run(selectCard(s,a),{rep:true});
  b=s.deck.findIndex((v,i)=>i!==a&&v===s.deck[a]);
  s=run(selectCard(s,b),{rep:true});assert.equal(s.score,1);assert.equal(s.matched.length,2);
});
test('reaching a target needs a dwell and cannot repeatedly award while holding it',()=>{
  let s=run(createGame('mole'),{shoulder:{x:.5,y:.3},hip:{x:.5,y:.6},hand:{x:.5,y:.6},high:40,side:'右侧'});
  const hand=s.targets[0];for(let i=0;i<6;i++)s=run(s,{hand});assert.equal(s.score,1);
  for(let i=0;i<20;i++)s=run(s,{hand});assert.equal(s.score,1);
  s=run(s,{hand,rep:true});assert.equal(s.targets.length,0);
});
test('a completed rep while touching an already collected target cannot score twice',()=>{
  let s=run(createGame('mole'),{shoulder:{x:.5,y:.3},hip:{x:.5,y:.6},hand:{x:.5,y:.6},high:40,side:'右侧'});
  const hand=s.targets[0];for(let i=0;i<6;i++)s=run(s,{hand});
  assert.equal(s.score,1);
  s=run(s,{hand,rep:true});assert.equal(s.score,1);assert.equal(s.targets.length,0);
});
test('mole respawns over multiple rounds even without a counted repetition',()=>{
  for(const id of ['mole']){
    const low=id==='fruit'?18:105;
    const body={shoulder:{x:.5,y:.3},hip:{x:.5,y:.6},side:'右侧',high:40,low};
    let s=createGame(id);
    for(let round=1;round<=3;round++){
      s=run(s,{...body,hand:{x:.5,y:.6},value:low});
      assert.equal(s.targets.length,1);
      const hand=s.targets[0];
      for(let i=0;i<6;i++)s=run(s,{...body,hand,value:low+30});
      assert.equal(s.score,round);assert.equal(s.latched,true);
      for(let i=0;i<20;i++)s=run(s,{...body,hand,value:low+30});
      assert.equal(s.score,round);assert.equal(s.latched,true);
      for(let i=0;i<3;i++)s=run(s,{...body,hand:{x:.5,y:.65},value:low});
      assert.equal(s.latched,false);assert.equal(s.lastRep,0);
    }
  }
});
test('mole rearming needs continuous visible rest and does not run during pause',()=>{
  let s={...createGame('mole'),latched:true,score:1,targets:[{x:.3,y:.5}]};
  const resting={value:10,low:18};
  s=run(s,resting);s=run(s,resting);
  s=run(s,{...resting,ready:false});
  s=run(s,resting);s=run(s,resting);assert.equal(s.latched,true);
  s=run(s,{...resting,active:false});
  s=run(s,resting);s=run(s,resting);assert.equal(s.latched,true);
  s=run(s,resting);assert.equal(s.latched,false);assert.equal(s.score,1);
});
test('coins wait for a slow catch and then a stable return to center',()=>{
  let s=run(createGame('coins'),{basket:{x:.5,y:.7},value:0});
  for(let i=0;i<70;i++)s=run(s,{basket:{x:.5,y:.7},value:0});
  assert.equal(s.score,0);assert.equal(s.targets.length,1);
  for(let i=0;i<15;i++)s=run(s,{basket:{x:.66,y:.7},value:13});
  assert.equal(s.score,1);assert.equal(s.targets.length,0);assert.equal(s.waitReturn,true);
  for(let i=0;i<20;i++)s=run(s,{basket:{x:.66,y:.7},value:13});
  assert.equal(s.score,1);assert.equal(s.targets.length,0);
  for(let i=0;i<4;i++)s=run(s,{basket:{x:.5,y:.7},value:0});
  assert.equal(s.waitReturn,false);assert.equal(s.targets[0].x,.34);
});
test('glass cleaning freezes on pause or tracking loss, and resumes without losing cleared areas',()=>{
  let s=run(createGame('cloud'),{hand:{x:.3,y:.3}});
  const score=s.score,trail=s.trail,coverage=s.coverage;
  for(const extra of [{active:false},{ready:false}])for(let i=0;i<15;i++)s=run(s,{hand:{x:.7,y:.6},...extra});
  assert.equal(s.score,score);assert.deepEqual(s.trail,trail);assert.deepEqual(s.coverage,coverage);
  s=run(s,{hand:{x:.7,y:.6}});assert.ok(s.score>score);assert.ok(s.trail.includes(trail[0]));
});
test('balance advances only after a continuous hold, resetting after occlusion or pause',()=>{
  const c=new MotionCounter(motionConfig('bridge'));let now=0,total=0;
  const tick=(v=100,active=true)=>{const r=c.update({valid:true,value:v},now,active);now+=100;total+=Number(r.rep);return r;};
  for(let i=0;i<30;i++)tick();assert.equal(total,0);
  tick(100,false);for(let i=0;i<25;i++)tick();assert.equal(total,0);
  c.update({valid:false},now,true);now+=100;
  for(let i=0;i<40;i++)tick();assert.equal(total,1);
});

const fruitBody={shoulder:{x:.5,y:.3},hip:{x:.5,y:.6},aspect:1.5,side:'右侧',high:40};
const fruitTick=(s,point,grip,extra={})=>run(s,{...fruitBody,fruitHands:[{id:'right',point,grip,shoulder:fruitBody.shoulder,hip:fruitBody.hip}],...extra});
const fruitHold=(s,point,grip,extra={})=>{for(let i=0;i<4;i++)s=fruitTick(s,point,grip,extra);return s;};
const fruitStart=()=>fruitTick(createGame('fruit'),{x:.5,y:.6},0);
const grabFruit=s=>{const target=s.targets[0];return fruitHold(fruitHold(s,target,0),target,100);};
test('fruit needs a grip, follows its owner and scores only on release inside the basket',()=>{
  let s=fruitStart();const target=s.targets[0],basket=fruitBasket(fruitBody);
  s=fruitHold(s,target,0);assert.equal(s.score,0);assert.equal(s.held,false);
  s=fruitHold(s,target,100);assert.equal(s.held,true);assert.equal(s.targets.length,0);assert.equal(s.score,0);assert.equal(s.flight,null);
  s=fruitHold(s,basket.mouth,100);assert.deepEqual(s.heldPosition,basket.mouth);assert.equal(s.score,0);
  s=fruitHold(s,basket.mouth,0);assert.equal(s.score,1);assert.equal(s.held,false);
  for(let i=0;i<20;i++)s=fruitTick(s,basket.mouth,0,{rep:true});
  assert.equal(s.score,1);assert.equal(s.targets.length,1);
});
test('releasing fruit outside basket restores the target without scoring',()=>{
  let s=fruitStart();const target=s.targets[0];s=grabFruit(s);
  s=fruitHold(s,{x:.9,y:.2},0);assert.equal(s.held,false);assert.equal(s.score,0);assert.deepEqual(s.targets[0],target);
  s=grabFruit(s);s=fruitHold(s,fruitBasket(fruitBody).mouth,0);assert.equal(s.score,1);
});
test('a closed fist cannot sweep up a fruit and the other hand cannot release it',()=>{
  let s=fruitStart();const target=s.targets[0];s=fruitHold(s,{x:.9,y:.2},0);
  s=fruitHold(s,{x:.9,y:.2},100);s=fruitHold(s,target,100);assert.equal(s.held,false);
  s=grabFruit(s);assert.equal(s.held,true);
  for(let i=0;i<10;i++)s=run(s,{...fruitBody,fruitHands:[{id:'left',point:fruitBasket(fruitBody).mouth,grip:0}]});
  assert.equal(s.held,true);assert.equal(s.score,0);
});
test('fruit does not deposit on hand loss, occlusion or pause',()=>{
  let s=grabFruit(fruitStart());const basket=fruitBasket(fruitBody);
  s=fruitHold(s,basket.mouth,0,{active:false});assert.equal(s.held,true);assert.equal(s.score,0);
  s=fruitHold(s,basket.mouth,0,{ready:false});assert.equal(s.held,true);
  for(let i=0;i<10;i++)s=run(s,{...fruitBody,fruitHands:[]});
  assert.equal(s.held,true);assert.equal(s.score,0);
  s=fruitHold(s,basket.mouth,0);assert.equal(s.score,1);
});
test('successive fruit rounds vary height and horizontal position within the viewport',()=>{
  let s=fruitStart();const positions=[];
  for(let round=0;round<8;round++){
    positions.push(s.targets[0]);s=grabFruit(s);assert.equal(s.held,true);
    s=fruitHold(s,fruitBasket(fruitBody).mouth,0);assert.equal(s.score,round+1);
  }
  assert.ok(Math.max(...positions.map(p=>p.y))-Math.min(...positions.map(p=>p.y))>.3);
  assert.ok(Math.max(...positions.map(p=>p.x))-Math.min(...positions.map(p=>p.x))>.25);
  assert.ok(positions.every(p=>p.x>=.16&&p.x<=.84&&p.y>=.22&&p.y<=.66));
});
test('fruit basket position, size and hit area are independent of body motion',()=>{
  const fixed=fruitBasket({width:1280,height:720});
  for(const body of [{shoulder:{x:.2,y:.2},hip:{x:.3,y:.4}},{shoulder:{x:.8,y:.1},hip:{x:.7,y:.8}},{}]){
    assert.deepEqual(fruitBasket({...body,width:1280,height:720}),fixed);
  }
  assert.equal(fixed.x,.5);assert.equal(fixed.y,.74);
  const portrait=fruitBasket({width:390,height:844});
  assert.equal(portrait.x,.5);assert.equal(portrait.y,.74);
  assert.ok(portrait.x-portrait.radiusX>0&&portrait.x+portrait.radiusX<1);
});
test('body movement during carrying does not move the fruit deposit destination',()=>{
  let s=grabFruit(fruitStart());
  s=fruitHold(s,fruitBasket(fruitBody).mouth,0,{shoulder:{x:.75,y:.2},hip:{x:.8,y:.7}});
  assert.equal(s.score,1);assert.equal(s.held,false);
});
test('wide fruit target area stays visible at either edge and in portrait layout',()=>{
  for(const [side,x,aspect] of [['right',.1,1.5],['left',.9,1.5],['right',.5,.46]]){
    const positions=[];
    for(let round=0;round<8;round++){
      const body={shoulder:{x,y:.3},hip:{x,y:.6},aspect};
      const s=run({...createGame('fruit'),fruitRounds:{[side]:round}},{...body,fruitHands:[{...body,id:side,point:{x,y:.6},grip:0}]});
      positions.push(s.targets[0]);
    }
    assert.ok(positions.every(p=>p.x>=.16&&p.x<=.84&&p.y>=.22&&p.y<=.66));
    assert.ok(Math.max(...positions.map(p=>p.x))-Math.min(...positions.map(p=>p.x))>.25);
  }
});

const bilateralBody={side:'双侧',aspect:1.5,shoulder:{x:.6,y:.3},hip:{x:.6,y:.6}};
const bilateralHands=(left,right)=>[
  {id:'left',shoulder:{x:.4,y:.3},hip:{x:.4,y:.6},point:{x:.4,y:.6},grip:0,...left},
  {id:'right',shoulder:{x:.6,y:.3},hip:{x:.6,y:.6},point:{x:.6,y:.6},grip:0,...right},
];
function dualHold(s,hands,extra={}){
  for(let i=0;i<4;i++)s=run(s,{...bilateralBody,fruitHands:hands,...extra});
  return s;
}
const dualStart=()=>dualHold(createGame('fruit'),bilateralHands());
function dualGrab(s){
  const left=s.targets.find(t=>t.owner==='left'),right=s.targets.find(t=>t.owner==='right');
  s=dualHold(s,bilateralHands({point:left},{point:right}));
  return dualHold(s,bilateralHands({point:left,grip:100},{point:right,grip:100}));
}
test('bilateral mode spawns two separated targets and each hand can carry its own fruit at once',()=>{
  let s=dualStart();
  assert.equal(s.targets.length,2);
  assert.ok(s.targets.find(t=>t.owner==='left').x<=.45);
  assert.ok(s.targets.find(t=>t.owner==='right').x>=.55);
  s=dualGrab(s);
  assert.deepEqual(Object.keys(s.fruitHeld).sort(),['left','right']);
  assert.equal(s.targets.length,0);assert.equal(s.score,0);assert.equal(s.held,true);
  const mouth=fruitBasket().mouth;
  s=dualHold(s,bilateralHands({point:mouth,grip:0},{point:{x:.35,y:.45},grip:100}));
  assert.equal(s.score,1);assert.equal(s.held,true);
  assert.deepEqual(Object.keys(s.fruitHeld),['right']);
  assert.deepEqual(s.fruitHeld.right.point,{x:.35,y:.45});
  assert.equal(s.targets.length,1);assert.equal(s.targets[0].owner,'left');
  s=dualHold(s,bilateralHands({point:mouth,grip:0},{point:mouth,grip:0}));
  assert.equal(s.score,2);assert.equal(s.held,false);assert.equal(s.targets.length,2);
});
test('bilateral simultaneous deposits score exactly two and keep two separate animations',()=>{
  let s=dualGrab(dualStart());const mouth=fruitBasket().mouth;
  s=dualHold(s,bilateralHands({point:mouth},{point:mouth}));
  assert.equal(s.score,2);assert.equal(s.fruitFlights.length,2);
  assert.deepEqual(s.fruitRounds,{left:1,right:1});
  for(let i=0;i<20;i++)s=dualHold(s,bilateralHands({point:mouth},{point:mouth}));
  assert.equal(s.score,2);assert.equal(s.targets.length,2);
});
test('either hand can grab the opposite fruit and refresh follows the fruit source',()=>{
  let s=dualStart();const left=s.targets.find(t=>t.owner==='left'),right=s.targets.find(t=>t.owner==='right');
  s=dualHold(s,bilateralHands({point:right},{point:left}));
  s=dualHold(s,bilateralHands({point:right,grip:100},{point:left,grip:100}));
  assert.equal(s.held,true);assert.equal(s.targets.length,0);assert.equal(s.score,0);
  assert.equal(s.fruitHeld.left.target.owner,'right');
  assert.equal(s.fruitHeld.right.target.owner,'left');
  s=dualHold(s,bilateralHands({point:right,grip:100},{point:left,grip:100}));
  assert.equal(s.targets.length,0); // Carrying across must not spawn duplicates.
  s=dualHold(s,bilateralHands({point:fruitBasket().mouth},{point:left,grip:100}));
  assert.equal(s.score,1);assert.equal(s.targets.length,1);
  assert.equal(s.targets[0].owner,'right');assert.equal(s.fruitRounds.right,1);
  assert.equal(s.fruitHeld.right.target.owner,'left');
  s=dualHold(s,bilateralHands({point:fruitBasket().mouth},{point:fruitBasket().mouth}));
  assert.equal(s.score,2);assert.equal(s.targets.length,2);assert.equal(s.held,false);
  assert.deepEqual(s.fruitRounds,{right:1,left:1});
});
test('two hands gripping the same fruit cannot both acquire or score it',()=>{
  let s=dualStart();const target=s.targets.find(t=>t.owner==='right');
  s=dualHold(s,bilateralHands({point:target},{point:target}));
  s=dualHold(s,bilateralHands({point:target,grip:100},{point:target,grip:100}));
  assert.equal(Object.keys(s.fruitHeld).length,1);assert.equal(s.targets.length,1);
  assert.equal(s.targets[0].owner,'left');
  const mouth=fruitBasket().mouth;
  s=dualHold(s,bilateralHands({point:mouth},{point:mouth}));
  assert.equal(s.score,1);assert.equal(s.targets.length,2);
  s=dualHold(s,bilateralHands({point:mouth},{point:mouth}));assert.equal(s.score,1);
});
test('outside release of a cross-side fruit restores its origin and either hand can retry',()=>{
  let s=dualStart();const target=s.targets.find(t=>t.owner==='right');
  s=dualHold(s,bilateralHands({point:target},{}));
  s=dualHold(s,bilateralHands({point:target,grip:100},{}));
  assert.equal(s.fruitHeld.left.target.owner,'right');
  s=dualHold(s,bilateralHands({point:{x:.05,y:.05}},{}));
  assert.equal(s.held,false);assert.equal(s.targets.length,2);assert.equal(s.score,0);
  assert.deepEqual(s.targets.find(t=>t.owner==='right'),target);
  s=dualHold(s,bilateralHands({point:{x:.05,y:.05}},{point:target}));
  s=dualHold(s,bilateralHands({point:{x:.05,y:.05}},{point:target,grip:100}));
  assert.equal(s.fruitHeld.right.target.owner,'right');assert.equal(s.targets.length,1);
  s=dualHold(s,bilateralHands({point:{x:.05,y:.05}},{point:fruitBasket().mouth}));
  assert.equal(s.score,1);assert.equal(s.targets.length,2);
});
test('bilateral hand loss or outside release does not reset or deposit the other carried fruit',()=>{
  let s=dualGrab(dualStart());const right=s.fruitHeld.right;
  s=dualHold(s,bilateralHands({point:{x:.95,y:.15},grip:0},{grip:100}));
  assert.equal(s.score,0);assert.equal(s.targets.length,1);assert.equal(s.targets[0].owner,'left');
  assert.deepEqual(s.fruitHeld.right.target,right.target);
  const frozen=s.fruitHeld.right;
  const justLeft=bilateralHands().filter(h=>h.id==='left');
  s=dualHold(s,justLeft);assert.deepEqual(s.fruitHeld.right,frozen);
  s=dualHold(s,[],{ready:false});assert.equal(s.held,true);assert.equal(s.score,0);
  s=dualHold(s,bilateralHands({grip:100},{point:fruitBasket().mouth,grip:0}),{active:false});
  assert.equal(s.held,true);assert.equal(s.score,0);
  s=dualHold(s,bilateralHands({grip:100},{point:fruitBasket().mouth,grip:0}));
  assert.equal(s.score,1);assert.equal(s.held,false);assert.equal(s.targets.length,2);
});
test('bilateral target ownership and refresh are stable when detector result order changes',()=>{
  let s=dualStart();const targets=s.targets;
  s=dualHold(s,bilateralHands().reverse());assert.deepEqual(s.targets,targets);
  s=dualGrab(s);
  s=dualHold(s,bilateralHands({point:fruitBasket().mouth},{point:fruitBasket().mouth}).reverse());
  assert.equal(s.score,2);assert.equal(s.targets.length,2);
  assert.equal(new Set(s.targets.map(t=>t.owner)).size,2);
});


test('both hands can carry cross-side fireflies and hand loss cannot deposit either',()=>{
  let s=createGame('firefly');
  const hold=(hands,extra={})=>{for(let i=0;i<4;i++)s=run(s,{side:'双侧',hands,...extra});};
  hold([{id:'left',point:{x:.3,y:.5},grip:0},{id:'right',point:{x:.7,y:.5},grip:0}]);
  const [a,b]=s.targets;
  const hands=grip=>[{id:'left',point:b,grip},{id:'right',point:a,grip}];
  hold(hands(0));hold(hands(100));assert.equal(Object.keys(s.fruitHeld).length,2);
  hold([]);assert.equal(s.score,0);assert.equal(s.held,true);
  hold([{id:'left',point:fireflyJar().mouth,grip:0}]);
  assert.equal(s.score,1);assert.equal(s.held,true);assert.ok(s.fruitHeld.right);
  hold([{id:'right',point:fireflyJar().mouth,grip:0}]);assert.equal(s.score,2);assert.equal(s.held,false);
});

test('a fist closed away from a firefly cannot sweep it up',()=>{
  let s=createGame('firefly');
  const hold=(point,grip)=>{for(let i=0;i<4;i++)s=run(s,{hands:[{id:'right',point,grip}]});};
  hold({x:.9,y:.9},0);const target=s.targets[0];
  hold({x:.9,y:.9},100);hold(target,100);assert.equal(s.held,false);
  hold(target,0);hold(target,100);assert.equal(s.held,true);
});

test('six fireflies keep unique identities through repeated catches, deposits and outside releases',()=>{
  let s=createGame('firefly');
  const hold=(point,grip)=>{for(let i=0;i<4;i++)s=run(s,{side:'右侧',hands:[{id:'right',point,grip}]});};
  const verify=()=>{
    const all=[...s.targets,...Object.values(s.fruitHeld||{}).map(h=>h.target)];
    assert.equal(all.length,fireflyCount);assert.equal(new Set(all.map(t=>t.owner)).size,fireflyCount);
  };
  hold({x:.5,y:.65},0);verify();assert.equal(s.targets.length,6);
  for(let round=0;round<12;round++){
    hold(s.targets[0],0);hold(s.targets[0],100);assert.equal(s.held,true);verify();assert.equal(s.targets.length,5);
    hold(round%2?{x:.9,y:.15}:fireflyJar().mouth,0);assert.equal(s.held,false);verify();assert.equal(s.targets.length,6);
  }
  assert.equal(s.score,6);
});

test('releasing into the visible jar body or neck works in landscape and portrait without automatic deposit',()=>{
  for(const viewport of [{width:1280,height:720},{width:390,height:844}]){
    const jar=fireflyJar(viewport);
    for(const offset of [-.4,-.31,0,.3]){
      let s=createGame('firefly');
      const hold=(point,grip,extra={})=>{for(let i=0;i<4;i++)s=run(s,{...viewport,hands:[{id:'right',point,grip}],...extra});};
      hold({x:.5,y:.5},0);hold(s.targets[0],0);hold(s.targets[0],100);assert.equal(s.held,true);
      const point={x:jar.x,y:jar.y+offset*jar.size/viewport.height};
      assert.equal(insideFireflyJar(point,viewport),true);
      hold(point,100);assert.equal(s.score,0);assert.equal(s.held,true);
      hold(point,0,{active:false});assert.equal(s.score,0);assert.equal(s.held,true);
      hold(point,0);assert.equal(s.score,1);assert.equal(s.held,false);assert.equal(s.catchCount,1);
      hold(point,0);assert.equal(s.score,1);
    }
    for(const point of [{x:jar.x+jar.dropZone.radiusX+.01,y:jar.y},{x:jar.x,y:jar.dropZone.y+jar.dropZone.radiusY+.01},{x:jar.x,y:jar.dropZone.y-jar.dropZone.radiusY-.01}]){
      assert.equal(insideFireflyJar(point,viewport),false);
    }
  }
});

test('collected fireflies stay in the jar and replacement insects have different identities',()=>{
  let s=createGame('firefly');
  const hold=(point,grip)=>{for(let i=0;i<4;i++)s=run(s,{hands:[{id:'right',point,grip}]});};
  hold({x:.5,y:.5},0);hold(s.targets[0],0);hold(s.targets[0],100);
  const collected=s.fruitHeld.right.target;
  hold(fireflyJar().mouth,0);assert.equal(s.catchCount,1);assert.equal(s.jarFireflies.length,1);
  assert.equal(s.jarFireflies[0].id,collected.id);
  assert.ok(s.targets.every(t=>t.id!==collected.id));
  const replacement=s.targets.find(t=>t.owner===collected.owner);
  assert.ok(replacement);assert.ok(replacement.y<.3);assert.ok(Math.abs(replacement.x-.5)>.2);
  for(let i=0;i<600;i++)s=run(s,{hands:[]});
  assert.equal(s.jarFireflies[0].id,collected.id);assert.equal(s.catchCount,1);
  assert.ok(s.targets.every(t=>t.id!==collected.id));assert.equal(s.targets.length,6);
  for(const viewport of [{width:960,height:640},{width:390,height:844}]){
    for(let index=0;index<20;index++)for(const clock of [0,1000,30000]){
      const point=jarFireflyPoint(index,clock,viewport);
      assert.equal(insideFireflyJar(point,viewport),true);
    }
  }
});

test('opening a hand inside the jar counts even if the hand moves away during gesture confirmation',()=>{
  let s=createGame('firefly');
  const hold=(point,grip)=>{for(let i=0;i<4;i++)s=run(s,{hands:[{id:'right',point,grip}]});};
  hold({x:.5,y:.5},0);hold(s.targets[0],0);hold(s.targets[0],100);
  const point={x:fireflyJar().x,y:fireflyJar().y};
  s=run(s,{hands:[{id:'right',point,grip:0}]});assert.equal(s.score,0);
  hold({x:.85,y:.4},0);assert.equal(s.score,1);assert.equal(s.held,false);assert.equal(s.jarFireflies.length,1);
  assert.deepEqual(s.fruitFlights[0].from,point);
});

test('multiple hands targeting the same firefly never duplicate it',()=>{
  let s=run(createGame('firefly'),{side:'双侧',hands:[]});
  const hold=(grip)=>{for(let i=0;i<4;i++){const point=s.targets.find(t=>t.owner==='fly-0')||{x:.2,y:.3};s=run(s,{side:'双侧',hands:[{id:'left',point,grip},{id:'right',point,grip}]});}};
  hold(0);hold(100);assert.equal(Object.keys(s.fruitHeld).length,1);assert.equal(s.targets.length,5);
  assert.equal(s.fruitHeld.left.target.owner,'fly-0');
});

test('fireflies now cross a visible distance within one second',()=>{
  let s=run(createGame('firefly'),{aspect:1.5,hands:[]});const initial=s.targets;
  for(let i=0;i<10;i++)s=run(s,{aspect:1.5,hands:[]});
  const distances=s.targets.map((t,i)=>Math.hypot((t.x-initial[i].x)*960,(t.y-initial[i].y)*640));
  assert.ok(distances.reduce((a,b)=>a+b,0)/distances.length>35);
});

test('free fireflies change position continuously within the catchable area at any aspect ratio',()=>{
  for(const aspect of [390/844,1.5,2.4]){
    let s=run(createGame('firefly'),{side:'双侧',aspect,hands:[]});const start=s.targets;
    let travelled=0;
    for(let i=0;i<900;i++){
      const before=s.targets;s=run(s,{side:'双侧',aspect,hands:[]});
      s.targets.forEach((t,j)=>{
        const delta=Math.hypot((t.x-before[j].x)*aspect,t.y-before[j].y);
        assert.ok(delta<.018);travelled+=delta;
        assert.ok(t.x>=.18&&t.x<=.82&&t.y>=.24&&t.y<=.58);
      });
    }
    assert.ok(travelled>1);assert.notDeepEqual(s.targets,start);assert.equal(s.score,0);
  }
});

test('flight slows near an open palm and freezes on pause, tracking loss and duplicate frames',()=>{
  let s=run(createGame('firefly'),{hands:[]});const targets=s.targets,fly=s.targets[0];
  const free=advanceFirefly(fly,100,[],1.5),near=advanceFirefly(fly,100,[{id:'right',point:fly,grip:0}],1.5);
  const delta=t=>Math.hypot(t.x-fly.x,t.y-fly.y);
  assert.ok(delta(near)<delta(free)*.45);
  s=run(s,{active:false});assert.deepEqual(s.targets,targets);
  s=run(s,{ready:false});assert.deepEqual(s.targets,targets);
  const paused=s;s=stepGame(s,{now:s.lastFrame,active:true,ready:true});assert.equal(s,paused);
});

test('grabbing follows the flying position rather than a former spawn position',()=>{
  let s=run(createGame('firefly'),{hands:[]}),original=s.targets[0];
  for(let i=0;i<90;i++)s=run(s,{hands:[]});
  const hold=(point,grip)=>{for(let i=0;i<4;i++)s=run(s,{hands:[{id:'right',point,grip}]});};
  assert.ok(Math.hypot(s.targets[0].x-original.x,s.targets[0].y-original.y)>.08);
  hold(original,0);hold(original,100);assert.equal(s.held,false);
  const current=s.targets[0];hold(current,0);hold(current,100);assert.equal(s.held,true);
  const held=s.fruitHeld.right.point;
  for(let i=0;i<30;i++)s=run(s,{hands:[{id:'right',point:held,grip:100}]});
  assert.equal(s.targets.length,fireflyCount-1);assert.deepEqual(s.fruitHeld.right.point,held);
  const release={x:.35,y:.4};hold(release,0);assert.equal(s.held,false);assert.equal(s.score,0);
  const freed=s.targets.find(t=>t.owner===original.owner);
  assert.ok(Math.hypot(freed.x-release.x,freed.y-release.y)<.03);
  for(let i=0;i<10;i++)s=run(s,{hands:[]});assert.notDeepEqual(s.targets.find(t=>t.owner===original.owner),freed);
});

test('card hit regions match drawn cards and exclude the gaps',()=>{
  for(let i=0;i<8;i++){const r=cardGeometry(i);assert.equal(cardAt({x:r.x+r.width/2,y:r.y+r.height/2}),i);}
  assert.equal(cardAt({x:.31,y:.3}),null);assert.equal(cardAt({x:.2,y:.465}),null);
});

test('flipping locks a card through hand translation and requires turning back before selecting again',()=>{
  let s=createGame('flip');const r=cardGeometry(0),point={x:r.x+r.width/2,y:r.y+r.height/2};
  const hold=(point,turn,extra={})=>{for(let i=0;i<5;i++)s=run(s,{hands:[{id:'right',point,turn,open:true}],...extra});};
  hold(point,-.5);assert.equal(s.flipHand,'right');assert.equal(s.opened.length,0);
  hold({x:.8,y:.6},.5);assert.deepEqual(s.opened,[0]);assert.equal(s.selected,0);
  hold({x:.8,y:.6},.5);assert.deepEqual(s.opened,[0]);
  hold(point,-.5);assert.equal(s.flipHand,null);
  const q=cardGeometry(1);hold({x:q.x+.08,y:q.y+.09},-.5);assert.equal(s.selected,1);
  hold(point,.5);assert.equal(s.opened.length,2);
});

test('glass coverage matches the brush in landscape and portrait; completed glass stays clean',()=>{
  for(const viewport of [{width:960,height:640},{width:390,height:844}]){
    const glass=glassGeometry(viewport);
    let s=createGame('cloud');
    for(let row=0;row<glass.rows;row++)for(let column=0;column<glass.columns;column++){
      const hand={x:glass.x+(column+.5)*glass.width/glass.columns,y:glass.y+(row+.5)*glass.height/glass.rows};
      const before=s.score;
      s=run(s,{...viewport,hand});assert.ok(s.score>=before&&s.score<=100);
    }
    assert.equal(s.score,100);assert.notEqual(s.cleanedAt,undefined);assert.deepEqual(s.targets,[]);
    const trail=s.trail,coverage=s.coverage;
    for(let i=0;i<200;i++)s=run(s,{...viewport,hand:{x:.5,y:.5}});
    assert.equal(s.score,100);assert.deepEqual(s.trail,trail);assert.deepEqual(s.coverage,coverage);
  }
});

test('space uses relative neck tilt, waits for slow movement, and rearms after returning',()=>{
  let s=run(createGame('space'),{value:0,signedTilt:0});
  for(let i=0;i<60;i++)s=run(s,{head:{x:.8,y:.4},value:0,signedTilt:0});
  assert.equal(s.score,0);assert.equal(s.shipX,.5);assert.ok(s.targets.length>=2);
  for(let i=0;i<5;i++)s=run(s,{value:12,signedTilt:-12});assert.equal(s.score,1);assert.equal(s.shipX,.32);
  for(let i=0;i<40;i++)s=run(s,{value:12,signedTilt:-12});assert.equal(s.score,1);assert.ok(s.targets.length>=2);
  for(let i=0;i<5;i++)s=run(s,{value:0,signedTilt:0});assert.equal(s.waitReturn,false);assert.ok(s.targets.some(t=>!t.dodged));
});

test('space responds to small stable tilts without waiting for the falling animation',()=>{
  for(const sensitivity of ['gentle','standard'])for(const direction of [-1,1]){
    const config=motionConfig('space',sensitivity),tilt=direction*config.high;
    let s=run(createGame('space'),{...config,value:0,signedTilt:0});
    const start=s.clock;
    s=run(s,{...config,value:Math.abs(tilt),signedTilt:tilt});
    assert.equal(s.score,0);assert.ok(Math.abs(s.shipX-(.5+direction*.18))<1e-9);
    s=run(s,{...config,value:Math.abs(tilt),signedTilt:tilt});
    assert.equal(s.score,1);assert.ok(s.clock-start<=200);assert.equal(s.waitReturn,true);
    for(let i=0;i<30;i++)s=run(s,{...config,value:Math.abs(tilt),signedTilt:tilt});
    assert.equal(s.score,1);assert.ok(s.targets.length>=2);
    for(let i=0;i<4;i++)s=run(s,{...config,value:0,signedTilt:0});
    assert.equal(s.waitReturn,false);assert.ok(s.targets.some(t=>!t.dodged));
  }
});

test('space ignores subthreshold motion and single-frame spikes, and resets dwell on interrupted tracking',()=>{
  let s=run(createGame('space'),{value:0,signedTilt:0});
  for(let i=0;i<40;i++)s=run(s,{value:7,signedTilt:7});
  assert.equal(s.score,0);
  for(let i=0;i<10;i++){s=run(s,{value:8,signedTilt:8});s=run(s,{value:0,signedTilt:0});}
  assert.equal(s.score,0);
  for(const interruption of [{active:false},{ready:false}]){
    s=run(s,{value:8,signedTilt:8});s=run(s,interruption);
    s=run(s,{value:8,signedTilt:8});assert.equal(s.score,0);
    s=run(s,{value:0,signedTilt:0});
  }
});

test('space spawns overlapping meteors which fall through the screen and expire',()=>{
  let s=run(createGame('space'));
  const first=s.targets[0];
  assert.equal(spaceMeteorPosition(first,s.clock).y,.08);
  for(let i=0;i<spaceMeteorTiming.spawnMs/100;i++)s=run(s);
  assert.equal(s.targets.length,2);assert.equal(s.targets[0].id,first.id);
  const [lower,upper]=s.targets.map(t=>spaceMeteorPosition(t,s.clock));
  assert.ok(lower.y>upper.y);assert.ok(lower.y<1);assert.ok(lower.y>.4);
  for(let i=0;i<(spaceMeteorTiming.fallMs-spaceMeteorTiming.spawnMs)/100;i++)s=run(s);
  assert.ok(!s.targets.some(t=>t.id===first.id));assert.ok(spaceMeteorPosition(first,s.clock).y>1);
  for(let i=0;i<100;i++)s=run(s);
  assert.ok(s.targets.length>=2&&s.targets.length<=3);
  assert.equal(new Set(s.targets.map(t=>t.id)).size,s.targets.length);assert.equal(s.score,0);
});

test('dodged meteors keep falling and cannot score twice after returning to center',()=>{
  let s=run(createGame('space'));
  const first=s.targets[0];
  s=run(s,{value:8,signedTilt:8});s=run(s,{value:8,signedTilt:8});
  assert.equal(s.score,1);assert.equal(s.targets[0].id,first.id);assert.equal(s.targets[0].dodged,true);
  for(let i=0;i<3;i++)s=run(s);
  assert.equal(s.waitReturn,false);
  for(let i=0;i<3;i++)s=run(s,{value:8,signedTilt:-8});
  assert.equal(s.score,1);assert.ok(spaceMeteorPosition(s.targets[0],s.clock).y>.08);
  for(let i=0;i<5;i++)s=run(s,{value:8,signedTilt:-8});
  assert.equal(s.score,2);assert.equal(s.targets[0].id,first.id);
});

test('space meteor motion and spawning freeze during pause, tracking loss and duplicate frames',()=>{
  let s=run(createGame('space'));for(let i=0;i<5;i++)s=run(s);
  const clock=s.clock,targets=s.targets,nextMeteorAt=s.nextMeteorAt;
  for(const interruption of [{active:false},{ready:false}])for(let i=0;i<20;i++)s=run(s,interruption);
  assert.equal(s.clock,clock);assert.deepEqual(s.targets,targets);assert.equal(s.nextMeteorAt,nextMeteorAt);
  assert.equal(stepGame(s,{now:s.lastFrame,active:true,ready:true}),s);
  s=run(s);assert.equal(s.clock,clock+100);
});

test('space meteors enter at varied positions and travel diagonally from both sides',()=>{
  let s=run(createGame('space'));const meteors=[s.targets[0]];
  for(let round=0;round<11;round++){
    for(let i=0;i<spaceMeteorTiming.spawnMs/100;i++)s=run(s);
    meteors.push(s.targets.at(-1));
  }
  assert.equal(new Set(meteors.map(t=>t.x)).size,meteors.length);
  for(const [index,t] of meteors.entries()){
    assert.equal(t.x<.5,index%2===0);
    const start=spaceMeteorPosition(t,t.start),middle=spaceMeteorPosition(t,t.start+spaceMeteorTiming.fallMs/2),end=spaceMeteorPosition(t,t.start+spaceMeteorTiming.fallMs);
    assert.ok(Math.abs(end.x-start.x)>.24);
    assert.ok(Math.abs(middle.x-.5)<1e-9);assert.ok(Math.abs(middle.y-.64)<1e-9);
    for(let elapsed=0;elapsed<=spaceMeteorTiming.fallMs;elapsed+=100){
      const point=spaceMeteorPosition(t,t.start+elapsed);
      assert.ok(point.x>=.16&&point.x<=.84);
    }
  }
});

test('mole rounds vary both axes without leaving the viewport',()=>{
  let s=createGame('mole'),targets=[];const body={shoulder:{x:.5,y:.3},hip:{x:.5,y:.6},side:'右侧',low:105};
  for(let n=0;n<6;n++){
    s=run(s,{...body,hand:{x:.5,y:.6},value:100});const t=s.targets[0];targets.push(t);
    for(let i=0;i<5;i++)s=run(s,{...body,hand:t,value:150});
    for(let i=0;i<4;i++)s=run(s,{...body,hand:{x:.5,y:.6},value:100});
  }
  assert.equal(s.score,6);assert.ok(new Set(targets.map(t=>t.y)).size>3);assert.ok(new Set(targets.map(t=>t.x)).size>3);
});

test('bilateral moles allow either hand to touch, require that hand to return, and reset dwell on pause',()=>{
  let s=createGame('mole');
  const hands=[{id:'left',point:{x:.3,y:.6},shoulder:{x:.35,y:.3},hip:{x:.35,y:.6},value:100},{id:'right',point:{x:.7,y:.6},shoulder:{x:.65,y:.3},hip:{x:.65,y:.6},value:100}];
  const hold=(reachHands,n=4,extra={})=>{for(let i=0;i<n;i++)s=run(s,{side:'双侧',reachHands,...extra});};
  hold(hands);const target=s.targets[0];
  const crossing=[hands[0],{...hands[1],point:target,value:150}];
  hold(crossing,3);hold(crossing,1,{active:false});hold(crossing,3);assert.equal(s.score,0);
  hold(crossing,3);assert.equal(s.score,1);assert.equal(s.targets[0].handId,'right');
  hold(crossing,15);assert.equal(s.score,1);
  hold(hands);assert.equal(s.targets[0].latched,undefined);
});

test('cycle games expose action and return stages without awarding held poses',()=>{
  for(const id of ['boat','target','box','shuttle','lantern','car','goal','limbo']){
    let s=run(createGame(id),{progress:50,phase:'ready'});assert.equal(s.stage,'action');assert.equal(s.score,0);
    for(let i=0;i<25;i++)s=run(s,{progress:100,phase:'return'});assert.equal(s.score,0);assert.equal(s.cycleActive,true);
    if(id==='lantern'){assert.ok(s.lanternRelease);const at=s.lanternRelease.at;s=run(s,{phase:'return',progress:100});assert.equal(s.lanternRelease.at,at);}
    s=run(s,{progress:0,phase:'ready',rep:true});assert.ok(s.score>0);assert.equal(s.stage,'complete');
  }
});

test('follow-along separates illustration time, navigation, and recorded completion',()=>{
  let s=createGame('baduan');
  for(let i=0;i<40;i++)s=run(s);assert.equal(guideFrame(s).index,1);assert.equal(s.score,0);
  s=guideAction(s,'pause');const elapsed=s.guideElapsed;
  for(let i=0;i<20;i++)s=run(s);assert.equal(s.guideElapsed,elapsed);
  s=guideAction(s,'replay');assert.equal(s.guideElapsed,0);assert.equal(s.guidePaused,false);
  for(let i=0;i<170;i++)s=run(s);assert.equal(guideFrame(s).finished,true);assert.equal(s.guideStep,0);assert.equal(s.score,0);
  // 用户确认完成只增加完成量，不改变当前示范；导航由播放结束后的 next 单独推进。
  s=run(s,{rep:true});assert.equal(s.guideStep,0);assert.equal(s.score,1);
  s=guideAction(s,'next');assert.equal(s.guideStep,1);assert.equal(s.score,1);assert.equal(s.guideElapsed,0);
  s=guideAction(s,'previous');assert.equal(s.guideStep,0);assert.equal(s.score,1);
});

test('selecting a guide stage pauses at a readable pose without counting a repetition',()=>{
  let s={...createGame('baduan'),guideStep:2,score:3};
  for(let index=0;index<4;index++){
    s=guideAction(s,`stage-${index}`);
    const frame=guideFrame(s),elapsed=s.guideElapsed;
    assert.equal(frame.index,index);assert.equal(s.guidePaused,true);
    assert.equal(s.guideStep,2);assert.equal(s.score,3);
    if(index===1)assert.equal(frame.progress,.5);
    for(let i=0;i<10;i++)s=run(s);
    assert.equal(s.guideElapsed,elapsed);
  }
  assert.equal(guideAction(s,'stage-4'),s);
  s=guideAction(s,'pause');assert.equal(s.guidePaused,false);
  s=run(s);assert.ok(s.guideElapsed>12000);assert.equal(s.score,3);
});


test('coin basket collision follows the drawn mouth at desktop and portrait sizes',()=>{
  for(const [width,height] of [[1280,720],[390,844]]){
    const center={x:.5,y:.7},mouth=coinBasket({width,height},center);
    assert.equal(mouth.radiusX*width,mouth.size*.4);assert.equal(mouth.radiusY*height,mouth.size*.18);
    const initial={...createGame('coins'),clock:6000,lastNow:6000,lastFrame:6000,targets:[{x:.66,y:.2,start:0}]};
    const missed=stepGame(initial,{now:6100,active:true,ready:true,width,height,value:13,basket:{x:.66+mouth.radiusX*1.1,y:.7}});
    assert.equal(missed.score,0);
    const caught=stepGame(initial,{now:6100,active:true,ready:true,width,height,value:13,basket:{x:.66,y:.7}});
    assert.equal(caught.score,1);
  }
});
