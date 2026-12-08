import React from 'react';
import { Search, X } from 'lucide-react';
import { GameCover } from '../games/art.jsx';
import { categories } from '../data/catalog.js';

export default function GamesPage({ games, category, search, onCategory, onSearch, onDetail, onStart }) {
  const filtered = games.filter(game => (!category || game.category === category)
    && (!search || `${game.name}${game.movement}`.includes(search)));

  return <>
    <div className="page-intro">
      <div>
        <div className="eyebrow">找到适合今天的活动</div>
        <h1>游戏训练</h1>
        <p>选一个小游戏，从舒适的小动作开始。</p>
      </div>
      <span className="subtle-label">17 个小游戏 · 5 类活动</span>
    </div>
    <div className="game-toolbar">
      <label className="search">
        <Search size={21} />
        <input
          aria-label="搜索游戏名称或训练动作"
          placeholder="搜索游戏或训练动作"
          value={search}
          onChange={event => onSearch(event.target.value)}
        />
        {search && <button type="button" aria-label="清除搜索" onClick={() => onSearch('')}><X size={18} /></button>}
      </label>
      <div className="filters" aria-label="按训练部位筛选">
        {categories.map((name, index) => <button
          key={name}
          aria-pressed={category === index}
          className={category === index ? 'selected' : ''}
          onClick={() => onCategory(index)}
        >{name}{!index && <span>17</span>}</button>)}
      </div>
    </div>
    <div className="results-meta" role="status">
      <span>{categories[category]}{search ? ` · “${search}”` : ''}</span>
      <span>{filtered.length} 个游戏</span>
    </div>
    {filtered.length ? <div className="game-grid">
      {filtered.map(game => <article className="game-card panel" key={game.id}>
        <div className="game-art"><GameCover type={game.id} /></div>
        <div className="game-copy">
          <h2>{game.name}</h2>
          <p>{game.movement}</p>
          <span className="tag">{game.posture}</span>
        </div>
        <div className="card-actions">
          <button className="outline" onClick={() => onDetail(game)}>详情</button>
          <button className="primary" onClick={() => onStart(game)}>开始训练</button>
        </div>
      </article>)}
    </div> : <section className="empty-state">
      <Search />
      <h2>没有找到相关游戏</h2>
      <p>试试“抬臂”“翻转”，或查看全部游戏。</p>
      <button className="outline" onClick={() => { onSearch(''); onCategory(0); }}>查看全部游戏</button>
    </section>}
  </>;
}
