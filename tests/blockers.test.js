// DOM 遮断ロジックのテスト（prompt.md §15）。jsdom で fixture を組み立てる。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { applyBlocks } from '../src/content/blockers.js';
import { Screen } from '../src/content/route-detector.js';
import { DEFAULTS } from '../src/shared/settings.js';

function makeDoc(bodyHtml) {
  const dom = new JSDOM(`<!DOCTYPE html><html><body>${bodyHtml}</body></html>`);
  return dom.window.document;
}

const isHidden = (el) => el.getAttribute('data-xiu-hidden') === 'true';
const settings = (over = {}) => ({ ...DEFAULTS, ...over });

test('ホーム: 投稿一覧は遮断され、投稿入力欄は残る', () => {
  const doc = makeDoc(`
    <div data-testid="primaryColumn">
      <div role="tablist">tabs</div>
      <div id="timeline">
        <div data-testid="cellInnerDiv" id="composer">
          <div data-testid="tweetTextarea_0">composer</div>
        </div>
        <div data-testid="cellInnerDiv" id="post1"><article data-testid="tweet">a</article></div>
        <div data-testid="cellInnerDiv" id="post2"><article data-testid="tweet">b</article></div>
      </div>
    </div>
  `);
  applyBlocks(doc, Screen.HOME, settings());

  assert.equal(isHidden(doc.getElementById('post1')), true);
  assert.equal(isHidden(doc.getElementById('post2')), true);
  assert.equal(isHidden(doc.getElementById('composer')), false);
  assert.equal(isHidden(doc.querySelector('[role="tablist"]')), true);
  assert.ok(doc.querySelector('.xiu-placeholder'), 'プレースホルダーが挿入される');
});

test('ホーム: 設定を無効化すると要素が再表示される', () => {
  const doc = makeDoc(`
    <div data-testid="primaryColumn">
      <div id="timeline">
        <div data-testid="cellInnerDiv" id="post1"><article data-testid="tweet">a</article></div>
      </div>
    </div>
  `);
  applyBlocks(doc, Screen.HOME, settings());
  assert.equal(isHidden(doc.getElementById('post1')), true);

  // enabled=false で再適用 → 解除
  applyBlocks(doc, Screen.HOME, settings({ enabled: false }));
  assert.equal(isHidden(doc.getElementById('post1')), false);
  assert.equal(doc.querySelector('.xiu-placeholder'), null);
});

test('ホーム: showPlaceholder=false ならメッセージを出さない', () => {
  const doc = makeDoc(`
    <div data-testid="primaryColumn">
      <div><div data-testid="cellInnerDiv" id="post1"><article data-testid="tweet">a</article></div></div>
    </div>
  `);
  applyBlocks(doc, Screen.HOME, settings({ showPlaceholder: false }));
  assert.equal(isHidden(doc.getElementById('post1')), true);
  assert.equal(doc.querySelector('.xiu-placeholder'), null);
});

test('検索結果: 本体は残り、広告と推薦は遮断される', () => {
  const doc = makeDoc(`
    <div data-testid="primaryColumn">
      <div data-testid="cellInnerDiv" id="result"><article data-testid="tweet">r</article></div>
      <div data-testid="cellInnerDiv" id="ad">
        <div data-testid="placementTracking"><article data-testid="tweet">ad</article></div>
      </div>
      <div data-testid="cellInnerDiv" id="wtf">
        <div role="heading">おすすめユーザー</div>
        <div data-testid="UserCell">u1</div>
        <div data-testid="UserCell">u2</div>
      </div>
    </div>
  `);
  applyBlocks(doc, Screen.SEARCH, settings());
  assert.equal(isHidden(doc.getElementById('result')), false);
  assert.equal(isHidden(doc.getElementById('ad')), true);
  assert.equal(isHidden(doc.getElementById('wtf')), true);
});

test('プロフィール: 投稿は残り、インライン推薦だけ遮断される', () => {
  const doc = makeDoc(`
    <div data-testid="primaryColumn">
      <div data-testid="cellInnerDiv" id="post"><article data-testid="tweet">p</article></div>
      <div data-testid="cellInnerDiv" id="wtf">
        <div data-testid="UserCell">u1</div>
        <div data-testid="UserCell">u2</div>
      </div>
    </div>
  `);
  applyBlocks(doc, Screen.PROFILE, settings());
  assert.equal(isHidden(doc.getElementById('post')), false);
  assert.equal(isHidden(doc.getElementById('wtf')), true);
});

test('フォロワー一覧: 1セル1ユーザーの UserCell は遮断しない', () => {
  const doc = makeDoc(`
    <div data-testid="primaryColumn">
      <div data-testid="cellInnerDiv" id="u1"><div data-testid="UserCell">a</div></div>
      <div data-testid="cellInnerDiv" id="u2"><div data-testid="UserCell">b</div></div>
    </div>
  `);
  applyBlocks(doc, Screen.PROFILE, settings());
  assert.equal(isHidden(doc.getElementById('u1')), false);
  assert.equal(isHidden(doc.getElementById('u2')), false);
});

test('個別投稿: 返信は残り、関連投稿は遮断される', () => {
  const doc = makeDoc(`
    <div data-testid="primaryColumn">
      <div data-testid="cellInnerDiv" id="main"><article data-testid="tweet">main</article></div>
      <div data-testid="cellInnerDiv" id="reply"><article data-testid="tweet">reply</article></div>
      <div data-testid="cellInnerDiv" id="more"><h2 role="heading">もっと見つける</h2></div>
      <div data-testid="cellInnerDiv" id="related"><article data-testid="tweet">related</article></div>
    </div>
  `);
  applyBlocks(doc, Screen.STATUS, settings());
  assert.equal(isHidden(doc.getElementById('main')), false);
  assert.equal(isHidden(doc.getElementById('reply')), false);
  assert.equal(isHidden(doc.getElementById('more')), true);
  assert.equal(isHidden(doc.getElementById('related')), true);
});

test('個別投稿: blockRelated=false なら関連投稿を隠さない', () => {
  const doc = makeDoc(`
    <div data-testid="primaryColumn">
      <div data-testid="cellInnerDiv" id="reply"><article data-testid="tweet">reply</article></div>
      <div data-testid="cellInnerDiv" id="more"><h2 role="heading">もっと見つける</h2></div>
      <div data-testid="cellInnerDiv" id="related"><article data-testid="tweet">related</article></div>
    </div>
  `);
  applyBlocks(doc, Screen.STATUS, settings({ blockRelated: false }));
  assert.equal(isHidden(doc.getElementById('related')), false);
});

test('サイドバー: トレンドとおすすめは遮断され、検索欄は残る', () => {
  const doc = makeDoc(`
    <div data-testid="primaryColumn"></div>
    <div data-testid="sidebarColumn">
      <div id="searchwrap"><div data-testid="SearchBox_Search_Input">search</div></div>
      <div aria-label="trends" id="trends"><div data-testid="trend">t1</div></div>
      <div aria-label="whoto" id="whoto"><div data-testid="UserCell">u1</div></div>
    </div>
  `);
  applyBlocks(doc, Screen.HOME, settings());
  assert.equal(isHidden(doc.getElementById('trends')), true);
  assert.equal(isHidden(doc.getElementById('whoto')), true);
  assert.equal(isHidden(doc.getElementById('searchwrap')), false);
});

test('サイドバー: blockTrends=false ならトレンドを残す', () => {
  const doc = makeDoc(`
    <div data-testid="primaryColumn"></div>
    <div data-testid="sidebarColumn">
      <div aria-label="trends" id="trends"><div data-testid="trend">t1</div></div>
    </div>
  `);
  applyBlocks(doc, Screen.SEARCH, settings({ blockTrends: false }));
  assert.equal(isHidden(doc.getElementById('trends')), false);
});
