# 技術選定

`prompt.md` の要件に基づく技術選定。実装時はこのドキュメントを前提とすること。

## 選定サマリ

| 項目 | 選定 | 補足 |
|---|---|---|
| プラットフォーム | Chrome 拡張機能 Manifest V3 | 要件で指定 |
| 言語 | Vanilla JavaScript (ES2022, ESM) | TypeScript 不採用 |
| ビルドツール | なし（バンドラ・トランスパイラ不使用） | 動的 import でモジュール読み込み |
| 拡張の構成要素 | content script + options page のみ | background (service worker) なし |
| 要素の非表示方式 | `data-xiu-hidden` 属性 + 静的 CSS (`display: none !important`) | 復元可能・DOM 非破壊 |
| 設定保存 | `chrome.storage.sync` + `chrome.storage.onChanged` | 要件で指定。即時反映は onChanged で実現 |
| SPA 対応 | `MutationObserver` + `history.pushState/replaceState` ラップ + `popstate` | 外部ライブラリ不使用 |
| テストランナー | Node.js 組み込み `node:test` | 追加依存ゼロ |
| DOM テスト | jsdom（唯一の devDependency） | HTML fixture 検証用 |
| Lint / 構文確認 | ESLint (flat config, `@eslint/js` recommended) + `node --check` | 最小構成 |
| パッケージ管理 | npm | Homebrew の Node.js を使用 |
| ランタイム依存 | ゼロ | 外部 CDN・外部ライブラリなし（要件 §11） |

## 各選定の理由

### 1. 言語: Vanilla JavaScript（TypeScript 不採用）

- 規模が小さい（content script 数ファイル + options page）。prompt.md §12 も「ビルドツールを使わずに実装できる規模であれば素の JavaScript でよい」としている。
- TypeScript を入れるとビルド工程が必須になり、「Chrome へパッケージ化されていない拡張機能として直接読み込む」導入手順が複雑化する。ソース = 配布物のままにできる利点を優先。
- 型の代わりに JSDoc コメント（`@typedef` / `@param`）を要所（設定オブジェクト、画面分類の戻り値）に付ける。エディタ補完はこれで十分。

### 2. ビルドツール: なし

- リポジトリのファイルをそのまま `chrome://extensions` で読み込める構成にする。ビルド成果物の管理・README への手順記載（§12 の条件）が不要になる。
- **モジュール読み込み方式**: MV3 の content script はクラシックスクリプトとして注入されるため、manifest には小さなローダー 1 ファイルだけを登録し、そこから `import(chrome.runtime.getURL('src/content/index.js'))` で ESM を動的 import する。
  - `src/**` を `web_accessible_resources` に登録する必要がある（x.com のみに `matches` を絞る）。
  - これによりソースは素直な ESM で書け、Node のテストからも同じファイルをそのまま import できる（テスト用シム不要）。
- 代替案として「manifest の `js` 配列に依存順で全ファイルを列挙し、グローバル名前空間を共有する」方式もあるが、テストから import しにくくなるため不採用。

### 3. 拡張の構成: content script + options page のみ（background なし）

- 設定の読み書き（`chrome.storage`）は content script と options page から直接行えるため、service worker を置く理由がない。
- 構成要素を減らすことで、権限・メッセージパッシング・ライフサイクル管理が不要になり、§11 の「必要最小限」に合致する。
- 権限は `storage` と `host_permissions`（`https://x.com/*`, `https://twitter.com/*`）のみ。`tabs` / `webRequest` / `scripting` は使わない。

### 4. 非表示方式: data 属性 + 静的 CSS

- content script は対象要素に `data-xiu-hidden` を付与するだけにし、実際の非表示は静的 CSS（`content.css`、manifest の `css` で `document_start` に注入）の `[data-xiu-hidden] { display: none !important; }` に任せる。
- 理由:
  - 設定変更時は属性を外すだけで復元できる（§13「復元可能な非表示方式」）。
  - 拡張機能を無効化すると CSS ごと消えて通常表示に戻る（受け入れ条件 14）。
  - 仮想スクロールで DOM が再利用されても、属性の有無で「処理済みか」を判定でき、二重処理を防げる。
- ホームタイムラインの遮断メッセージは `xiu-placeholder` クラスの要素を 1 つ挿入する方式（拡張機能側で生成する唯一の DOM）。

### 5. SPA 対応: MutationObserver + history API フック

- URL 変更検知は `history.pushState` / `replaceState` のラップと `popstate` リスナーの併用。ポーリングは使わない。
- MutationObserver は `document.body` を 1 つだけ監視し、`requestAnimationFrame` ベース（または ~100ms trailing）のスロットリングでバッチ処理する。変更のたびに全 DOM を走査せず、追加ノード配下に限定してセレクタ照合する。
- ライブラリ（例: navigation-api polyfill）は不要。対象ブラウザが Chromium 系のみなので、将来的に Navigation API へ移行可能だが、現時点では history フックの方が枯れている。

### 6. テスト: node:test + jsdom

- 画面分類ロジック（純粋関数）は `node:test` + `node:assert` で依存ゼロのままテストできる（§15 の最低要件）。
- DOM 判定テストは HTML fixture を jsdom に読み込ませて検証する。jsdom を唯一の devDependency とする。
- Vitest / Jest は不採用: ランナー・トランスフォーマが不要な規模であり、`node --test` で完結する。
- 実ブラウザ E2E（Puppeteer / Playwright）は不採用: x.com へのログインが必要で CI 不可能なため、手動確認チェックリスト（README 記載、§18）で代替する。

### 7. Lint: ESLint flat config（最小構成）

- `eslint` + `@eslint/js` の recommended のみ。プラグインは追加しない。
- 併せて `find src -name '*.js' -exec node --check {} +` を npm script にして構文確認（§17 手順 6）に使う。

## ディレクトリ構成

prompt.md §12 の推奨構成をそのまま採用する（変更する合理的理由がない）。追加点のみ:

- `src/content/main.js` — manifest に登録する ESM ローダー（動的 import の起点）
- `tests/fixtures/` — DOM テスト用 HTML fixture

## npm scripts（想定）

```json
{
  "test": "node --test tests/",
  "lint": "eslint src/ tests/",
  "check": "find src -name '*.js' -exec node --check {} +"
}
```

## 不採用としたものの一覧

| 候補 | 不採用理由 |
|---|---|
| TypeScript | ビルド必須になる。規模に対して過剰 |
| Vite / esbuild / CRXJS | 同上。ソース直読みの利点を失う |
| Vitest / Jest | node:test で足りる |
| Puppeteer / Playwright | ログイン必須の対象サイトで自動化不可・規約リスク |
| background service worker | 用途がない。権限・複雑さの削減を優先 |
| declarativeNetRequest / webRequest | 通信改変は §19 で禁止。表示制御のみで達成する |
| CSS のみの遮断（stylesheet 単体） | 画面分類・設定連動・placeholder 表示に JS が必須なため、CSS 単体では要件を満たせない |
