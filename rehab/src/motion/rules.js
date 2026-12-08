// These thresholds count projected movements; they are not clinical assessments.
const pose = (metric, unit, low, high, view, extra = {}) => ({model:'pose',metric,unit,low,high,view,...extra});
export const profiles = {
  firefly: {model:'hand',metric:'握拳程度',unit:'%',low:25,high:65,view:'手掌靠近镜头，完整拍到手腕和五根手指。先张开，再握拳，再张开。',rest:'张开手掌',action:'握拳后再张开'},
  flip: {model:'hand',metric:'手掌朝向',unit:'',low:-.3,high:.3,view:'五指伸开，手心和手背交替朝向镜头，再翻回起始方向。',rest:'先让手背朝向镜头',action:'翻到手心，再翻回'},
  fruit: pose('抬臂角度','°',18,40,'拍到训练侧肩膀、手肘、髋部和完整手掌。张手靠近果子，握拳抓住，移到篮口张手放入。',{angleLabel:'肩部抬臂角度',rest:'手臂自然放下',action:'张手靠近果子，握拳抓住，移到篮口张手放入'}),
  boat: pose('双臂伸展角度','°',110,145,'适当侧对镜头，让双肩、肘和腕完整入镜。双臂前推，再拉回。',{sideMode:'both',rest:'双肘弯曲，双手回到身前',action:'双臂前推，再拉回'}),
  cloud: pose('画圈进度','°',0,360,'正对镜头，让训练侧肩膀和手腕入镜。缓慢画一个完整的圈。',{type:'circle',sideMode:'single',rest:'让手腕离开肩部，缓慢画圈',action:'沿同一方向画一个完整的圈'}),
  target: pose('双手距离','倍肩宽',1.3,2.1,'正对镜头，拍到双肩和双手。双手在身前合拢，再向两侧展开。',{sideMode:'both',rest:'双手回到身前',action:'缓慢展开双臂，再合拢'}),
  space: pose('头部侧倾','°',5,8,'正对镜头，保持眼部或双耳以及双肩可见。头部轻轻侧倾，再回正。',{sideMode:'both',rest:'头部回正',action:'向一侧轻轻侧倾，再回正'}),
  coins: pose('躯干侧倾','°',5,13,'正对镜头，坐稳并拍到双肩和髋部。身体轻轻侧弯，再回正。',{sideMode:'both',rest:'身体回正',action:'轻轻侧弯，再回正'}),
  box: pose('髋部屈曲','°',12,35,'侧对镜头，拍到肩膀、髋部和膝盖。保持背部平直，缓慢屈髋再站直。',{angleLabel:'髋部屈曲角度',rest:'身体站直',action:'缓慢屈髋，再站直'}),
  shuttle: pose('膝部伸展','°',110,145,'坐稳并侧对镜头，拍到训练侧髋部、膝盖和脚踝。伸小腿，再放下。',{angleLabel:'膝部伸展角度',rest:'小腿自然放下',action:'缓慢伸小腿，再放下'}),
  lantern: pose('双膝伸展','°',115,155,'设备后退至拍到全身，侧对镜头。座椅放稳，在家属协助下坐站。',{sideMode:'both',rest:'先稳稳坐在椅子上',action:'缓慢站起，再坐下'}),
  car: pose('脚踝夹角','°',85,110,'侧对镜头，靠近拍清训练侧膝盖、脚踝、脚跟和脚尖。勾脚，再下压，再勾脚。',{angleLabel:'脚踝图像夹角',rest:'轻轻勾起脚尖',action:'脚尖缓慢下压，再勾起'}),
  goal: pose('侧抬腿角度','°',8,20,'正对镜头，拍到肩膀、髋部和双膝。扶稳椅背，侧抬腿再放下。',{angleLabel:'侧抬腿角度',rest:'训练腿自然放下',action:'缓慢侧抬腿，再放下'}),
  limbo: pose('屈膝角度','°',12,30,'侧对镜头，拍到全身。扶稳椅背，小幅屈膝再站直。',{sideMode:'both',rest:'双腿自然站直',action:'小幅屈膝，再站直'}),
  mole: pose('伸手角度','°',105,145,'适当侧对镜头，拍到训练侧肩膀、手肘和手腕。伸手够取，再收回。',{rest:'弯肘，手收回身前',action:'缓慢伸手，再收回'}),
  bridge: pose('平稳程度','%',65,80,'正对镜头拍到双肩、髋部和双脚。原地扶稳椅背，无需实际行走。',{type:'hold',holdMs:3000,sideMode:'both',rest:'扶稳椅背，身体回到中间',action:'保持平稳三秒，让小人前进一步'}),
};

export function motionConfig(gameId, sensitivity = 'gentle') {
  const profile = profiles[gameId];
  if (!profile) return null;
  if (sensitivity !== 'standard' || profile.type === 'circle') return {...profile};
  const high = {firefly:78,fruit:60,boat:160,target:2.6,space:12,coins:20,box:50,shuttle:160,lantern:165,car:120,goal:30,limbo:45,mole:160}[gameId] ?? profile.high;
  return {...profile,high};
}

export function allowedSides(gameId) {
  if (profiles[gameId]?.sideMode === 'both') return ['双侧'];
  return profiles[gameId]?.sideMode === 'single' ? ['左侧','右侧'] : ['左侧','右侧','双侧'];
}

export const POSE_CONNECTIONS = [[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28],[27,29],[29,31],[28,30],[30,32],[7,8]];
export const HAND_CONNECTIONS = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[0,17],[17,18],[18,19],[19,20]];
const RAD = 180 / Math.PI;
export const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const midpoint = (a,b) => ({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
export function angle(a,b,c) {
  const u={x:a.x-b.x,y:a.y-b.y},v={x:c.x-b.x,y:c.y-b.y};
  const denominator=Math.hypot(u.x,u.y)*Math.hypot(v.x,v.y);
  if(denominator<1e-7)return NaN;
  return Math.acos(Math.max(-1,Math.min(1,(u.x*v.x+u.y*v.y)/denominator)))*RAD;
}
function inFrame(point) {
  return point && Number.isFinite(point.x) && Number.isFinite(point.y) && point.x>=0 && point.x<=1 && point.y>=0 && point.y<=1;
}
function visible(point) {
  return inFrame(point) && (point.visibility??1)>=.55 && (point.presence??1)>=.5;
}
const sideIndices = {left:{shoulder:11,elbow:13,wrist:15,hip:23,knee:25,ankle:27,heel:29,toe:31},right:{shoulder:12,elbow:14,wrist:16,hip:24,knee:26,ankle:28,heel:30,toe:32}};

export function sampleHandInteractions(result,{side='右侧',aspect=4/3}={}) {
  const used=new Set();
  return (result?.landmarks||[]).flatMap((points,index)=>{
    const label=result.handedness?.[index]?.[0];
    const id=label?.categoryName==='Left'?'left':label?.categoryName==='Right'?'right':null;
    if(!id||used.has(id)||(side!=='双侧'&&id!==(side==='左侧'?'left':'right'))||(label.score??0)<.6||points.length!==21||!points.every(inFrame))return [];
    used.add(id);
    const p=points.map(q=>({x:q.x*aspect,y:q.y}));
    const openness=[[8,5],[12,9],[16,13],[20,17]].reduce((sum,[tip,base])=>sum+distance(p[tip],p[0])/Math.max(distance(p[base],p[0]),.001),0)/4;
    const point=[0,5,9,13,17].reduce((sum,i)=>({x:sum.x+points[i].x/5,y:sum.y+points[i].y/5}),{x:0,y:0});
    const a={x:p[5].x-p[0].x,y:p[5].y-p[0].y},b={x:p[17].x-p[0].x,y:p[17].y-p[0].y};
    const turn=(id==='right'?-1:1)*(a.x*b.y-a.y*b.x)/Math.max(Math.hypot(a.x,a.y)*Math.hypot(b.x,b.y),.001);
    return [{id,point,grip:Math.max(0,Math.min(100,(1.8-openness)/.95*100)),turn,open:openness>=1.35}];
  });
}

// Match hands to pose wrists before assigning the training side: model result
// ordering and handedness labels alone do not establish spatial correspondence.
export function sampleFruitHands(poseResult, handResult, {side='右侧',aspect=4/3}={}) {
  const pose=poseResult?.landmarks?.[0];
  if(!pose)return [];
  const sides=side==='双侧'?['left','right']:[side==='左侧'?'left':'right'];
  const candidates=[];
  for(const name of sides){
    const wrist=pose[sideIndices[name].wrist];
    if(!visible(wrist))continue;
    for(const [index,points] of (handResult?.landmarks||[]).entries()){
      if(points.length!==21||!points.every(inFrame)||(handResult.handedness?.[index]?.[0]?.score??0)<.6)continue;
      const d=Math.hypot((points[0].x-wrist.x)*aspect,points[0].y-wrist.y);
      if(d>.16)continue;
      const project=p=>({x:p.x*aspect,y:p.y});
      const p=points.map(project);
      const openness=[[8,5],[12,9],[16,13],[20,17]].reduce((sum,[tip,base])=>sum+distance(p[tip],p[0])/Math.max(distance(p[base],p[0]),.001),0)/4;
      const palm=[0,5,9,13,17].reduce((sum,i)=>({x:sum.x+points[i].x/5,y:sum.y+points[i].y/5}),{x:0,y:0});
      candidates.push({id:name,index,d,point:palm,grip:Math.max(0,Math.min(100,(1.8-openness)/.95*100))});
    }
  }
  const usedHands=new Set(),usedSides=new Set();
  return candidates.sort((a,b)=>a.d-b.d).filter(c=>{
    if(usedHands.has(c.index)||usedSides.has(c.id))return false;
    usedHands.add(c.index);usedSides.add(c.id);return true;
  }).map(({id,point,grip})=>({id,point,grip}));
}

export function sampleMotion(gameId, result, {side='右侧',aspect=4/3}={}) {
  const profile=profiles[gameId];
  if(!profile)return {valid:false,hint:'此项目暂未开放自动计数。',landmarks:[]};
  const invalid=()=>({valid:false,hint:profile.view,landmarks:result.landmarks||[]});
  const project=point=>({x:point.x*aspect,y:point.y});
  if(profile.model==='hand') {
    const required=side==='双侧'?['Left','Right']:[side==='左侧'?'Left':'Right'];
    const hands=required.map(label=>result.handedness?.findIndex(hand=>hand[0]?.categoryName===label));
    if(hands.some(index=>index===undefined||index<0))return invalid();
    const values=[];
    for(const index of hands) {
      const points=result.landmarks[index];
      // Hand landmarks do not carry pose visibility/presence scores.
      if(!points||points.length!==21||!points.every(inFrame)||(result.handedness[index][0]?.score??0)<.6)return invalid();
      const p=points.map(project);
      const ratios=[[8,5],[12,9],[16,13],[20,17]].map(([tip,base])=>distance(p[tip],p[0])/Math.max(distance(p[base],p[0]),.001));
      const openness=ratios.reduce((sum,n)=>sum+n,0)/4;
      if(gameId==='firefly') values.push(Math.max(0,Math.min(100,(1.8-openness)/.95*100)));
      else {
        if(openness<1.35)return invalid();
        const a={x:p[5].x-p[0].x,y:p[5].y-p[0].y},b={x:p[17].x-p[0].x,y:p[17].y-p[0].y};
        const sign=result.handedness[index][0].categoryName==='Right'?-1:1;
        values.push(sign*(a.x*b.y-a.y*b.x)/Math.max(Math.hypot(a.x,a.y)*Math.hypot(b.x,b.y),.001));
      }
    }
    return {valid:true,value:Math.min(...values),landmarks:result.landmarks,handLabels:result.handedness.map(hand=>hand[0]?.categoryName),hint:profile.view};
  }
  const points=result.landmarks?.[0];
  if(!points)return invalid();
  const p=points.map(project);
  const check=indices=>indices.every(index=>visible(points[index]));
  let value,theta,radius,signedTilt;
  if(['space','coins','target','bridge'].includes(gameId)) {
    const required=gameId==='space'?[11,12]:gameId==='bridge'?[11,12,23,24,27,28]:gameId==='coins'?[11,12,23,24]:[11,12,15,16];
    if(!check(required))return invalid();
    if(gameId==='target') {
      const width=distance(p[11],p[12]);
      if(width<.07)return invalid();
      value=distance(p[15],p[16])/width;
    } else if(gameId==='coins'||gameId==='bridge') {
      const shoulders=midpoint(p[11],p[12]),hips=midpoint(p[23],p[24]);
      signedTilt=-Math.atan2(shoulders.x-hips.x,hips.y-shoulders.y)*RAD;
      value=Math.abs(signedTilt);
      if(gameId==='bridge')value=Math.max(0,100-value*5);
    } else {
      // Hair can obscure an ear in a close camera view. Use the eye line when
      // the ear pair is unreliable, but still require a visible shoulder line.
      const pair=[[7,8],[2,5]].find(indices=>check(indices)&&distance(p[indices[0]],p[indices[1]])>=.025);
      if(!pair||distance(p[11],p[12])<.07)return invalid();
      const [a,b]=pair;
      let tilt=(Math.atan2(p[b].y-p[a].y,p[b].x-p[a].x)-Math.atan2(p[12].y-p[11].y,p[12].x-p[11].x))*RAD;
      while(tilt>90)tilt-=180;
      while(tilt< -90)tilt+=180;
      signedTilt=-tilt;
      value=Math.abs(tilt);
    }
  } else {
    const sides=profile.sideMode==='both'||side==='双侧'?['left','right']:[side==='左侧'?'left':'right'];
    const values=[];
    for(const selectedSide of sides) {
      const indices=sideIndices[selectedSide];
      const needed=['fruit','goal'].includes(gameId)?['hip','shoulder',gameId==='fruit'?'elbow':'knee']
        :['boat','mole'].includes(gameId)?['shoulder','elbow','wrist']
        :gameId==='cloud'?['shoulder','wrist','hip']
        :gameId==='box'?['shoulder','hip','knee']
        :gameId==='car'?['knee','ankle','toe','heel']:['hip','knee','ankle'];
      if(!check(needed.map(key=>indices[key])))return invalid();
      const q=Object.fromEntries(Object.entries(indices).map(([key,index])=>[key,p[index]]));
      if(gameId==='fruit')values.push(angle(q.hip,q.shoulder,q.elbow));
      else if(gameId==='goal')values.push(180-angle(q.shoulder,q.hip,q.knee));
      else if(gameId==='boat'||gameId==='mole')values.push(angle(q.shoulder,q.elbow,q.wrist));
      else if(gameId==='box')values.push(180-angle(q.shoulder,q.hip,q.knee));
      else if(gameId==='car')values.push(angle(q.knee,q.ankle,q.toe));
      else if(gameId==='limbo')values.push(180-angle(q.hip,q.knee,q.ankle));
      else if(gameId==='cloud') {
        const scale=distance(q.shoulder,q.hip);
        if(scale<.08)return invalid();
        radius=distance(q.shoulder,q.wrist)/scale;
        theta=Math.atan2(q.wrist.y-q.shoulder.y,q.wrist.x-q.shoulder.x);
        values.push(0);
      } else values.push(angle(q.hip,q.knee,q.ankle));
    }
    value=Math.min(...values);
  }
  if(!Number.isFinite(value))return invalid();
  return {valid:true,value,theta,radius,signedTilt,angle:profile.angleLabel?value:null,landmarks:result.landmarks,hint:profile.view};
}

export class MotionCounter {
  constructor(config) { this.config=config; this.visibleSince=null; this.lastRep=-Infinity; this.resetCycle(); }
  resetCycle() { this.phase='rest';this.zone=null;this.zoneSince=0;this.started=0;this.filtered=null;this.circleTheta=null;this.circleTravel=0;this.circleDirection=0;this.holdSince=null; }
  update(sample, now, active=false) {
    if(!sample?.valid) {this.visibleSince=null;this.resetCycle();return {ready:false,readiness:0,rep:false,phase:'lost',progress:0};}
    if(this.visibleSince===null)this.visibleSince=now;
    const ready=now-this.visibleSince>=450;
    const c=this.config;
    this.filtered=this.filtered===null?sample.value:this.filtered*.55+sample.value*.45;
    const value=this.filtered;
    const output={ready,readiness:Math.min(100,Math.floor((now-this.visibleSince)/450*100)),rep:false,value,phase:this.phase,progress:Math.max(0,Math.min(100,(value-c.low)/(c.high-c.low)*100))};
    if(!active||!ready) {this.resetCycle();return {...output,phase:'rest'};}
    if(c.type==='hold'){
      if(value<c.high){this.holdSince=null;return {...output,phase:'rest',progress:0};}
      if(this.holdSince===null)this.holdSince=now;
      const progress=Math.min(100,(now-this.holdSince)/c.holdMs*100);
      const rep=progress>=100;
      if(rep)this.holdSince=now;
      return {...output,phase:'hold',progress,rep};
    }
    if(c.type==='circle') {
      if(sample.radius<.35) {this.resetCycle();return {...output,phase:'rest',progress:0};}
      if(this.circleTheta===null) {this.circleTheta=sample.theta;this.started=now;return {...output,phase:'circle',progress:0};}
      let delta=sample.theta-this.circleTheta;
      while(delta>Math.PI)delta-=2*Math.PI;
      while(delta< -Math.PI)delta+=2*Math.PI;
      this.circleTheta=sample.theta;
      if(Math.abs(delta)>Math.PI/3) {this.resetCycle();return {...output,phase:'rest',progress:0};}
      if(Math.abs(delta)>.015) {
        const direction=Math.sign(delta);
        if(this.circleDirection&&direction!==this.circleDirection) this.circleTravel=Math.max(0,this.circleTravel-Math.abs(delta));
        else {this.circleDirection=direction;this.circleTravel+=Math.abs(delta);}
      }
      const rep=this.circleTravel>=Math.PI*1.9&&now-this.started>=1200&&now-this.lastRep>=900;
      const circleDegrees=rep?360:this.circleTravel*RAD;
      if(rep){this.lastRep=now;this.resetCycle();}
      return {...output,rep,value:circleDegrees,phase:'circle',progress:Math.min(100,circleDegrees/360*100)};
    }
    const zone=value<=c.low?'low':value>=c.high?'high':'middle';
    if(zone!==this.zone){this.zone=zone;this.zoneSince=now;}
    const stable=now-this.zoneSince>=180;
    if(this.phase==='rest'&&zone==='low'&&stable){this.phase='ready';this.started=now;}
    else if(this.phase==='ready'&&zone==='high'&&stable)this.phase='return';
    else if(this.phase==='return'&&zone==='low'&&stable&&now-this.started>=900&&now-this.lastRep>=900){
      this.lastRep=now;this.phase='ready';this.started=now;output.rep=true;
    }
    return {...output,phase:this.phase};
  }
}

// Independent limbs may alternate; coordinated games still use MotionCounter.
export class BilateralMotionCounter {
  constructor(config){this.counters={left:new MotionCounter(config),right:new MotionCounter(config)};}
  resetCycle(){for(const counter of Object.values(this.counters))counter.resetCycle();}
  update(sample,now,active=false){
    const sides=Object.fromEntries(Object.entries(this.counters).map(([id,counter])=>[id,counter.update(sample.sides?.[id]||{valid:false},now,active)]));
    const tracked=Object.entries(sides).filter(([,state])=>state.ready);
    const ready=active?tracked.length>0:tracked.length===2;
    const selected=tracked.sort((a,b)=>(Number(b[1].rep)*1000+b[1].progress)-(Number(a[1].rep)*1000+a[1].progress))[0];
    const repCount=Object.values(sides).filter(s=>s.rep).length;
    return {...(selected?.[1]||sides.right),ready,readiness:active?Math.max(...Object.values(sides).map(s=>s.readiness)):Math.min(...Object.values(sides).map(s=>s.readiness)),rep:ready&&repCount>0,repCount:ready?repCount:0,activeSide:selected?.[0],sideMotion:sides};
  }
}
