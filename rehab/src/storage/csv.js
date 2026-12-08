import { scoreText } from '../data/catalog.js';

export const CSV_HEADERS = [
  '日期', '时间', '游戏', '训练侧', '完成次数', '目标次数', '单位', '用时（秒）', '状态',
  '训练感受', '不适情况', '记录来源', '记录方式', '游戏收获', '最大参考角度（度）', '角度类型', '已确认式',
];

function cell(value) {
  return `"${String(value ?? '').replaceAll('"', '""')}"`;
}

// 固定 UTF-8 BOM、全字段引号、CRLF 与双写引号，保证中文在表格软件中正确打开。
export function recordsToCSV(records) {
  const rows = [
    CSV_HEADERS,
    ...records.map(record => [
      record.date,
      record.time,
      record.name,
      record.side,
      record.count,
      record.target,
      record.unit || '次',
      record.seconds,
      record.status,
      record.feeling,
      record.discomfort,
      record.source === 'plan' ? '我的计划' : '自主体验',
      record.mode,
      scoreText(record.gameId, record.gameScore),
      record.maxAngle ?? '',
      record.angleLabel ?? '',
      Array.isArray(record.baduanSteps) ? record.baduanSteps.join('、') : '',
    ]),
  ];
  return `\uFEFF${rows.map(row => row.map(cell).join(',')).join('\r\n')}`;
}
