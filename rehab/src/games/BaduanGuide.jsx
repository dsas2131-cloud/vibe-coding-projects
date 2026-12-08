import React, {useId, useState} from 'react';
import {ArrowLeftRight, Pause, Play, RotateCcw, ChevronLeft, Check} from 'lucide-react';
import {routineNames, routineStages, routineCues, routineSeconds} from './engine';
import './baduan.css';

// Joint positions are an original teaching illustration, not a motion assessment template.
const standing={head:[0,-87],neck:[0,-56],shoulders:[[-27,-43],[27,-43]],hips:[[-20,60],[20,60]],elbows:[[-37,6],[37,6]],hands:[[-41,47],[41,47]],knees:[[-26,119],[26,119]],feet:[[-30,181],[30,181]]};
const poses=[
  {elbows:[[-61,-105],[61,-105]],hands:[[-17,-163],[17,-163]]},
  {head:[-6,-83],elbows:[[-91,-45],[67,-15]],hands:[[-146,-47],[14,-29]],knees:[[-47,118],[47,118]],feet:[[-63,177],[63,177]],hips:[[-26,68],[26,68]]},
  {elbows:[[-44,-103],[43,16]],hands:[[-22,-159],[46,66]]},
  {elbows:[[-40,8],[40,8]],hands:[[-43,52],[43,52]]},
  {head:[-37,-49],neck:[-32,-19],shoulders:[[-55,-5],[-6,-15]],hips:[[-24,77],[24,70]],elbows:[[-74,39],[51,31]],hands:[[-48,89],[47,83]],knees:[[-56,123],[56,123]],feet:[[-77,181],[77,181]]},
  {head:[88,69],neck:[65,65],shoulders:[[53,51],[63,75]],hips:[[-15,64],[14,66]],elbows:[[93,106],[77,120]],hands:[[65,169],[45,170]],knees:[[-21,122],[29,122]],feet:[[-26,181],[34,181]]},
  {head:[8,-79],elbows:[[-36,26],[74,-39]],hands:[[-19,38],[126,-42]],hips:[[-24,68],[24,68]],knees:[[-49,123],[49,123]],feet:[[-62,181],[62,181]]},
  {head:[0,-101],neck:[0,-70],shoulders:[[-27,-57],[27,-57]],hips:[[-20,46],[20,46]],elbows:[[-37,-8],[37,-8]],hands:[[-41,33],[41,33]],knees:[[-26,105],[26,105]],feet:[[-30,167],[30,167]]},
];
const tips=[
  ['双掌向上托','双臂从身前抬起，肘部自然伸展；双掌翻向上方。','放松肩膀，不必伸到极限'],
  ['一手推，一手拉','向一侧伸出手臂，另一手屈肘收至胸前；视线跟随伸出的手。','屈膝幅度以舒适为准'],
  ['上托与下按','一只手掌朝上托起，另一只手掌朝下轻按。','两侧肩膀保持放松'],
  ['转头，身体朝前','双手自然垂在身侧，头部缓慢转向一侧，再回到正中。','不用追求转到身后'],
  ['屈膝，向侧舒展','双脚适度分开，双手扶在大腿上；屈膝后轻轻向一侧移重心。','只在熟悉、舒适的范围内练习'],
  ['从髋部缓慢前俯','双手沿腿前侧向下，膝盖微松；随后缓慢回到站姿。','无需够到脚尖，避免勉强低头'],
  ['一拳前伸，一拳收腰','轻轻握拳，一只手向前伸出，另一只手收在腰侧。','拳头放松，不用猛力出拳'],
  ['提脚跟，再落下','身体向上轻提，脚尖保持着地；缓缓放下双脚。','先站稳，必要时扶稳支撑'],
];
const arrows=[['M-102 4 Q-130 -99 -53 -148','M102 4 Q130 -99 53 -148'],['M-63 -75 H-138','M34 -76 H4'],['M-82 -35 Q-94 -106 -51 -143','M83 -25 V65'],['M-25 -133 Q29 -152 63 -107'],['M39 -103 Q-48 -117 -88 -55'],['M62 -75 Q154 -19 129 107'],['M65 -72 H139'],['M-83 159 V117','M83 159 V117']];
const lerp=(a,b,t)=>a+(b-a)*t;

function Instructor({step,amount,mirror,uid}){
  const t=amount*amount*(3-2*amount);
  const start={...standing,...(step===1?{elbows:[[-39,-5],[39,-5]],hands:[[-12,-38],[12,-38]]}:step===6?{elbows:[[-36,26],[36,26]],hands:[[-19,38],[19,38]]}:{})};
  const target={...standing,...poses[step]};
  const pose=Object.fromEntries(Object.entries(start).map(([key,value])=>[key,Array.isArray(value[0])?value.map((point,i)=>point.map((v,j)=>lerp(v,target[key][i][j],t))):value.map((v,i)=>lerp(v,target[key][i],t))]));
  const {head,neck,shoulders,hips,elbows,hands,knees,feet}=pose;
  const line=points=>points.map(p=>p.join(',')).join(' ');
  const skin='#e8b68f',edge='#536258',cloth=`url(#${uid}jacket)`;
  const fist=step===6||step===1;
  return <g transform={`scale(${mirror?-1:1} 1)`} strokeLinecap="round" strokeLinejoin="round">
    <g fill="none" stroke="#a56c35" strokeWidth="2.5" opacity=".8" markerEnd={`url(#${uid}arrow)`}>
      {arrows[step].map((d,i)=><path key={i} d={d} strokeDasharray="5 6"/>)}
    </g>
    {[0,1].map(i=><g key={`leg${i}`}>
      <polyline points={line([hips[i],knees[i],feet[i]])} fill="none" stroke={edge} strokeWidth="31"/>
      <polyline points={line([hips[i],knees[i],feet[i]])} fill="none" stroke={i===0?'#617c70':'#718d7e'} strokeWidth="27"/>
      <path d={`M${knees[i][0]-4} ${knees[i][1]-15}l5 26`} fill="none" stroke="#a1b1a0" strokeWidth="2"/>
      <g transform={step===7?`translate(0 ${14*t}) rotate(${(i===0?-16:16)*t} ${feet[i][0]+(i===0?-16:13)} ${feet[i][1]+10})`:undefined}>
        <path d={`M${feet[i][0]-12} ${feet[i][1]-3}q10 -3 20 0l${i===0?-7:10} 11q-14 6 -30 0Z`} fill="#354c43" stroke="#354c43" strokeWidth="2"/>
        <path d={`M${feet[i][0]-16} ${feet[i][1]+10}h29`} stroke="#f8f2df" strokeWidth="3"/>
      </g>
    </g>)}
    <path d={`M${shoulders[0]} Q${neck[0]} ${neck[1]-8} ${shoulders[1]} L${hips[1][0]+9} ${hips[1][1]+5} Q${(hips[0][0]+hips[1][0])/2} ${hips[1][1]+17} ${hips[0][0]-9} ${hips[0][1]+5}Z`} fill={cloth} stroke={edge} strokeWidth="2"/>
    <path d={`M${neck[0]-8} ${neck[1]-8}v18h16v-18`} fill={skin} stroke={edge} strokeWidth="1.5"/>
    <path d={`M${neck[0]-12} ${neck[1]+1}l12 16 12 -16M${neck[0]} ${neck[1]+17}L${(hips[0][0]+hips[1][0])/2} ${hips[1][1]+6}`} fill="none" stroke="#9eaf9d" strokeWidth="2"/>
    {[0,1,2].map(i=><path key={i} d={`M${lerp(neck[0],hips[1][0]-18,(i+1)/4)-5} ${lerp(neck[1]+17,hips[1][1],(i+1)/4)}h11m-5 -2v4`} stroke="#536f61" strokeWidth="2"/>)}
    {[0,1].map(i=>{
      const hand=hands[i],elbow=elbows[i],angle=Math.atan2(hand[1]-elbow[1],hand[0]-elbow[0])*180/Math.PI;
      const palmUp=(step===0||step===2&&i===0)&&t>.5;
      return <g key={`arm${i}`}>
        <polyline points={line([shoulders[i],elbow,hand])} fill="none" stroke={edge} strokeWidth="24"/>
        <polyline points={line([shoulders[i],elbow,hand])} fill="none" stroke={cloth} strokeWidth="20"/>
        <circle cx={elbow[0]} cy={elbow[1]} r="3" fill="#8ba18d"/>
        <g transform={`translate(${hand}) rotate(${angle})`}>
          <path d="M-8 -10V10" stroke="#f8f3df" strokeWidth="6"/>
          {palmUp?<g transform={`rotate(${-angle})`}><path d="M-12 0q-5 -6 -7 -2l9 11h18l10 -5q5 -5 0 -5l-8 2 -12 -1Z" fill={skin} stroke="#a2775c" strokeWidth="1.2"/><path d="M-6 5H8" stroke="#bd8968" strokeWidth="1"/></g>:step===1&&i===0&&t>.4?<><path d="M-2 -7H23q4 0 3 4l-13 2q6 0 5 5l-7 5L-2 6Z" fill={skin} stroke="#a2775c" strokeWidth="1.2"/><path d="M8 -4H25M6 2l7 3" fill="none" stroke="#bb8767" strokeWidth="1"/></>:fist&&t>.4?<><rect x="-1" y="-9" width="18" height="17" rx="5" fill={skin} stroke="#a2775c" strokeWidth="1.2"/><path d="M5 -7V0M10 -7V0M15 -6V0M2 4h9" stroke="#bb8767" strokeWidth="1"/></>:<><path d="M-2 -7H11q8 0 8 5v6q-1 5 -7 4L-1 6Z" fill={skin} stroke="#a2775c" strokeWidth="1.2"/><path d="M7 -3h10M7 1h11M7 5h9" stroke="#bd8968" strokeWidth=".8"/></>}
        </g>
        <circle cx={hand[0]} cy={hand[1]} r="18" fill="none" stroke="#c19953" strokeWidth="1" opacity=".35"/>
      </g>;
    })}
    <g transform={`translate(${head}) rotate(${step===5?65*t:0})`}>
      <ellipse cx="0" cy="1" rx={21-(step===3?3*t:0)} ry="27" fill={skin} stroke="#996e53" strokeWidth="1.5"/>
      <ellipse cx="-21" cy="2" rx="3" ry="6" fill={skin}/><ellipse cx="21" cy="2" rx="3" ry="6" fill={skin} opacity={step===3?1-t:1}/>
      <path d="M-21 -2q-5 -30 19 -29 26 -1 24 28l-7 -10q-15 7 -27 -2Z" fill="#465149"/>
      <path d="M-18 -17q9 -12 21 -9" fill="none" stroke="#9aa394" strokeWidth="3"/>
      <g transform={`translate(${step===3?12*t:step===1?-8*t:step===6?7*t:0} 0) scale(${[1,3,6].includes(step)?1-.35*t:1} 1)`}>
        <path d="M-12 -2h6m11 0h6" stroke="#634d3b" strokeWidth="1.6"/>
        <circle cx="-9" cy="2" r="1.7" fill="#3d443b"/><circle cx="8" cy="2" r="1.7" fill="#3d443b"/>
        <path d="M0 3l-2 7h4M-5 16q5 3 10 0" fill="none" stroke="#a07056" strokeWidth="1.3"/>
      </g>
      {step===3&&<path d={`M${21-3*t} -3l${t*6} 7 ${-t*6} 4`} fill={skin} stroke="#996e53" strokeWidth="1" opacity={t}/>}
    </g>
    {step===7&&<><path d="M-46 192h31m31 0h31" stroke="#ab8650" strokeWidth="2" strokeDasharray="3 3"/><circle cx="-30" cy="190" r="3" fill="#ab8650"/><circle cx="30" cy="190" r="3" fill="#ab8650"/></>}
  </g>;
}

export default function BaduanGuide({state,frame,active,confirmed=false,onAction,onComplete}){
  const uid=useId().replaceAll(':',''),[mirror,setMirror]=useState(false);
  const step=state.guideStep,amount=frame.index===0?0:frame.index===1?frame.progress:frame.index===2?1:1-frame.progress;
  const bilateral=[1,2,3,4,6].includes(step);
  return <section className="baduan-guide" aria-label="八段锦分步动作示范">
    <header className="baduan-heading"><span>八段锦 · 分解跟练</span><h3><small>第 {step+1} / 8 式</small>{routineNames[step]}</h3></header>
    <div className="baduan-stages" role="group" aria-label="选择示范阶段，暂停查看">
      {routineStages.map((name,i)=><button key={name} disabled={!active} aria-pressed={frame.index===i} onClick={()=>onAction(`stage-${i}`)}><span>{i+1}</span>{name}<small>{routineSeconds[i]} 秒</small><i style={{width:`${frame.index>i?100:frame.index===i?frame.progress*100:0}%`}}/></button>)}
    </div>
    <div className="baduan-demonstration">
      <div className="baduan-figure">
        <span className="baduan-view">{step===5?'侧面示意 · 看清俯身':'正面示意 · 如照镜子跟练'}</span>
        <svg viewBox="-190 -205 380 425" role="img" aria-label={`${routineNames[step]}：${routineStages[frame.index]}，${routineCues[step][frame.index]}`}>
          <defs><linearGradient id={`${uid}jacket`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f8f5e5"/><stop offset="1" stopColor="#dddcc2"/></linearGradient><marker id={`${uid}arrow`} markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="M0 0l6 3 -6 3" fill="none" stroke="#a56c35" strokeWidth="1.5"/></marker></defs>
          <circle cy="-12" r="156" fill="#e8ecdd"/><circle cy="-12" r="156" fill="none" stroke="#d7decc" strokeDasharray="3 8"/>
          <path d="M0 -178V194" stroke="#cdd6c2" strokeDasharray="4 7"/>
          <ellipse cy="197" rx="103" ry="13" fill="#60765c" opacity=".12"/>
          <path d="M-133 198H133" stroke="#c3cdb7"/>
          <Instructor step={step} amount={amount} mirror={mirror&&bilateral} uid={uid}/>
        </svg>
        {bilateral&&<button className="baduan-side" disabled={!active} onClick={()=>setMirror(v=>!v)}><ArrowLeftRight size={15}/>换侧示范</button>}
      </div>
      <aside className="baduan-cue" aria-live="polite">
        <span className="baduan-phase-label">{state.guidePaused?'已暂停 · 可仔细看动作':frame.finished?'本式示范结束':`${routineStages[frame.index]} · 跟着慢慢做`}</span>
        <h4>{routineCues[step][frame.index]}</h4><div className="baduan-cue-rule"/>
        <strong>{tips[step][0]}</strong><p>{tips[step][1]}</p><span className="baduan-gentle">{tips[step][2]}</span>
      </aside>
    </div>
    <footer className="baduan-footer"><p>示范播放只推进导航 · 点击“我已完成这一式”才记录练习完成</p><div className="baduan-actions">
      <button disabled={!active||step===0} onClick={()=>onAction('previous')}><ChevronLeft size={16}/>上一式</button>
      <button disabled={!active} onClick={()=>onAction('replay')}><RotateCcw size={15}/>重看</button>
      <button disabled={!active} onClick={()=>onAction('pause')}>{state.guidePaused?<Play size={15}/>:<Pause size={15}/>} {state.guidePaused?'继续':'暂停'}</button>
      <button className={`baduan-complete ${confirmed?'is-confirmed':''}`} disabled={!active||!onComplete||confirmed} onClick={onComplete}><Check size={16}/>{confirmed?'本式已记录':'我已完成这一式'}</button>
    </div></footer>
  </section>;
}
