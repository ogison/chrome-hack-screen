// content.js - アニメーションコントローラー
// すべてのアニメーション効果を統合し、管理する

/* global SettingsManager, MatrixEffect, TerminalEffect, GlitchEffect */
/* global RadarEffect, NetworkEffect, DecryptEffect, MushroomEffect, CatEffect, PopupEffect */

// スタイル名と、使用するエフェクトの対応（配列の順に重ねて表示する）
const STYLE_EFFECTS = {
  mix: [MatrixEffect, TerminalEffect, GlitchEffect],
  matrix: [MatrixEffect],
  terminal: [TerminalEffect],
  glitch: [GlitchEffect],
  radar: [RadarEffect],
  network: [NetworkEffect],
  decrypt: [DecryptEffect],
  mushroom: [MushroomEffect],
  cat: [CatEffect],
  popup: [PopupEffect]
};

class HackingAnimation {
  constructor() {
    this.container = null;
    this.effects = [];
    this.settings = null;
    this.isRunning = false;
  }

  async init() {
    // 設定を読み込み
    this.settings = await SettingsManager.getSettings();

    // オーバーレイコンテナの作成
    this.createContainer();

    // アニメーション開始
    this.startEffects();

    // イベントリスナーの設定
    this.setupEventListeners();

    // 自動停止タイマー
    this.autoStop();

    this.isRunning = true;
  }

  createContainer() {
    this.container = document.createElement('div');
    this.container.id = 'hack-animation-overlay';
    this.container.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      z-index: 2147483647;
      pointer-events: auto;
      background: rgba(0, 0, 0, 0.9);
      font-family: 'Courier New', monospace;
    `;
    document.body.appendChild(this.container);
  }

  startEffects() {
    const effectClasses = STYLE_EFFECTS[this.settings.style] || STYLE_EFFECTS.mix;
    effectClasses.forEach(EffectClass => {
      const effect = new EffectClass(this.container, this.settings);
      effect.init();
      this.effects.push(effect);
    });
  }

  setupEventListeners() {
    // ESCキーで終了
    const escapeHandler = (e) => {
      if (e.key === 'Escape') {
        this.stop();
      }
    };
    document.addEventListener('keydown', escapeHandler);
    this.escapeHandler = escapeHandler;

    // クリックで終了
    const clickHandler = () => {
      this.stop();
    };
    this.container.addEventListener('click', clickHandler);
    this.clickHandler = clickHandler;

    // スペースキーで一時停止/再開（オプション機能）
    const spaceHandler = (e) => {
      if (e.key === ' ' && e.target === document.body) {
        e.preventDefault();
        this.togglePause();
      }
    };
    document.addEventListener('keydown', spaceHandler);
    this.spaceHandler = spaceHandler;
  }

  togglePause() {
    // 一時停止/再開機能（将来の実装用）
    console.log('Pause/Resume feature - to be implemented');
  }

  autoStop() {
    const duration = this.settings.duration * 1000;
    this.autoStopTimer = setTimeout(() => {
      this.stop();
    }, duration);
  }

  stop() {
    if (!this.isRunning) return;

    this.isRunning = false;

    // タイマーのクリア
    if (this.autoStopTimer) {
      clearTimeout(this.autoStopTimer);
    }

    // すべてのエフェクトを破棄
    this.effects.forEach(effect => {
      if (effect && typeof effect.destroy === 'function') {
        effect.destroy();
      }
    });
    this.effects = [];

    // イベントリスナーの削除
    if (this.escapeHandler) {
      document.removeEventListener('keydown', this.escapeHandler);
    }
    if (this.spaceHandler) {
      document.removeEventListener('keydown', this.spaceHandler);
    }

    // コンテナの削除
    if (this.container && this.container.parentNode) {
      this.container.remove();
    }

    // グローバルインスタンスの削除
    delete window.hackingAnimationInstance;
  }
}

// background.js から、アイコンがクリックされるたびに呼ばれる
window.startHackingAnimation = () => {
  if (window.hackingAnimationInstance) {
    console.log('Hacking animation is already running');
    return;
  }
  window.hackingAnimationInstance = new HackingAnimation();
  window.hackingAnimationInstance.init();
};
