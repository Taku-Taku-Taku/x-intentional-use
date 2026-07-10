// DOM 変更検知とスケジューリング（prompt.md §8）。
// MutationObserver は document 全体を 1 つだけ監視し、rAF でスロットリングする。
// 自分自身の DOM 変更で再帰しないよう pause/resume を提供する。

export function createDomObserver(callback) {
  let obs = null;
  const opts = { childList: true, subtree: true };
  const target = () => document.body || document.documentElement;

  return {
    start() {
      if (obs) return;
      obs = new MutationObserver(callback);
      obs.observe(target(), opts);
    },
    pause() {
      if (obs) obs.disconnect();
    },
    resume() {
      if (obs) obs.observe(target(), opts);
    },
  };
}

// 連続する呼び出しを 1 フレームに 1 回へ間引くスケジューラ
export function createScheduler(fn) {
  const raf =
    typeof window !== 'undefined' && window.requestAnimationFrame
      ? window.requestAnimationFrame.bind(window)
      : (cb) => setTimeout(cb, 50);
  let pending = false;
  return function schedule() {
    if (pending) return;
    pending = true;
    raf(() => {
      pending = false;
      fn();
    });
  };
}

// SPA のクライアントサイド遷移を検知する（pushState/replaceState/popstate）
export function hookHistory(onChange) {
  const wrap = (type) => {
    const original = history[type];
    return function wrapped(...args) {
      const result = original.apply(this, args);
      window.dispatchEvent(new Event('xiu:locationchange'));
      return result;
    };
  };
  history.pushState = wrap('pushState');
  history.replaceState = wrap('replaceState');
  window.addEventListener('popstate', () => {
    window.dispatchEvent(new Event('xiu:locationchange'));
  });
  window.addEventListener('xiu:locationchange', onChange);
}
