import React, {useEffect, useId, useRef, useState} from 'react';
import {Volume2,VolumeX} from 'lucide-react';
import {Sprite} from './art';
import useGameAudio from './useGameAudio';
import BaduanGuide from './BaduanGuide';
import {clamp,createGame,glassGeometry,fruitBasket,fireflyJar,insideFireflyJar,jarFireflyPoint,coinBasket,cardGeometry,gameFrame,guideAction,guideFrame,sceneGames,selectCard,spaceMeteorPosition,stepGame} from './engine';
import './games.css';

function Scenery({kind,w,h,travel=0}){
  const uid=useId().replaceAll(':','');
  const hills=(offset,color,y)=>Array.from({length:5},(_,i)=><path key={i} d={`M${i*w*.42-offset} ${y}q${w*.13} ${-h*.38} ${w*.3} 0t${w*.3} 0v${h}h${-w*.6}Z`} fill={color}/>);
  return <g>
    <defs><linearGradient id={`${uid}sky`} x2="0" y2="1"><stop stopColor="#cbded4"/><stop offset=".65" stopColor="#f5e8c7"/><stop offset="1" stopColor="#ddc69a"/></linearGradient><linearGradient id={`${uid}water`} x2="0" y2="1"><stop stopColor="#789e8f"/><stop offset="1" stopColor="#345f60"/></linearGradient></defs>
    <rect width={w} height={h} fill={`url(#${uid}sky)`}/><circle cx={w*.76} cy={h*.22} r={h*.09} fill="#efca83" opacity=".85"/>
    {hills(travel*.15% (w*.42),'#b8c8af',h*.49)}{hills(travel*.35% (w*.42),'#8ea992',h*.62)}
    <path d={`M0 ${h*.5}Q${w*.2} ${h*.44} ${w*.4} ${h*.53}T${w} ${h*.5}`} stroke="#fffae7" strokeWidth={h*.05} opacity=".45" fill="none"/>
    {kind==='car'?<><path d={`M0 ${h*.66}Q${w*.5} ${h*.59} ${w} ${h*.66}V${h}H0Z`} fill="#9fa477"/><rect y={h*.73} width={w} height={h*.23} fill="#6c6e60"/><path d={`M0 ${h*.76}H${w}M0 ${h*.93}H${w}`} stroke="#e7d8b1" strokeWidth="4"/>{Array.from({length:9},(_,i)=><path key={i} d={`M${i*w/7-travel%(w/7)} ${h*.85}h${w/14}`} stroke="#efe6ca" strokeWidth="5"/>)}</>:<><rect y={h*.66} width={w} height={h*.34} fill={`url(#${uid}water)`}/>{Array.from({length:16},(_,i)=><path key={i} d={`M${(i*137-travel*.4)%(w+160)-80} ${h*(.7+(i%5)*.055)}q20 -6 50 0t50 0`} stroke="#d4e2c5" strokeWidth="2" opacity={.15+(i%3)*.1} fill="none"/>)}</>}
    {kind==='bridge'&&<><path d={`M0 ${h*.8}Q${w*.5} ${h*.74} ${w} ${h*.8}`} stroke="#624f39" strokeWidth={h*.08} fill="none"/><path d={`M0 ${h*.785}Q${w*.5} ${h*.725} ${w} ${h*.785}`} stroke="#bc9a64" strokeWidth={h*.04} fill="none"/>{Array.from({length:12},(_,i)=><path key={i} d={`M${i*w/10-travel%(w/10)} ${h*.77}l12 19`} stroke="#856d46" strokeWidth="2"/>)}<Sprite type="pavilion" x={w*.87} y={h*.6} size={h*.3}/></>}
    <g opacity=".7" fill="#f7f0d7"><ellipse cx={w*.17} cy={h*.19} rx={w*.08} ry={h*.014}/><ellipse cx={w*.63} cy={h*.32} rx={w*.12} ry={h*.012}/></g>
    <g stroke="#4a6759" strokeWidth="3" fill="none" opacity=".7"><path d={`M${w*.5} ${h*.17}q12 -9 24 0q12 -9 24 0`}/><path d={`M${w*.56} ${h*.13}q8 -6 16 0q8 -6 16 0`}/></g>
  </g>;
}

export default function GameWorld({gameId,motion={},layout,size,params={},active=false,count=0,target=20,manual=false,onStats,onConfirmStep,confirmedSteps=[]}){
  const root=useRef(null);
  const [manualSize,setManualSize]=useState({width:960,height:640});
  const w=size?.width||(manual?manualSize.width:960),h=size?.height||(manual?manualSize.height:640);
  useEffect(()=>{if(!manual||!root.current)return;const observer=new ResizeObserver(([entry])=>setManualSize({width:entry.contentRect.width||960,height:entry.contentRect.height||640}));observer.observe(root.current);return()=>observer.disconnect();},[manual]);
  const [state,setState]=useState(()=>createGame(gameId));
  const sound=useGameAudio(state,active);
  const latest=useRef(onStats);latest.current=onStats;
  const previousCount=useRef(count);
  const uid=useId().replaceAll(':','');
  const mapped=layout?gameFrame({motion,layout,width:w,height:h,side:params.side,active,high:motion.high}):null;
  useEffect(()=>{setState(createGame(gameId));previousCount.current=count;},[gameId,params.side]);
  useEffect(()=>{
    if(manual||!mapped||!Number.isFinite(mapped.now))return;
    setState(s=>stepGame(s,mapped));
  },[motion.timestamp,active,gameId,manual]);
  useEffect(()=>{
    if(!manual||count===previousCount.current)return;
    previousCount.current=count;
    if(gameId==='cloud'){
      setState(s=>{
        const glass=glassGeometry({width:w,height:h}),column=(count-1)%glass.columns;
        for(let row=0;row<glass.rows;row++)s=stepGame(s,{now:(s.lastFrame||0)+100,active:true,ready:true,width:w,height:h,hand:{x:glass.x+(column+.5)*glass.width/glass.columns,y:glass.y+(row+.5)*glass.height/glass.rows}});
        return s;
      });
      return;
    }
    setState(s=>['flip','baduan'].includes(gameId)?stepGame(s,{now:(s.lastFrame||0)+100,active:true,ready:true,rep:true}):({...s,score:count,round:count,event:{text:'完成一次手动演示',at:s.clock},flight:{from:{x:.5,y:.5},at:s.clock}}));
  },[count,manual,gameId]);
  useEffect(()=>{
    if(!manual||!active)return;
    const timer=setInterval(()=>{
      if(gameId==='baduan'&&document.hidden)return;
      setState(s=>['baduan','firefly','space'].includes(gameId)?stepGame(s,{now:(s.lastFrame||0)+100,active:true,ready:true,side:params.side}):({...s,clock:s.clock+100,flight:s.flight&&s.clock-s.flight.at<1100?s.flight:null,event:s.event&&s.clock-s.event.at<1800?s.event:null}));
    },100);
    return()=>clearInterval(timer);
  },[manual,active,gameId,params.side]);
  useEffect(()=>{latest.current?.({score:state.score,held:state.held,busy:state.held||Boolean(state.flight&&state.clock-state.flight.at<1100),gameId,label:gameId==='flip'?'配对数':gameId==='cloud'?'擦净进度':'游戏得分'});},[state.score,state.held,state.flight,state.clock,gameId]);
  const p=(point,fallback)=>({x:(point?.x??fallback.x)*w,y:(point?.y??fallback.y)*h});
  const hand=p(mapped?.hand,{x:.55,y:.47}),hip=p(mapped?.hip,{x:.5,y:.68}),foot=p(mapped?.foot,{x:.55,y:.76}),shoulder=p(mapped?.shoulder,{x:.5,y:.34});
  const bodySize=clamp(mapped?.hip&&mapped?.shoulder?Math.hypot((mapped.hip.x-mapped.shoulder.x)*w,(mapped.hip.y-mapped.shoulder.y)*h):h*.3,70,h*.4);
  const scale=clamp(bodySize*.65,48,150),clock=state.clock/1000,progress=clamp((motion.progress||0)/100,0,1);
  const spot=state.targets[0]?p(state.targets[0],{x:.6,y:.4}):{x:w*.6,y:h*.4};
  const night=['firefly','space','lantern'].includes(gameId),scene=sceneGames.has(gameId);
  const cursorPoints=['fruit','firefly','flip'].includes(gameId)
    ? (mapped?.fruitHands||[]).map(h=>h.point)
    : ['cloud','mole'].includes(gameId)?(mapped?.reachHands||[]).map(h=>h.point):[];
  const sprite=(type,x,y,s=scale,extra={})=><Sprite type={type} x={x} y={y} size={s} {...extra}/>;
  const spark=(x,y)=>Array.from({length:7},(_,i)=><circle key={i} cx={x+Math.cos(i*.9+clock)*scale*.6} cy={y+Math.sin(i*.9+clock)*scale*.6} r={i%2?2:4} fill="#ffe5a0"/>);
  const distance=clamp(count/Math.max(1,target),0,1);
  const success=state.flight?clamp((state.clock-state.flight.at)/1000,0,1):null;
  const landing=state.flight?.from?p(state.flight.from,{x:.5,y:.5}):hand;
  const guide=guideFrame(state);
  const guideNav=useRef(false);
  useEffect(()=>{
    if(gameId!=='baduan'||!manual||!active)return;
    if(!guide.finished){guideNav.current=false;return;}
    if(guideNav.current||state.guidePaused||document.hidden)return;
    // 示范播放结束只导航到下一式，不增加完成量。
    guideNav.current=true;
    setState(s=>guideAction(s,'next'));
  },[gameId,manual,active,guide.finished,state.guidePaused]);
  // 示范播放只推进导航；完成量由用户点击「我已完成这一式」单独确认。
  const phaseLabel=state.stage==='return'?'缓缓回到起始姿势':state.stage==='complete'?'完成一次':state.stage==='hold'?'保持平稳':({boat:'前伸准备，后拉划水',target:'缓缓展开双臂',box:'缓慢屈髋',shuttle:'缓缓伸出小腿',lantern:'缓缓站起',car:'下压脚尖，再勾脚',goal:'缓慢侧抬腿',limbo:'轻轻屈膝',bridge:'扶稳椅背，原地站立'})[gameId];
  let content;
  switch(gameId){
    case 'firefly':{
      const jar=fireflyJar({width:w,height:h}),zone=jar.dropZone;
      const canDrop=Object.values(state.fruitHeld||{}).some(f=>insideFireflyJar(f.point,{width:w,height:h}));
      content=<>{state.targets.map((t,i)=><g key={t.id||t.owner||i} data-fly-target={t.id||t.owner||i}>{sprite('firefly',t.x*w,t.y*h,clamp(Math.min(w*.1,h*.12),32,64),{className:'sprite-glow firefly-flying',opacity:Math.min(1,.2+(t.flightTime||0)*2),rotation:clamp((t.vx||0)*350,-18,18)})}</g>)}
        {state.held&&<rect data-firefly-drop-zone="true" x={(zone.x-zone.radiusX)*w} y={(zone.y-zone.radiusY)*h} width={zone.radiusX*w*2} height={zone.radiusY*h*2} rx={jar.size*.18} fill={canDrop?'#c9ffc344':'#dfff6418'} stroke={canDrop?'#bcff9a':'#eaffaa'} strokeWidth={canDrop?3:1.5} strokeDasharray={canDrop?undefined:'5 5'}/>}
        {sprite('jar',jar.x*w,jar.y*h,jar.size,{variant:1})}
        <defs><clipPath id={`${uid}jar-interior`}><rect x={jar.x*w-jar.size*.3} y={jar.y*h-jar.size*.18} width={jar.size*.6} height={jar.size*.56} rx={jar.size*.08}/></clipPath></defs>
        <g clipPath={`url(#${uid}jar-interior)`} data-jar-residents="true">
          {(state.jarFireflies||[]).slice(-20).map(fly=>{const point=jarFireflyPoint(fly.index,state.clock,{width:w,height:h});return state.clock-fly.at>=900?<g key={fly.id} data-jar-firefly={fly.id}>{sprite('firefly',point.x*w,point.y*h,clamp(jar.size*.16,12,26),{className:'sprite-glow firefly-flying'})}</g>:null;})}
        </g>
        {(state.catchCount||state.score)>0&&<text data-jar-count="true" x={jar.x*w} y={jar.y*h+jar.size*.61} textAnchor="middle" fill="#eaffaa" fontSize="14">已收集 {state.catchCount||state.score} 只</text>}
        {state.held&&<text data-firefly-drop-hint="true" x={jar.x*w} y={(zone.y-zone.radiusY)*h-10} textAnchor="middle" fill={canDrop?'#d5ffae':'#fff2d5'} fontSize="14">{canDrop?'张手放入':'移入瓶中，再张手'}</text>}
        {(state.fruitFlights||[]).map((flight,i)=>{const t=clamp((state.clock-flight.at)/900,0,1),destination=jarFireflyPoint(flight.residentIndex||0,state.clock,{width:w,height:h});return t<1?<g key={`${flight.owner}-${flight.round??i}`} data-jar-deposit="true">{sprite('firefly',(flight.from.x+(destination.x-flight.from.x)*t)*w,(flight.from.y+(destination.y-flight.from.y)*t)*h,32+(clamp(jar.size*.16,12,26)-32)*t,{className:'sprite-glow'})}</g>:null;})}
        {Object.entries(state.fruitHeld||{}).map(([id,fly])=><g key={id} data-fly-carried={id}>{sprite('firefly',fly.point.x*w,fly.point.y*h,42,{className:'sprite-glow'})}</g>)}
      </>;break;
    }
    case 'flip':content=<>{state.deck.map((v,i)=>{
      const r=cardGeometry(i),x=w*r.x,y=h*r.y,cw=w*r.width,ch=h*r.height;
      const open=state.opened.includes(i)||state.matched.includes(i),matched=state.matched.includes(i);
      return <g key={i} className={`game-card-target ${state.selected===i?'is-selected':''}`} role="button" tabIndex={0} aria-label={`选择第 ${i+1} 张牌${matched?'，已配对':''}`} aria-pressed={state.selected===i} onClick={()=>active&&!state.flipHand&&setState(s=>selectCard(s,i))} onKeyDown={e=>{if(active&&!state.flipHand&&(e.key==='Enter'||e.key===' ')){e.preventDefault();setState(s=>selectCard(s,i));}}} opacity={matched?.45:1}>
        <rect x={x} y={y} width={cw} height={ch} rx="12" fill={open?'#fff2d9':'#aa473a'} stroke={state.selected===i?'#ffde8b':'#d9b576'} strokeWidth={state.selected===i?5:2}/><rect x={x+6} y={y+6} width={cw-12} height={ch-12} rx="8" fill="none" stroke="#eec58a" strokeWidth="1"/>{sprite(open?['lantern','mooncake','goldfish','peach'][v]:'knot',x+cw/2,y+ch/2,Math.min(cw,ch)*.78)}
      </g>;
    })}</>;break;
    case 'fruit':{
      const basket=fruitBasket({width:w,height:h});
      const basketSize=basket.size;
      const dual=params.side==='双侧';
      const fruits=manual?(dual?[{x:.3,y:.4,owner:'left'},{x:.7,y:.4,owner:'right'}]:[{x:params.side==='左侧'?.3:.7,y:.4}]):state.targets;
      const flights=manual&&state.flight?[state.flight]:state.fruitFlights||[];
      content=<><path d={`M-20 40Q${w*.25} 80 ${w*.5} 20T${w+20} 44`} fill="none" stroke="#725336" strokeWidth="14"/>
        {Array.from({length:9},(_,i)=>sprite('leaf',w*i/8,45+(i%3)*12,65,{key:i,rotation:i%2?35:-30}))}
        {fruits.map((fruit,i)=><g key={fruit.owner||i} data-fruit-owner={fruit.owner}>
          {sprite('jujube',fruit.x*w,fruit.y*h,scale*.7,{className:'sprite-float fruit-target'})}
        </g>)}
        {sprite('basket',basket.x*w,basket.y*h,basketSize,{className:'fruit-basket'})}
        {Array.from({length:Math.min(state.score,6)},(_,i)=>sprite('jujube',basket.x*w+(i%3-1)*basketSize*.17,basket.y*h+basketSize*(.05+Math.floor(i/3)*.15),basketSize*.23,{key:i,rotation:(i%3-1)*18}))}
        {state.held&&<ellipse cx={basket.mouth.x*w} cy={basket.mouth.y*h} rx={basket.radiusX*w} ry={basket.radiusY*h} fill="#c8efbb22" stroke="#e9efb3" strokeWidth="2" strokeDasharray="6 5"/>}
        {Object.entries(state.fruitHeld||{}).map(([owner,fruit])=><g key={owner} data-carried-owner={owner}>
          {sprite('jujube',fruit.point.x*w,fruit.point.y*h,scale*.7,{className:'fruit-carried'})}
          <circle cx={fruit.point.x*w} cy={fruit.point.y*h} r={scale*.43} fill="none" stroke="#ffe6a5" strokeWidth="2"/>
        </g>)}
        {flights.map((flight,i)=>{const t=clamp((state.clock-flight.at)/1000,0,1);const from=p(flight.from,{x:.5,y:.5});return <g key={`${flight.owner}-${flight.round??i}`}>
          {sprite('jujube',from.x+(basket.mouth.x*w-from.x)*t,from.y+(basket.y*h-from.y)*t,scale*.6,{rotation:t*45,opacity:1-t})}{spark(basket.x*w,basket.y*h)}
        </g>;})}
      </>;break;
    }
    case 'boat':{
      const x=w*(.3+distance*.25),y=h*.65;
      content=<>{sprite('boat',x,y,Math.min(w*.38,h*.6))}{[-1,1].map(side=><g key={side} transform={`rotate(${side*(progress*65-25)} ${x+side*scale*.4} ${y})`}><path d={`M${x+side*scale*.4} ${y}l${side*scale*.5} ${scale*.8}`} stroke="#e6bd7c" strokeWidth="7"/><ellipse cx={x+side*scale*.9} cy={y+scale*.8} rx="9" ry="17" fill="#b88c50"/></g>)}<path d={`M${x-scale} ${h*.78}q40 ${state.stage==='return'?18:5} 85 0t85 0`} stroke="#e0ead8" fill="none" strokeWidth={state.stage==='return'?4:2}/><path d={`M${w*.86} ${h*.4}V${h*.66}m0 ${-h*.26}l${w*.07} 12l${-w*.07} 22Z`} stroke="#70513a" strokeWidth="3" fill="#d9483b"/></>;break;
    }
    case 'cloud':{
      const glass=glassGeometry({width:w,height:h});
      const gx=glass.x*w,gy=glass.y*h,gw=glass.width*w,gh=glass.height*h;
      const wipingHand=manual?state.trail.at(-1):mapped?.hand;
      content=<>
        <defs>
          <radialGradient id={`${uid}fog-brush`}><stop offset=".7" stopColor="black"/><stop offset="1" stopColor="black" stopOpacity="0"/></radialGradient>
          <radialGradient id={`${uid}mist`}><stop stopColor="#e1ecec"/><stop offset="1" stopColor="#b4cbcc"/></radialGradient>
          <mask id={`${uid}fog`} maskUnits="userSpaceOnUse" x="0" y="0" width={w} height={h} style={{maskType:'luminance'}}>
            <rect width={w} height={h} fill="white"/>
            {state.trail.map((pt,i)=><circle key={i} cx={pt.x*w} cy={pt.y*h} r={glass.brushRadius} fill={`url(#${uid}fog-brush)`}/>)}
          </mask>
        </defs>
        <rect x={gx} y={gy} width={gw} height={gh} rx="28" fill="#d7eff0" fillOpacity=".06" stroke="#d6ece7" strokeOpacity=".7" strokeWidth="4"/>
        <path d={`M${gx+gw*.04} ${gy+gh*.19}l${gw*.11} ${-gh*.12}m${gw*.03} ${gh*.05}l${gw*.07} ${-gh*.075}`} stroke="#efffff" strokeOpacity=".45" strokeWidth="5" strokeLinecap="round"/>
        {state.cleanedAt===undefined&&<rect data-glass-mist="true" x={gx} y={gy} width={gw} height={gh} rx="28" fill={`url(#${uid}mist)`} opacity=".94" mask={`url(#${uid}fog)`}/>}
        {wipingHand&&sprite('cloth',wipingHand.x*w,wipingHand.y*h,glass.brushRadius*1.35,{rotation:-12})}
      </>;break;
    }
    case 'target':{
      const other=p(mapped?.otherHand,{x:.65,y:.48}),bowX=hand.x,bowY=hand.y;
      content=<>{sprite('target',w*.84,h*.4,scale*1.15)}{sprite('bow',bowX,bowY,scale*1.3)}<path d={`M${bowX-scale*.12} ${bowY-scale*.5}L${other.x} ${other.y}L${bowX-scale*.12} ${bowY+scale*.5}`} fill="none" stroke="#f4e6b6" strokeWidth={2+progress*2}/>{sprite('arrow',success!==null?landing.x+(w*.84-landing.x)*Math.min(1,success*2):other.x,success!==null?landing.y+(h*.4-landing.y)*Math.min(1,success*2):other.y,scale)}{success!==null&&spark(w*.84,h*.4)}</>;break;
    }
    case 'space':{
      content=<>{state.targets.map(t=>{const point=spaceMeteorPosition(t,state.clock),rotation=-35-Math.atan2(((t.endX??t.x)-t.x)*w,1.12*h)*180/Math.PI;return <g key={t.id} data-space-meteor={t.id}>{sprite('meteor',point.x*w,point.y*h,scale*.75,{rotation})}</g>;})}<g transform={`translate(${(state.shipX??.5)*w} ${h*.64})`}><path d="M0 -28L-21 21L0 11L21 21Z" fill="#d8e8dc" stroke="#f4db9f" strokeWidth="3"/><circle cy="-2" r="7" fill="#5c9e9b"/><path d="M-6 18L0 33L6 18" fill="#efc772"/></g>{state.waitReturn&&<path d={`M${w*.43} ${h*.64}h${w*.14}`} stroke="#f0e2bc" strokeDasharray="4 6" fill="none"/>}</>;break;
    }
    case 'coins':{
      const t=state.targets[0],y=t?h*(.2+Math.min(1,(state.clock-t.start)/5000)*.5):h*.2;
      const mouth=coinBasket({width:w,height:h},state.basket||mapped?.basket||{x:.5,y:.7}),basket=p(mouth,{x:.5,y:.7}),basketSize=mouth.size;
      content=<>{t&&<><path d={`M${t.x*w} ${h*.2}V${h*.74}`} stroke="#f5dc98" strokeWidth="26" opacity=".1"/>{sprite((state.round+1)%5===0?'yuanbao':'coin',t.x*w,y,scale*.5)}</>}{sprite('basket',basket.x,basket.y+basketSize*.07,basketSize)}{state.waitReturn&&<path d={`M${w*.46} ${h*.7}h${w*.08}`} stroke="#eee1b9" strokeDasharray="4 5"/>}</>;break;
    }
    case 'box':{
      const lift=state.cycleActive?1-progress:0,bx=w*.46,by=h*(.72-.23*lift);
      content=<><path d={`M${w*.65} ${h*.62}H${w}V${h*.69}H${w*.65}Z`} fill="#796b51" stroke="#c7b582" strokeWidth="4"/>{Array.from({length:6},(_,i)=><circle key={i} cx={w*(.67+i*.06)} cy={h*.66} r="6" fill="#b8b79d"/>)}{sprite('box',success!==null?bx+(w*.88-bx)*success:bx,success!==null?h*.49+(h*.58-h*.49)*success:by,scale*.9)}{state.cycleActive&&<path d={`M${bx} ${by+scale*.6}v15`} stroke="#fff1be" strokeWidth="3"/>}</>;break;
    }
    case 'shuttle':content=<>{sprite('jianzi',foot.x,foot.y-scale*.4-progress*h*.15,scale*.65,{rotation:progress*35})}<path d={`M${foot.x} ${foot.y}q${scale*.5} ${-scale*2} ${scale*.4} ${-scale*3}`} stroke="#f4dfb5" strokeDasharray="5 8" strokeWidth="2" fill="none" opacity={progress*.6}/></>;break;
    case 'lantern':{
      const release=state.lanternRelease,t=release?clamp((state.clock-release.at)/3500,0,1):0;
      content=<>{Array.from({length:Math.min(state.score,16)},(_,i)=>sprite('lantern',w*(.15+(i*.137)%.7),h*(.15+(i%3)*.075),clamp(scale*.4,25,55),{key:i,opacity:.75}))}{sprite('lantern',release?release.from.x*w:hip.x,release?release.from.y*h-t*h*.4:hip.y,scale*.8,{opacity:release?1-t*.5:.25+progress*.75})}</>;break;
    }
    case 'bridge':content=<>{sprite('avatar',w*(.24+distance*.44),h*.64,Math.min(h*.3,160))}<path d={`M${w*.32} ${h*.35}H${w*.67}`} stroke="#ebdbad" strokeWidth="9" strokeLinecap="round"/><circle cx={w*(.32+.35*progress)} cy={h*.35} r="8" fill="#488b76"/><text x={w*.5} y={h*.29} fill="#344f43" textAnchor="middle" fontSize="17">原地保持 · {(progress*3).toFixed(1)} / 3 秒</text></>;break;
    case 'car':content=<>{sprite('car',w*(.26+distance*.23),h*.8,Math.min(w*.3,h*.48))}{[0,1,2].map(i=><path key={i} d={`M${w*.11} ${h*(.74+i*.025)}h${-w*(.035+progress*.06)}`} stroke="#f5e5b6" strokeWidth="3" opacity={progress} strokeLinecap="round"/>)}<g transform={`rotate(${progress*24} ${w*.74} ${h*.53})`}><rect x={w*.71} y={h*.38} width={w*.06} height={h*.14} rx="9" fill="#6b7762" stroke="#efe3bd" strokeWidth="3"/>{[0,1,2].map(i=><path key={i} d={`M${w*.72} ${h*(.41+i*.03)}h${w*.04}`} stroke="#d0c6a8" strokeWidth="2"/>)}</g><text x={w*.74} y={h*.3} textAnchor="middle" fill="#40594a" fontSize="15">{state.stage==='return'?'缓缓勾脚恢复':'脚尖下压，油门响应'}</text><path d={`M${w*.88} ${h*.67}v${h*.27}`} stroke="#f5ebd1" strokeWidth="4"/>{Array.from({length:6},(_,i)=><rect key={i} x={w*.875} y={h*(.68+i*.04)} width={w*.012} height={h*.025} fill={i%2?'#404c41':'#f4ead0'}/>)}</>;break;
    case 'goal':{
      const side=params.side==='左侧'||params.side==='双侧'&&mapped?.controlSide==='left'?-1:1,bx=w*(.5+side*.22),contact=state.cycleActive;
      content=<><path d={`M${w*.25} ${h*.75}V${h*.27}H${w*.75}V${h*.75}`} fill="none" stroke="#f6ead0" strokeWidth="7"/>{sprite('ball',success!==null?bx+side*w*.2*success:bx+(foot.x-bx)*progress,success!==null?h*.65-h*.3*success:h*.65+(foot.y-h*.65)*progress,scale*.6,{rotation:progress*90})}{contact&&spark(foot.x,foot.y)}</>;break;
    }
    case 'limbo':{
      const y=h*.38,passed=state.passAt==null?0:clamp((state.clock-state.passAt)/1000,0,1),x=w*(.33-passed*.24);
      content=<><path d={`M${x} ${h*.73}V${y}H${x+w*.34}V${h*.73}`} fill="none" stroke="#f6e4bf" strokeWidth="10"/><path d={`M${x} ${y}H${x+w*.34}`} stroke="#bd5141" strokeWidth="10" strokeDasharray="20 16"/>{sprite('avatar',w*.5,h*(.5+progress*.12),Math.min(w*.2,h*.25))}<text x={w*.5} y={h*.24} fill="#f7ebd2" textAnchor="middle" fontSize="15">{state.cycleActive?'横杆已通过，缓缓站直':'横杆会等你，不用着急'}</text></>;break;
    }
    case 'mole':content=<>{(manual?[{x:.55,y:.45}]:state.targets).map((t,i)=>{
      const x=t.x*w,y=t.y*h,hit=params.side==='双侧'?t.latched:state.latched;
      return <g key={t.owner||i} data-mole-target={t.owner||i}><ellipse cx={x} cy={y+scale*.3} rx={scale*.45} ry={scale*.15} fill="#3b5d49"/>{sprite('mole',x,y,scale*.9,{variant:hit?1:0})}{!hit&&(t.dwell||state.dwell)>0&&<circle cx={x} cy={y} r={scale*.48} fill="none" stroke="#ffe2a1" strokeWidth="4" strokeDasharray={`${Math.min(1,(t.dwell||state.dwell)/350)*scale*3} ${scale*3}`}/>}{hit&&spark(x,y-scale*.4)}</g>;
    })}</>;break;
    case 'baduan':content=null;break;
    default:content=null;
  }
  return <div ref={root} className={`game-world game-${gameId} ${night?'is-night':''} ${scene?'is-scene':''} ${active?'is-running':'is-paused'}`} data-game={gameId} aria-label={`${gameId} 游戏场景`}>
    <svg className="game-canvas" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role={gameId==='flip'?'group':'img'} aria-label="游戏物体与动作反馈">
      {scene?<Scenery kind={gameId} w={w} h={h} travel={count*80+(gameId==='boat'&&state.cycleActive?(1-progress)*40:0)}/>:<>
        <defs><radialGradient id={`${uid}shade`}><stop offset=".35" stopColor={night?'#182c40':'#324b37'} stopOpacity="0"/><stop offset="1" stopColor={night?'#142d43':'#314a35'} stopOpacity={night?'.7':'.35'}/></radialGradient></defs><rect width={w} height={h} fill={`url(#${uid}shade)`}/>
        {night&&Array.from({length:35},(_,i)=><circle key={i} cx={((i*137)%997)/997*w} cy={((i*83)%419)/419*h*.8} r={i%3===0?2:1} fill="#f6e4b1" opacity={.3+Math.sin(clock*.4+i)*.2}/>)}
      </>}
      {content}
      {!scene&&cursorPoints.map((point,i)=><g className="game-hand-cursor" key={i}><circle cx={point.x*w} cy={point.y*h} r="13" fill="#f6e9bc" fillOpacity=".18" stroke="#fff1be" strokeWidth="2"/><circle cx={point.x*w} cy={point.y*h} r="3" fill="#fff9df"/></g>)}
      {success!==null&&gameId!=='cloud'&&<g opacity={1-success}>{spark(landing.x,landing.y)}</g>}
    </svg>
    {gameId==='baduan'&&<BaduanGuide state={state} frame={guide} active={active} confirmed={confirmedSteps.includes(state.guideStep+1)} onAction={action=>setState(s=>guideAction(s,action))} onComplete={()=>onConfirmStep?.(state.guideStep+1)}/>}
    <div className="game-hud"><span className="game-hud-label">{gameId==='baduan'?'已确认完成':gameId==='flip'?'配成一对':gameId==='cloud'?'擦净进度':scene?'旅程进度':'收获'}</span><strong>{scene?`${Math.round(distance*100)}%`:gameId==='cloud'?`${state.score}%`:state.score}</strong><span className="game-hud-decoration">✦</span></div>
    <button className="game-sound-toggle" aria-label={sound.enabled?'关闭音效':'开启音效'} aria-pressed={sound.enabled} onClick={sound.toggle}>{sound.enabled?<Volume2 size={17}/>:<VolumeX size={17}/>}<span>{sound.enabled?'音效开':'已静音'}</span></button>
    {gameId!=='fruit'&&state.event&&<div className="game-caption has-event" role="status">{state.event.text}</div>}
    {gameId!=='fruit'&&gameId!=='baduan'&&<div className="game-phase" role="status">{gameId==='flip'?(state.flipHand?(state.flipReturning?'翻回手背，准备下一张':'已锁定，翻到手心打开'):'手背朝前，靠近卡牌停留'):gameId==='firefly'?(state.held?(Object.values(state.fruitHeld||{}).some(f=>insideFireflyJar(f.point,{width:w,height:h}))?'已经移入瓶中，张开手放入':'保持握拳，移入瓶中再张手'):'张手靠近，握拳抓取'):gameId==='mole'?(state.latched?'拍中了，缓慢收回手':'靠近地鼠，停留片刻'):['space','coins'].includes(gameId)?(state.waitReturn?'缓缓回正，准备下一轮':'轻轻侧倾，目标会等你'):gameId==='cloud'?(state.cleanedAt!==undefined?'玻璃已擦干净，继续轻柔画圈':'缓慢画圈，擦去玻璃水雾'):phaseLabel}</div>}
  </div>;
}
