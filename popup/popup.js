import { getClips, getSettings, addClip, removeClip, toggleClipRead, clearReadClips } from '../utils/storage.js';

const els = {
  saveCurrent: document.getElementById('save-current'),
  search:      document.getElementById('search'),
  filter:      document.getElementById('filter'),
  list:        document.getElementById('list'),
  clearRead:   document.getElementById('clear-read'),
  export:      document.getElementById('export'),
  options:     document.getElementById('options')
};

let allClips = [];
let settings = { autoMarkRead: true };

function showNotice(msg) {
  let n = document.querySelector('.notice');
  if (!n) {
    n = document.createElement('div');
    n.className = 'notice';
    document.body.insertBefore(n, document.body.firstChild);
  }
  n.textContent = msg;
  n.classList.add('show');
  setTimeout(() => n.classList.remove('show'), 4000);
}

function isSystemUrl(url) {
  return /^(chrome|edge|about|chrome-extension):/.test(url);
}

async function refresh() {
  allClips = await getClips();
  render();
}

function render() {
  const q    = els.search.value.trim().toLowerCase();
  const mode = els.filter.value;

  const filtered = allClips.filter(c => {
    if (mode === 'unread' && c.read) return false;
    if (mode === 'quotes' && c.type !== 'quote') return false;
    if (!q) return true;
    return (c.text + ' ' + c.title + ' ' + c.url).toLowerCase().includes(q);
  });

  els.list.textContent = '';
  if (filtered.length === 0) {
    const li = document.createElement('li');
    li.className = 'item';
    li.textContent = 'Нет записей';
    els.list.appendChild(li);
    return;
  }

  for (const clip of filtered) {
    const li = document.createElement('li');
    li.className = 'item' + (clip.read ? ' read' : '');
    li.dataset.id = clip.id;

    const badge = document.createElement('span');
    badge.className = 'badge ' + clip.type;
    badge.textContent = clip.type === 'quote' ? 'Цитата' : 'Страница';
    li.appendChild(badge);

    if (clip.title) {
      const t = document.createElement('div');
      t.className = 'title';
      t.textContent = clip.title;
      li.appendChild(t);
    }
    if (clip.text) {
      const t = document.createElement('div');
      t.className = 'text';
      t.textContent = clip.text;
      li.appendChild(t);
    }

    const meta = document.createElement('div');
    meta.className = 'meta';
    let host = clip.url;
    try { host = new URL(clip.url).hostname; } catch {}
    meta.textContent = host + ' — ' + new Date(clip.createdAt).toLocaleString();
    li.appendChild(meta);

    const link = document.createElement('a');
    link.href = '#';
    link.dataset.action = 'open';
    link.textContent = 'Открыть источник';
    li.appendChild(link);

    const actions = document.createElement('div');
    actions.className = 'actions';

    const btnRead = document.createElement('button');
    btnRead.dataset.action = 'toggle-read';
    btnRead.textContent = clip.read ? 'Не прочитано' : 'Прочитано';
    actions.appendChild(btnRead);

    const btnCopy = document.createElement('button');
    btnCopy.dataset.action = 'copy';
    btnCopy.textContent = 'Копировать';
    actions.appendChild(btnCopy);

    const btnDel = document.createElement('button');
    btnDel.dataset.action = 'delete';
    btnDel.textContent = 'Удалить';
    actions.appendChild(btnDel);

    li.appendChild(actions);
    els.list.appendChild(li);
  }
}

els.saveCurrent.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.url) { showNotice('Не удалось получить текущую вкладку'); return; }
  if (isSystemUrl(tab.url)) { showNotice('Системные страницы сохранять нельзя'); return; }

  const r = await addClip({
    type: 'page', text: '',
    title: tab.title || '', url: tab.url
  });
  if (!r.added && r.reason === 'duplicate') showNotice('Эта страница уже сохранена');
  refresh();
});

els.search.addEventListener('input', render);
els.filter.addEventListener('change', render);

els.list.addEventListener('click', async (e) => {
  const target = e.target.closest('[data-action]');
  if (!target) return;
  const item = target.closest('.item');
  const id = item?.dataset.id;
  const clip = allClips.find(c => c.id === id);
  if (!clip) return;

  switch (target.dataset.action) {
    case 'toggle-read': await toggleClipRead(id); refresh(); break;
    case 'delete':      await removeClip(id);     refresh(); break;
    case 'copy': {
      const txt = clip.type === 'quote' ? clip.text + '\n' + clip.url : clip.url;
      await navigator.clipboard.writeText(txt);
      break;
    }
    case 'open': {
      e.preventDefault();
      if (settings.autoMarkRead && !clip.read) { await toggleClipRead(id); refresh(); }
      await chrome.tabs.create({ url: clip.url });
      break;
    }
  }
});

els.clearRead.addEventListener('click', async () => { await clearReadClips(); refresh(); });

els.export.addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(allClips, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'web-clipper-export.json';
  a.click();
  URL.revokeObjectURL(url);
});

els.options.addEventListener('click', () => chrome.runtime.openOptionsPage());

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes.clips) refresh();
  if (areaName === 'sync' && changes.settings) loadSettings();
});

async function loadSettings() { settings = await getSettings(); }

(async () => {
  await loadSettings();
  await refresh();
})();