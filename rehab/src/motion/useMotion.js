import { useEffect, useRef, useState } from 'react';
import { MotionCounter, BilateralMotionCounter, motionConfig, sampleMotion, sampleFruitHands, sampleHandInteractions } from './rules.js';

// 本地识别：视频帧通过 ImageBitmap 交给经典 Worker。
// 暂停、后台、重复帧、视频中断都不会产生新的计数。
export default function useMotion({ stream, video, gameId, side, sensitivity, active, onRep, onReport }) {
  const [status, setStatus] = useState({ state: 'idle', ready: false, hint: '请先开启摄像头' });
  const [attempt, setAttempt] = useState(0);
  const engine = useRef(null);
  const latest = useRef({ active, onRep, onReport });
  latest.current = { active, onRep, onReport };

  useEffect(() => { engine.current?.resetCycle(); }, [active]);

  useEffect(() => {
    const config = motionConfig(gameId, sensitivity);
    if (!stream || !config) { setStatus({ state: 'idle', ready: false, hint: '请先开启摄像头' }); return; }
    if (!window.Worker || !window.createImageBitmap) {
      setStatus({ state: 'error', ready: false, hint: '当前浏览器不支持本地识别，请使用新版 Edge 或 Chrome。' });
      return;
    }
    let disposed = false, ready = false, busy = false, lastVideoTime = -1, lastSend = 0, lastResultAt = 0, raf, deadline, frameTimeout;
    const independent = side === '双侧' && ['firefly', 'flip', 'mole', 'shuttle', 'car', 'goal'].includes(gameId);
    const counter = independent ? new BilateralMotionCounter(config) : new MotionCounter(config);
    engine.current = counter;
    const worker = new Worker(import.meta.env.BASE_URL + 'mediapipe/vision-worker.js');
    setStatus({ state: 'loading', ready: false, hint: '正在加载本地动作识别模型…' });

    function fail(hint) {
      if (disposed) return;
      ready = false; busy = false; lastResultAt = 0;
      clearTimeout(frameTimeout);
      setStatus({ state: 'error', ready: false, hint });
      latest.current.onReport?.({ ready: false });
    }

    deadline = setTimeout(() => fail('模型加载超时，请重新加载识别。'), 45000);
    worker.onerror = () => fail('识别模型未能启动，请重新加载或切换手动演示。');
    worker.onmessage = ({ data }) => {
      if (disposed) return;
      if (data.type === 'ready') {
        clearTimeout(deadline);
        ready = true;
        setStatus({ state: 'searching', ready: false, hint: config.view });
        return;
      }
      if (data.type === 'error') { fail('动作识别暂时不可用，请重新加载识别。'); return; }
      if (data.type !== 'result') return;
      clearTimeout(frameTimeout);
      lastResultAt = performance.now();
      busy = false;
      const element = video.current;
      const aspect = element?.videoWidth / element?.videoHeight || 4 / 3;
      let frame = sampleMotion(gameId, data.result, { side, aspect });
      if (independent) {
        const sides = {
          left: sampleMotion(gameId, data.result, { side: '左侧', aspect }),
          right: sampleMotion(gameId, data.result, { side: '右侧', aspect }),
        };
        const valid = Object.values(sides).filter(sample => sample.valid);
        frame = { ...(valid.sort((a, b) => b.value - a.value)[0] || frame), sides, valid: latest.current.active ? valid.length > 0 : valid.length === 2 };
      }
      const interactionHands = gameId === 'fruit'
        ? sampleFruitHands(data.result, data.hands, { side, aspect })
        : config.model === 'hand' ? sampleHandInteractions(data.result, { side, aspect }) : [];
      if (gameId === 'firefly' && side === '双侧' && latest.current.active && interactionHands.length) {
        frame.valid = true;
        frame.value = Math.min(...interactionHands.map(hand => hand.grip));
      }
      if (gameId === 'fruit' && (!interactionHands.length || (side === '双侧' && !latest.current.active && interactionHands.length < 2))) {
        frame.valid = false;
        frame.hint = side === '双侧' ? '请让两只完整手掌入镜，可自由抓取两侧果子。' : '请让训练侧完整手掌入镜，张手靠近果子后握拳抓取。';
      }
      const enabled = latest.current.active && !document.hidden;
      const result = counter.update(frame, data.timestamp, enabled);
      const hint = !frame.valid ? frame.hint
        : !result.ready ? '已找到关键部位，请保持在画面内…'
        : !enabled ? '识别已就绪，可以开始训练。'
        : result.phase === 'return' ? '已到位，缓慢回到起始姿势'
        : result.phase === 'rest' ? config.rest : config.action;
      setStatus({
        state: frame.valid ? 'tracking' : 'searching',
        ready: result.ready,
        hint,
        ...result,
        signedTilt: frame.signedTilt,
        landmarks: frame.landmarks,
        handLabels: frame.handLabels,
        interactionHands,
        metric: config.metric,
        unit: config.unit,
        model: config.model,
        low: config.low,
        high: config.high,
        timestamp: data.timestamp,
      });
      latest.current.onReport?.({ ready: result.ready, angle: enabled && frame.valid ? frame.angle : null, angleLabel: config.angleLabel });
      if (result.rep && enabled) latest.current.onRep?.(result.repCount || 1);
    };
    worker.postMessage({
      type: 'init',
      model: config.model,
      trackHands: gameId === 'fruit',
      assetRoot: new URL(import.meta.env.BASE_URL + 'mediapipe', location.origin).href,
    });

    async function loop(now) {
      if (disposed) return;
      const element = video.current;
      if (lastResultAt && now - lastResultAt > 1800) {
        lastResultAt = 0;
        counter.update({ valid: false }, now, false);
        setStatus({ state: 'searching', ready: false, hint: '视频画面已中断，请检查摄像头。' });
        latest.current.onReport?.({ ready: false });
      }
      if (ready && !busy && !document.hidden && element?.readyState >= 2 && !element.paused
        && !stream.getVideoTracks()[0]?.muted && element.currentTime !== lastVideoTime && now - lastSend >= 85) {
        busy = true; lastVideoTime = element.currentTime; lastSend = now;
        try {
          const bitmap = await createImageBitmap(element, { resizeWidth: 640, resizeHeight: Math.round(640 * element.videoHeight / element.videoWidth), resizeQuality: 'low' });
          if (disposed) { bitmap.close(); return; }
          worker.postMessage({ type: 'frame', bitmap, timestamp: performance.now() }, [bitmap]);
          frameTimeout = setTimeout(() => fail('处理视频画面超时，请重新加载识别。'), 10000);
        } catch { busy = false; fail('无法读取摄像头画面，请重新连接摄像头。'); }
      }
      if (!disposed) raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);
    return () => {
      disposed = true;
      clearTimeout(deadline);
      clearTimeout(frameTimeout);
      cancelAnimationFrame(raf);
      worker.terminate();
      engine.current = null;
      latest.current.onReport?.({ ready: false });
    };
  }, [stream, video, gameId, side, sensitivity, attempt]);

  return { ...status, retry: () => setAttempt(n => n + 1) };
}
