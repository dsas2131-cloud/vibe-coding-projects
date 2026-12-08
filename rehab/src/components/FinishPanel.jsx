import React from 'react';
import { Sprite } from '../games/art.jsx';
import { duration, scoreMeta, scoreText } from '../data/catalog.js';

export default function FinishPanel({
  game, mode, count, target, seconds, score, maxAngle, angleLabel,
  feeling, setFeeling, discomfort, setDiscomfort, onSave, onDiscard, saving,
}) {
  const complete = count >= target;
  const meta = scoreMeta(game.id);
  return <>
    <div className="finish-heading">
      <svg className="finish-medal" width="110" height="110" viewBox="0 0 110 110" aria-hidden="true"><Sprite type="medal" x={55} y={55} size={105} /></svg>
      <h3>{complete ? '完成了，给自己一点鼓励' : '今天的活动，也值得记录'}</h3>
      <p>完成 {count} / {target} {game.unit} · 用时 {duration(seconds)}</p>
      <p>{meta.label}：{scoreText(game.id, score)}</p>
      <span className="tag">{mode === 'camera' ? '摄像头识别 · 自动计数' : '手动演示 · 非动作识别记录'}</span>
      {mode === 'camera' && Number.isFinite(maxAngle) && <p>最大参考角度：{Math.round(maxAngle)}°（{angleLabel || '图像参考角度'}）</p>}
    </div>
    <fieldset>
      <legend>这次训练感觉怎么样？</legend>
      <div className="choice-row">{['轻松', '刚好', '有点累'].map(value => <button key={value} className={feeling === value ? 'selected' : ''} aria-pressed={feeling === value} onClick={() => setFeeling(value)}>{value}</button>)}</div>
    </fieldset>
    <fieldset>
      <legend>有没有不适？</legend>
      <div className="choice-row">{['无不适', '有不适，已停止'].map(value => <button key={value} className={discomfort === value ? 'selected' : ''} aria-pressed={discomfort === value} onClick={() => setDiscomfort(value)}>{value}</button>)}</div>
    </fieldset>
    {discomfort !== '无不适' && <p className="notice">请暂停后续训练，必要时联系专业人员。</p>}
    <p className="section-note">保存后记录只存在当前浏览器；手动演示记录不会包含识别角度。</p>
    <div className="modal-actions">
      <button className="outline" onClick={onDiscard} disabled={saving}>暂不保存</button>
      <button className="primary" onClick={onSave} disabled={saving}>{saving ? '正在保存…' : '保存训练记录'}</button>
    </div>
  </>;
}
