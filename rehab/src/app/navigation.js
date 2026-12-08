export const PAGES = ['home', 'games', 'records'];

export const PAGE_TITLES = {
  home: '首页',
  games: '游戏训练',
  records: '训练记录',
};

export function readPage(hash = window.location.hash) {
  const page = String(hash || '').replace(/^#/, '');
  return PAGES.includes(page) ? page : 'home';
}

export function navigate(page) {
  const next = PAGES.includes(page) ? page : 'home';
  if (window.location.hash !== `#${next}`) window.location.hash = next;
  else window.dispatchEvent(new HashChangeEvent('hashchange'));
  window.scrollTo({ top: 0 });
}
