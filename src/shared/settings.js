// 設定の既定値と chrome.storage.sync への読み書き（prompt.md §6）。
// chrome API に依存するため content script / options からのみ import する。

/** @typedef {{
 *   enabled: boolean,
 *   blockHomeTimeline: boolean,
 *   blockTrends: boolean,
 *   blockWhoToFollow: boolean,
 *   blockRelated: boolean,
 *   blockAds: boolean,
 *   disableAutoplay: boolean,
 *   showPlaceholder: boolean,
 * }} Settings */

// 初期状態はすべての遮断機能を有効にする（prompt.md §6）
export const DEFAULTS = Object.freeze({
  enabled: true,
  blockHomeTimeline: true,
  blockTrends: true,
  blockWhoToFollow: true,
  blockRelated: true,
  blockAds: true,
  disableAutoplay: true,
  showPlaceholder: true,
});

/** @returns {Promise<Settings>} */
export async function loadSettings() {
  const stored = await chrome.storage.sync.get(DEFAULTS);
  return { ...DEFAULTS, ...stored };
}

/** @param {Partial<Settings>} patch */
export async function saveSettings(patch) {
  await chrome.storage.sync.set(patch);
}

/**
 * sync 領域の設定変更を購読する。
 * @param {() => void} callback
 */
export function onSettingsChanged(callback) {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync') callback();
  });
}
