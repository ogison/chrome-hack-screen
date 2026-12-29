// background.js - バックグラウンドスクリプト
// 拡張機能アイコンのクリックイベントを処理

// 注入するスクリプト（依存関係があるため、この順番で実行する）
const SCRIPT_FILES = [
  'utils/storage.js',
  'animations/matrix.js',
  'animations/glitch.js',
  'animations/terminal.js',
  'animations/canvas-effect.js',
  'animations/radar.js',
  'animations/network.js',
  'animations/decrypt.js',
  'animations/mushroom.js',
  'animations/cat.js',
  'animations/popup.js',
  'content.js'
];

chrome.action.onClicked.addListener(async (tab) => {
  try {
    // 保護されたページかチェック
    if (tab.url.startsWith('chrome://') || tab.url.startsWith('edge://') || tab.url.startsWith('about:')) {
      console.warn('Protected page - cannot inject scripts');
      return;
    }

    const target = { tabId: tab.id };

    // 同じページで2回注入するとクラスの二重宣言エラーになるため、注入は初回だけ行う
    const [{ result: loaded }] = await chrome.scripting.executeScript({
      target,
      func: () => typeof window.startHackingAnimation === 'function'
    });

    if (!loaded) {
      await chrome.scripting.insertCSS({ target, files: ['animations/styles.css'] });
      await chrome.scripting.executeScript({ target, files: SCRIPT_FILES });
    }

    await chrome.scripting.executeScript({
      target,
      func: () => window.startHackingAnimation()
    });

  } catch (error) {
    console.error('Failed to inject scripts:', error);
  }
});
