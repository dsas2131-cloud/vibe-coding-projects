import React, { useEffect, useRef, useState } from 'react';
import Modal from './Modal.jsx';
import GameDetail from './GameDetail.jsx';
import PreparePanel from './PreparePanel.jsx';
import ParameterEditor from './ParameterEditor.jsx';
import TrainingPanel from './TrainingPanel.jsx';
import FinishPanel from './FinishPanel.jsx';
import useCamera from '../camera/useCamera.js';
import useTrainingSession from '../training/useTrainingSession.js';
import { PHASE } from '../training/session.js';
import { motionConfig } from '../motion/rules.js';
import { normalizeParams, targetOf } from '../data/catalog.js';

function usePageHidden() {
  const [hidden, setHidden] = useState(() => document.hidden);
  useEffect(() => {
    const change = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', change);
    return () => document.removeEventListener('visibilitychange', change);
  }, []);
  return hidden;
}

export default function GameFlow({ game, initialStep = 'detail', source = 'free', initialParams, onClose, onSaveParams, onSaveRecord, notify }) {
  const [step, setStep] = useState(initialStep === 'prepare' ? 'prepare' : 'detail');
  const [params, setParams] = useState(() => normalizeParams(initialParams, game.id));
  const [mode, setMode] = useState(game.supportsCamera ? 'camera' : 'manual');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(params);
  const [motionReady, setMotionReady] = useState(false);
  const [safe, setSafe] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [feeling, setFeeling] = useState('刚好');
  const [discomfort, setDiscomfort] = useState('无不适');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [gameBusy, setGameBusy] = useState(false);

  const dialog = useRef(null);
  const motionStats = useRef({ maxAngle: null, angleLabel: null });
  const gameStats = useRef({ score: 0 });
  const nativeFullscreen = useRef(false);
  const hidden = usePageHidden();
  const camera = useCamera();
  const recognition = game.supportsCamera ? motionConfig(game.id, params.sensitivity) : null;
  const target = targetOf(params);

  const sessionApi = useTrainingSession({
    target, reps: params.reps, rest: params.rest, gameBusy, hidden,
  });
  const { session, confirmedSteps } = sessionApi;
  const paused = session.phase === PHASE.PAUSED;
  const resting = session.phase === PHASE.REST;
  const active = session.phase === PHASE.ACTIVE && !hidden;

  useEffect(() => {
    if (step === 'training' && session.phase === PHASE.FINISHED) {
      camera.stop();
      leaveExpanded();
      setStep('finish');
    }
  }, [step, session.phase]);

  useEffect(() => {
    const change = () => {
      const native = document.fullscreenElement === dialog.current;
      if (nativeFullscreen.current && !native) setExpanded(false);
      nativeFullscreen.current = native;
    };
    document.addEventListener('fullscreenchange', change);
    return () => document.removeEventListener('fullscreenchange', change);
  }, []);

  useEffect(() => {
    if (mode === 'camera' && !camera.stream && expanded) leaveExpanded();
  }, [camera.stream, mode, expanded]);

  function enterExpanded() {
    setExpanded(true);
    if (!document.fullscreenElement) dialog.current?.requestFullscreen?.().catch(() => {});
  }

  function leaveExpanded() {
    setExpanded(false);
    if (document.fullscreenElement === dialog.current) document.exitFullscreen?.().catch(() => {});
  }

  function toggleExpanded() {
    if (expanded) leaveExpanded();
    else enterExpanded();
  }

  function reportMotion(report) {
    setMotionReady(Boolean(report.ready));
    if (Number.isFinite(report.angle)) {
      motionStats.current.maxAngle = Math.max(motionStats.current.maxAngle ?? 0, report.angle);
      motionStats.current.angleLabel = report.angleLabel || motionStats.current.angleLabel;
    }
  }

  function reportGame(stats) {
    gameStats.current = { ...gameStats.current, ...stats };
    setGameBusy(Boolean(stats.busy || stats.held));
  }

  function changeMode(next) {
    if (next === 'camera' && !game.supportsCamera) return;
    setMode(next);
    setMotionReady(false);
  }

  function changeSensitivity(value) {
    const next = { ...params, sensitivity: value };
    setParams(next);
    setMotionReady(false);
    onSaveParams?.(game.id, next);
  }

  function saveParams() {
    const next = normalizeParams(draft, game.id);
    setParams(next);
    setEditing(false);
    setMotionReady(false);
    onSaveParams?.(game.id, next);
  }

  function start() {
    if (!safe) return;
    if (mode === 'camera' && (!camera.stream || !motionReady)) return;
    if (mode === 'manual' && camera.stream) camera.stop();
    motionStats.current = { maxAngle: null, angleLabel: null };
    gameStats.current = { score: 0 };
    setGameBusy(false);
    setSaveError('');
    setFeeling('刚好');
    setDiscomfort('无不适');
    sessionApi.start();
    setStep('training');
    if (mode === 'camera' && camera.stream) enterExpanded();
  }

  function endTraining() {
    if (step !== 'training') return;
    if (session.phase !== PHASE.FINISHED) sessionApi.finish();
    else setStep('finish');
  }

  function close() {
    camera.stop();
    leaveExpanded();
    onClose();
  }

  function requestClose() {
    if (step === 'training') endTraining();
    else close();
  }

  function handleEscape() {
    if (step === 'training') {
      if (expanded) { leaveExpanded(); return; }
      sessionApi.togglePause();
      return;
    }
    if (step === 'finish') return;
    close();
  }

  function discard() {
    camera.stop();
    onClose();
  }

  async function saveRecord() {
    if (saving) return;
    setSaving(true);
    setSaveError('');
    const angle = mode === 'camera' ? motionStats.current.maxAngle : null;
    const result = await onSaveRecord({
      game,
      params,
      count: session.count,
      target,
      seconds: session.seconds,
      feeling,
      discomfort,
      source,
      mode: mode === 'camera' ? '摄像头识别' : '手动演示',
      gameScore: gameStats.current.score || 0,
      gameMetric: game.id === 'cloud' ? 'glass-cleaning' : undefined,
      maxAngle: angle,
      angleLabel: angle === null ? null : motionStats.current.angleLabel,
      baduanSteps: game.id === 'baduan' ? confirmedSteps : undefined,
    });
    if (!result?.ok) {
      setSaving(false);
      setSaveError(result?.message || '记录没有保存，请重试。');
    }
  }

  const heading = step === 'training' ? '训练进行中' : step === 'finish' ? '训练结果' : game.movement;

  return <Modal
    ref={dialog}
    title={game.name}
    eyebrow={heading}
    onClose={requestClose}
    onEscape={handleEscape}
    training={step === 'training'}
    expanded={expanded}
    closeLabel={step === 'training' ? '结束本次训练' : '关闭弹窗'}
  >
    {editing
      ? <ParameterEditor
          game={game}
          draft={draft}
          setDraft={setDraft}
          onSave={saveParams}
          onCancel={() => setEditing(false)}
        />
      : step === 'detail'
        ? <GameDetail
            game={game}
            params={params}
            onNext={() => setStep('prepare')}
            onClose={close}
          />
        : step === 'prepare'
          ? <PreparePanel
              game={game}
              params={params}
              recognition={recognition}
              mode={mode}
              onModeChange={changeMode}
              motionReady={motionReady}
              onReport={reportMotion}
              stream={camera.stream}
              cameraState={camera.state}
              cameraError={camera.error}
              devices={camera.devices}
              deviceId={camera.deviceId}
              onSelectDevice={(id) => { setMotionReady(false); camera.selectDevice(id); }}
              onRefreshDevices={camera.refreshDevices}
              onOpenCamera={camera.open}
              onStopCamera={() => { setMotionReady(false); camera.stop(); }}
              expanded={expanded}
              onToggleExpanded={toggleExpanded}
              safe={safe}
              onSafeChange={setSafe}
              onStart={start}
              onBack={() => { leaveExpanded(); camera.stop(); setStep('detail'); }}
              onEditParams={() => { setDraft({ ...params }); setEditing(true); }}
              onSensitivityChange={changeSensitivity}
              onCopyAddress={async () => {
                try {
                  await navigator.clipboard.writeText(location.href);
                  notify?.('地址已复制，请在 Edge 或 Chrome 中打开');
                } catch {
                  notify?.('请选中上方页面地址，手动复制');
                }
              }}
            />
          : step === 'training'
            ? <TrainingPanel
                game={game}
                params={params}
                mode={mode}
                stream={camera.stream}
                session={session}
                active={active}
                hidden={hidden}
                paused={paused}
                resting={resting}
                onRep={sessionApi.add}
                onReport={reportMotion}
                onReconnect={camera.open}
                expanded={expanded}
                onToggleExpanded={toggleExpanded}
                onGameStats={reportGame}
                onConfirmStep={sessionApi.confirmStep}
                confirmedSteps={confirmedSteps}
                onTogglePause={sessionApi.togglePause}
                onFinish={endTraining}
                cameraError={camera.error}
              />
            : <>
                <FinishPanel
                  game={game}
                  mode={mode}
                  count={session.count}
                  target={target}
                  seconds={session.seconds}
                  score={gameStats.current.score || 0}
                  maxAngle={motionStats.current.maxAngle}
                  angleLabel={motionStats.current.angleLabel}
                  feeling={feeling}
                  setFeeling={setFeeling}
                  discomfort={discomfort}
                  setDiscomfort={setDiscomfort}
                  onSave={saveRecord}
                  onDiscard={discard}
                  saving={saving}
                />
                {saveError && <p className="notice" role="alert">{saveError}</p>}
              </>}
  </Modal>;
}
