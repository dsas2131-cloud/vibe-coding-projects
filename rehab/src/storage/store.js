import { defaultParams, gameById, localDate, normalizeParams, scoreText } from '../data/catalog.js';
import { statusFor } from '../training/session.js';

export const KEYS = {
  large: 'rehab-large',
  plan: 'rehab-plan',
  records: 'rehab-records',
  params: 'rehab-params-v1',
};

const STATUSES = new Set(['已完成', '部分完成', '提前结束']);
const SIDES = new Set(['左侧', '右侧', '双侧']);
const MODES = new Set(['摄像头识别', '手动演示']);
const FEELINGS = new Set(['轻松', '刚好', '有点累']);
const DISCOMFORTS = new Set(['无不适', '有不适，已停止']);

export function readJSON(storage, key, fallback) {
  try {
    if (!storage) return { value: fallback, error: { key, message: '当前浏览器不支持本地存储，本次记录只能在当前页面保留。' } };
    const raw = storage.getItem(key);
    if (raw === null) return { value: fallback, error: null };
    return { value: JSON.parse(raw), error: null };
  } catch (error) {
    return {
      value: fallback,
      error: {
        key,
        message: '本地数据读取失败，已使用默认内容，原有数据未被修改。',
        detail: String(error?.name || '') + (error?.message ? `：${error.message}` : ''),
      },
    };
  }
}

export function writeJSON(storage, key, value) {
  try {
    if (!storage) return { ok: false, error: { key, message: '当前浏览器不支持本地存储，记录无法保存。' } };
    storage.setItem(key, JSON.stringify(value));
    return { ok: true, error: null };
  } catch (error) {
    return {
      ok: false,
      error: {
        key,
        message: '本地存储不可写，记录没有保存。请检查浏览器隐私设置或剩余空间。',
        detail: String(error?.name || ''),
      },
    };
  }
}

export function normalizePlan(raw) {
  if (!Array.isArray(raw)) return null;
  const ids = [...new Set(raw.filter(id => typeof id === 'string' && gameById(id)))];
  return ids.length ? ids : null;
}

export function normalizeParamsMap(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result = {};
  for (const [gameId, value] of Object.entries(raw)) {
    if (gameById(gameId)) result[gameId] = normalizeParams(value, gameId);
  }
  return result;
}

function toInt(value, fallback = 0, min = 0) {
  const number = Number(value);
  return Number.isFinite(number) && Number.isInteger(number) && number >= min ? number : fallback;
}

export function normalizeRecord(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const gameId = typeof raw.gameId === 'string' ? raw.gameId : '';
  const date = typeof raw.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : '';
  if (!date) return null;
  const game = gameById(gameId);
  const mode = MODES.has(raw.mode) ? raw.mode : '手动演示';
  const count = toInt(raw.count, 0);
  const target = Math.max(1, toInt(raw.target, 1, 1));
  const maxAngle = mode === '摄像头识别' && Number.isFinite(Number(raw.maxAngle)) ? Math.round(Number(raw.maxAngle)) : null;
  const status = STATUSES.has(raw.status) ? raw.status : statusFor(count, target);
  const baduanSteps = Array.isArray(raw.baduanSteps)
    ? [...new Set(raw.baduanSteps.map(value => Number(value)).filter(value => Number.isInteger(value) && value >= 1 && value <= 8))].sort((a, b) => a - b)
    : undefined;
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : `legacy-${date}-${index}`,
    gameId,
    name: typeof raw.name === 'string' && raw.name ? raw.name : game?.name || gameId || '训练项目',
    movement: typeof raw.movement === 'string' && raw.movement ? raw.movement : game?.movement || '',
    date,
    time: typeof raw.time === 'string' && raw.time ? raw.time : '--:--',
    count,
    target,
    unit: raw.unit === '式' || gameId === 'baduan' ? '式' : '次',
    seconds: toInt(raw.seconds, 0),
    side: SIDES.has(raw.side) ? raw.side : '双侧',
    feeling: FEELINGS.has(raw.feeling) ? raw.feeling : '刚好',
    discomfort: DISCOMFORTS.has(raw.discomfort) ? raw.discomfort : '无不适',
    status,
    source: raw.source === 'plan' ? 'plan' : 'free',
    mode,
    gameScore: Number.isFinite(Number(raw.gameScore)) ? Math.max(0, Number(raw.gameScore)) : 0,
    gameMetric: typeof raw.gameMetric === 'string' ? raw.gameMetric : undefined,
    maxAngle,
    angleLabel: maxAngle !== null && typeof raw.angleLabel === 'string' ? raw.angleLabel : null,
    baduanSteps,
  };
}

export function normalizeRecords(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map((record, index) => normalizeRecord(record, index)).filter(Boolean);
}

export function loadData(storage) {
  const errors = [];
  const largeResult = readJSON(storage, KEYS.large, false);
  if (largeResult.error) errors.push(largeResult.error);
  const planResult = readJSON(storage, KEYS.plan, null);
  if (planResult.error) errors.push(planResult.error);
  const recordsResult = readJSON(storage, KEYS.records, []);
  if (recordsResult.error) errors.push(recordsResult.error);
  const paramsResult = readJSON(storage, KEYS.params, {});
  if (paramsResult.error) errors.push(paramsResult.error);

  if (planResult.value !== null && planResult.value !== undefined && !Array.isArray(planResult.value)) {
    errors.push({ key: KEYS.plan, message: '计划数据格式无法识别，已改用体验计划。' });
  }
  if (!Array.isArray(recordsResult.value) && recordsResult.value !== null) {
    errors.push({ key: KEYS.records, message: '训练记录格式无法识别，记录列表暂不可用，请先导出或备份浏览器数据。' });
  }

  const inspect = (key, accept) => {
    try {
      const raw = storage?.getItem(key);
      if (raw === null || raw === undefined) return false;
      return !accept(JSON.parse(raw));
    } catch {
      return true;
    }
  };

  return {
    large: typeof largeResult.value === 'boolean' ? largeResult.value : false,
    plan: normalizePlan(planResult.value),
    records: normalizeRecords(recordsResult.value),
    params: normalizeParamsMap(paramsResult.value),
    errors,
    // 原数据无法解析时先标记出来：用户再次保存前要备份原始内容，避免静默覆盖。
    broken: {
      records: inspect(KEYS.records, Array.isArray),
      plan: inspect(KEYS.plan, value => value === null || Array.isArray(value)),
    },
  };
}

export function createRecord({
  game,
  params,
  count,
  target,
  seconds,
  feeling,
  discomfort,
  source,
  mode,
  gameScore = 0,
  gameMetric,
  maxAngle = null,
  angleLabel = null,
  baduanSteps,
  date = localDate(),
  time = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }),
  id = globalThis.crypto?.randomUUID?.() || `rec-${date}-${Math.random().toString(36).slice(2)}`,
}) {
  const safeCount = Math.max(0, count);
  const safeTarget = Math.max(1, target);
  return {
    id,
    gameId: game.id,
    name: game.name,
    movement: game.movement,
    date,
    time,
    count: safeCount,
    target: safeTarget,
    unit: game.id === 'baduan' ? '式' : '次',
    seconds: Math.max(0, seconds),
    side: params.side,
    feeling,
    discomfort,
    status: statusFor(safeCount, safeTarget),
    source: source === 'plan' ? 'plan' : 'free',
    mode,
    gameScore: Number.isFinite(gameScore) ? gameScore : 0,
    gameMetric,
    maxAngle: mode === '手动演示' || !Number.isFinite(maxAngle) ? null : Math.round(maxAngle),
    angleLabel: mode === '手动演示' || !Number.isFinite(maxAngle) ? null : angleLabel,
    baduanSteps,
  };
}

export function dateRangeStart(days, today = localDate()) {
  const date = new Date(`${today}T00:00:00`);
  date.setDate(date.getDate() - (Math.max(1, days) - 1));
  return localDate(date);
}

export function filterRecords(records, days, today = localDate()) {
  const start = dateRangeStart(days, today);
  return records.filter(record => record.date >= start && record.date <= today);
}

export function summarize(records) {
  return {
    days: new Set(records.map(record => record.date)).size,
    seconds: records.reduce((sum, record) => sum + record.seconds, 0),
    count: records.length,
  };
}

export function completedPlanIds(records, planIds, today = localDate()) {
  const completed = new Set();
  for (const record of records) {
    if (record.date === today && record.source === 'plan' && record.status === '已完成' && planIds.includes(record.gameId)) {
      completed.add(record.gameId);
    }
  }
  return completed;
}

export function groupRecordsByDate(records) {
  const groups = {};
  for (const record of records) (groups[record.date] ??= []).push(record);
  return Object.entries(groups)
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, items]) => ({ date, items: [...items].sort((a, b) => (b.time || '').localeCompare(a.time || '')) }));
}

export function recordScoreText(record) {
  return scoreText(record.gameId, record.gameScore);
}

export function paramsFor(paramsMap, gameId) {
  return normalizeParams(paramsMap?.[gameId] ?? defaultParams(gameId), gameId);
}
