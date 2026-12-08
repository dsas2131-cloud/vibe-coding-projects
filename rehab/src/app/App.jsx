import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity, ChartNoAxesColumn, Check, CircleHelp, House, LayoutGrid, UserRound, X,
} from 'lucide-react';
import HomePage from '../pages/HomePage.jsx';
import GamesPage from '../pages/GamesPage.jsx';
import RecordsPage from '../pages/RecordsPage.jsx';
import GameFlow from '../components/GameFlow.jsx';
import Modal from '../components/Modal.jsx';
import PlanDialog from '../components/PlanDialog.jsx';
import HelpDialog from '../components/HelpDialog.jsx';
import ProfileDialog from '../components/ProfileDialog.jsx';
import RecordDialog from '../components/RecordDialog.jsx';
import { PAGE_TITLES, navigate, readPage } from './navigation.js';
import {
  defaultPlan, games, localDate,
} from '../data/catalog.js';
import {
  KEYS, completedPlanIds, createRecord, filterRecords, loadData, paramsFor, writeJSON,
} from '../storage/store.js';
import { recordsToCSV } from '../storage/csv.js';

const navItems = [
  ['home', '首页', House],
  ['games', '游戏训练', LayoutGrid],
  ['records', '训练记录', ChartNoAxesColumn],
];

function getStorage() {
  try { return window.localStorage; } catch { return null; }
}

export default function App() {
  const storageRef = useRef(null);
  if (storageRef.current === null) storageRef.current = getStorage();
  const initialRef = useRef(null);
  if (initialRef.current === null) initialRef.current = loadData(storageRef.current);
  const initial = initialRef.current;

  const [page, setPage] = useState(readPage);
  const [large, setLarge] = useState(initial.large);
  const [records, setRecords] = useState(initial.records);
  const [plan, setPlan] = useState(initial.plan);
  const [paramsMap, setParamsMap] = useState(initial.params);
  const [broken, setBroken] = useState(initial.broken);
  const [warnings, setWarnings] = useState(() => initial.errors.map((error, index) => ({ ...error, id: `load-${index}` })));
  const [toast, setToast] = useState(null);
  const [modal, setModal] = useState(null);
  const [selectedGame, setSelectedGame] = useState(null);
  const [gameStart, setGameStart] = useState({ step: 'detail', source: 'free' });
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [category, setCategory] = useState(0);
  const [search, setSearch] = useState('');
  const [days, setDays] = useState(7);

  const recordsRef = useRef(records);
  recordsRef.current = records;

  const notify = useCallback(message => setToast({ text: message, id: Date.now() }), []);

  function addWarning(error) {
    if (!error) return;
    setWarnings(current => current.some(item => item.message === error.message)
      ? current
      : [...current, { ...error, id: `warn-${Date.now()}-${Math.random().toString(36).slice(2, 7)}` }]);
  }

  useEffect(() => {
    const update = () => setPage(readPage());
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  useEffect(() => {
    document.title = page === 'home' ? '体感康复馆 · 让活动成为日常' : `${PAGE_TITLES[page]} · 体感康复馆`;
  }, [page]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const today = localDate();
  const planIds = plan || defaultPlan;
  const completed = plan ? completedPlanIds(records, planIds, today) : new Set();

  function go(next, nextCategory = 0) {
    setCategory(nextCategory);
    setSearch('');
    navigate(next);
  }

  function toggleLarge() {
    const next = !large;
    setLarge(next);
    const result = writeJSON(storageRef.current, KEYS.large, next);
    if (!result.ok) {
      addWarning(result.error);
      notify('字号已切换，但偏好未能写入本地存储。');
    }
  }

  function openGame(game, { prepare = false, source = 'free' } = {}) {
    if (!game) return;
    setSelectedGame(game);
    setGameStart({ step: prepare ? 'prepare' : 'detail', source });
    setModal('game');
  }

  function closeGame() {
    setModal(null);
    setSelectedGame(null);
  }

  function backupBroken(key) {
    try {
      const raw = storageRef.current?.getItem(key);
      if (raw === null || raw === undefined) return { ok: true, backupKey: null };
      const backupKey = `${key}-backup-${Date.now()}`;
      storageRef.current.setItem(backupKey, raw);
      return { ok: true, backupKey };
    } catch {
      return { ok: false, backupKey: null };
    }
  }

  function saveRecord(inputs) {
    if (broken.records) {
      const backup = backupBroken(KEYS.records);
      if (!backup.ok) {
        return { ok: false, message: '本地已有记录无法识别，备份也失败。为避免覆盖，本次记录未保存。请先在浏览器设置中导出站点数据后重试。' };
      }
      setBroken(current => ({ ...current, records: false }));
      if (backup.backupKey) {
        addWarning({ message: `原有记录数据无法解析，已原样备份到浏览器存储键「${backup.backupKey}」，可请技术人员协助恢复。` });
      }
    }
    const record = createRecord(inputs);
    const next = [record, ...recordsRef.current];
    const result = writeJSON(storageRef.current, KEYS.records, next);
    if (!result.ok) {
      addWarning(result.error);
      return { ok: false, message: result.error.message };
    }
    recordsRef.current = next;
    setRecords(next);
    setModal(null);
    setSelectedGame(null);
    notify('训练记录已保存，仅保存在当前浏览器');
    navigate('records');
    return { ok: true };
  }

  function savePlan(ids) {
    if (broken.plan) {
      const backup = backupBroken(KEYS.plan);
      if (!backup.ok) return { ok: false, message: '原有计划数据无法识别，备份失败。为避免覆盖，计划未保存。' };
      setBroken(current => ({ ...current, plan: false }));
      if (backup.backupKey) addWarning({ message: `原有计划数据无法解析，已原样备份到「${backup.backupKey}」。` });
    }
    const result = writeJSON(storageRef.current, KEYS.plan, ids);
    if (!result.ok) {
      addWarning(result.error);
      return { ok: false, message: result.error.message };
    }
    setPlan(ids);
    setModal(null);
    notify('我的计划已保存');
    return { ok: true };
  }

  function saveParams(gameId, next) {
    const map = { ...paramsMap, [gameId]: next };
    setParamsMap(map);
    const result = writeJSON(storageRef.current, KEYS.params, map);
    if (!result.ok) {
      addWarning(result.error);
      notify('参数已用于本次训练，但未能保存到本地存储。');
    }
  }

  function exportCSV() {
    const visible = filterRecords(records, days, today);
    if (!visible.length) return;
    const csv = recordsToCSV(visible);
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `体感康复馆-${today}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('已导出当前日期范围的记录');
  }

  const title = PAGE_TITLES[page];

  return <div className={`app ${large ? 'large' : ''}`}>
    <a className="skip" href="#main" onClick={event => { event.preventDefault(); document.getElementById('main')?.focus(); }}>跳转到主要内容</a>
    <aside className="sidebar" inert={modal ? true : undefined}>
      <a className="brand" href="#home" aria-label="体感康复馆首页"><span className="brand-icon"><Activity /></span><strong>体感康复馆</strong></a>
      <nav aria-label="主导航">
        {navItems.map(([id, label, Icon]) => <a key={id} href={`#${id}`} className={page === id ? 'active' : ''} aria-current={page === id ? 'page' : undefined}><Icon /><span>{label}</span></a>)}
      </nav>
      <button className="help-link" onClick={() => setModal('help')}><CircleHelp />使用帮助</button>
      <div className="sidebar-note"><span className="status-dot" />让活动成为日常</div>
    </aside>

    <div className="workspace" inert={modal ? true : undefined}>
      <header className="topbar">
        <a className="brand mobile-brand" href="#home"><span className="brand-icon"><Activity /></span><strong>体感康复馆</strong></a>
        <span className="desktop-title">{title}</span>
        <div className="header-actions">
          <button className="font-toggle" aria-pressed={large} onClick={toggleLarge}><b>A</b><span>{large ? '标准字号' : '大字模式'}</span></button>
          <button className="profile" aria-label="查看个人与数据设置" onClick={() => setModal('profile')}><UserRound /></button>
        </div>
      </header>

      <main id="main" tabIndex="-1">
        {warnings.length > 0 && <section className="storage-warning" role="alert">
          <div>
            <strong>本地数据提示</strong>
            <ul>{warnings.map(item => <li key={item.id}>{item.message}{item.detail && <small>（{item.detail}）</small>}</li>)}</ul>
          </div>
          <button className="icon-button" aria-label="关闭本地数据提示" onClick={() => setWarnings([])}><X size={18} /></button>
        </section>}

        {page === 'home' ? <HomePage
          plan={plan}
          planIds={planIds}
          completed={completed}
          records={records}
          paramsMap={paramsMap}
          onStart={(game, source) => openGame(game, { prepare: true, source })}
          onOpenPlan={() => setModal('plan')}
          onGo={go}
          onOpenHelp={() => setModal('help')}
        /> : page === 'games' ? <GamesPage
          games={games}
          category={category}
          search={search}
          onCategory={setCategory}
          onSearch={setSearch}
          onDetail={game => openGame(game, { prepare: false, source: 'free' })}
          onStart={game => openGame(game, { prepare: true, source: 'free' })}
        /> : <RecordsPage
          records={records}
          days={days}
          onDays={setDays}
          onOpenRecord={record => { setSelectedRecord(record); setModal('record'); }}
          onExport={exportCSV}
          onGoGames={() => go('games', 0)}
        />}

        <footer><span>辅助训练与活动记录，不替代专业诊疗。感到疼痛请停止训练。</span><span>一步一步，慢慢来。</span></footer>
      </main>
    </div>

    <nav inert={modal ? true : undefined} className="bottom-nav" aria-label="手机主导航">
      {navItems.map(([id, label, Icon]) => <a href={`#${id}`} key={id} aria-current={page === id ? 'page' : undefined} className={page === id ? 'active' : ''}><Icon /><span>{id === 'games' ? '游戏' : id === 'records' ? '记录' : label}</span></a>)}
    </nav>

    {toast && <div className="toast" role="status"><Check size={18} />{toast.text}</div>}

    {modal === 'game' && selectedGame && <GameFlow
      key={`${selectedGame.id}-${gameStart.step}`}
      game={selectedGame}
      initialStep={gameStart.step}
      source={gameStart.source}
      initialParams={paramsFor(paramsMap, selectedGame.id)}
      onClose={closeGame}
      onSaveParams={saveParams}
      onSaveRecord={saveRecord}
      notify={notify}
    />}

    {modal === 'plan' && <Modal title="我的训练计划" onClose={() => setModal(null)}>
      <PlanDialog
        games={games}
        initialPlan={plan || defaultPlan}
        onClose={() => setModal(null)}
        onSave={savePlan}
      />
    </Modal>}

    {modal === 'help' && <Modal title="开始前，了解这几件事" onClose={() => setModal(null)}>
      <HelpDialog onClose={() => setModal(null)} />
    </Modal>}

    {modal === 'profile' && <Modal title="个人与数据" onClose={() => setModal(null)}>
      <ProfileDialog
        recordsCount={records.length}
        plan={plan}
        large={large}
        onClose={() => setModal(null)}
        onGoRecords={() => go('records')}
      />
    </Modal>}

    {modal === 'record' && selectedRecord && <Modal title="训练详情" onClose={() => { setSelectedRecord(null); setModal(null); }}>
      <RecordDialog record={selectedRecord} onClose={() => { setSelectedRecord(null); setModal(null); }} />
    </Modal>}
  </div>;
}
