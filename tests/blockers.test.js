// DOM 遮断ロジックのテスト（prompt.md §15）。jsdom で fixture を組み立てる。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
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
        <div data-testid="cellInnerDiv" id="post1"><article data-testid="tweet"><time>1h</time>a</article></div>
        <div data-testid="cellInnerDiv" id="post2"><article data-testid="tweet"><time>1h</time>b</article></div>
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
        <div data-testid="cellInnerDiv" id="post1"><article data-testid="tweet"><time>1h</time>a</article></div>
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
      <div><div data-testid="cellInnerDiv" id="post1"><article data-testid="tweet"><time>1h</time>a</article></div></div>
    </div>
  `);
  applyBlocks(doc, Screen.HOME, settings({ showPlaceholder: false }));
  assert.equal(isHidden(doc.getElementById('post1')), true);
  assert.equal(doc.querySelector('.xiu-placeholder'), null);
});

test('検索結果: 本体は残り、広告と推薦は遮断される', () => {
  const doc = makeDoc(`
    <div data-testid="primaryColumn">
      <div data-testid="cellInnerDiv" id="result"><article data-testid="tweet"><time>1h</time>r</article></div>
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

test('個別投稿: 動画付き投稿（placementTracking を含む）は広告扱いしない', () => {
  // 例: 友人から共有された動画ツイートのリンクを開いたとき
  const doc = makeDoc(`
    <div data-testid="primaryColumn">
      <div data-testid="cellInnerDiv" id="main">
        <article data-testid="tweet">
          <div data-testid="tweetText">generational prompter</div>
          <div data-testid="placementTracking">
            <div data-testid="videoPlayer"><video></video></div>
          </div>
          <a href="/u/status/1"><time datetime="2026-12-11T07:57:05.000Z">7:57 AM</time></a>
        </article>
      </div>
      <div data-testid="cellInnerDiv" id="reply">
        <article data-testid="tweet">
          <div data-testid="placementTracking"><video></video></div>
          <time>1h</time>
        </article>
      </div>
    </div>
  `);
  applyBlocks(doc, Screen.STATUS, settings());
  assert.equal(isHidden(doc.getElementById('main')), false);
  assert.equal(isHidden(doc.getElementById('reply')), false);
});

test('個別投稿: 本文カラムは中身から推測して隠さず、サイドバーと関連投稿だけ遮断する', () => {
  const doc = makeDoc(`
    <div data-testid="primaryColumn">
      <div data-testid="cellInnerDiv" id="main">
        <article data-testid="tweet"><div data-testid="placementTracking">media</div></article>
      </div>
      <div data-testid="cellInnerDiv" id="reply"><article data-testid="tweet"><time>1h</time>reply</article></div>
      <div data-testid="cellInnerDiv" id="users">
        <div data-testid="UserCell">u1</div>
        <div data-testid="UserCell">u2</div>
      </div>
      <div data-testid="cellInnerDiv" id="more"><h2 role="heading">もっと見つける</h2></div>
      <div data-testid="cellInnerDiv" id="related"><article data-testid="tweet"><time>1h</time>related</article></div>
    </div>
    <div data-testid="sidebarColumn">
      <div id="trends"><div data-testid="trend">t1</div></div>
    </div>
  `);
  applyBlocks(doc, Screen.STATUS, settings());
  // 日時が取れない投稿や推薦に見える要素でも、投稿ページの本文では残す
  assert.equal(isHidden(doc.getElementById('main')), false);
  assert.equal(isHidden(doc.getElementById('reply')), false);
  assert.equal(isHidden(doc.getElementById('users')), false);
  // 関連投稿とサイドバーは遮断する
  assert.equal(isHidden(doc.getElementById('more')), true);
  assert.equal(isHidden(doc.getElementById('related')), true);
  assert.equal(isHidden(doc.getElementById('trends')), true);
});

test('広告: 投稿を含まない独立したプロモーション枠は遮断する', () => {
  const doc = makeDoc(`
    <div data-testid="primaryColumn">
      <div data-testid="cellInnerDiv" id="promo"><div data-testid="placementTracking">promo</div></div>
    </div>
  `);
  applyBlocks(doc, Screen.PROFILE, settings());
  assert.equal(isHidden(doc.getElementById('promo')), true);
});

test('広告: blockAds=false なら広告投稿を残す', () => {
  const doc = makeDoc(`
    <div data-testid="primaryColumn">
      <div data-testid="cellInnerDiv" id="ad"><article data-testid="tweet">ad</article></div>
    </div>
  `);
  applyBlocks(doc, Screen.SEARCH, settings({ blockAds: false }));
  assert.equal(isHidden(doc.getElementById('ad')), false);
});

test('プロフィール: 投稿は残り、インライン推薦だけ遮断される', () => {
  const doc = makeDoc(`
    <div data-testid="primaryColumn">
      <div data-testid="cellInnerDiv" id="post"><article data-testid="tweet"><time>1h</time>p</article></div>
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
      <div data-testid="cellInnerDiv" id="main"><article data-testid="tweet"><time>1h</time>main</article></div>
      <div data-testid="cellInnerDiv" id="reply"><article data-testid="tweet"><time>1h</time>reply</article></div>
      <div data-testid="cellInnerDiv" id="more"><h2 role="heading">もっと見つける</h2></div>
      <div data-testid="cellInnerDiv" id="related"><article data-testid="tweet"><time>1h</time>related</article></div>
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
      <div data-testid="cellInnerDiv" id="reply"><article data-testid="tweet"><time>1h</time>reply</article></div>
      <div data-testid="cellInnerDiv" id="more"><h2 role="heading">もっと見つける</h2></div>
      <div data-testid="cellInnerDiv" id="related"><article data-testid="tweet"><time>1h</time>related</article></div>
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

// 実際に保存した X の検索結果ページを使った回帰テスト。
// Today's News・トレンド・おすすめユーザーは遮断し、検索フィルターと結果は残す。
// フィクスチャ HTML は第三者の公開投稿を含むため公開リポジトリには含めない。
// ローカルに置いた場合のみ実行し、無ければ skip する。
const FIXTURE = new URL('./オルセー美術館 - Search _ X.html', import.meta.url);
const fixtureAvailable = fs.existsSync(FIXTURE);

test('実ファイル: Today’s News と各推薦を遮断し検索フィルター/結果は残す', {
  skip: fixtureAvailable ? false : 'ローカルフィクスチャ未配置のため skip',
}, () => {
  const html = fs.readFileSync(FIXTURE, 'utf8');
  const doc = new JSDOM(html).window.document;
  const hiddenDeep = (el) => {
    let cur = el;
    while (cur) {
      if (cur.getAttribute && cur.getAttribute('data-xiu-hidden') === 'true') return true;
      cur = cur.parentElement;
    }
    return false;
  };
  const heading = (re) =>
    [...doc.querySelectorAll('h1, h2')].find((h) => re.test(h.textContent));

  applyBlocks(doc, Screen.SEARCH, settings());

  // 遮断されるべき
  assert.equal(hiddenDeep(heading(/Today.s News/i)), true, "Today's News");
  assert.equal(hiddenDeep(heading(/What.s happening/i)), true, 'トレンド');
  assert.equal(hiddenDeep(doc.querySelector('[data-testid="trend"]')), true, 'trend');
  assert.equal(hiddenDeep(doc.querySelector('[data-testid="UserCell"]')), true, 'おすすめユーザー');
  assert.equal(
    hiddenDeep(doc.querySelector('[data-testid="whoToFollowSspAd"]')),
    true,
    'sspAd広告'
  );

  // 残すべき（能動的操作・検索結果）
  assert.equal(hiddenDeep(heading(/Search filters/i)), false, '検索フィルター見出し');
  assert.equal(hiddenDeep(doc.querySelector('[role="radiogroup"]')), false, '検索フィルター');
  assert.equal(
    hiddenDeep(doc.querySelector('[data-testid="searchFiltersAdvancedSearch"]')),
    false,
    '高度な検索'
  );
  const tweets = [...doc.querySelectorAll('[data-testid="primaryColumn"] [data-testid="tweet"]')];
  assert.ok(tweets.length > 0, '検索結果の投稿が存在する');
  assert.equal(tweets.filter(hiddenDeep).length, 0, '検索結果は残す');
});

// 実際に保存した X のホームを使った広告判定の回帰テスト（ローカルのみ）。
// 広告 1 件だけが遮断対象になり、通常投稿は広告扱いされないことを確認する。
const HOME_FIXTURE = new URL('./Home _ X.html', import.meta.url);

test('実ファイル: ホームの広告投稿だけを広告と判定する', {
  skip: fs.existsSync(HOME_FIXTURE) ? false : 'ローカルフィクスチャ未配置のため skip',
}, () => {
  const doc = new JSDOM(fs.readFileSync(HOME_FIXTURE, 'utf8')).window.document;
  // ホーム遮断を切り、広告判定だけを検証する
  applyBlocks(doc, Screen.HOME, settings({ blockHomeTimeline: false }));
  const cells = [...doc.querySelectorAll('[data-testid="cellInnerDiv"]')]
    .filter((c) => c.querySelector('[data-testid="tweet"]'));
  const hiddenCells = cells.filter(isHidden);
  assert.equal(hiddenCells.length, 1, '広告セルは 1 件');
  assert.match(hiddenCells[0].textContent, /PR_manga_ad2/);
});
