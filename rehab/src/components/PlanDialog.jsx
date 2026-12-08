import React, { useState } from 'react';

export default function PlanDialog({ games, initialPlan, onClose, onSave }) {
  const [draft, setDraft] = useState(initialPlan || []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function toggle(id, checked) {
    setDraft(current => (checked ? [...current, id] : current.filter(value => value !== id)));
  }

  async function save() {
    if (!draft.length || saving) return;
    setSaving(true);
    setError('');
    const result = await onSave(draft);
    if (!result?.ok) {
      setSaving(false);
      setError(result?.message || '计划没有保存，请重试。');
    }
  }

  return <>
    <p>选择今天想体验的项目。训练次数可以在每次开始前调整。</p>
    <p className="section-note">此计划由你自行设置，不代表治疗师处方。至少选择 1 项才能保存。</p>
    <div className="plan-choices">
      {games.map(game => <label key={game.id}>
        <input
          type="checkbox"
          checked={draft.includes(game.id)}
          onChange={event => toggle(game.id, event.target.checked)}
        />
        <span><b>{game.name}</b><small>{game.movement} · {game.posture}</small></span>
      </label>)}
    </div>
    {error && <p className="notice" role="alert">{error}</p>}
    <div className="modal-actions">
      <span className="muted">已选 {draft.length} 项</span>
      <button className="outline" onClick={onClose}>取消</button>
      <button className="primary" disabled={!draft.length || saving} onClick={save}>{saving ? '正在保存…' : '保存我的计划'}</button>
    </div>
  </>;
}
