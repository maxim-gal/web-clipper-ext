import { addClip, getClips, getSettings } from './utils/storage.js';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'save-selection',
      title: 'Сохранить цитату в Web Clipper',
      contexts: ['selection']
    });
    chrome.contextMenus.create({
      id: 'save-page',
      title: 'Сохранить страницу в Web Clipper',
      contexts: ['page']
    });
  });
  updateBadge();
});

chrome.runtime.onStartup.addListener(() => updateBadge());

async function updateBadge() {
  const clips = await getClips();
  const settings = await getSettings();
  const unread = clips.filter(c => !c.read).length;

  let text = '';
  if (unread > 99) text = '99+';
  else if (unread > 0) text = String(unread);

  await chrome.action.setBadgeText({ text });
  await chrome.action.setBadgeBackgroundColor({ color: settings.badgeColor });
}

async function flashBadge(text, color) {
  await chrome.action.setBadgeText({ text });
  await chrome.action.setBadgeBackgroundColor({ color });
  setTimeout(updateBadge, 800);
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'save-selection' && info.selectionText) {
    const r = await addClip({
      type: 'quote',
      text: info.selectionText,
      title: tab?.title || '',
      url: tab?.url || ''
    });
    r.added ? flashBadge('OK', '#2e7d32') : flashBadge('DUP', '#b26a00');
  }

  if (info.menuItemId === 'save-page' && tab) {
    const r = await addClip({
      type: 'page',
      text: '',
      title: tab.title || '',
      url: tab.url || ''
    });
    r.added ? flashBadge('OK', '#2e7d32') : flashBadge('DUP', '#b26a00');
  }
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'save-current-tab') return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.url) return;
  if (/^(chrome|edge|about|chrome-extension):/.test(tab.url)) return;

  const r = await addClip({
    type: 'page',
    text: '',
    title: tab.title || '',
    url: tab.url
  });
  r.added ? flashBadge('OK', '#2e7d32') : flashBadge('DUP', '#b26a00');
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes.clips) updateBadge();
  if (areaName === 'sync' && changes.settings) updateBadge();
});

updateBadge();