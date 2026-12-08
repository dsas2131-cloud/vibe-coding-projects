import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { PARAM_LIMITS, parseInteger } from '../data/catalog.js';
import { allowedSides } from '../motion/rules.js';

const fields = [
  ['reps', '每组次数', PARAM_LIMITS.reps],
  ['sets', '训练组数', PARAM_LIMITS.sets],
  ['rest', '组间休息（秒）', PARAM_LIMITS.rest],
];

export default function ParameterEditor({ game, draft, setDraft, onSave, onCancel }) {
  const isBaduan = game.id === 'baduan';
  // 翻翻乐至少要 2 次才有配对，避免保存后被悄悄改成别的训练量。
  const minFor = key => (key === 'reps' && game.id === 'flip' ? 2 : PARAM_LIMITS[key].min);
  const errors = fields.filter(([key, , limit]) => {
    const value = parseInteger(draft?.[key]);
    return value === null || value < minFor(key) || value > limit.max;
  });
  const valid = !errors.length;

  function update(key, value) {
    setDraft({ ...draft, [key]: value });
  }

  function step(key, limit, direction) {
    const current = parseInteger(draft?.[key]);
    const base = current === null ? minFor(key) : current;
    update(key, Math.max(minFor(key), Math.min(limit.max, base + direction * limit.step)));
  }

  if (isBaduan) {
    return <>
      <p className="section-note">八段锦按八式顺序跟练，练习量以「式」计，不套用普通动作的次数与组数。</p>
      <div className="notice"><strong>八式跟练</strong><p>每式示范只推进导航，点击“我已完成这一式”才会记录完成，同一式不会重复累计。</p></div>
      <div className="modal-actions"><button className="outline" onClick={onCancel}>取消修改</button><button className="primary" onClick={onSave}>知道了</button></div>
    </>;
  }

  return <>
    <p className="section-note">设置当前这一次体验的训练量，不代表专业训练处方。</p>
    <div className="parameter-list">
      <label>训练侧<select value={draft.side} onChange={event => update('side', event.target.value)}>
        {allowedSides(game.id).map(side => <option key={side}>{side}</option>)}
      </select></label>
      {fields.map(([key, label, limit]) => <div className="parameter" key={key}>
        <span>{label}</span>
        <div className="stepper">
          <button aria-label={`减少${label}`} disabled={Number(draft[key]) <= minFor(key)} onClick={() => step(key, limit, -1)}><Minus size={17} /></button>
          <input
            type="number"
            inputMode="numeric"
            aria-label={label}
            min={minFor(key)}
            max={limit.max}
            step={limit.step}
            value={draft[key] ?? ''}
            onChange={event => {
              const raw = event.target.value;
              if (raw === '') { update(key, ''); return; }
              const parsed = parseInteger(raw);
              update(key, parsed === null ? raw : parsed);
            }}
          />
          <button aria-label={`增加${label}`} disabled={Number(draft[key]) >= limit.max} onClick={() => step(key, limit, 1)}><Plus size={17} /></button>
        </div>
        <small className="parameter-range">{minFor(key)}～{limit.max}{key === 'rest' ? ' 秒' : ''}</small>
      </div>)}
    </div>
    {!valid && <p className="notice" role="alert">请输入范围内的整数：{game.id === 'flip' ? '翻翻乐次数至少 2 次；' : ''}组数 1～5，休息 10～120 秒。</p>}
    <div className="modal-actions">
      <button className="outline" onClick={onCancel}>取消修改</button>
      <button className="primary" disabled={!valid} onClick={onSave}>保存参数</button>
    </div>
  </>;
}
