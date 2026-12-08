import test from 'node:test';
import assert from 'node:assert/strict';
import {GameAudio,soundForTransition} from '../src/games/audio.js';
import {createGame,stepGame,fruitBasket} from '../src/games/engine.js';

test('fruit audio distinguishes contact, grab, carrying, deposit and an outside release',()=>{
  let s=createGame('fruit'),cues=[];
  const body={shoulder:{x:.5,y:.3},hip:{x:.5,y:.6},aspect:1.5};
  function hold(point,grip){
    for(let i=0;i<5;i++){
      const next=stepGame(s,{...body,active:true,ready:true,now:(s.lastFrame??0)+100,fruitHands:[{id:'right',point,grip,...body}]});
      const cue=soundForTransition(s,next);if(cue)cues.push(cue);s=next;
    }
  }
  hold({x:.5,y:.6},0);const target=s.targets[0];
  hold(target,0);assert.deepEqual(cues,[]);
  hold(target,100);assert.deepEqual(cues,['grab']);
  hold(fruitBasket().mouth,100);assert.deepEqual(cues,['grab']);
  hold(fruitBasket().mouth,0);assert.deepEqual(cues,['grab','deposit']);
  hold(s.targets[0],0);hold(s.targets[0],100);
  hold({x:.95,y:.15},0);assert.deepEqual(cues,['grab','deposit','grab','release']);
  assert.equal(soundForTransition(s,s),null);
  assert.equal(soundForTransition(s,createGame('fruit')),null);
});

function fakeContext(){
  const calls={started:0,stopped:0,resumed:0};
  const parameter={setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},cancelScheduledValues(){},setTargetAtTime(){}};
  return {calls,state:'suspended',currentTime:0,destination:{},async resume(){calls.resumed++;this.state='running';},
    createOscillator(){return {frequency:parameter,connect(){},disconnect(){},start(){calls.started++;},stop(){calls.stopped++;}};},
    createGain(){return {gain:parameter,connect(){},disconnect(){}};}};
}
test('autoplay restrictions do not queue old effects; mute cancels current and future sounds',async()=>{
  const context=fakeContext(),audio=new GameAudio(()=>context);audio.enabled=true;
  assert.equal(audio.play('deposit'),false);assert.equal(context.calls.started,0);
  assert.equal(await audio.unlock(),true);assert.equal(context.calls.started,0);
  assert.equal(audio.play('grab'),true);assert.ok(context.calls.started>0);
  const started=context.calls.started,stopped=context.calls.stopped;
  audio.setEnabled(false);assert.ok(context.calls.stopped>stopped);assert.equal(audio.voices.size,0);
  assert.equal(audio.play('deposit'),false);assert.equal(context.calls.started,started);
  audio.setEnabled(true);assert.equal(context.calls.started,started);
  audio.stop();assert.equal(audio.voices.size,0);
});
test('unavailable audio does not interrupt gameplay',async()=>{
  const audio=new GameAudio(()=>{throw new Error('No audio device');});audio.enabled=true;
  assert.equal(await audio.unlock(),false);assert.equal(audio.play('deposit'),false);
  audio.stop();
});
test('bilateral fruit effects respond to each hand even while the other keeps holding',()=>{
  const initial={...createGame('fruit'),clock:100,fruitHeld:{}};
  const left={...initial,held:true,fruitHeld:{left:{}}};
  const both={...left,fruitHeld:{left:{},right:{}}};
  assert.equal(soundForTransition(initial,left),'grab');
  assert.equal(soundForTransition(left,both),'grab');
  assert.equal(soundForTransition(both,left),'release');
  assert.equal(soundForTransition(both,{...left,score:1}),'deposit');
});
