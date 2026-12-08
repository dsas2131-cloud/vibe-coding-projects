import React from 'react';
import { GameCover } from '../games/art.jsx';
import { duration } from '../data/catalog.js';
import { recordScoreText } from '../storage/store.js';

export default function RecordDialog({ record, onClose }) {
  const rows = [
    ['训练内容', record.movement],
    ['完成数量', `${record.count} / ${record.target} ${record.unit || '次'}`],
    ['活动用时', duration(record.seconds)],
    ['游戏收获', recordScoreText(record)],
    ['训练感受', record.feeling],
    ['不适情况', record.discomfort],
    ['记录来源', record.source === 'plan' ? '我的计划' : '自主体验'],
    ['记录方式', record.mode],
  ];
  if (Number.isFinite(record.maxAngle)) rows.push(['最大参考角度', `${record.maxAngle}°（${record.angleLabel || '图像参考角度'}）`]);
  if (Array.isArray(record.baduanSteps) && record.baduanSteps.length) rows.push(['已确认完成', `${record.baduanSteps.join('、')} 式（共 ${record.baduanSteps.length} 式）`]);

  return <>
    <div className="record-detail">
      <GameCover type={record.gameId} />
      <h3>{record.name}</h3>
      <p>{record.date} {record.time} · {record.side}</p>
      <span className={`badge ${record.status === '已完成' ? 'done' : ''}`}>{record.status}</span>
    </div>
    <dl className="detail-list">
      {rows.map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}
    </dl>
    <p className="section-note">{record.mode === '摄像头识别'
      ? '图像角度受机位和遮挡影响，仅供活动参考，不作康复评估。'
      : '手动计数不代表动作质量或康复评估，本次没有关节角度数据。'}</p>
    <div className="modal-actions"><button className="primary" onClick={onClose}>完成</button></div>
  </>;
}
