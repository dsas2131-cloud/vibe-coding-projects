export const sceneGames=new Set(['boat','car','bridge']);
export const gameInstructions={
  firefly:'移动手掌靠近萤火虫，握拳抓住；移入玻璃瓶高亮区域后张开手，瓶口和瓶身内都可以放入。',flip:'手背朝前靠近卡牌，停留锁定后翻到手心打开，再翻回手背选择下一张；相同图案配成一对。',
  fruit:'张手靠近红枣，握拳抓住；保持握拳移到篮口，再张手放入。双侧模式下，两只手都能抓取任意一侧的果子。',boat:'双臂向前伸出再拉回，让龙舟向终点前进。',
  cloud:'用手腕带动抹布，缓慢画圈擦去玻璃上的水雾；已擦干净的区域会保持清晰，按舒适幅度继续擦拭。',target:'双手合拢准备，缓慢展开拉弓，再合拢完成射箭。',
  space:'看到陨石时轻轻侧倾头部，再回到中间；不用快速躲闪。',coins:'向金币一侧轻轻侧弯，篮子随身体移动，接住后回正。',
  box:'缓慢屈髋拿起纸箱，站直后将纸箱送上传送带。',shuttle:'坐稳后缓慢伸小腿，带动毽子飞起来，再放下。',
  lantern:'座椅放稳，缓慢站起再坐下，让孔明灯带着祝愿升空。',bridge:'原地扶稳椅背，保持身体平稳三秒，小人就前进一步；无需实际行走。',
  car:'缓慢下压脚尖，再勾起，完成一个周期推动赛车前进。',goal:'扶稳椅背，向来球一侧缓慢抬腿，把球挡回去。',
  limbo:'扶稳椅背轻轻屈膝，横杆等待你到位后再通过。',mole:'手腕靠近地鼠，停留片刻拍中，再收回手。',
  baduan:'跟随分阶段示意缓慢舒展，每式播放结束后自动进入下一式，八式播完结束本轮。可暂停、重看或返回上一式；播放进度不代表动作识别或标准评分。',
};
export const routineNames=['两手托天理三焦','左右开弓似射雕','调理脾胃须单举','五劳七伤往后瞧','摇头摆尾去心火','两手攀足固肾腰','攒拳怒目增气力','背后七颠百病消'];
export const routineStages=['起势','展开','保持','收势'];
export const routineSeconds=[3,5,4,4];
export const routineCues=[
  ['双手回到身前','缓缓向上托举','舒适处停留，自然呼吸','双手缓缓落下'],
  ['双手回到胸前','一手侧推，一手屈肘拉回','放松肩膀，视线随伸出的手','双手回到身前'],
  ['双手放松','一手上举，一手下按','在舒适处停留','缓缓收回，换侧重看'],
  ['站稳，肩膀放松','头部在舒适范围内转向一侧','自然呼吸，不勉强转动','缓缓回正，换侧重看'],
  ['双脚分开，双手扶大腿','轻轻屈膝，向一侧舒展','自然呼吸，保持稳定','缓缓回到起始姿势'],
  ['双手自然放下','按熟悉的幅度缓慢俯身','保持呼吸，无需触及双脚','缓缓回到站姿'],
  ['双手回到腰侧','缓缓向前伸拳','肩膀放松，自然呼吸','收拳回到身前'],
  ['站稳，必要时扶稳支撑','在舒适范围内轻提脚跟','保持身体稳定','缓缓落下脚跟'],
];
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const spaceMeteorTiming={fallMs:2700,spawnMs:1000};
export function spaceMeteorPosition(meteor,clock){
  const fall=clamp((clock-meteor.start)/spaceMeteorTiming.fallMs,0,1);
  return {x:meteor.x+((meteor.endX??meteor.x)-meteor.x)*fall,y:.08+1.12*fall};
}
const dist=(a,b,aspect=1)=>!a||!b?Infinity:Math.hypot((a.x-b.x)*aspect,a.y-b.y);
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const seedValue=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
function reachTarget(source,round,aspect){
  const shoulder=source?.shoulder||{x:.5,y:.35},hip=source?.hip||{x:shoulder.x,y:.65};
  const unit=clamp(dist(shoulder,hip,aspect),.12,.4),sign=source?.id==='left'?-1:1;
  const [across,down]=[[.35,.4],[.8,.65],[.6,.05],[.15,.75],[.9,.25],[.45,.55]][round%6];
  return {x:clamp(shoulder.x+sign*unit*(.2+across*.8)/aspect,.16,.84),y:clamp(shoulder.y+unit*(.1+down*.9),.23,.66)};
}
export function makeDeck(round=0){
  const deck=[0,1,2,3,0,1,2,3];
  for(let i=7;i>0;i--){const j=Math.floor(seedValue(i+round*19)*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
  return deck;
}
export function createGame(id){return {id,score:0,clock:0,lastNow:null,lastFrame:null,round:0,deck:makeDeck(),opened:[],matched:[],selected:null,revealUntil:0,held:false,catchCount:0,dwell:0,latched:false,event:null,trail:[],coverage:[],flight:null,targets:[],lastRep:0,stage:'prepare',guideElapsed:0,guideStep:0,guidePaused:false};}
export function glassGeometry({width=960,height=640}={}){
  return {x:.03,y:.12,width:.94,height:.76,columns:16,rows:12,
    brushRadius:Math.max(Math.min(width,height)*.085,Math.min(width/16,height/12)*1.4)*.7};
}
export function fireflyJar({width=960,height=640}={}){
  const size=clamp(Math.min(width*.25,height*.28),80,170),x=.5,y=.73;
  return {x,y,size,mouth:{x,y:y-size*.31/height},radiusX:size*.24/width,radiusY:size*.16/height,
    dropZone:{x,y:y-size*.01/height,radiusX:size*.38/width,radiusY:size*.46/height}};
}
export function insideFireflyJar(point,viewport){
  const zone=fireflyJar(viewport).dropZone;
  return Boolean(point&&Math.abs(point.x-zone.x)<=zone.radiusX&&Math.abs(point.y-zone.y)<=zone.radiusY);
}
export function jarFireflyPoint(index,clock,viewport){
  const jar=fireflyJar(viewport),phase=index*2.399963;
  return {x:jar.x+(Math.sin(phase)*.18+Math.sin(clock/1700+phase)*.025)*jar.size/(viewport?.width||960),
    y:jar.y+(.08+Math.cos(phase)*.15+Math.sin(clock/2100+phase)*.025)*jar.size/(viewport?.height||640)};
}
export function coinBasket({width=960,height=640}={},point={x:.5,y:.7}){
  const size=clamp(Math.min(width*.24,height*.22),72,150);
  return {...point,size,radiusX:size*.4/width,radiusY:size*.18/height};
}
export function cardGeometry(index){return {x:.14+(index%4)*.18,y:.27+Math.floor(index/4)*.21,width:.16,height:.185};}
export function guideFrame(state){
  let seconds=state.guideElapsed/1000,index=0;
  while(index<3&&seconds>=routineSeconds[index])seconds-=routineSeconds[index++];
  return {index,progress:clamp(seconds/routineSeconds[index],0,1),finished:state.guideElapsed>=16000};
}
export function guideAction(state,action){
  if(state.id!=='baduan')return state;
  if(/^stage-[0-3]$/.test(action)){
    const index=Number(action.slice(-1));
    // Show a readable pose immediately; selecting a stage never records completion.
    return {...state,guideElapsed:routineSeconds.slice(0,index).reduce((sum,n)=>sum+n,0)*1000+(index===1?routineSeconds[index]*500:0),guidePaused:true};
  }
  if(action==='pause')return {...state,guidePaused:!state.guidePaused};
  if(action==='replay')return {...state,guideElapsed:0,guidePaused:false};
  if(action==='previous')return {...state,guideStep:Math.max(0,state.guideStep-1),guideElapsed:0,guidePaused:false};
  if(action==='next')return {...state,guideStep:(state.guideStep+1)%8,guideElapsed:0,guidePaused:false};
  return state;
}
export const fireflyCount=6;
function flyTarget(round,slot,aspect){
  const replacement=round>slot;
  const [x,y]=replacement?[slot%2?.76:.24,.25]:[[.27,.3],[.72,.48],[.4,.55],[.63,.27],[.22,.5],[.76,.35]][round%6];
  const seed=round*7+slot*11+3;
  return {x,y,owner:`fly-${slot}`,id:`fly-${slot}-${round}`,flightTime:0,seed,vx:Math.cos(seed)*.1/aspect,vy:Math.sin(seed)*.08};
}
export function advanceFirefly(target,dt,hands=[],aspect=1){
  const seconds=dt/1000,time=(target.flightTime||0)+seconds,seed=target.seed||0;
  // Slow down near an open palm so the user can close their fingers calmly.
  const nearby=hands.some(h=>h.grip<65&&dist(h.point,target,aspect)<.16),pace=nearby?.42:1;
  const desiredX=Math.cos(seed+time*.55)*.1/aspect,desiredY=Math.sin(seed*.7+time*.7)*.08;
  const blend=1-Math.exp(-seconds*1.4);
  let vx=(target.vx??desiredX)+((target.bounceX?Math.abs(desiredX)*target.bounceX:desiredX)-(target.vx??desiredX))*blend;
  let vy=(target.vy??desiredY)+((target.bounceY?Math.abs(desiredY)*target.bounceY:desiredY)-(target.vy??desiredY))*blend;
  let x=target.x+vx*seconds*pace,y=target.y+vy*seconds*pace;
  let bounceX=target.bounceX,bounceY=target.bounceY;
  if(x<.18||x>.82){bounceX=x<.18?1:-1;vx=Math.abs(vx)*bounceX;x=clamp(x,.18,.82);}
  else if(x>.24&&x<.76)bounceX=0;
  if(y<.24||y>.58){bounceY=y<.24?1:-1;vy=Math.abs(vy)*bounceY;y=clamp(y,.24,.58);}
  else if(y>.29&&y<.53)bounceY=0;
  return {...target,x,y,vx,vy,bounceX,bounceY,flightTime:time};
}
export function fruitBasket({width=960,height=640}={}){
  // Screen coordinates and viewport size keep the basket and its hit area
  // stable when pose landmarks move, change scale, or briefly disappear.
  const size=clamp(Math.min(width*.26,height*.24),88,190);
  const x=.5,y=.74;
  return {x,y,size,mouth:{x,y:y-size*.07/height},radiusX:size*.48/width,radiusY:size*.3/height};
}
function nextFruit(frame,round,owner){
  const source=frame.fruitHands?.find(h=>h.id===owner)||frame.fruitAnchors?.[owner]||frame;
  const shoulder=source.shoulder||frame.shoulder,hip=source.hip||frame.hip;
  if(!shoulder||!hip)return null;
  const aspect=frame.aspect||1,unit=clamp(dist(shoulder,hip,aspect),.12,.4);
  // Video and landmarks are mirrored together: the user's anatomical left
  // hand appears on the left of their mirror preview, and right on the right.
  const sign=owner==='left'?-1:1;
  const horizontalReach=clamp(unit*1.6/aspect,.24,.38);
  const verticalReach=clamp(unit*1.45,.34,.46);
  const top=clamp(shoulder.y-verticalReach*.4,.22,.32);
  const [across,down]=[[.18,.18],[.88,.72],[.53,.06],[.08,.87],[.75,.36],[.3,.62],[.96,.95],[.58,.49]][round%8];
  // Cover a two-dimensional area instead of a small arc determined by the
  // initial hand position. Alternate upper/lower and near/far targets.
  const minX=frame.side==='双侧'&&owner==='right'?.55:.16;
  const maxX=frame.side==='双侧'&&owner==='left'?.45:.84;
  const width=Math.min(horizontalReach,maxX-minX);
  const left=clamp(Math.min(shoulder.x,shoulder.x+sign*width),minX,maxX-width);
  return {x:left+width*(sign>0?across:1-across),y:clamp(top+verticalReach*down,.22,.66),owner};
}
export function projectPoint(point,layout,width,height){
  if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.y)||(point.visibility??1)<.55||(point.presence??1)<.5)return null;
  return {x:((1-point.x)*layout.width+layout.left)/width,y:(point.y*layout.height+layout.top)/height};
}
export function selectCard(state,index){
  if(state.id!=='flip'||!Number.isInteger(index)||index<0||index>7)return state;
  return {...state,selected:index};
}
export function cardAt(p){
  if(!p)return null;
  return Array.from({length:8},(_,i)=>i).find(i=>{const r=cardGeometry(i);return p.x>=r.x&&p.x<=r.x+r.width&&p.y>=r.y&&p.y<=r.y+r.height;})??null;
}
function reveal(state,index){
  if(index===null||state.matched.includes(index)||state.opened.includes(index)||state.opened.length>=2)return state;
  const opened=[...state.opened,index];
  if(opened.length===2){
    if(state.deck[opened[0]]===state.deck[opened[1]])return {...state,opened:[],matched:[...state.matched,...opened],score:state.score+1,event:{text:'配成一对',at:state.clock},revealUntil:state.clock+900};
    return {...state,opened,revealUntil:state.clock+1300,event:{text:'记住图案，再试一次',at:state.clock}};
  }
  return {...state,opened};
}
export function stepGame(previous,frame){
  if(frame.now===previous.lastFrame)return previous;
  let s={...previous,lastFrame:frame.now,lastNow:frame.now};
  const dt=previous.lastNow===null?0:clamp(frame.now-previous.lastNow,0,250);
  if(!frame.active||!frame.ready)return {...s,dwell:0,returnDwell:0,fruitGestures:{},targets:s.id==='mole'?s.targets.map(t=>({...t,dwell:0,restDwell:0})):s.targets,selectionDwell:0,flipHand:null,stage:'prepare',cyclePeak:0,cycleActive:false,lanternRelease:null,passAt:null};
  s.clock+=dt;
  const {hand,shoulder,hip,elbow,foot,head,otherHand,basket,aspect=1,value=0,progress=0,rep=false}=frame;
  const unit=clamp(dist(shoulder,hip,aspect),.12,.4);
  const reward=(text,points=1)=>{s.score+=points;s.event={text,at:s.clock};s.flight={from:hand||foot||{x:.5,y:.5},at:s.clock};};
  if(rep)s.lastRep++;
  if(s.event&&s.clock-s.event.at>1800)s.event=null;
  if(s.flight&&s.clock-s.flight.at>1100)s.flight=null;
  if(['boat','target','box','shuttle','lantern','car','goal','limbo','bridge'].includes(s.id)){
    s.stage=frame.phase==='return'?'return':frame.phase==='hold'?'hold':progress>8?'action':'prepare';
    s.cyclePeak=Math.max(s.cyclePeak||0,progress/100);
    if(frame.phase==='return')s.cycleActive=true;
    if(s.id==='lantern'&&s.cycleActive&&!s.lanternRelease)s.lanternRelease={at:s.clock,from:hip||{x:.5,y:.6}};
    if(s.id==='limbo'&&s.cycleActive&&s.passAt==null)s.passAt=s.clock;
    if(rep){s.stage='complete';s.cyclePeak=0;s.cycleActive=false;s.passAt=null;}
  }
  switch(s.id){
    case 'flip':{
      if(s.opened.length===2&&s.clock>=s.revealUntil)s.opened=[];
      if(s.matched.length===8&&s.clock>=s.revealUntil){s.round++;s.deck=makeDeck(s.round);s.matched=[];s.opened=[];}
      const hands=frame.hands||[];
      const locked=hands.find(h=>h.id===s.flipHand);
      if(s.flipHand){
        if(!locked){s.flipHand=null;s.selectionDwell=0;}
        else if(locked.turn>=.3){s=reveal(s,s.selected);s.flipReturning=true;}
        else if(locked.turn<=-.3&&s.flipReturning){s.flipHand=null;s.flipReturning=false;s.selected=null;s.selectionDwell=0;}
      }else if(hands.length){
        const candidate=hands.find(h=>h.open&&h.turn<=-.3&&cardAt(h.point)!==null&&!s.matched.includes(cardAt(h.point))&&!s.opened.includes(cardAt(h.point)));
        const hover=candidate?cardAt(candidate.point):null;
        s.selectionDwell=hover!==null&&hover===s.selected&&candidate.id===s.selectionHand?(s.selectionDwell||0)+dt:0;
        s.selected=hover;s.selectionHand=candidate?.id;
        if(s.selectionDwell>=250){s.flipHand=candidate.id;s.flipReturning=false;}
      }else if(rep)s=reveal(s,s.selected);
      break;
    }
    case 'fruit':case 'firefly':{
      const isFly=s.id==='firefly';
      const hands=isFly?(frame.hands||[]):frame.fruitHands||[];
      const basket=isFly?fireflyJar(frame):fruitBasket(frame);
      const owners=frame.side==='双侧'?['left','right']:[frame.side==='左侧'?'left':frame.side==='右侧'?'right':hands[0]?.id||'right'];
      s.fruitHeld={...s.fruitHeld};
      s.fruitRounds={...s.fruitRounds};
      s.fruitFlights=(s.fruitFlights||[]).filter(f=>s.clock-f.at<=1100);
      const regions=isFly?Array.from({length:fireflyCount},(_,i)=>`fly-${i}`):owners;
      for(const [slot,owner] of regions.entries()){
        // Target owner identifies its spawn region, not an allowed hand.
        // A fruit carried across the screen still occupies its original region.
        if(Object.values(s.fruitHeld).some(f=>f.target.owner===owner)||s.targets.some(t=>t.owner===owner))continue;
        const target=isFly?flyTarget(slot+(s.fruitRounds[owner]||0),slot,aspect):nextFruit(frame,s.fruitRounds[owner]||0,owner);
        if(target)s.targets=[...s.targets,target];
      }
      if(isFly)s.targets=s.targets.map(t=>advanceFirefly(t,dt,hands,aspect));
      s.fruitGestures={...s.fruitGestures};
      const visibleIds=new Set(hands.map(h=>h.id));
      for(const id of Object.keys(s.fruitGestures))if(!visibleIds.has(id))delete s.fruitGestures[id];
      for(const h of hands){
        if(!owners.includes(h.id))continue;
        const before=s.fruitGestures[h.id]||{zone:null,since:s.clock,armed:false};
        const zone=h.grip>=65?'closed':h.grip<30?'open':null;
        const gesture={...before,zone,since:zone===before.zone?before.since:s.clock};
        if(isFly){
          gesture.releasePoint=zone==='open'?(before.zone==='open'?before.releasePoint:null):null;
          if(zone==='open'&&insideFireflyJar(h.point,frame))gesture.releasePoint={...h.point};
        }
        s.fruitGestures[h.id]=gesture;
        if(zone==='open'&&s.clock-gesture.since>=160)gesture.armed=true;
        const carried=s.fruitHeld[h.id];
        if(carried){
          s.fruitHeld[h.id]={...carried,point:h.point};
          if(zone==='open'&&s.clock-gesture.since>=160){
            const releasePoint=isFly?(gesture.releasePoint||h.point):h.point;
            const inside=isFly?insideFireflyJar(releasePoint,frame):basket&&Math.abs(h.point.x-basket.mouth.x)<=basket.radiusX&&Math.abs(h.point.y-basket.mouth.y)<=basket.radiusY;
            delete s.fruitHeld[h.id];
            if(inside){
              reward(isFly?'收进瓶里了！':'放进篮筐了！');s.flight={from:releasePoint,to:basket.mouth,at:s.clock,...(isFly?{residentIndex:s.catchCount}:{} )};
              s.fruitFlights=[...s.fruitFlights,{...s.flight,owner:h.id,round:s.round}];
              s.round++;
              if(isFly){
                s.jarFireflies=[...(s.jarFireflies||[]),{id:carried.target.id,at:s.clock,index:s.catchCount}];
                s.catchCount++;
              }
              s.fruitRounds[carried.target.owner]=(s.fruitRounds[carried.target.owner]||0)+1;
            }else{
              s.targets=[...s.targets,isFly?{...carried.target,x:clamp(h.point.x,.18,.82),y:clamp(h.point.y,.24,.58)}:carried.target];s.event={text:isFly?'萤火虫飞走了，再试一次':'还没到篮口，果子回到原处，再试一次',at:s.clock};
            }
          }
        }else if(gesture.armed&&zone==='closed'&&s.clock-gesture.since>=160){
          // Consume a grip even on a miss: a closed fist cannot sweep up fruit.
          gesture.armed=false;
          const target=s.targets.filter(t=>dist(h.point,t,aspect)<(isFly?.075:Math.max(.075,unit*.3))).sort((a,b)=>dist(h.point,a,aspect)-dist(h.point,b,aspect))[0];
          if(target){
            s.fruitHeld[h.id]={point:h.point,target};s.targets=s.targets.filter(t=>t!==target);
            s.event={text:isFly?'抓住了，移入瓶中再张手':'抓住了！保持握拳，移到篮口再张手',at:s.clock};
          }
        }
      }
      const firstHeld=Object.entries(s.fruitHeld)[0];
      s.held=Boolean(firstHeld);s.heldHand=firstHeld?.[0]||null;
      s.heldPosition=firstHeld?.[1].point;s.grabbedTarget=firstHeld?.[1].target;
      break;
    }
    case 'mole':{
      if(frame.side==='双侧'&&frame.reachHands?.length){
        const targets=[...s.targets];
        for(const owner of ['left','right']){
          let index=targets.findIndex(t=>t.owner===owner);
          const source=frame.reachHands.find(h=>h.id===owner);
          if(index<0&&source?.shoulder){targets.push({...reachTarget(source,s.round,aspect),owner,dwell:0,restDwell:0});index=targets.length-1;}
          if(index<0)continue;
          let t={...targets[index]};
          const touching=frame.reachHands.find(h=>dist(h.point,t,aspect)<Math.max(.065,unit*.25));
          if(t.latched){
            const carrier=frame.reachHands.find(h=>h.id===t.handId);
            t.restDwell=carrier&&carrier.value<=(frame.low??105)?t.restDwell+dt:0;
            if(t.restDwell>=300){s.round++;t={...reachTarget(source||carrier,s.round,aspect),owner,dwell:0,restDwell:0};}
          }else{
            t.dwell=touching?(t.handId===touching.id?t.dwell+dt:0):0;t.handId=touching?.id;
            if(t.dwell>=350){reward('拍中了，缓慢收回手');s.flight={from:touching.point,at:s.clock};t.latched=true;t.restDwell=0;}
          }
          targets[index]=t;
        }
        s.targets=targets;s.latched=targets.some(t=>t.latched);break;
      }
      // A successful touch may happen before MotionCounter has a baseline.
      // Re-arm from a stable resting pose as well as a completed repetition.
      if(s.latched){
        const resting=Number.isFinite(frame.value)&&frame.value<=(frame.low??(s.id==='fruit'?18:105));
        s.returnDwell=resting?(s.returnDwell??0)+dt:0;
        if(rep||s.returnDwell>=300){s.targets=[];s.round++;s.latched=false;s.dwell=0;s.returnDwell=0;s.event=null;}
        break;
      }
      if(!s.targets.length&&shoulder){
        s.targets=[reachTarget({id:frame.side==='左侧'?'left':'right',shoulder,hip,point:hand},s.round,aspect)];
      }
      const touching=s.targets[0]&&dist(hand,s.targets[0],aspect)<Math.max(.075,unit*.3);
      s.dwell=touching?s.dwell+dt:0;
      if(s.dwell>=350){reward('拍中了，缓慢收回手');s.latched=true;s.dwell=0;s.returnDwell=0;}
      break;
    }
    case 'cloud':{
      if(s.cleanedAt!==undefined||!hand)break;
      const width=frame.width||960,height=frame.height||640,glass=glassGeometry({width,height});
      if(!Number.isFinite(hand.x)||!Number.isFinite(hand.y)||hand.x<glass.x||hand.x>glass.x+glass.width||hand.y<glass.y||hand.y>glass.y+glass.height)break;
      const pixels=(a,b)=>Math.hypot((a.x-b.x)*width,(a.y-b.y)*height);
      if(s.trail.some(pt=>pixels(pt,hand)<glass.brushRadius*.25))break;
      s.trail=[...s.trail,{...hand}];
      const coverage=new Set(s.coverage);
      for(let row=0;row<glass.rows;row++)for(let column=0;column<glass.columns;column++){
        const center={x:glass.x+(column+.5)*glass.width/glass.columns,y:glass.y+(row+.5)*glass.height/glass.rows};
        if(pixels(center,hand)<=glass.brushRadius*.7)coverage.add(`${column},${row}`);
      }
      s.coverage=[...coverage];
      s.score=Math.min(99,Math.round(coverage.size/(glass.columns*glass.rows)*100));
      if(coverage.size>=Math.ceil(glass.columns*glass.rows*.95)){
        s.score=100;s.cleanedAt=s.clock;s.event={text:'玻璃擦干净了，继续轻柔画圈吧',at:s.clock};
      }
      break;
    }
    case 'target':if(rep){reward('完成一次射箭',10);s.flight={from:otherHand||hand||{x:.5,y:.5},to:{x:.84,y:.4},at:s.clock};}break;
    case 'space':{
      s.shipX=.5+clamp((frame.signedTilt||0)/(frame.high||8),-1,1)*.18;
      // Keep a stream of meteors moving even while the user returns to center.
      // Each meteor leaves the screen naturally instead of disappearing on a dodge.
      s.targets=s.targets.filter(t=>s.clock-t.start<spaceMeteorTiming.fallMs);
      if(s.nextMeteorAt===undefined||s.clock>=s.nextMeteorAt){
        const index=s.meteorIndex||0;
        // Alternate sides with varied entry positions, passing through the
        // central flight corridor so a small tilt still clears the meteor.
        const entry=.16+seedValue(index+41)*.22,x=index%2?1-entry:entry;
        s.targets=[...s.targets,{id:`meteor-${index}`,x,endX:1-x,start:s.clock,dodged:false}];
        s.meteorIndex=index+1;s.nextMeteorAt=s.clock+spaceMeteorTiming.spawnMs;
      }
      if(s.waitReturn){
        s.returnDwell=value<=(frame.low??5)?(s.returnDwell||0)+dt:0;
        if(s.returnDwell>=300){s.waitReturn=false;s.returnDwell=0;}
        break;
      }
      const incoming=s.targets.find(t=>!t.dodged);
      // React to a deliberate tilt as soon as it is stable; the falling
      // animation must not impose an additional wait before a dodge counts.
      s.dwell=incoming&&Math.abs(frame.signedTilt||0)>=(frame.high||8)?s.dwell+dt:0;
      if(incoming&&s.dwell>=180){reward('轻轻躲开了，缓缓回正');s.flight={from:{x:s.shipX,y:.62},at:s.clock};s.waitReturn=true;s.dwell=0;s.targets=s.targets.map(t=>t.id===incoming.id?{...t,dodged:true}:t);s.round++;}
      break;
    }
    case 'coins':{
      const desired=basket||{x:.5,y:.7};
      s.basket=s.basket?mix(s.basket,desired,.22):desired;
      if(s.waitReturn){
        s.returnDwell=value<=(frame.low??5)?(s.returnDwell||0)+dt:0;
        if(s.returnDwell>=300){s.waitReturn=false;s.returnDwell=0;}
        else break;
      }
      if(!s.targets.length&&value<=(frame.low??5))s.targets=[{x:s.round%2?.34:.66,y:.2,start:s.clock}];
      const coin=s.targets[0];if(!coin)break;
      const y=.2+Math.min(1,(s.clock-coin.start)/5000)*.5;
      const mouth=coinBasket(frame,s.basket);
      if(Math.hypot((mouth.x-coin.x)/mouth.radiusX,(mouth.y-y)/mouth.radiusY)<=1){const bonus=(s.round+1)%5===0;reward(bonus?'接到元宝，缓缓回正':'接到了，缓缓回正',bonus?3:1);s.flight={from:{x:coin.x,y},at:s.clock};s.targets=[];s.round++;s.waitReturn=true;}
      break;
    }
    case 'box':if(rep)reward('纸箱送达');break;
    case 'shuttle':if(rep)reward('好一脚');break;
    case 'lantern':if(rep){reward('完成坐站，愿平安常伴');s.lanternRelease=null;}break;
    case 'goal':if(rep){reward('漂亮的扑救');s.flight={from:foot||{x:.5,y:.7},at:s.clock};}break;
    case 'limbo':if(rep)reward('稳稳通过');break;
    case 'boat':if(rep)reward('同舟向前');break;
    case 'car':if(rep)reward('平稳前进');break;
    case 'bridge':if(rep)reward('站稳一步');break;
    // 示范计时只推进插画与阶段；rep 只来自用户确认，不触发自动换式。
    case 'baduan':if(!s.guidePaused)s.guideElapsed=Math.min(16000,s.guideElapsed+dt);if(rep){reward('已确认完成这一式');s.round++;}break;
  }
  return s;
}

export function gameFrame({motion,layout,width,height,side,active,high}){
  const handMode=motion.model==='hand';
  const handIndex=handMode&&side!=='双侧'?motion.handLabels?.indexOf(side==='左侧'?'Left':'Right'):0;
  const points=motion.landmarks?.[handIndex??0]||[];
  const p=i=>projectPoint(points[i],layout,width,height);
  const right=side==='双侧'?motion.activeSide!=='left':side!=='左侧';
  const shoulder=handMode?null:p(right?12:11),hip=handMode?null:p(right?24:23);
  const leftShoulder=handMode?null:p(11),rightShoulder=handMode?null:p(12);
  const basket=leftShoulder&&rightShoulder?{x:.5+clamp((motion.signedTilt||0)/(high||13),-1,1)*.18,y:.7}:null;
  const fruitHands=(motion.interactionHands||[]).map(h=>({...h,point:projectPoint(h.point,layout,width,height),shoulder:p(h.id==='left'?11:12),hip:p(h.id==='left'?23:24)})).filter(h=>h.point);
  const reachHands=handMode?[]:['left','right'].filter(id=>side==='双侧'||id===(side==='左侧'?'left':'right')).map(id=>{
    const left=id==='left',a=p(left?11:12),b=p(left?13:14),c=p(left?15:16);
    const u=a&&b?{x:(a.x-b.x)*width/height,y:a.y-b.y}:null,v=b&&c?{x:(c.x-b.x)*width/height,y:c.y-b.y}:null;
    const value=u&&v?Math.acos(clamp((u.x*v.x+u.y*v.y)/(Math.hypot(u.x,u.y)*Math.hypot(v.x,v.y)),-1,1))*180/Math.PI:NaN;
    return {id,point:c,shoulder:a,hip:p(left?23:24),value};
  }).filter(h=>h.point&&h.shoulder&&Number.isFinite(h.value));
  return {now:motion.timestamp,ready:motion.ready,active,side,width,height,aspect:width/height,high,basket,
    fruitHands,hands:handMode?fruitHands:[],reachHands,signedTilt:motion.signedTilt,phase:motion.phase,controlSide:motion.activeSide,
    fruitAnchors:{left:{shoulder:p(11),hip:p(23)},right:{shoulder:p(12),hip:p(24)}},
    hand:handMode?p(9):p(right?16:15),otherHand:handMode?null:p(right?15:16),shoulder,hip,
    elbow:handMode?null:p(right?14:13),foot:handMode?null:p(right?32:31)||p(right?28:27),head:handMode?null:p(0),
    value:motion.value,low:motion.low,progress:motion.progress,rep:motion.rep};
}
