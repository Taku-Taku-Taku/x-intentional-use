// manifest に登録するローダー（クラシックスクリプト）。
// content script はクラシックスクリプトとして注入されるため、ここから
// ESM 本体を動的 import する。src/** は web_accessible_resources で公開する。

(async () => {
  try {
    await import(chrome.runtime.getURL('src/content/index.js'));
  } catch (e) {
    console.error('[xiu] failed to load content module', e);
  }
})();
