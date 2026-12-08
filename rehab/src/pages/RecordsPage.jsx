import React from 'react';
import { CalendarDays, Check, ChevronRight, ClipboardList, Download } from 'lucide-react';
import { GameCover } from '../games/art.jsx';
import { duration, localDate } from '../data/catalog.js';
import {
  dateRangeStart, filterRecords, groupRecordsByDate, summarize,
} from '../storage/store.js';

export default function RecordsPage({ records, days, onDays, onOpenRecord, onExport, onGoGames }) {
  const today = localDate();
  const visible = filterRecords(records, days, today);
  const summary = summarize(visible);
  const groups = groupRecordsByDate(visible);
  const start = dateRangeStart(days, today);

  return <>
    <div className="page-intro">
      <div>
        <div className="eyebrow">给每一次坚持，留个记录</div>
        <h1>训练记录</h1>
        <p>回看活动次数、用时和自己的感受。</p>
      </div>
      <CalendarDays className="intro-icon" />
    </div>
    <div className="record-toolbar">
      <div className="segmented">
        {[7, 30].map(value => <button key={value} aria-pressed={days === value} className={days === value ? 'selected' : ''} onClick={() => onDays(value)}>最近 {value} 天</button>)}
      </div>
      <span className="date-range">{start.replaceAll('-', '.')} — {today.replaceAll('-', '.')}</span>
      <button className="outline export" disabled={!visible.length} onClick={onExport}><Download size={18} />导出记录</button>
    </div>
    <section className="overview panel">
      <div><h2>活动概览</h2><p>最近 {days} 天</p></div>
      <div className="stat"><span>训练天数</span><strong>{summary.days}<small>天</small></strong></div>
      <div className="stat"><span>累计活动时长</span><strong>{Number((summary.seconds / 60).toFixed(1))}<small>分钟</small></strong></div>
      <div className="stat"><span>训练次数</span><strong>{summary.count}<small>次</small></strong></div>
    </section>
    <div className="section-heading"><h2>训练明细</h2><span className="muted">共 {visible.length} 次 · 含自主训练</span></div>
    <p className="section-note">摄像头识别与手动演示分别标记。图像角度仅供参考，不代表临床测量。</p>
    {!visible.length ? <section className="empty-state panel">
      <ClipboardList />
      <h2>{records.length ? '这段时间还没有训练记录' : '每一次开始，都值得记录'}</h2>
      <p>{records.length ? '可以切换到最近 30 天，或开始一次新的训练。' : '完成一次训练体验，就能在这里查看你的活动记录。'}</p>
      <button className="primary" onClick={onGoGames}>去体验训练<ChevronRight size={18} /></button>
    </section> : groups.map(group => <section className="record-group" key={group.date}>
      <h3>{group.date === today ? '今天' : group.date} <span>{group.items.length} 次训练</span></h3>
      {group.items.map(record => <article className="record-row panel" key={record.id}>
        <time>{record.time}</time>
        <div className="thumb"><GameCover type={record.gameId} /></div>
        <div className="record-info">
          <h3>{record.name}<span className="record-source">{record.source === 'plan' ? '计划训练' : '自主体验'}</span></h3>
          <p>{record.side} · {record.movement} · {record.mode}</p>
          <div className="record-numbers">
            <span>完成 <b>{record.count} / {record.target} {record.unit || '次'}</b></span>
            <span>用时 <b>{duration(record.seconds)}</b></span>
          </div>
          <p className="record-feeling">训练感受：{record.feeling} · {record.discomfort}</p>
        </div>
        <div className="record-actions">
          <span className={`badge ${record.status === '已完成' ? 'done' : ''}`}>{record.status === '已完成' && <Check size={15} />} {record.status}</span>
          <button className="text-button" onClick={() => onOpenRecord(record)}>查看详情<ChevronRight size={16} /></button>
        </div>
      </article>)}
    </section>)}
  </>;
}
