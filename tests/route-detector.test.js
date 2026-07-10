// 画面分類ロジックの単体テスト（prompt.md §15）。chrome/DOM 非依存。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyRoute, Screen } from '../src/content/route-detector.js';

const cases = [
  ['/home', '', Screen.HOME],
  ['/explore', '', Screen.EXPLORE],
  ['/explore', '?q=ROS2', Screen.SEARCH],
  ['/search', '?q=ROS2', Screen.SEARCH],
  ['/hashtag/ROS2', '', Screen.SEARCH],
  ['/example_user', '', Screen.PROFILE],
  ['/example_user/with_replies', '', Screen.PROFILE],
  ['/example_user/media', '', Screen.PROFILE],
  ['/example_user/followers', '', Screen.PROFILE],
  ['/example_user/status/123456789', '', Screen.STATUS],
  ['/notifications', '', Screen.NOTIFICATIONS],
  ['/notifications/mentions', '', Screen.NOTIFICATIONS],
  ['/i/bookmarks', '', Screen.BOOKMARKS],
  ['/i/lists/123456', '', Screen.LISTS],
  ['/example_user/lists', '', Screen.LISTS],
  ['/messages', '', Screen.MESSAGES],
  ['/messages/123', '', Screen.MESSAGES],
  ['/settings', '', Screen.SETTINGS],
  ['/settings/profile', '', Screen.SETTINGS],
  ['/compose/post', '', Screen.COMPOSE],
  ['/i/timeline', '', Screen.OTHER],
  ['/tos', '', Screen.OTHER],
  ['/', '', Screen.OTHER],
];

for (const [path, search, expected] of cases) {
  test(`${path}${search} -> ${expected}`, () => {
    assert.equal(classifyRoute(path, search), expected);
  });
}

test('末尾スラッシュを正規化する', () => {
  assert.equal(classifyRoute('/home/', ''), Screen.HOME);
});

test('プロフィールとシステム用URLを区別する', () => {
  assert.equal(classifyRoute('/home', ''), Screen.HOME);
  assert.notEqual(classifyRoute('/home', ''), Screen.PROFILE);
});
