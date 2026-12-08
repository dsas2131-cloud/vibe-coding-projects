import React from 'react';
import { UserRound } from 'lucide-react';

export default function ProfileDialog({ recordsCount, plan, large, onClose, onGoRecords }) {
  return <>
    <div className="profile-summary">
      <span className="profile"><UserRound /></span>
      <div><h3>本地体验用户</h3><p>无需登录，随时开始</p></div>
    </div>
    <div className="data-summary">
      <span>训练记录 <b>{recordsCount} 条</b></span>
      <span>训练计划 <b>{plan ? '已设置' : '使用体验计划'}</b></span>
      <span>字体偏好 <b>{large ? '大字模式' : '标准字号'}</b></span>
    </div>
    <p>数据仅保存在本机当前浏览器，不会自动同步。更换设备或清除站点数据后不会恢复，建议定期导出记录自行备份。</p>
    <p className="section-note">没有账户、云端同步或治疗师布置状态；所有计划与参数都由你在本机自行设置。</p>
    <div className="modal-actions">
      <button className="outline" onClick={() => { onClose(); onGoRecords(); }}>查看与导出记录</button>
      <button className="primary" onClick={onClose}>完成</button>
    </div>
  </>;
}
