const assert=require('node:assert/strict');
const C=require('../study/core.js');
const results=[];function test(name,fn){try{fn();results.push({name,status:'PASS'});}catch(e){results.push({name,status:'FAIL',error:e.message});process.exitCode=1;}}
const day='2026-12-03';const task=(id,due,minutes,priority='medium',done=false)=>({id,title:'任务'+id,course:'金融学',due,minutes,priority,done});
test('日期跨月与闰年校验',()=>{assert.equal(C.addDays('2026-12-31',1),'2027-01-01');assert.equal(C.validDate('2026-02-29'),false);assert.equal(C.validDate('2028-02-29'),true);});
test('排程守恒且每日不超容量',()=>{const ts=[task('a','2026-12-05',300),task('b','2026-12-06',150)];const r=C.plan(ts,120,day);assert(r.days.every(d=>d.used<=120));assert.equal(r.days.reduce((a,d)=>a+d.used,0)+r.unscheduled.reduce((a,t)=>a+t.minutes,0),450);});
test('截止日约束和超量提示',()=>{const r=C.plan([task('a',day,180)],120,day);assert.equal(r.days[0].used,120);assert.equal(r.days[1].used,0);assert.equal(r.unscheduled[0].minutes,60);});
test('同截止日高优先级优先',()=>{const r=C.plan([task('low',day,100,'low'),task('high',day,100,'high')],120,day);assert.equal(r.days[0].items[0].id,'high');assert.equal(r.days[0].items[1].minutes,20);});
test('已完成任务不进入排程',()=>assert.equal(C.plan([task('x',day,100,'high',true)],120,day).days[0].used,0));
test('逾期任务不静默延期',()=>{const r=C.plan([task('a','2026-12-01',200)],120,day);assert.equal(r.days[0].used,120);assert.equal(r.days[1].used,0);assert.equal(r.unscheduled[0].minutes,80);});
test('七日窗口外剩余时间如实保留',()=>{const r=C.plan([task('a','2027-01-01',2000)],120,day);assert.equal(r.unscheduled[0].minutes,1160);});
test('备份往返保留任务与卡片',()=>{const data=C.sample(day);assert.deepEqual(C.validate(JSON.parse(JSON.stringify(data))),data);});
test('拒绝重复ID与非法日期',()=>{let data=C.sample(day);data.tasks[1].id=data.tasks[0].id;assert.throws(()=>C.validate(data));data=C.sample(day);data.tasks[0].due='2026-02-30';assert.throws(()=>C.validate(data));});
test('拒绝错误版本与非整数时长',()=>{assert.throws(()=>C.validate({version:2,tasks:[],cards:[],dailyMinutes:120}));assert.throws(()=>C.plan([],120.5,day));const data=C.sample(day);data.tasks[0].minutes=12.5;assert.throws(()=>C.validate(data));});
test('复习评分映射及间隔上限',()=>{const c=C.sample(day).cards[0];assert.equal(C.review(c,'again',day).next,'2026-12-04');assert.equal(C.review(c,'good',day).next,'2026-12-06');assert.equal(C.review({...c,interval:300},'easy',day).interval,365);});
test('AI提示词只包含未完成任务',()=>{const data=C.sample(day);const p=C.prompt(data.tasks,'检查时间',7);assert(p.includes('检查时间'));assert(!p.includes('完成学习计划初稿'));assert(p.includes('不编造'));});
test('空任务与空卡片备份合法',()=>assert.deepEqual(C.validate(C.empty()),C.empty()));
test('大量任务仍守恒并按期分配',()=>{const ts=Array.from({length:200},(_,i)=>task(String(i),C.addDays(day,i%14),5+(i*17)%200,['high','medium','low'][i%3]));const r=C.plan(ts,95,day);assert.equal(r.days.reduce((s,d)=>s+d.used,0)+r.unscheduled.reduce((s,t)=>s+t.minutes,0),ts.reduce((s,t)=>s+t.minutes,0));for(const d of r.days){assert(d.used<=95);for(const x of d.items)assert(d.date<=ts.find(t=>t.id===x.id).due);}});
console.log(JSON.stringify({suite:'StudyFlow core',executedAt:new Date().toISOString(),results},null,2));
