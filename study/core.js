(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.StudyCore=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const datePattern=/^\d{4}-\d{2}-\d{2}$/;
  function iso(date=new Date()){return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;}
  function validDate(s){if(typeof s!=='string'||!datePattern.test(s))return false;const d=new Date(s+'T12:00:00');return !isNaN(d)&&iso(d)===s;}
  function addDays(s,n){if(!validDate(s))throw new Error('日期无效');const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return iso(d);}
  function uid(){return typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():`${Date.now()}-${Math.random().toString(36).slice(2)}`;}
  function text(s,max){return typeof s==='string'&&s.trim().length>0&&s.length<=max;}
  function validTask(t){return t&&text(t.id,100)&&text(t.title,100)&&text(t.course,40)&&validDate(t.due)&&Number.isInteger(t.minutes)&&t.minutes>=5&&t.minutes<=6000&&['high','medium','low'].includes(t.priority)&&typeof t.done==='boolean';}
  function validCard(c){return c&&text(c.id,100)&&text(c.question,300)&&text(c.answer,3000)&&text(c.course,40)&&validDate(c.next)&&Number.isInteger(c.interval)&&c.interval>=0&&c.interval<=365;}
  function empty(){return {version:1,tasks:[],cards:[],dailyMinutes:120};}
  function validate(data){
    if(!data||data.version!==1||!Array.isArray(data.tasks)||!Array.isArray(data.cards)||data.tasks.length>1000||data.cards.length>1000||!Number.isInteger(data.dailyMinutes)||data.dailyMinutes<15||data.dailyMinutes>720)throw new Error('备份格式不正确，原数据未改变。');
    for(let i=0;i<data.tasks.length;i++){const t=data.tasks[i];if(t&&(!Number.isInteger(t.minutes)||t.minutes<5||t.minutes>6000))throw new Error(`tasks[${i}].minutes（预计时长）须为5—6000的整数，原数据未改变。`);if(!validTask(t))throw new Error(`tasks[${i}]任务字段无效，原数据未改变。`);}
    for(let i=0;i<data.cards.length;i++)if(!validCard(data.cards[i]))throw new Error(`cards[${i}]卡片字段无效，原数据未改变。`);
    const ids=[...data.tasks,...data.cards].map(x=>x.id);if(new Set(ids).size!==ids.length)throw new Error('备份包含重复编号，原数据未改变。');
    return {version:1,dailyMinutes:data.dailyMinutes,tasks:data.tasks.map(t=>({id:t.id,title:t.title,course:t.course,due:t.due,minutes:t.minutes,priority:t.priority,done:t.done})),cards:data.cards.map(c=>({id:c.id,question:c.question,answer:c.answer,course:c.course,next:c.next,interval:c.interval}))};
  }
  function commitImport(storage,key,current,currentDemo,parsed){
    const next=validate(parsed);
    if(parsed.demo!==undefined&&typeof parsed.demo!=='boolean')throw new Error('demo（示例标记）必须为布尔值，原数据未改变。');
    const snapshot={...validate(current),demo:currentDemo===true,snapshotAt:new Date().toISOString()};
    try{storage.setItem(key+'-before-import',JSON.stringify(snapshot));storage.setItem(key,JSON.stringify({...next,demo:parsed.demo===true}));}
    catch(error){throw new Error('无法保存导入前快照或新数据，导入已停止；当前记录未替换。请先手动导出备份。');}
    return {state:next,demo:parsed.demo===true};
  }
  function plan(tasks,dailyMinutes,start=iso()){
    if(!validDate(start)||!Number.isInteger(dailyMinutes)||dailyMinutes<15||dailyMinutes>720)throw new Error('请设置 15—720 分钟的每日时间');
    const days=Array.from({length:7},(_,i)=>({date:addDays(start,i),used:0,items:[]}));
    const rank={high:0,medium:1,low:2};const pending=tasks.filter(t=>!t.done).slice().sort((a,b)=>a.due.localeCompare(b.due)||rank[a.priority]-rank[b.priority]||a.title.localeCompare(b.title,'zh'));
    const unscheduled=[];
    for(const task of pending){let remaining=task.minutes;
      for(const day of days){if(day.date>task.due&&task.due>=start)break;if(task.due<start&&day.date!==start)break;const mins=Math.min(remaining,dailyMinutes-day.used);if(mins>0){day.items.push({id:task.id,title:task.title,course:task.course,minutes:mins,overdue:task.due<start});day.used+=mins;remaining-=mins;}if(!remaining)break;}
      if(remaining)unscheduled.push({id:task.id,title:task.title,minutes:remaining,reason:task.due<start?'已逾期，今日容量不足':'截止日前或七日内容量不足'});
    }
    return {days,unscheduled};
  }
  function review(card,rating,today=iso()){if(!['again','good','easy'].includes(rating))throw new Error('评分无效');const interval=rating==='again'?1:rating==='good'?Math.min(365,Math.max(3,card.interval*2)):Math.min(365,Math.max(7,card.interval*3));return {...card,interval,next:addDays(today,interval)};}
  function sample(today=iso()){
    const task=(title,course,d,minutes,priority,done=false)=>({id:uid(),title,course,due:addDays(today,d),minutes,priority,done});
    const card=(question,answer,course)=>({id:uid(),question,answer,course,next:today,interval:0});
    return {version:1,dailyMinutes:120,tasks:[task('完成货币时间价值习题','金融学',1,60,'high'),task('整理期末项目需求与功能清单','Vibe Coding',2,90,'high'),task('复习抽样分布与参数估计','统计学',3,90,'medium'),task('整理本周英语阅读笔记','大学英语',4,45,'low'),task('完成学习计划初稿','学习管理',0,30,'medium',true)],cards:[card('复利终值的计算公式是什么？','FV = PV × (1 + r)^n。PV 为现值，r 为每期利率，n 为期数；使用时应统一利率与计息期间。','金融学'),card('标准差描述了数据的什么特征？','标准差衡量数据相对于均值的离散程度，与原数据具有相同量纲。','统计学'),card('如何让 AI 更准确地定位代码问题？','提供最小复现步骤、预期与实际结果、完整报错，以及相关代码和运行环境。','Vibe Coding')]};
  }
  function prompt(tasks,goal,days){const list=tasks.filter(t=>!t.done).map(t=>`- ${t.course}｜${t.title}｜截止 ${t.due}｜预计 ${t.minutes} 分钟｜优先级 ${t.priority}`).join('\n')||'暂无任务，请先帮助我明确具体任务。';return `你是大学生学习规划助手。请根据以下真实输入，帮助我检查学习安排。\n学习目标：${goal.trim()||'按时完成任务并安排复习'}\n规划范围：${days} 天\n未完成任务：\n${list}\n要求：\n1. 先识别截止日期冲突、时间不足和需要澄清的内容。\n2. 按“日期、任务、时长、验收结果”输出建议，并说明假设。\n3. 不编造我已完成的任务，不保证学习成绩，不将示例数据当成真实情况。\n4. 给出两条可操作的复习建议。\n5. 结果仅供参考，我会自行确认并在本地调整。`;}
  return {iso,validDate,addDays,uid,validTask,validCard,empty,validate,commitImport,plan,review,sample,prompt};
});
