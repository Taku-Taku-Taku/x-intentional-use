// 画面ごとの許可/遮断ルール（prompt.md §4, §13）。
// DOM を破壊せず data 属性で復元可能に非表示化する。root を引数で受け取り、
// document へ暗黙依存しないので jsdom を使ったテストからも呼べる。

import { HIDDEN_ATTR, PLACEHOLDER_CLASS } from './constants.js';
import { S, isPromotedTweet, isRecommendationModule } from './selectors.js';
import { Screen } from './route-detector.js';

export const PLACEHOLDER_TEXT =
  'ホームタイムラインは無目的な閲覧を防ぐため非表示にしています。' +
  '検索、プロフィール、通知、ブックマークなどは利用できます。';

// --- 低レベルユーティリティ ----------------------------------------------

function hide(el) {
  if (el && el.getAttribute(HIDDEN_ATTR) !== 'true') {
    el.setAttribute(HIDDEN_ATTR, 'true');
    return 1;
  }
  return 0;
}

export function unhideAll(root) {
  let n = 0;
  root.querySelectorAll(`[${HIDDEN_ATTR}="true"]`).forEach((el) => {
    el.removeAttribute(HIDDEN_ATTR);
    n += 1;
  });
  return n;
}

export function removePlaceholders(root) {
  root.querySelectorAll(`.${PLACEHOLDER_CLASS}`).forEach((el) => el.remove());
}

function ownerDoc(root) {
  return root.ownerDocument || root;
}

function insertPlaceholder(anchorParent) {
  if (!anchorParent || anchorParent.querySelector(`.${PLACEHOLDER_CLASS}`)) return;
  const doc = ownerDoc(anchorParent);
  const box = doc.createElement('div');
  box.className = PLACEHOLDER_CLASS;
  box.setAttribute('data-xiu', 'placeholder');
  box.textContent = PLACEHOLDER_TEXT;
  anchorParent.insertBefore(box, anchorParent.firstChild);
}

// --- 全画面共通の遮断 ------------------------------------------------------

// 広告・プロモーション投稿（prompt.md §4 各所）
// placementTracking は通常投稿の動画にも付くため、それだけでは隠さない。
// 動画付きの投稿（個別投稿ページの本体を含む）を誤って消さないようにする。
function blockPromoted(root) {
  let n = 0;
  const hideCellOf = (el) => hide(el.closest(S.cell) || el);

  // 広告投稿：日時を持たない投稿
  root.querySelectorAll(S.tweet).forEach((tweet) => {
    if (isPromotedTweet(tweet)) n += hideCellOf(tweet);
  });

  // 投稿を含まない独立したプロモーション枠
  root.querySelectorAll(S.placementTracking).forEach((el) => {
    if (el.closest(S.tweet) || el.querySelector(S.tweet)) return;
    n += hideCellOf(el);
  });
  return n;
}

// タイムライン中にインライン挿入される「おすすめユーザー / フォロー候補」
function blockInlineRecommendations(root) {
  let n = 0;
  root.querySelectorAll(S.cell).forEach((cell) => {
    if (isRecommendationModule(cell)) n += hide(cell);
  });
  return n;
}

// サイドバー内で marker を含む「セクション」を求める。
// 検索欄・検索フィルターなど残すべき要素(S.keep)を巻き込む一歩手前まで上り、
// トレンド/ニュース/おすすめが同じ外枠に同居していても個別に切り出せるようにする。
function sidebarSection(marker, sb) {
  let el = marker;
  while (el.parentElement && el.parentElement !== sb) {
    // 親が残すべき要素を含む＝ここがセクションの並ぶ階層。これ以上は上らない。
    if (el.parentElement.querySelector(S.keep)) break;
    el = el.parentElement;
  }
  // セクション自身が残すべき要素を含むなら誤爆防止で対象外にする
  if (el === sb || el.querySelector(S.keep)) return null;
  return el;
}

// 右サイドバー（prompt.md §4.3）。検索欄・検索フィルターは残す。
function blockSidebar(root, settings) {
  const sb = root.querySelector(S.sidebarColumn);
  if (!sb) return 0;
  let n = 0;

  const hideSection = (marker) => {
    const section = sidebarSection(marker, sb);
    return section ? hide(section) : 0;
  };

  if (settings.blockTrends) {
    // トレンドと「Today's News」ニュース枠
    sb.querySelectorAll(S.trend).forEach((t) => { n += hideSection(t); });
    sb.querySelectorAll(S.newsArticle).forEach((a) => { n += hideSection(a); });
  }
  if (settings.blockWhoToFollow) {
    sb.querySelectorAll(S.userCell).forEach((u) => { n += hideSection(u); });
  }
  if (settings.blockAds) {
    sb.querySelectorAll(S.sspAd).forEach((a) => { n += hideSection(a); });
  }
  return n;
}

// --- 画面別の遮断 ----------------------------------------------------------

// ホーム（prompt.md §4.1）。投稿一覧を隠し、投稿入力欄は残す。
function blockHome(primary, settings) {
  let n = 0;
  let anchorParent = null;

  primary.querySelectorAll(S.cell).forEach((cell) => {
    // 投稿入力欄を含むセルは絶対に隠さない
    if (cell.querySelector(S.composer)) return;
    if (hide(cell)) {
      n += 1;
      if (!anchorParent) anchorParent = cell.parentElement;
    }
  });

  // 「おすすめ / フォロー中」タブ
  const tablist = primary.querySelector(S.tablist);
  if (tablist) {
    if (hide(tablist)) n += 1;
    if (!anchorParent) anchorParent = tablist.parentElement;
  }

  if (settings.showPlaceholder && anchorParent) {
    insertPlaceholder(anchorParent);
  }
  return n;
}

// 検索前 Explore（prompt.md §4.2）。トレンド等を隠し検索欄は残す。
function blockExplore(primary) {
  let n = 0;
  primary.querySelectorAll(S.cell).forEach((cell) => {
    if (cell.querySelector(S.searchInput)) return;
    n += hide(cell);
  });
  primary.querySelectorAll(S.trend).forEach((t) => {
    n += hide(t.closest(S.cell) || t);
  });
  const tablist = primary.querySelector(S.tablist);
  if (tablist) n += hide(tablist);
  return n;
}

// 個別投稿（prompt.md §4.4）。返信は残し「もっと見つける / 関連投稿」を隠す。
// 会話セル内に現れる最初の見出し(h2)を関連投稿ブロックの開始点とみなす。
function blockStatusRelated(primary) {
  const cells = Array.from(primary.querySelectorAll(S.cell));
  let cut = -1;
  for (let i = 0; i < cells.length; i += 1) {
    if (cells[i].querySelector(S.heading)) {
      cut = i;
      break;
    }
  }
  if (cut < 0) return 0;
  let n = 0;
  for (let i = cut; i < cells.length; i += 1) n += hide(cells[i]);
  return n;
}

// --- エントリポイント ------------------------------------------------------

/**
 * 指定 root に対して現在の画面の遮断ルールを適用する。
 * 冪等：毎回いったん全解除してから再適用するため、設定変更・無効化で
 * 非表示が確実に解除される（prompt.md §13, 受け入れ条件14）。
 * @param {Document|Element} root
 * @param {string} screen Screen の値
 * @param {object} settings
 * @returns {{screen:string, hidden:number, cleared:number}}
 */
export function applyBlocks(root, screen, settings) {
  // COMPOSE は既存画面に重なるモーダル。
  // unhideAll を呼ばず、新たに挿入されるセルも含めてブロックを継続する。
  if (screen === Screen.COMPOSE) {
    if (settings.enabled) {
      const primary = root.querySelector(S.primaryColumn) || root;
      if (settings.blockAds) blockPromoted(root);
      if (settings.blockWhoToFollow) blockInlineRecommendations(root);
      blockSidebar(root, settings);
      if (settings.blockHomeTimeline) blockHome(primary, { ...settings, showPlaceholder: false });
    }
    return { screen, hidden: 0, cleared: 0 };
  }

  const cleared = unhideAll(root);
  removePlaceholders(root);

  if (!settings.enabled) {
    return { screen, hidden: 0, cleared };
  }

  const primary = root.querySelector(S.primaryColumn) || root;
  let hidden = 0;

  // 個別投稿ページ（共有リンク等で開いた投稿と返信）は、ユーザーが明示的に開いたもの。
  // 中身から推測する遮断（広告・インライン推薦）は誤判定で本文を消しうるため、
  // URL で判定して本文カラムには適用しない。サイドバーと関連投稿だけを遮断する。
  const protectPrimary = screen === Screen.STATUS;

  // 全画面共通
  if (!protectPrimary) {
    if (settings.blockAds) hidden += blockPromoted(root);
    if (settings.blockWhoToFollow) hidden += blockInlineRecommendations(root);
  }
  hidden += blockSidebar(root, settings);

  // 画面別
  switch (screen) {
    case Screen.HOME:
      if (settings.blockHomeTimeline) hidden += blockHome(primary, settings);
      break;
    case Screen.EXPLORE:
      if (settings.blockTrends) hidden += blockExplore(primary);
      break;
    case Screen.STATUS:
      if (settings.blockRelated) hidden += blockStatusRelated(primary);
      break;
    default:
      // search / profile / notifications / bookmarks / lists / messages /
      // settings / compose / other は共通遮断のみ（本体コンテンツは許可）
      break;
  }

  return { screen, hidden, cleared };
}
