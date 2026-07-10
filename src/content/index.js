// content script オーケストレーター（ESM）。
// ローダー(main.js)から動的 import され、設定読込・監視・遮断適用を束ねる。

import { classifyRoute } from './route-detector.js';
import { applyBlocks } from './blockers.js';
import { createAutoplayController } from './autoplay-controller.js';
import { createDomObserver, createScheduler, hookHistory } from './observer.js';
import { loadSettings, onSettingsChanged, DEFAULTS } from '../shared/settings.js';
import { log } from './constants.js';

let settings = { ...DEFAULTS };
let lastUrl = location.href;
const autoplay = createAutoplayController();

let observer = null;

function apply() {
  const screen = classifyRoute(location.pathname, location.search);
  // 自分の DOM 変更で observer が再帰しないよう、適用中は監視を止める
  if (observer) observer.pause();
  try {
    const result = applyBlocks(document, screen, settings);
    autoplay.apply(settings.enabled && settings.disableAutoplay);
    log('applied', {
      screen: result.screen,
      hidden: result.hidden,
      path: location.pathname,
    });
  } finally {
    if (observer) observer.resume();
  }
}

async function init() {
  settings = await loadSettings();
  autoplay.init();

  const schedule = createScheduler(apply);
  observer = createDomObserver(schedule);
  observer.start();

  hookHistory(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      log('url change', location.pathname);
      schedule();
    }
  });

  onSettingsChanged(async () => {
    settings = await loadSettings();
    log('settings changed');
    apply();
  });

  apply();
}

// document_start で注入されうるため、body 準備を待つ
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
