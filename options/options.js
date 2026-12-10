import { getSettings, saveSettings } from '../utils/storage.js';

const els = {
  badgeColor:  document.getElementById('badgeColor'),
  maxItems:    document.getElementById('maxItems'),
  autoMarkRead:document.getElementById('autoMarkRead'),
  save:        document.getElementById('save'),
  status:      document.getElementById('status')
};

async function load() {
  const s = await getSettings();
  els.badgeColor.value = s.badgeColor;
  els.maxItems.value = s.maxItems;
  els.autoMarkRead.checked = s.autoMarkRead;
}

els.save.addEventListener('click', async () => {
  const max = Math.max(10, Math.min(200, Number(els.maxItems.value) || 50));
  els.maxItems.value = max;
  await saveSettings({
    badgeColor: els.badgeColor.value,
    maxItems: max,
    autoMarkRead: els.autoMarkRead.checked
  });
  els.status.textContent = 'Сохранено';
  setTimeout(() => els.status.textContent = '', 1500);
});

load();