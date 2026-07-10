// 現在の画面を URL から分類する（prompt.md §10）。
// 純粋関数のみ。DOM や chrome API に依存しないので単体テストが容易。

export const Screen = {
  HOME: 'home',
  EXPLORE: 'explore', // 検索前の Explore（トレンド等）
  SEARCH: 'search', // 検索結果・ハッシュタグ結果
  PROFILE: 'profile',
  STATUS: 'status', // 個別投稿
  NOTIFICATIONS: 'notifications',
  BOOKMARKS: 'bookmarks',
  LISTS: 'lists',
  MESSAGES: 'messages',
  SETTINGS: 'settings',
  COMPOSE: 'compose', // 投稿作成モーダル（/compose/...）
  OTHER: 'other',
};

// ユーザー名として解釈してはいけない予約パス。
// 先頭セグメントがここに含まれ、かつ個別処理されない場合は OTHER にする。
const RESERVED_FIRST = new Set([
  'i',
  'intent',
  'login',
  'logout',
  'signup',
  'account',
  'session',
  'welcome',
  'tos',
  'privacy',
  'about',
  'download',
  'jobs',
  'follower_requests',
  'settings',
]);

/**
 * @param {string} pathname 例: "/example_user/status/123"
 * @param {string} [search] 例: "?q=ROS2"
 * @returns {string} Screen の値
 */
export function classifyRoute(pathname, search = '') {
  const path = String(pathname || '/').replace(/\/+$/, '') || '/';
  const segments = path.split('/').filter(Boolean);
  const params = new URLSearchParams(String(search || '').replace(/^\?/, ''));

  if (segments.length === 0) {
    // ルート "/"。ログイン時は /home へリダイレクトされるため、
    // ここでは安全側に倒して OTHER（遮断しない）。
    return Screen.OTHER;
  }

  const [first, second, third] = segments;

  // 投稿作成モーダル（他画面の上に重なる）
  if (first === 'compose') return Screen.COMPOSE;

  if (first === 'home') return Screen.HOME;

  if (first === 'explore') {
    // /explore?q=... はトレンドをクリックした検索結果扱い
    return params.has('q') ? Screen.SEARCH : Screen.EXPLORE;
  }

  if (first === 'search') return Screen.SEARCH;

  // ハッシュタグクリックはユーザー起点の検索結果 → 許可
  if (first === 'hashtag') return Screen.SEARCH;

  if (first === 'notifications') return Screen.NOTIFICATIONS;

  if (first === 'messages') return Screen.MESSAGES;

  if (first === 'settings') return Screen.SETTINGS;

  if (first === 'i') {
    if (second === 'bookmarks') return Screen.BOOKMARKS;
    if (second === 'lists') return Screen.LISTS;
    return Screen.OTHER;
  }

  // 予約語はプロフィールと誤認しない
  if (RESERVED_FIRST.has(first)) return Screen.OTHER;

  // ここから先はプロフィール配下（/{username}/...）
  if (second === 'status' && third) return Screen.STATUS;
  if (second === 'lists') return Screen.LISTS;

  // /{username}, /{username}/with_replies, /media, /likes,
  // /highlights, /followers, /following など
  return Screen.PROFILE;
}
