import React, { useEffect, useRef, useState } from 'react';
import { Accessibility, Play, RotateCcw, Maximize, Minimize } from 'lucide-react';
import { isDarkFrame, playCameraVideo } from './request.js';

export default function CameraVideo({ stream, guide = false, onReconnect, videoRef, expanded = false, onToggleExpanded }) {
  const internalVideo = useRef(null);
  const video = videoRef || internalVideo;
  const resume = useRef(null);
  const [status, setStatus] = useState('starting');
  const [dark, setDark] = useState(false);
  const [failure, setFailure] = useState('');
  const [showGuide, setShowGuide] = useState(guide);
  useEffect(() => {
    const element = video.current;
    if (!element) return;
    let disposed = false, darkSamples = 0, frameId;
    let gotFrame = false;
    let lastFrameAt = Date.now(), previousTime = -1;
    const started = Date.now();
    const track = stream.getVideoTracks()[0];
    const canvas = document.createElement('canvas');
    canvas.width = 32; canvas.height = 24;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    setStatus('starting'); setDark(false); setFailure('');

    function receivedFrame() {
      if (disposed) return;
      gotFrame = true; lastFrameAt = Date.now();
      setStatus('playing');
      if (element.requestVideoFrameCallback) frameId = element.requestVideoFrameCallback(receivedFrame);
    }
    if (element.requestVideoFrameCallback) frameId = element.requestVideoFrameCallback(receivedFrame);

    async function play() {
      setStatus('starting'); setFailure('');
      try { await playCameraVideo(element, stream); }
      catch (error) {
        if (disposed || error.name === 'AbortError') return;
        setStatus(error.name === 'NotAllowedError' ? 'blocked' : 'failed');
        setFailure(error.name || 'PLAYBACK_ERROR');
      }
    }
    resume.current = play;
    play();
    const timer = setInterval(() => {
      if (disposed) return;
      if (!element.requestVideoFrameCallback && element.readyState >= 2 && !element.paused && element.currentTime !== previousTime) {
        previousTime = element.currentTime; receivedFrame();
      }
      if (track?.muted) { setStatus('muted'); setDark(false); return; }
      if (Date.now() - started > 7000 && (!gotFrame || Date.now() - lastFrameAt > 7000)) {
        setStatus(current => ['blocked', 'failed'].includes(current) ? current : 'stalled');
        setDark(false); return;
      }
      if (!gotFrame || element.paused || element.readyState < 2 || !context) return;
      try {
        context.drawImage(element, 0, 0, 32, 24);
        darkSamples = isDarkFrame(context.getImageData(0, 0, 32, 24).data) ? darkSamples + 1 : 0;
        setDark(darkSamples >= 4);
      } catch { /* 像素检查不可用时，预览仍需正常工作。 */ }
    }, 1000);
    return () => {
      disposed = true; clearInterval(timer);
      if (frameId !== undefined) element.cancelVideoFrameCallback?.(frameId);
      element.pause(); element.srcObject = null; resume.current = null;
    };
  }, [stream, video]);
  const message = status === 'starting' ? '正在等待第一帧画面…'
    : status === 'blocked' ? '浏览器暂停了视频播放，请点击播放。'
    : status === 'muted' ? '摄像头已连接，但设备暂未提供画面。'
    : status === 'stalled' ? '摄像头已连接，但尚未收到持续的视频画面。'
    : status === 'failed' ? '视频未能开始播放，请重试。'
    : dark ? '正在接收视频，但画面持续接近全黑。请检查镜头挡板、摄像头开关和光线。'
    : '正在接收摄像头画面';
  const problem = ['blocked', 'muted', 'stalled', 'failed'].includes(status);
  return <>
    <video ref={video} autoPlay muted playsInline aria-label="摄像头实时预览" />
    {onToggleExpanded && <button className="camera-expand-button" aria-pressed={expanded} onClick={onToggleExpanded}>{expanded ? <Minimize size={19} /> : <Maximize size={19} />}<span>{expanded ? '退出全屏' : '全屏画面'}</span></button>}
    {showGuide && status === 'playing' && !dark && <div className="video-guide"><Accessibility /><span>请让训练部位完整进入画面</span></div>}
    <div className={`camera-video-status ${problem || dark ? 'has-problem' : ''}`} aria-live="polite">
      <p>{message}</p>
      {status === 'blocked' && <button className="outline" onClick={() => resume.current?.()}><Play size={16} />播放画面</button>}
      {(problem || dark) && onReconnect && <button className="outline" onClick={onReconnect}><RotateCcw size={16} />重新连接</button>}
      {guide && <button className="camera-guide-toggle" onClick={() => setShowGuide(value => !value)}>{showGuide ? '隐藏取景提示' : '显示取景提示'}</button>}
      {problem && <details><summary>查看播放状态</summary><span>状态：{status}{failure ? ` · ${failure}` : ''}</span></details>}
    </div>
  </>;
}
