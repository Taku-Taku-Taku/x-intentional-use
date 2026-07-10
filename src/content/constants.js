// 拡張機能全体で共有する定数とログユーティリティ。
// chrome API へは依存しないので Node のテストからそのまま import できる。

// 衝突しにくい固有プレフィックス（prompt.md §13）
export const PREFIX = 'xiu';

// 非表示マーカー属性。実際の display:none は content.css が担当する。
export const HIDDEN_ATTR = 'data-xiu-hidden';

// プレースホルダー要素のクラス名
export const PLACEHOLDER_CLASS = 'xiu-placeholder';

// デバッグモード（prompt.md §14）。true にすると画面分類・適用ルール・
// 非表示件数・URL変更・設定変更を console へ出力する。
export const DEBUG = false;

export function log(...args) {
  if (DEBUG) {
    // 投稿本文や個人情報は渡さないこと（呼び出し側の責務）
    console.log(`[${PREFIX}]`, ...args);
  }
}
