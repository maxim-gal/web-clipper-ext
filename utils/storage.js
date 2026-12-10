const DEFAULT_SETTINGS = {
  badgeColor: '#1f1f1f',
  maxItems: 50,
  autoMarkRead: true
};

export async function getClips() {
  const { clips = [] } = await chrome.storage.local.get({ clips: [] });
  return clips;
}

export async function addClip(data) {
  const clips = await getClips();
  const settings = await getSettings();

  const duplicate = clips.find(c => c.url === data.url && (c.text || '') === (data.text || ''));
  if (duplicate) return { added: false, reason: 'duplicate' };

  const clip = {
    id: crypto.randomUUID(),
    type: data.type,
    text: data.text || '',
    title: data.title || '',
    url: data.url || '',
    createdAt: Date.now(),
    read: false
  };

  let next = [clip, ...clips];
  if (next.length > settings.maxItems) next = next.slice(0, settings.maxItems);

  await chrome.storage.local.set({ clips: next });
  return { added: true, clip };
}

export async function removeClip(id) {
  const clips = await getClips();
  await chrome.storage.local.set({ clips: clips.filter(c => c.id !== id) });
}

export async function toggleClipRead(id) {
  const clips = await getClips();
  await chrome.storage.local.set({
    clips: clips.map(c => c.id === id ? { ...c, read: !c.read } : c)
  });
}

export async function clearReadClips() {
  const clips = await getClips();
  await chrome.storage.local.set({ clips: clips.filter(c => !c.read) });
}

export async function getSettings() {
  const { settings = {} } = await chrome.storage.sync.get({ settings: {} });
  return { ...DEFAULT_SETTINGS, ...settings };
}

export async function saveSettings(settings) {
  await chrome.storage.sync.set({ settings });
}