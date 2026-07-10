// 動画・GIF の自動再生を無効化する（prompt.md §5）。
// X.com 側の設定は変更せず、拡張機能側で autoplay 除去と自動停止を行う。
// ユーザーが明示的に再生した動画は許可する。

export function createAutoplayController() {
  let enabled = false;
  // ユーザーが明示的に再生を許可した video を記録する
  const approved = new WeakSet();

  function onPlay(event) {
    if (!enabled) return;
    const v = event.target;
    if (v && v.tagName === 'VIDEO' && !approved.has(v)) {
      // ユーザー操作を伴わない自動再生 → 停止
      v.pause();
    }
  }

  // ユーザーがプレイヤー領域を操作したら、その中の video を許可する
  function onPointerDown(event) {
    const t = event.target;
    if (!t || !t.closest) return;
    const container = t.closest(
      '[data-testid="videoPlayer"], [data-testid="videoComponent"], article'
    );
    if (container) {
      container.querySelectorAll('video').forEach((v) => approved.add(v));
    }
  }

  function stripAutoplay() {
    document.querySelectorAll('video[autoplay]').forEach((v) => {
      v.autoplay = false;
      v.removeAttribute('autoplay');
    });
  }

  return {
    init() {
      // capture フェーズで拾い、X 側ハンドラより先に停止判断する
      document.addEventListener('play', onPlay, true);
      document.addEventListener('pointerdown', onPointerDown, true);
    },
    apply(on) {
      enabled = on;
      if (!on) return;
      stripAutoplay();
      document.querySelectorAll('video').forEach((v) => {
        if (!approved.has(v) && !v.paused) v.pause();
      });
    },
  };
}
