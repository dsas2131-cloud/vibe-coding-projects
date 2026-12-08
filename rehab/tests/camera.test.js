import test from 'node:test';
import assert from 'node:assert/strict';
import { cameraEnvironmentError, cameraFailure, requestCamera, playCameraVideo, isDarkFrame } from '../src/camera/request.js';
import { CameraSession } from '../src/camera/session.js';
import { chooseCameraDevice } from '../src/camera/devices.js';
import { coverVideoLayout } from '../src/camera/layout.js';

test('distinguishes insecure address, policy block and missing browser API', () => {
  assert.equal(cameraEnvironmentError({secure:false,supported:false}).code,'INSECURE_CONTEXT');
  assert.equal(cameraEnvironmentError({secure:true,supported:true,policyAllowed:false}).code,'CAMERA_POLICY_BLOCKED');
  assert.equal(cameraEnvironmentError({secure:true,supported:false}).code,'CAMERA_API_UNAVAILABLE');
  assert.equal(cameraEnvironmentError({secure:true,supported:true}),null);
});
test('permissions and busy devices get different recovery instructions', () => {
  assert.match(cameraFailure({name:'NotAllowedError'}).title,/未获允许/);
  assert.match(cameraFailure({name:'NotReadableError'}).title,/无法读取/);
  assert.match(cameraFailure({name:'NotFoundError'}).title,/没有找到/);
  assert.equal(cameraFailure({name:'UnexpectedError'}).code,'UnexpectedError');
});
test('retries unsupported camera constraints with a basic video request', async () => {
  const calls=[]; const media={};
  const result=await requestCamera({ async getUserMedia(options) {
    calls.push(options);
    if(calls.length===1)throw {name:'OverconstrainedError'};
    return media;
  }});
  assert.equal(result,media);
  assert.deepEqual(calls[1],{video:true,audio:false});
});
test('does not retry a permission rejection', async () => {
  for (const name of ['NotAllowedError','SecurityError']) {
    let calls=0;
    await assert.rejects(()=>requestCamera({async getUserMedia(){calls++;throw Object.assign(new Error(),{name});}}), {name});
    assert.equal(calls,1);
  }
});

test('camera selection never silently falls back to a different camera', async () => {
  let calls=0;
  await assert.rejects(()=>requestCamera({async getUserMedia(options){
    calls++;
    assert.deepEqual(options.video.deviceId,{exact:'usb-camera'});
    throw Object.assign(new Error(),{name:'OverconstrainedError'});
  }},'usb-camera'),{name:'OverconstrainedError'});
  assert.equal(calls,1);
});

test('a transient capture failure gets one delayed native-settings retry on the same device', async()=>{
  const calls=[],waits=[];const stream={};
  const result=await requestCamera({async getUserMedia(options){calls.push(options);if(calls.length===1)throw Object.assign(new Error('Could not start video source'),{name:'NotReadableError'});return stream;}},'usb',{wait:async ms=>waits.push(ms)});
  assert.equal(result,stream);assert.deepEqual(waits,[700]);
  assert.equal(calls.length,2);assert.deepEqual(calls[1],{video:{deviceId:{exact:'usb'}},audio:false});
  assert.deepEqual(calls[0].video.deviceId,calls[1].video.deviceId);
});

test('default capture leaves resolution and frame rate to the camera driver', async()=>{
  let received;
  await requestCamera({async getUserMedia(options){received=options;return {};}});
  assert.deepEqual(received,{video:true,audio:false});
});

test('a persistent capture failure is reported after at most two attempts with its cause', async()=>{
  let calls=0;const error=Object.assign(new Error('Could not start video source'),{name:'NotReadableError'});
  await assert.rejects(()=>requestCamera({async getUserMedia(){calls++;throw error;}},'',{wait:async()=>{}}),error);
  assert.equal(calls,2);assert.equal(cameraFailure(error).detail,error.message);
});

test('camera session serializes pending opens and releases a stale stream before acquiring again', async()=>{
  const events=[];let resolveFirst;
  const first={getTracks:()=>[{stop:()=>events.push('stop-first')}]};
  const second={getTracks:()=>[{stop:()=>events.push('stop-second')}]};
  const session=new CameraSession(async id=>{events.push('acquire-'+id);return id==='first'?new Promise(resolve=>resolveFirst=resolve):second;},{wait:async()=>events.push('settle')});
  const a=session.open('first');await Promise.resolve();
  const b=session.open('second');assert.deepEqual(events,['acquire-first']);
  resolveFirst(first);assert.equal(await a,null);assert.equal(await b,second);
  assert.deepEqual(events,['acquire-first','stop-first','settle','acquire-second']);
  session.stop();assert.equal(events.at(-1),'stop-second');
});

test('cancel stops a camera that resolves after the user leaves', async()=>{
  let resolve,stopped=false;
  const session=new CameraSession(()=>new Promise(r=>resolve=r));
  const pending=session.open();await Promise.resolve();session.stop();
  resolve({getTracks:()=>[{stop:()=>stopped=true}]});
  assert.equal(await pending,null);assert.equal(stopped,true);assert.equal(session.active,null);
});

test('video playback explicitly starts with a muted attached stream', async () => {
  const stream={}; let played=false;
  const video={async play(){assert.equal(this.srcObject,stream);assert.equal(this.muted,true);played=true;}};
  await playCameraVideo(video,stream);
  assert.equal(played,true);
});

test('playback failure is propagated for a visible recovery control', async () => {
  await assert.rejects(()=>playCameraVideo({async play(){throw Object.assign(new Error(),{name:'NotAllowedError'});}},{name:'stream'}),{name:'NotAllowedError'});
});

test('darkness detection distinguishes black, dim visible and normal frames', () => {
  assert.equal(isDarkFrame(new Uint8ClampedArray([4,8,4,255,4,8,4,255])),true);
  assert.equal(isDarkFrame(new Uint8ClampedArray([25,25,25,255,25,25,25,255])),false);
  assert.equal(isDarkFrame(new Uint8ClampedArray([40,90,120,255,160,130,100,255])),false);
  assert.equal(isDarkFrame([]),false);
});

test('prefers physical HD Webcam when the browser enumerates a virtual camera first',()=>{
  const cameras=[{kind:'videoinput',deviceId:'virtual',label:'WebcastMate VirtualCamera'},{kind:'videoinput',deviceId:'physical',label:'HD Webcam (04f2:b78a)'}];
  assert.equal(chooseCameraDevice(cameras),'physical');
  assert.equal(chooseCameraDevice(cameras,'virtual'),'virtual');
  assert.equal(chooseCameraDevice(cameras,'removed'),'physical');
});
test('camera choice excludes audio and prefers a labeled physical camera',()=>{
  const devices=[{kind:'audioinput',deviceId:'mic',label:'HD Webcam Microphone'},{kind:'videoinput',deviceId:'obs',label:'OBS Virtual Camera'},{kind:'videoinput',deviceId:'usb',label:'USB Camera'}];
  assert.equal(chooseCameraDevice(devices),'usb');
  assert.equal(chooseCameraDevice([]),'');
  assert.equal(chooseCameraDevice([{kind:'videoinput',deviceId:'anonymous',label:''}]),'anonymous');
});

test('landmark overlay matches landscape fullscreen crop without distortion',()=>{
  assert.deepEqual(coverVideoLayout(640,480,1600,900),{width:1600,height:1200,left:0,top:-150});
});
test('portrait fullscreen crops both sides symmetrically and keeps the source aspect ratio',()=>{
  const layout=coverVideoLayout(640,480,390,844);
  assert.equal(layout.height,844);
  assert.ok(Math.abs(layout.width/layout.height-4/3)<1e-9);
  assert.ok(Math.abs(layout.left+(layout.width-390)/2)<1e-9);
  assert.equal(layout.top,0);
  assert.equal(coverVideoLayout(0,0,390,844),null);
});
