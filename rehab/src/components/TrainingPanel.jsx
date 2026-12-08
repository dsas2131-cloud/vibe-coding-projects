import React from 'react';
import { Pause, Play, Plus } from 'lucide-react';
import MotionView from '../motion/MotionView.jsx';
import GameWorld from '../games/GameWorld.jsx';
import { PHASE, groupNumber } from '../training/session.js';
import { duration } from '../data/catalog.js';

export default function TrainingPanel({
  game, params, mode, stream, session, active, hidden, paused, resting,
  onRep, onReport, onReconnect, expanded, onToggleExpanded, onGameStats,
  onConfirmStep, confirmedSteps, onTogglePause, onFinish, cameraError,
}) {
  const target = params.reps * params.sets;
  const group = groupNumber(session, params);
  const instruction = hidden ? '页面已切到后台，动作与计时都不会继续；返回后继续训练。'
    : paused ? '已暂停，动作不会计数。'
    : resting ? `这一组完成了，休息 ${session.restLeft} 秒后继续。`
    : session.pendingBoundary !== null ? (game.id === 'baduan' ? '本式已记录，示范播放结束后进入下一式。' : '本组已完成，正在等待游戏动画结束。')
    : game.instruction;

  return <>
    <div className="training-status">
      <span className="tag">{mode === 'camera' ? '摄像头自动计数' : game.id === 'baduan' ? '八段锦手动跟练' : '手动演示'}</span>
      <span>{duration(session.seconds)}</span>
      <span>{game.id === 'baduan' ? `已确认 ${confirmedSteps.length} / 8 式` : `第 ${group} / ${params.sets} 组`}</span>
    </div>

    {mode === 'camera'
      ? (stream
        ? <MotionView
            stream={stream}
            gameId={game.id}
            params={params}
            active={active}
            onRep={onRep}
            onReport={onReport}
            onReconnect={onReconnect}
            expanded={expanded}
            onToggleExpanded={onToggleExpanded}
            gameplay
            count={session.count}
            target={target}
            onGameStats={onGameStats}
            paused={paused || resting || session.pendingBoundary !== null}
          />
        : <div className="notice" role="alert">
            <p>摄像头已断开，自动计数已停止。</p>
            {cameraError && <p>{cameraError.title}</p>}
            <button className="outline" onClick={onReconnect}>重新连接摄像头</button>
          </div>)
      : <div className="manual-game">
          <GameWorld
            key={`${game.id}-${params.side}`}
            gameId={game.id}
            manual
            params={params}
            active={active}
            count={session.count}
            target={target}
            onStats={onGameStats}
            onConfirmStep={onConfirmStep}
            confirmedSteps={confirmedSteps}
          />
        </div>}

    {mode === 'camera' && <div className="auto-rep-count">
      <strong>{session.count}</strong>
      <span>/ {target} {game.unit}</span>
      <small>回到起始姿势后，自动记录一次</small>
    </div>}

    <progress value={session.count} max={target} aria-label={`训练完成进度：${session.count} / ${target} ${game.unit}`} />
    <p className="training-instruction" aria-live="polite">{instruction}</p>

    <div className="training-controls">
      <button className="outline" onClick={onTogglePause}>{session.phase === PHASE.PAUSED ? <Play size={18} /> : <Pause size={18} />}{session.phase === PHASE.PAUSED ? '继续训练' : '暂停休息'}</button>
      {mode === 'manual' ? (game.id === 'baduan'
        ? <span className="auto-count-note">在示范中点“我已完成这一式”确认，当前已确认 {confirmedSteps.length} / 8 式</span>
        : <button className="primary" disabled={!active || session.pendingBoundary !== null} onClick={() => onRep(1)}><Plus size={18} />完成一次动作</button>)
        : <span className="auto-count-note">{!stream ? '等待摄像头连接' : paused || resting ? '计数已暂停' : '摄像头自动计数中'}</span>}
    </div>

    <button className="stop-button" onClick={onFinish}>结束并记录感受</button>
    <p className="section-note">{mode === 'camera'
      ? '关键部位离开画面时停止计数。不要为了触发计数而勉强增加动作幅度；暂停或切到后台不会累计动作与用时。'
      : game.id === 'baduan'
        ? '示范播放只推进导航；确认完成才计入，同一式不能重复。回看和切换示范不会新增完成量。'
        : '按一次按钮记录一个完整动作；手动演示不会自动识别动作，也不会生成关节角度。'}</p>
  </>;
}
