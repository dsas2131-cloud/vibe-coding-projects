import { gameInstructions } from '../games/engine.js';
import { allowedSides, motionConfig, profiles } from '../motion/rules.js';

export const categories = ['全部', '手部与手腕', '上肢', '颈部与躯干', '下肢', '全身与反应'];

const rows = [
  ['firefly', '抓萤火虫', '握拳与张开', 1, '坐姿', '缓慢握拳抓住萤火虫，再张开手，让它回到光里。'],
  ['flip', '翻翻乐', '前臂翻转', 1, '坐姿', '手肘靠近身体，缓慢将手心向上、向下翻转。'],
  ['fruit', '摘果子', '抬臂够取', 2, '坐姿', '张手靠近果子，握拳抓住；保持握拳移到篮口，再张手放入。'],
  ['boat', '划船', '双臂前推后拉', 2, '坐姿', '双臂向前伸出，再缓缓拉回身前，完成一次划桨。'],
  ['cloud', '擦玻璃', '手臂画圈', 2, '坐姿', '用手臂缓慢画圈，擦去玻璃上的水雾，让玻璃逐渐变清晰。'],
  ['target', '拉弓打靶', '双臂展开', 2, '坐姿', '双手从胸前向两侧缓缓展开，再回到身前。'],
  ['space', '太空躲陨石', '头部左右侧倾', 3, '坐姿', '保持肩膀放松，头部在舒适范围内缓缓左右侧倾。'],
  ['coins', '左右接金币', '躯干左右侧弯', 3, '坐姿', '坐稳后向两侧轻轻侧弯身体，再回到中间。'],
  ['box', '仓库搬运工', '髋部屈伸', 3, '站姿', '保持背部平直，髋部缓慢向后移动，再回到站姿。'],
  ['shuttle', '踢毽子', '坐姿抬腿', 4, '坐姿', '坐稳后缓缓伸直一侧膝盖，再将小腿放下。'],
  ['lantern', '放孔明灯', '坐站起立', 4, '站姿', '在稳固座椅前缓慢站起，再控制身体坐下。'],
  ['bridge', '过独木桥', '扶椅站立平衡', 4, '站姿', '在家属或专业人员陪同下，扶稳椅背原地站立；无需实际行走。'],
  ['car', '油门赛车', '脚踝屈伸', 4, '坐姿', '缓缓下压脚尖，再将脚尖向上勾起。'],
  ['goal', '侧踢守门员', '扶椅侧抬腿', 4, '站姿', '扶好稳固椅背，缓缓向身体一侧抬腿，再放下。'],
  ['limbo', '低空钻杆', '扶椅半蹲', 4, '站姿', '扶稳椅背，在舒适范围内轻轻屈膝，再站直。'],
  ['mole', '打地鼠', '伸手够点', 5, '坐姿', '在舒适范围内伸手够到目标，再将手收回。'],
  ['baduan', '八段锦跟练', '全身舒展', 5, '站姿', '按熟悉的节奏缓慢舒展身体，保持自然呼吸。'],
];

export const games = rows.map(([id, name, movement, category, posture, instruction]) => ({
  id,
  name,
  movement,
  category,
  categoryName: categories[category],
  posture,
  instruction,
  detail: gameInstructions[id] || instruction,
  cameraView: profiles[id]?.view || '',
  supportsCamera: Boolean(motionConfig(id)),
  unit: id === 'baduan' ? '式' : '次',
}));

export const gameById = id => games.find(game => game.id === id) || null;
export const defaultPlan = ['fruit', 'firefly', 'flip'];

export const PARAM_LIMITS = {
  reps: { min: 1, max: 30, step: 1 },
  sets: { min: 1, max: 5, step: 1 },
  rest: { min: 10, max: 120, step: 10 },
};

export function defaultParams(gameId) {
  const sides = allowedSides(gameId);
  return {
    side: sides[0],
    reps: gameId === 'flip' ? 8 : gameId === 'bridge' ? 6 : gameId === 'baduan' ? 1 : 10,
    sets: gameId === 'bridge' ? 1 : gameId === 'baduan' ? 8 : 2,
    rest: gameId === 'baduan' ? 0 : 60,
    sensitivity: 'gentle',
  };
}

export const targetOf = params => params.reps * params.sets;

export function scoreMeta(gameId) {
  if (gameId === 'flip') return { label: '配对数', unit: '对' };
  if (gameId === 'cloud') return { label: '擦净进度', unit: '%' };
  if (gameId === 'baduan') return { label: '已确认完成', unit: '式' };
  if (['boat', 'car', 'bridge'].includes(gameId)) return { label: '旅程进度', unit: '%' };
  return { label: '游戏收获', unit: '分' };
}

// 游戏收获一律带单位显示，避免“分数”和“百分比/对/式”混淆。
export function scoreText(gameId, score) {
  const value = Number.isFinite(Number(score)) ? Number(score) : 0;
  if (gameId === 'cloud') return `${value}% 擦净`;
  if (gameId === 'flip') return `${value} 对`;
  if (gameId === 'baduan') return `${value} 式`;
  if (scoreMeta(gameId).unit === '%') return `${value}%`;
  return `${value} 分`;
}

export function parseInteger(value) {
  const text = String(value).trim();
  if (!/^-?\d+$/.test(text)) return null;
  const number = Number(text);
  return Number.isSafeInteger(number) ? number : null;
}

// 参数只接受整数与配置范围内的值；不支持的侧别不进入训练。
export function normalizeParams(raw, gameId) {
  const fallback = defaultParams(gameId);
  if (!raw || typeof raw !== 'object') return fallback;
  const sides = allowedSides(gameId);
  const side = sides.includes(raw.side) ? raw.side : fallback.side;
  const clampInt = (value, { min, max }, fallbackValue) => {
    const number = parseInteger(value);
    if (number === null) return fallbackValue;
    return Math.max(min, Math.min(max, number));
  };
  const normalized = {
    side,
    reps: clampInt(raw.reps, PARAM_LIMITS.reps, fallback.reps),
    sets: clampInt(raw.sets, PARAM_LIMITS.sets, fallback.sets),
    rest: clampInt(raw.rest, PARAM_LIMITS.rest, fallback.rest),
    sensitivity: raw.sensitivity === 'standard' ? 'standard' : 'gentle',
  };
  if (gameId === 'baduan') return { ...normalized, reps: 1, sets: 8, rest: 0 };
  if (gameId === 'flip' && normalized.reps < 2) normalized.reps = 2;
  return normalized;
}

export function paramsValid(params) {
  return PARAM_LIMITS.reps.min <= params.reps && params.reps <= PARAM_LIMITS.reps.max
    && PARAM_LIMITS.sets.min <= params.sets && params.sets <= PARAM_LIMITS.sets.max
    && Number.isInteger(params.reps) && Number.isInteger(params.sets)
    && (params.rest === 0 || (PARAM_LIMITS.rest.min <= params.rest && params.rest <= PARAM_LIMITS.rest.max));
}

export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function duration(seconds) {
  return `${Math.floor(seconds / 60)} 分 ${seconds % 60} 秒`;
}
