import React, { useEffect, useRef, useState } from 'react';
import CameraVideo from '../camera/CameraVideo.jsx';
import useMotion from './useMotion.js';
import { HAND_CONNECTIONS, POSE_CONNECTIONS, motionConfig } from './rules.js';
import { coverVideoLayout } from '../camera/layout.js';
import GameWorld from '../games/GameWorld.jsx';
import { sceneGames } from '../games/engine.js';

export default function MotionView({
  stream, gameId, params, active, onRep, onReport, onReconnect,
  expanded = false, onToggleExpanded, preparing = false, gameplay = false,
  count = 0, target = 20, onGameStats, onConfirmStep, confirmedSteps = [], paused = false,
}) {
  const video = useRef(null);
  const camera = useRef(null);
  const [layout, setLayout] = useState(null);
  const [size, setSize] = useState({ width: 640, height: 480 });
  const config = motionConfig(gameId, params.sensitivity);
  const motion = useMotion({ stream, video, gameId, side: params.side, sensitivity: params.sensitivity, active, onRep, onReport });
  const connections = config.model === 'hand' ? HAND_CONNECTIONS : POSE_CONNECTIONS;
  const visible = point => config.model === 'hand' || (point.visibility ?? 1) > .55;

  useEffect(() => {
    const element = video.current, container = camera.current;
    if (!element || !container) return;
    function update() {
      setSize({ width: container.clientWidth, height: container.clientHeight });
      setLayout(coverVideoLayout(element.videoWidth, element.videoHeight, container.clientWidth, container.clientHeight));
    }
    const observer = new ResizeObserver(update);
    observer.observe(container);
    element.addEventListener('loadedmetadata', update);
    update();
    return () => { observer.disconnect(); element.removeEventListener('loadedmetadata', update); };
  }, [expanded, stream]);

  return <section className="motion-view">
    <div className={`motion-camera ${gameplay ? 'has-game' : ''} ${gameplay && sceneGames.has(gameId) ? 'scene-camera' : ''}`} ref={camera}>
      <CameraVideo stream={stream} videoRef={video} onReconnect={onReconnect} expanded={expanded} onToggleExpanded={onToggleExpanded} />
      {gameplay && <GameWorld
        gameId={gameId}
        motion={motion}
        layout={layout}
        size={size}
        params={params}
        active={active}
        count={count}
        target={target}
        onStats={onGameStats}
        onConfirmStep={onConfirmStep}
        confirmedSteps={confirmedSteps}
      />}
      <svg className="motion-skeleton" style={layout ? { inset: 'auto', ...layout } : undefined} viewBox="0 0 640 480" preserveAspectRatio="none" aria-hidden="true">
        {motion.landmarks?.map((points, index) => <g key={index}>
          {connections.map(([a, b]) => points[a] && points[b] && visible(points[a]) && visible(points[b])
            ? <line key={`${a}-${b}`} x1={(1 - points[a].x) * 640} y1={points[a].y * 480} x2={(1 - points[b].x) * 640} y2={points[b].y * 480} />
            : null)}
          {points.map((point, i) => visible(point)
            ? <circle key={i} cx={(1 - point.x) * 640} cy={point.y * 480} r="4" />
            : null)}
        </g>)}
      </svg>
    </div>
    <div className={`motion-feedback ${motion.ready ? 'is-ready' : ''}`}>
      <div className="motion-state" role="status"><span className="status-dot" /><strong>{motion.state === 'loading' ? '加载识别模型' : motion.state === 'error' ? '识别未就绪' : motion.ready ? '动作识别就绪' : '寻找训练部位'}</strong></div>
      <p>{motion.hint}</p>
      {motion.state === 'error' && <button className="outline" onClick={motion.retry}>重新加载识别</button>}
      {preparing
        ? <div className="motion-meter"><span>识别准备<b>{motion.readiness || 0}%</b></span><progress max="100" value={motion.readiness || 0} aria-label="识别准备进度" /></div>
        : motion.ready && Number.isFinite(motion.value) && <div className="motion-meter"><span>{config.metric}<b>{gameId === 'flip' ? (motion.value > 0 ? '手心' : '手背') : Math.round(motion.value * 10) / 10}{config.unit}</b></span><progress max="100" value={motion.progress} aria-label="当前动作进度" /></div>}
      {paused && <p className="motion-paused">已暂停，动作不会计数。</p>}
    </div>
    <p className="motion-limit">骨架与角度仅供动作计数参考，不用于诊断或判断动作是否安全。请在舒适范围内活动。</p>
  </section>;
}
