import React from 'react';
import { ArrowRight, Camera, Hand, Settings2 } from 'lucide-react';
import { GameCover } from '../games/art.jsx';
import { allowedSides } from '../motion/rules.js';
import { targetOf } from '../data/catalog.js';

export default function GameDetail({ game, params, onNext, onClose }) {
  const isBaduan = game.id === 'baduan';
  return <>
    <div className="detail-art"><GameCover type={game.id} /><span className="tag">{game.posture}</span></div>
    <div className="detail-meta">
      <span className="tag"><Hand size={14} />{game.categoryName}</span>
      <span className="tag"><Camera size={14} />{game.supportsCamera ? '支持摄像头识别' : '手动跟练'}</span>
      <span className="tag"><Settings2 size={14} />{isBaduan ? '八式 · 四阶段' : `${params.reps} 次 × ${params.sets} 组`}</span>
    </div>
    <h3>怎么玩</h3>
    <p>{game.detail}</p>
    <h3>镜头站位</h3>
    <p>{game.cameraView || '此项目不需要摄像头，按屏幕提示跟练即可。'}</p>
    <h3>动作提醒</h3>
    <p>保持自然呼吸，缓慢完成动作，不追求速度或幅度。站姿练习请扶稳椅背，并请家属在旁协助。</p>
    <p className="section-note">
      训练侧：{allowedSides(game.id).join(' / ')}。左右按本人身体定义，不按镜像画面猜测。
      {isBaduan ? ' 八段锦为手动跟练，不提供姿态评分。' : ` 本次目标：${targetOf(params)} ${game.unit}。`}
    </p>
    {game.id === 'bridge' && <p className="notice">请在家属或专业人员陪同下扶椅原地站立；屏幕里的小人过桥，你不需要实际行走。</p>}
    {game.posture === '站姿' && game.id !== 'bridge' && <p className="notice">站姿项目请先扶稳椅背或稳固支撑，并让家属在旁协助。</p>}
    <div className="modal-actions">
      <button className="outline" onClick={onClose}>关闭</button>
      <button className="primary" onClick={onNext}>下一步：训练准备<ArrowRight size={17} /></button>
    </div>
  </>;
}
