import React from 'react';
import {
  ArrowLeft, Camera, Play, RefreshCw, Settings2, ShieldCheck,
} from 'lucide-react';
import MotionView from '../motion/MotionView.jsx';
import CameraVideo from '../camera/CameraVideo.jsx';
import { deviceLabel } from '../camera/devices.js';
import { targetOf } from '../data/catalog.js';

export default function PreparePanel({
  game, params, recognition, mode, onModeChange, motionReady, onReport,
  stream, cameraState, cameraError, devices, deviceId,
  onSelectDevice, onRefreshDevices, onOpenCamera, onStopCamera,
  expanded, onToggleExpanded, safe, onSafeChange, onStart, onBack,
  onEditParams, onSensitivityChange, onCopyAddress,
}) {
  const isBaduan = game.id === 'baduan';
  const needsCamera = mode === 'camera';
  const canStart = safe && (!needsCamera || (Boolean(stream) && motionReady));
  const target = targetOf(params);
  const startHint = !safe ? '请先确认设备与活动环境已准备好。'
    : !needsCamera ? (isBaduan ? '准备完成，可以开始八段锦跟练。' : '准备完成，可以开始手动演示。')
    : !stream ? '请先开启摄像头。'
    : !motionReady ? '请按取景说明调整位置，识别准备达到 100% 后再开始。'
    : '识别准备已达 100%，点击开始进入训练。';

  return <>
    <div className="parameter-summary">
      <div>
        <b>{params.side} · {game.posture}</b>
        <p>{isBaduan ? '八式顺序跟练 · 每式由你确认完成' : `${params.reps} 次 × ${params.sets} 组 · 组间休息 ${params.rest} 秒 · 目标 ${target} ${game.unit}`}</p>
      </div>
      <button className="text-button" onClick={onEditParams}><Settings2 size={18} />调整参数</button>
    </div>

    {game.supportsCamera ? <fieldset className="mode-selector">
      <legend>训练方式</legend>
      <div className="choice-row">
        <button className={mode === 'camera' ? 'selected' : ''} aria-pressed={mode === 'camera'} onClick={() => onModeChange('camera')}>摄像头自动计数</button>
        <button className={mode === 'manual' ? 'selected' : ''} aria-pressed={mode === 'manual'} onClick={() => onModeChange('manual')}>手动演示</button>
      </div>
    </fieldset> : <div className="notice">
      {isBaduan ? '八段锦按八式顺序示范，示范只推进导航；点击“我已完成这一式”才记录完成，同一式不会重复累计。不提供动作识别或姿态评分。' : '此项目暂未开放自动计数，请使用手动演示。'}
    </div>}

    {needsCamera && recognition && <>
      <p className="recognition-view">{recognition.view}</p>
      <label className="sensitivity-select">识别幅度
        <select value={params.sensitivity || 'gentle'} onChange={event => onSensitivityChange(event.target.value)}>
          <option value="gentle">小幅活动</option>
          <option value="standard">标准活动</option>
        </select>
      </label>
    </>}

    <div className="notice preparation-notice">
      <strong>{needsCamera ? '动作在本机识别' : '当前为手动演示'}</strong>
      <p>{needsCamera
        ? '开启摄像头后会显示实时骨架。回到起始姿势后才计为一个完整动作；暂停、遮挡或切到后台时不会计数。'
        : isBaduan
          ? '示范播放只推进到下一式，不自动生成完成记录；只有你点击“我已完成这一式”才计入。'
          : '通过按钮记录完成次数，不会自动识别动作；手动演示记录不包含关节角度。'}</p>
    </div>

    <div className="camera-preparation">
      <div className="camera-heading">
        <h3>摄像头预览 <span className="tag">{needsCamera ? '自动计数必需' : '可选'}</span></h3>
        {stream && <button className="text-button" onClick={onStopCamera}>关闭摄像头</button>}
      </div>
      <div className="camera-device-tools">
        <label className="camera-device-select">使用的摄像头
          <select
            value={deviceId}
            disabled={cameraState === 'loading'}
            onChange={event => onSelectDevice(event.target.value)}
          >
            {!devices.some(device => device.deviceId === deviceId) && <option value="">系统默认（优先实体摄像头）</option>}
            {devices.map((device, index) => <option key={device.deviceId || index} value={device.deviceId}>{deviceLabel(device, index)}</option>)}
          </select>
        </label>
        <button className="text-button" disabled={cameraState === 'loading'} onClick={onRefreshDevices}>
          <RefreshCw size={15} />刷新设备列表
        </button>
      </div>
      <p className="camera-device-hint">请选择 HD Webcam 等实体摄像头；WebcastMate VirtualCamera 是直播软件提供的虚拟设备。</p>
      <div className={`camera-preview ${needsCamera && stream ? 'with-recognition' : ''}`}>
        {stream ? (needsCamera && recognition
          ? <MotionView
              stream={stream}
              gameId={game.id}
              params={params}
              active={false}
              preparing
              onReport={onReport}
              onReconnect={onOpenCamera}
              expanded={expanded}
              onToggleExpanded={onToggleExpanded}
              paused={false}
            />
          : <CameraVideo stream={stream} guide onReconnect={onOpenCamera} expanded={expanded} onToggleExpanded={onToggleExpanded} />)
          : <>
            <Camera size={35} />
            <p>{cameraState === 'loading' ? '等待浏览器授权…' : '查看自己的摆位与活动范围'}</p>
            <button
              className="outline"
              disabled={cameraState === 'loading' || cameraError?.retry === false}
              onClick={onOpenCamera}
            >
              {cameraError?.retry === false ? '当前窗口无法开启' : cameraState === 'error' ? '重新尝试' : '开启摄像头'}
            </button>
            {cameraState === 'loading' && <button className="text-button" onClick={onStopCamera}>取消等待</button>}
          </>}
      </div>
      {cameraError && <div className="camera-error" role="alert">
        <strong>{cameraError.title}</strong>
        {cameraError.deviceLabel && <p>本次尝试设备：{cameraError.deviceLabel}</p>}
        <ol>{cameraError.steps.map(text => <li key={text}>{text}</li>)}</ol>
        {cameraError.copyAddress && <div className="camera-address">
          <label>当前页面地址
            <input aria-label="当前页面地址" value={location.href} readOnly onFocus={event => event.target.select()} />
          </label>
          <button className="outline" onClick={onCopyAddress}>复制地址</button>
        </div>}
        <details><summary>查看错误信息</summary><code>{cameraError.code}</code>{cameraError.detail && <p className="camera-error-detail">{cameraError.detail}</p>}</details>
        <p>也可以先不使用摄像头，改用下方的手动演示。</p>
      </div>}
    </div>
    <p className="privacy-inline"><ShieldCheck size={16} />画面仅在本机预览与识别，不上传、不录像。</p>
    <p>坐姿请让上半身和手腕入镜；下肢动作要拍清膝盖和双脚。自动计数不判断动作质量或安全。</p>
    <div className="preparation-actions">
      <label className="safety-check">
        <input type="checkbox" checked={safe} onChange={event => onSafeChange(event.target.checked)} />
        <span>{game.posture === '坐姿' ? '座椅和设备已放稳，活动范围内没有障碍物。' : '已扶好稳固椅背，设备放稳，家属可在旁协助。'}</span>
      </label>
      <p className="start-hint" role="status">{startHint}</p>
      <div className="modal-actions">
        <button className="outline" onClick={onBack}><ArrowLeft size={17} />上一步</button>
        <button className="primary" disabled={!canStart} onClick={onStart}>{mode === 'camera' ? '开始自动计数' : isBaduan ? '开始八段锦跟练' : '开始手动演示'}<Play size={17} /></button>
      </div>
    </div>
  </>;
}
