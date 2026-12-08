import test from 'node:test';
import assert from 'node:assert/strict';
import {BilateralMotionCounter,sampleHandInteractions,angle, motionConfig, sampleMotion, sampleFruitHands, MotionCounter, profiles} from '../src/motion/rules.js';

const point=(x,y,visibility=1)=>({x,y,visibility,presence:1});
test('readiness reaches 100 only after stable visibility and resets on occlusion',()=>{
  const counter=new MotionCounter(motionConfig('fruit'));
  const sample={valid:true,value:0};
  assert.equal(counter.update(sample,0).readiness,0);
  assert.equal(counter.update(sample,225).readiness,50);
  assert.equal(counter.update(sample,449).ready,false);
  const ready=counter.update(sample,450);
  assert.equal(ready.readiness,100);assert.equal(ready.ready,true);
  assert.equal(ready.rep,false);assert.equal(ready.progress,0);
  assert.equal(counter.update({valid:false},500).readiness,0);
  assert.equal(counter.update(sample,600).ready,false);
});
function poseFixture(side='right') {
  const p=Array.from({length:33},()=>point(.5,.5));
  p[11]=point(.4,.3);p[12]=point(.6,.3);p[23]=point(.4,.6);p[24]=point(.6,.6);
  const s=side==='right'?[12,14,16,24,26,28]:[11,13,15,23,25,27];
  p[s[1]]=point(p[s[0]].x,.48);p[s[2]]=point(p[s[0]].x,.59);
  p[s[4]]=point(p[s[3]].x,.76);p[s[5]]=point(p[s[3]].x,.94);
  return p;
}
test('joint angles use image aspect ratio and reject zero-length bones',()=>{
  assert.equal(angle(point(0,1),point(0,0),point(1,0)),90);
  assert.ok(Number.isNaN(angle(point(0,0),point(0,0),point(1,0))));
  const p=poseFixture();p[14]=point(.8,.5);
  const result=sampleMotion('fruit',{landmarks:[p]},{aspect:2,side:'右侧'});
  assert.ok(Math.abs(result.value-63.4349)<.01);
});
test('selected side, visibility, presence and out-of-frame points are enforced',()=>{
  const p=poseFixture();p[14]=point(.8,.3);p[13]=point(.4,.5);
  assert.equal(sampleMotion('fruit',{landmarks:[p]},{side:'右侧'}).value,90);
  assert.equal(sampleMotion('fruit',{landmarks:[p]},{side:'左侧'}).value,0);
  assert.equal(sampleMotion('fruit',{landmarks:[p]},{side:'双侧'}).value,0);
  p[14].visibility=.2;
  assert.equal(sampleMotion('fruit',{landmarks:[p]},{side:'右侧'}).valid,false);
  p[14].visibility=1;p[14].x=1.1;
  assert.equal(sampleMotion('fruit',{landmarks:[p]},{side:'右侧'}).valid,false);
  p[14].x=.8;p[14].presence=.2;
  assert.equal(sampleMotion('fruit',{landmarks:[p]},{side:'右侧'}).valid,false);
});
test('counter requires rest-action-return, rejects holds, and counts two cycles',()=>{
  const counter=new MotionCounter({low:20,high:50});let now=0,total=0;
  function hold(value,frames=14){for(let i=0;i<frames;i++){const state=counter.update({valid:true,value},now,true);if(state.rep)total++;now+=100;}}
  hold(80);assert.equal(total,0); // Starting with an arm already raised is not a rep.
  hold(0);hold(80,30);assert.equal(total,0);
  hold(0);assert.equal(total,1);
  hold(0,25);assert.equal(total,1);
  hold(80);hold(0);assert.equal(total,2);
});
test('jitter around thresholds does not create cycles',()=>{
  const counter=new MotionCounter({low:20,high:50});let total=0;
  for(let i=0;i<200;i++){const r=counter.update({valid:true,value:i%2?49:51},i*100,true);total+=Number(r.rep);}
  assert.equal(total,0);
});
test('occlusion clears a partial rep and requires a fresh baseline',()=>{
  const counter=new MotionCounter({low:20,high:50});let now=0,total=0;
  function hold(value){for(let i=0;i<15;i++){total+=Number(counter.update({valid:true,value},now,true).rep);now+=100;}}
  hold(0);hold(80);counter.update({valid:false},now);now+=200;hold(0);assert.equal(total,0);
  hold(80);hold(0);assert.equal(total,1);
});
test('pause and rest never count, then require a fresh full cycle',()=>{
  const counter=new MotionCounter({low:20,high:50});let now=0,total=0;
  function hold(value,active=true){for(let i=0;i<15;i++){total+=Number(counter.update({valid:true,value},now,active).rep);now+=100;}}
  hold(0);hold(80);hold(0,false);assert.equal(total,0);
  hold(80);hold(0);assert.equal(total,0);
  hold(80);hold(0);assert.equal(total,1);
});
test('hand counting needs the selected anatomical hand and complete landmarks',()=>{
  const p=Array.from({length:21},()=>point(.5,.5));p[0]=point(.5,.85);
  for(const base of [5,9,13,17])p[base]=point(.5,.6);
  for(const tip of [8,12,16,20])p[tip]=point(.5,.35);
  const result={landmarks:[p],handedness:[[{categoryName:'Right',score:.95}]]};
  for(const point of p){point.visibility=0;point.presence=0;}
  assert.equal(sampleMotion('firefly',result,{side:'右侧'}).value,0);
  assert.equal(sampleMotion('firefly',result,{side:'左侧'}).valid,false);
  for(const tip of [8,12,16,20])p[tip]=point(.5,.65);
  assert.equal(sampleMotion('firefly',result,{side:'右侧'}).value,100);
  p[4].x=-.1;assert.equal(sampleMotion('firefly',result,{side:'右侧'}).valid,false);
});
test('fruit grip matches the pose wrist, selected side and full visible hand',()=>{
  const pose=poseFixture();
  const makeHand=(x,closed=false)=>{
    const p=Array.from({length:21},()=>point(x,.55));p[0]=point(x,.59);
    for(const base of [5,9,13,17])p[base]=point(x,.52);
    for(const tip of [8,12,16,20])p[tip]=point(x,closed?.54:.44);
    return p;
  };
  // Deliberately reversed detector labels and result order: spatial matching wins.
  pose[15]=point(.4,.59);
  const hands={landmarks:[makeHand(.4),makeHand(.6,true)],handedness:[[{categoryName:'Right',score:.95}],[{categoryName:'Left',score:.95}]]};
  const right=sampleFruitHands({landmarks:[pose]},hands,{side:'右侧'});
  assert.equal(right.length,1);assert.equal(right[0].id,'right');assert.equal(right[0].grip,100);
  const left=sampleFruitHands({landmarks:[pose]},hands,{side:'左侧'});
  assert.equal(left.length,1);assert.equal(left[0].grip,0);
  assert.equal(sampleFruitHands({landmarks:[pose]},hands,{side:'双侧'}).length,2);
  hands.landmarks[1][8].x=1.1;
  assert.deepEqual(sampleFruitHands({landmarks:[pose]},hands,{side:'右侧'}),[]);
  hands.landmarks[1]=makeHand(.9);
  assert.deepEqual(sampleFruitHands({landmarks:[pose]},hands,{side:'右侧'}),[]);
});
test('circle counter requires consistent angular travel and ignores radial reach',()=>{
  const counter=new MotionCounter(motionConfig('cloud'));let now=0,total=0;
  function frame(theta,radius=1){total+=Number(counter.update({valid:true,value:0,theta,radius},now,true).rep);now+=100;}
  for(let i=0;i<10;i++)frame(0);
  for(let i=0;i<20;i++)frame(i%2?.3:0);
  assert.equal(total,0);
  for(let i=0;i<70;i++)frame(i*Math.PI/30);
  assert.equal(total,1);
});
test('all supported games have distinct valid profiles; manual follow-along stays explicit',()=>{
  assert.equal(Object.keys(profiles).length,16);
  for(const id of Object.keys(profiles)){const p=motionConfig(id);assert.ok(p.high>p.low);assert.ok(p.view);}
  assert.equal(motionConfig('bridge').type,'hold');assert.equal(motionConfig('baduan'),null);
  assert.ok(motionConfig('fruit','standard').high>motionConfig('fruit').high);
});


test('independent bilateral counters count alternating limbs and keep the other cycle through occlusion',()=>{
  const c=new BilateralMotionCounter(motionConfig('shuttle'));let now=0,total=0;
  const hold=(left,right,active=true,n=16)=>{let output;for(let i=0;i<n;i++){output=c.update({sides:{left:left===null?{valid:false}:{valid:true,value:left},right:right===null?{valid:false}:{valid:true,value:right}}},now,active);now+=100;total+=output.repCount;}return output;};
  assert.equal(hold(90,null,false).ready,false);
  assert.equal(hold(90,90,false).ready,true);
  hold(90,90);hold(170,90);hold(90,90);assert.equal(total,1);
  hold(90,170);hold(null,170);hold(null,90);assert.equal(total,2);
  hold(90,90);hold(170,170);hold(90,90);assert.equal(total,4);
});

test('head and torso control ignore whole-body translation and preserve direction',()=>{
  const points=poseFixture();points[7]=point(.45,.15);points[8]=point(.55,.15);
  for(const id of ['space','coins']){
    const before=sampleMotion(id,{landmarks:[points]},{side:'双侧'});
    const shifted=points.map(p=>({...p,x:p.x+.1}));
    const after=sampleMotion(id,{landmarks:[shifted]},{side:'双侧'});
    assert.equal(before.value,after.value);assert.equal(before.signedTilt,after.signedTilt);
  }
  points[8].y=.18;
  const right=sampleMotion('space',{landmarks:[points]});points[8].y=.12;
  const left=sampleMotion('space',{landmarks:[points]});
  assert.ok(right.signedTilt*left.signedTilt<0);
});

test('space tracks the eye line when ears are occluded and rejects missing or collapsed references',()=>{
  const points=poseFixture();
  points[7]=point(.4,.16,.2);points[8]=point(.6,.16,.2);
  const slope=Math.tan(9*Math.PI/180)*(4/3)*.1;
  points[2]=point(.45,.15);points[5]=point(.55,.15+slope);
  const eye=sampleMotion('space',{landmarks:[points]});
  assert.equal(eye.valid,true);assert.ok(Math.abs(eye.signedTilt+9)<1e-6);
  points[7]=point(.4,.16);points[8]=point(.6,.16+slope*2);
  const ear=sampleMotion('space',{landmarks:[points]});
  assert.ok(Math.abs(ear.signedTilt-eye.signedTilt)<1e-6);
  points[7].visibility=.2;points[11].visibility=.2;
  assert.equal(sampleMotion('space',{landmarks:[points]}).valid,false);
  points[11].visibility=1;points[5].presence=.1;
  assert.equal(sampleMotion('space',{landmarks:[points]}).valid,false);
  points[5]=point(.45,.15);
  assert.equal(sampleMotion('space',{landmarks:[points]}).valid,false);
});

test('space counts comfortable small tilts in both sensitivity modes only after returning',()=>{
  for(const [sensitivity,tilt] of [['gentle',9],['standard',13]]){
    const config=motionConfig('space',sensitivity),counter=new MotionCounter(config);
    assert.ok(tilt>=config.high&&config.low<config.high);
    let now=0,total=0;
    const hold=(value,n=15)=>{for(let i=0;i<n;i++){total+=Number(counter.update({valid:true,value},now,true).rep);now+=100;}};
    hold(0);hold(tilt);assert.equal(total,0);
    hold(0);assert.equal(total,1);
    hold(tilt);hold(0);assert.equal(total,2);
  }
});

test('hand interaction palms and identities stay stable across detector ordering',()=>{
  const make=(x)=>{const p=Array.from({length:21},()=>point(x,.5));p[0]=point(x,.8);for(const b of [5,9,13,17])p[b]=point(x,.6);for(const t of [8,12,16,20])p[t]=point(x,.3);return p;};
  const r={landmarks:[make(.25),make(.75)],handedness:[[{categoryName:'Left',score:.9}],[{categoryName:'Right',score:.9}]]};
  const hands=sampleHandInteractions(r,{side:'双侧'});
  assert.equal(hands.length,2);assert.equal(hands[0].grip,0);assert.ok(hands[0].point.y<.8);
  const reversed=sampleHandInteractions({landmarks:[...r.landmarks].reverse(),handedness:[...r.handedness].reverse()},{side:'双侧'});
  assert.deepEqual(hands.find(h=>h.id==='left'),reversed.find(h=>h.id==='left'));
  r.landmarks[1][8].x=1.2;assert.equal(sampleHandInteractions(r,{side:'双侧'}).length,1);
});
