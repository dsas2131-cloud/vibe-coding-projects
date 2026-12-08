// 训练会话的纯逻辑状态机：暂停、组间休息、截断计数和结算状态都在这里维护，
// 界面与游戏只读取这里的结果，避免“界面暂停而游戏继续得分”。
export const PHASE = {
  ACTIVE: 'active',
  PAUSED: 'paused',
  REST: 'rest',
  FINISHED: 'finished',
};

export function createSession() {
  return {
    phase: PHASE.ACTIVE,
    count: 0,
    seconds: 0,
    restLeft: 0,
    pendingBoundary: null,
    ended: false,
  };
}

export function statusFor(count, target) {
  if (count >= target) return '已完成';
  return count > 0 ? '部分完成' : '提前结束';
}

export function canAddRep(state, hidden = false) {
  return state.phase === PHASE.ACTIVE && state.pendingBoundary === null && !hidden;
}

// 本组只差一次时，双手同帧上报也必须截断到本组剩余量。
export function addRep(state, { reps, target }, amount = 1) {
  if (!canAddRep(state)) return state;
  if (!Number.isFinite(amount) || amount <= 0) return state;
  const remainingInGroup = reps - (state.count % reps);
  const credit = Math.min(remainingInGroup, Math.floor(amount));
  const count = Math.min(target, state.count + credit);
  const hitBoundary = count >= target || count % reps === 0;
  return { ...state, count, pendingBoundary: hitBoundary ? count : null };
}

// 最后一次仍持有物体或收获动画未结束时，调用方等待 gameBusy 结束后再调用本函数。
export function resolveBoundary(state, { target, rest }) {
  if (state.pendingBoundary === null) return state;
  if (state.pendingBoundary >= target) {
    return { ...state, phase: PHASE.FINISHED, ended: true, pendingBoundary: null, restLeft: 0 };
  }
  return {
    ...state,
    phase: rest > 0 ? PHASE.REST : PHASE.ACTIVE,
    restLeft: rest > 0 ? rest : 0,
    pendingBoundary: null,
  };
}

// 训练与组间休息累计计时；用户主动暂停、页面后台不增加用时。
export function tick(state) {
  if (state.phase !== PHASE.ACTIVE && state.phase !== PHASE.REST) return state;
  if (state.phase === PHASE.REST) {
    const restLeft = Math.max(0, state.restLeft - 1);
    return { ...state, seconds: state.seconds + 1, restLeft, phase: restLeft === 0 ? PHASE.ACTIVE : PHASE.REST };
  }
  return { ...state, seconds: state.seconds + 1 };
}

export function pause(state) {
  if (state.phase === PHASE.FINISHED || state.phase === PHASE.PAUSED) return state;
  return { ...state, phase: PHASE.PAUSED };
}

export function resume(state) {
  if (state.phase !== PHASE.PAUSED) return state;
  return { ...state, phase: state.restLeft > 0 ? PHASE.REST : PHASE.ACTIVE };
}

export function finish(state) {
  if (state.phase === PHASE.FINISHED) return state;
  return { ...state, phase: PHASE.FINISHED, ended: true, pendingBoundary: null };
}

export function groupNumber(state, params) {
  return Math.min(params.sets, Math.floor(state.count / params.reps) + 1);
}

export function isFinished(state) {
  return state.phase === PHASE.FINISHED || state.ended;
}
