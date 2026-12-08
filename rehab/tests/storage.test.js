import test from 'node:test';
import assert from 'node:assert/strict';
import {
  KEYS, completedPlanIds, createRecord, dateRangeStart, filterRecords,
  groupRecordsByDate, loadData, normalizeRecord, paramsFor, summarize, writeJSON,
} from '../src/storage/store.js';
import { recordsToCSV } from '../src/storage/csv.js';
import { gameById, defaultParams } from '../src/data/catalog.js';

class MemoryStorage {
  constructor(values = {}) { this.values = new Map(Object.entries(values)); }
  getItem(key) { return this.values.has(key) ? this.values.get(key) : null; }
  setItem(key, value) { this.values.set(key, String(value)); }
}

test('missing keys load defaults without errors', () => {
  const data = loadData(new MemoryStorage());
  assert.equal(data.large, false);
  assert.equal(data.plan, null);
  assert.deepEqual(data.records, []);
  assert.deepEqual(data.params, {});
  assert.equal(data.errors.length, 0);
  assert.equal(data.broken.records, false);
  assert.equal(data.broken.plan, false);
});

test('corrupt records never crash and are flagged before overwrite', () => {
  const storage = new MemoryStorage({ [KEYS.records]: '{not json' });
  const data = loadData(storage);
  assert.deepEqual(data.records, []);
  assert.ok(data.errors.some(error => error.key === KEYS.records));
  assert.equal(data.broken.records, true);
  assert.equal(storage.getItem(KEYS.records), '{not json', 'reading must not modify raw data');
});

test('invalid plan shapes and duplicate ids are normalized', () => {
  let data = loadData(new MemoryStorage({ [KEYS.plan]: '{"a":1}' }));
  assert.equal(data.plan, null);
  assert.equal(data.broken.plan, true);
  data = loadData(new MemoryStorage({ [KEYS.plan]: JSON.stringify(['fruit', 'missing', 'fruit']) }));
  assert.deepEqual(data.plan, ['fruit']);
  assert.equal(data.broken.plan, false);
  data = loadData(new MemoryStorage({ [KEYS.plan]: 'null' }));
  assert.equal(data.plan, null);
  assert.equal(data.broken.plan, false);
});

test('legacy records keep safe fields and force manual angle to null', () => {
  const manual = normalizeRecord({
    gameId: 'fruit', date: '2026-11-28', count: 3, target: 10, mode: '手动演示',
    maxAngle: 42, angleLabel: '肩关节屈曲', baduanSteps: [3, 3, 9, 1], status: 'done',
  }, 0);
  assert.equal(manual.maxAngle, null);
  assert.equal(manual.angleLabel, null);
  assert.deepEqual(manual.baduanSteps, [1, 3]);
  assert.equal(manual.status, '部分完成');
  assert.equal(manual.unit, '次');

  const camera = normalizeRecord({
    gameId: 'baduan', date: '2026-11-28', count: 2, target: 8, mode: '摄像头识别',
    maxAngle: 42.6, angleLabel: '参考角度',
  }, 1);
  assert.equal(camera.maxAngle, 43);
  assert.equal(camera.unit, '式');
  assert.equal(normalizeRecord({ gameId: 'fruit' }, 2), null);
  assert.equal(normalizeRecord({ gameId: 'fruit', date: '11/28' }, 3), null);
});

test('stored params are repaired to supported sides and limits', () => {
  const data = loadData(new MemoryStorage({
    [KEYS.params]: JSON.stringify({ fruit: { side: '不存在的侧', reps: 'abc', sets: 99, rest: 3 } }),
  }));
  const params = paramsFor(data.params, 'fruit');
  assert.equal(params.side, defaultParams('fruit').side);
  assert.equal(params.reps, defaultParams('fruit').reps);
  assert.equal(params.sets, 5);
  assert.equal(params.rest, 10);
});

test('created records report completion status and units', () => {
  const game = gameById('baduan');
  const base = {
    game, params: { side: '双侧' }, target: 8, seconds: 120, feeling: '刚好',
    discomfort: '无不适', source: 'plan', mode: '手动演示', gameScore: 3,
    baduanSteps: [1, 2, 3], date: '2026-11-29', time: '09:05', id: 'fixed',
  };
  assert.equal(createRecord({ ...base, count: 8 }).status, '已完成');
  assert.equal(createRecord({ ...base, count: 3 }).status, '部分完成');
  assert.equal(createRecord({ ...base, count: 0 }).status, '提前结束');
  const record = createRecord({ ...base, count: 3 });
  assert.equal(record.unit, '式');
  assert.equal(record.maxAngle, null);
  assert.equal(record.id, 'fixed');
  assert.equal(record.source, 'plan');
});

test('date filter includes today and the previous days but not the future', () => {
  assert.equal(dateRangeStart(7, '2026-11-29'), '2026-11-23');
  const records = ['2026-11-22', '2026-11-23', '2026-11-29', '2026-11-30'].map((date, index) => ({
    id: String(index), date, time: '08:00', seconds: 60,
  }));
  const visible = filterRecords(records, 7, '2026-11-29');
  assert.deepEqual(visible.map(record => record.date), ['2026-11-23', '2026-11-29']);
  assert.deepEqual(summarize(visible), { days: 2, seconds: 120, count: 2 });
});

test('plan completion requires a planned, saved, completed record from today', () => {
  const records = [
    { gameId: 'fruit', date: '2026-11-29', source: 'plan', status: '已完成' },
    { gameId: 'firefly', date: '2026-11-29', source: 'plan', status: '部分完成' },
    { gameId: 'flip', date: '2026-11-29', source: 'free', status: '已完成' },
    { gameId: 'fruit', date: '2026-11-28', source: 'plan', status: '已完成' },
  ];
  const completed = completedPlanIds(records, ['fruit', 'firefly', 'flip'], '2026-11-29');
  assert.deepEqual([...completed], ['fruit']);
});

test('records group by date and time in descending order', () => {
  const groups = groupRecordsByDate([
    { id: '1', date: '2026-11-28', time: '08:00' },
    { id: '2', date: '2026-11-29', time: '09:00' },
    { id: '3', date: '2026-11-29', time: '10:30' },
    { id: '4', date: '2026-11-28', time: '09:00' },
  ]);
  assert.deepEqual(groups.map(group => group.date), ['2026-11-29', '2026-11-28']);
  assert.deepEqual(groups[0].items.map(record => record.id), ['3', '2']);
  assert.deepEqual(groups[1].items.map(record => record.id), ['4', '1']);
});

test('write failures are reported instead of pretending success', () => {
  const storage = { getItem: () => null, setItem: () => { throw new Error('quota'); } };
  const result = writeJSON(storage, KEYS.records, []);
  assert.equal(result.ok, false);
  assert.match(result.error.message, /没有保存/);
  assert.equal(writeJSON(null, KEYS.records, []).ok, false);
});

test('CSV keeps BOM, quoting, CRLF and score units', () => {
  const record = {
    date: '2026-11-29', time: '09:05', name: '测试,"引号"', side: '右侧',
    count: 3, target: 8, unit: '次', seconds: 95, status: '部分完成',
    feeling: '刚好', discomfort: '无不适', source: 'plan', mode: '手动演示',
    gameId: 'flip', gameScore: 3, maxAngle: null, angleLabel: null,
  };
  const baduan = {
    ...record, gameId: 'baduan', gameScore: 5, unit: '式', mode: '手动演示',
    baduanSteps: [1, 3, 5], maxAngle: 40, angleLabel: '参考',
  };
  const csv = recordsToCSV([record, baduan]);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('\r\n'));
  assert.ok(csv.includes('"测试,""引号"""'));
  assert.ok(csv.includes('"3 对"'));
  assert.ok(csv.includes('"5 式"'));
  assert.ok(csv.includes('"1、3、5"'));
  assert.ok(csv.includes('"手动演示","3 对","",'));
  const lines = csv.split('\r\n');
  assert.equal(lines.length, 3);
  assert.equal((lines[0].match(/""/g) || []).length, 0);
});
