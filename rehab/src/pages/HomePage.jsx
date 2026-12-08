import React from 'react';
import {
  Accessibility, ArrowRight, Camera, ChartNoAxesColumn, Check, ChevronRight,
  ClipboardList, Gauge, Monitor, Play, ShieldCheck,
} from 'lucide-react';
import { GameCover } from '../games/art.jsx';
import { categories, gameById, localDate } from '../data/catalog.js';
import { paramsFor } from '../storage/store.js';

export default function HomePage({ plan, planIds, completed, records, paramsMap, onStart, onOpenPlan, onGo, onOpenHelp }) {
  const today = localDate();
  const todayRecords = records.filter(record => record.date === today);
  const source = plan ? 'plan' : 'free';
  const nextGame = gameById(planIds.find(id => !completed.has(id)) || planIds[0]);
  const startLabel = !plan ? '体验训练'
    : completed.size >= planIds.length ? '再练一次'
    : completed.size ? '继续今日训练'
    : '开始今日训练';

  return <div className="home-layout">
    <div className="home-primary">
      <section className="hero panel">
        <div className="hero-copy">
          <div className="eyebrow"><span className="status-dot" />每天一点，慢慢向前</div>
          <h1>让每一次活动，<br />都有一点收获<span className="blue-period">。</span></h1>
          <p>跟着小游戏，让训练融入日常。</p>
          <div className="hero-actions">
            <button className="primary" onClick={() => onStart(nextGame, source)}>
              <Play size={18} fill="currentColor" />{startLabel}
            </button>
            <button className="text-button" onClick={onOpenPlan}>
              {plan ? '调整训练计划' : '设置我的计划'}<ArrowRight size={17} />
            </button>
          </div>
        </div>
        <div className="hero-art">
          <div className="hero-orbit" />
          <GameCover type="fruit" />
          <span className="hero-art-label"><Check size={14} />小小活动，也有收获</span>
        </div>
      </section>

      <section className="today-section">
        <div className="section-heading">
          <h2>今日训练 <span className="tag">{plan ? '我的计划' : '体验计划'}</span></h2>
          <span className="muted">{plan ? `已完成 ${completed.size} / ${planIds.length} 项` : '先从熟悉的小动作开始'}</span>
        </div>
        {!plan && <p className="section-note">以下为体验内容，可按自己的安排设置计划。</p>}
        <div className="today-grid">
          {planIds.map(id => {
            const game = gameById(id);
            if (!game) return null;
            const params = paramsFor(paramsMap, id);
            const done = completed.has(id);
            return <article className="today-card panel" key={id}>
              <div className="thumb"><GameCover type={id} /></div>
              <div className="today-info">
                <h3>{game.name}</h3>
                <p>{game.movement}</p>
                <span className="prescription">{game.id === 'baduan' ? '八式跟练' : `${params.reps} ${game.unit} × ${params.sets} 组`}</span>
              </div>
              <button className="soft" onClick={() => onStart(game, source)}>
                {done ? <><Check size={16} />再练一次</> : '开始训练'}<ChevronRight size={16} />
              </button>
            </article>;
          })}
        </div>
      </section>

      <section className="explore">
        <div className="section-heading">
          <h2>探索游戏</h2>
          <button className="text-button" onClick={() => onGo('games', 0)}>全部 17 个<ArrowRight size={16} /></button>
        </div>
        <div className="category-grid">
          {categories.slice(1).map((name, index) => <button className="category-card panel" key={name} onClick={() => onGo('games', index + 1)}>
            <span className="category-icon"><Accessibility /></span>
            <strong>{name}</strong>
            <ChevronRight size={16} />
          </button>)}
        </div>
      </section>
    </div>

    <aside className="home-secondary">
      <section className="record-preview panel">
        <div className="section-heading"><h2>训练记录</h2><ClipboardList size={20} /></div>
        <div className="record-symbol"><ChartNoAxesColumn /></div>
        <h3>{records.length ? '每一次活动，都有记录' : '记录你的第一次训练'}</h3>
        <p>{records.length ? `已记录 ${records.length} 次活动。今天完成 ${todayRecords.length} 次训练。` : '完成训练后，在这里回看次数、用时和训练感受。'}</p>
        {!records.length && <div className="empty-mini">你的第一份记录，从今天开始</div>}
        <button className="text-button" onClick={() => onGo('records')}>查看记录<ArrowRight size={17} /></button>
      </section>
      <section className="preparation panel">
        <h2>开始前准备</h2>
        {[[Monitor, '固定好设备'], [Camera, '让镜头拍到训练部位'], [Gauge, '在舒适范围内活动']].map(([Icon, label]) => <div className="prep-item" key={label}>
          <Icon size={21} /><span>{label}</span>
        </div>)}
        <button className="text-button" onClick={onOpenHelp}>了解如何开始<ArrowRight size={16} /></button>
      </section>
      <div className="privacy-note">
        <ShieldCheck size={19} />
        <span>记录仅保存在当前浏览器<br />摄像头预览不上传、不录像</span>
      </div>
    </aside>
  </div>;
}
