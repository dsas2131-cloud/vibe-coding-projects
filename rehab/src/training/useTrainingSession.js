import { useCallback, useEffect, useRef, useState } from 'react';
import {
  PHASE, addRep, canAddRep, createSession, finish, pause, resolveBoundary, resume, tick,
} from './session.js';

// 把一个训练会话的计时、暂停、组间休息和结算等待集中在这里：
// 界面、游戏和识别都只读取同一份状态，避免“暂停后仍然计数”或“后台继续计时”。
export default function useTrainingSession({ target, reps, rest, gameBusy = false, hidden = false }) {
  const [session, setSession] = useState(createSession);
  const [confirmedSteps, setConfirmedSteps] = useState([]);
  const sessionRef = useRef(session);
  const confirmedRef = useRef(new Set());
  sessionRef.current = session;

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.hidden) return;
      setSession(current => (current.phase === PHASE.ACTIVE || current.phase === PHASE.REST ? tick(current) : current));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // 最后一次动作的收获动画结束后再切到休息或结算，避免画面被立刻打断。
  useEffect(() => {
    if (session.pendingBoundary === null) return;
    if (gameBusy || hidden || session.phase === PHASE.PAUSED) return;
    const timer = setTimeout(() => {
      setSession(current => resolveBoundary(current, { target, rest }));
    }, 300);
    return () => clearTimeout(timer);
  }, [session.pendingBoundary, session.phase, gameBusy, hidden, target, rest]);

  const start = useCallback(() => {
    confirmedRef.current = new Set();
    setConfirmedSteps([]);
    setSession({ ...createSession(), phase: PHASE.ACTIVE });
  }, []);

  const add = useCallback(amount => {
    setSession(current => (current.phase === PHASE.ACTIVE ? addRep(current, { reps, target }, amount) : current));
  }, [reps, target]);

  // 八段锦：示范播放只负责导航；只有用户明确确认当前式才计入，同一轮同一式去重。
  const confirmStep = useCallback(step => {
    const number = Number(step);
    if (!Number.isInteger(number) || number < 1 || number > 8) return false;
    if (confirmedRef.current.has(number)) return false;
    // 组边界等待期间先不登记，避免“显示了已确认、计数却被边界拦下”的丢计。
    if (!canAddRep(sessionRef.current)) return false;
    confirmedRef.current.add(number);
    setConfirmedSteps([...confirmedRef.current].sort((a, b) => a - b));
    setSession(current => addRep(current, { reps, target }, 1));
    return true;
  }, [reps, target]);

  const pauseSession = useCallback(() => setSession(pause), []);
  const resumeSession = useCallback(() => setSession(resume), []);
  const finishSession = useCallback(() => setSession(finish), []);
  const togglePause = useCallback(() => {
    setSession(current => (current.phase === PHASE.PAUSED ? resume(current) : pause(current)));
  }, []);

  return {
    session,
    confirmedSteps,
    start,
    add,
    confirmStep,
    pause: pauseSession,
    resume: resumeSession,
    finish: finishSession,
    togglePause,
  };
}
