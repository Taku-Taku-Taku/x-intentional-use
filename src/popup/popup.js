// 設定ポップアップ。チェックボックスと chrome.storage.sync を双方向に同期する。
import { DEFAULTS, loadSettings, saveSettings } from '../shared/settings.js';

const KEYS = Object.keys(DEFAULTS);
const statusEl = document.getElementById('status');
const detailEl = document.getElementById('detail');
let statusTimer = null;

function reflectMaster(enabled) {
  // 全体が無効なときは個別項目を操作不能にして状態を示す
  detailEl.classList.toggle('disabled', !enabled);
}

function showStatus(text) {
  statusEl.textContent = text;
  if (statusTimer) clearTimeout(statusTimer);
  statusTimer = setTimeout(() => {
    statusEl.textContent = '';
  }, 1500);
}

async function render() {
  const settings = await loadSettings();
  KEYS.forEach((key) => {
    const el = document.getElementById(key);
    if (el) el.checked = Boolean(settings[key]);
  });
  reflectMaster(settings.enabled);
}

function bind() {
  KEYS.forEach((key) => {
    const el = document.getElementById(key);
    if (!el) return;
    el.addEventListener('change', async () => {
      await saveSettings({ [key]: el.checked });
      if (key === 'enabled') reflectMaster(el.checked);
      showStatus('保存しました');
    });
  });

  // 他のウィンドウのポップアップ等での変更を即時反映
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync') render();
  });
}

render();
bind();
