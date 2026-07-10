// X.com のセレクタと意味的判定ロジックを 1 箇所に集約する（prompt.md §9）。
// 難読化 CSS クラスに依存せず data-testid / role / aria / DOM 構造を用いる。
// UI 変更時はこのファイルだけを直せばよいようにする。

export const S = {
  primaryColumn: '[data-testid="primaryColumn"]',
  sidebarColumn: '[data-testid="sidebarColumn"]',
  // タイムラインの各行（投稿・トレンド・おすすめ等の入れ物）
  cell: '[data-testid="cellInnerDiv"]',
  tweet: '[data-testid="tweet"]',
  userCell: '[data-testid="UserCell"]',
  trend: '[data-testid="trend"]',
  // プロモーション（広告）投稿のトラッキングラッパ
  promoted: '[data-testid="placementTracking"]',
  // サイドバーの「Today's News」記事（news_sidebar_article_<id>）
  newsArticle: '[data-testid^="news_sidebar_article"]',
  // サイドバーの「おすすめユーザー」広告枠
  sspAd: '[data-testid="whoToFollowSspAd"]',
  // 能動的操作に必要で残すべき要素（検索欄・検索フィルター）
  keep:
    '[data-testid="SearchBox_Search_Input"], [role="radiogroup"], [data-testid="searchFiltersAdvancedSearch"]',
  searchInput: '[data-testid="SearchBox_Search_Input"]',
  // 投稿入力欄（tweetTextarea_0 など）。ホーム遮断時に壊さないための目印。
  composer: '[data-testid^="tweetTextarea_"]',
  tablist: '[role="tablist"]',
  heading: 'h2[role="heading"]',
};

/**
 * cellInnerDiv がインラインの「おすすめユーザー / フォロー候補」モジュールかを判定する。
 * - フォロワー/フォロー中一覧は 1 セル 1 ユーザーかつ見出しなし → 該当しない
 * - インライン推薦は 1 セルに複数ユーザー、または見出し + ユーザーを含む
 * @param {Element} cell
 * @returns {boolean}
 */
export function isRecommendationModule(cell) {
  const users = cell.querySelectorAll(S.userCell).length;
  if (users >= 2) return true;
  if (users >= 1 && cell.querySelector('[role="heading"]')) return true;
  return false;
}
