// animations/canvas-effect.js - Canvasアニメーションの共通基盤
// リサイズ・高解像度対応・ループ・後片付けを担当し、各エフェクトは setup() と draw() だけを実装する

const EFFECT_PALETTES = {
  green: { main: '0, 255, 70', alert: '255, 70, 70' },
  red: { main: '255, 70, 70', alert: '255, 210, 70' },
  blue: { main: '70, 170, 255', alert: '255, 90, 90' }
};

class CanvasEffect {
  constructor(container, settings = {}) {
    this.container = container;
    this.duration = settings.duration || 10; // 秒
    this.palette = EFFECT_PALETTES[settings.colorScheme] || EFFECT_PALETTES.green;
    this.canvas = null;
    this.ctx = null;
    this.width = 0;
    this.height = 0;
    this.animationId = null;
    this.startTime = 0;
    this.lastTime = 0;
  }

  init() {
    this.canvas = document.createElement('canvas');
    this.canvas.style.cssText = 'position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none;';
    this.container.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');

    this.resize();
    this.resizeHandler = () => this.resize();
    window.addEventListener('resize', this.resizeHandler);

    this.startTime = performance.now();
    this.lastTime = this.startTime;
    this.loop();
  }

  resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width * ratio;
    this.canvas.height = this.height * ratio;
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.setup();
  }

  loop() {
    const now = performance.now();
    const time = (now - this.startTime) / 1000;
    const delta = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;

    // progress は継続時間に対する進行度（0〜1）。どの長さの設定でも最後まで演出が流れる
    this.draw(time, delta, Math.min(time / this.duration, 1));

    this.animationId = requestAnimationFrame(() => this.loop());
  }

  // 配置の初期化（起動時とリサイズ時に呼ばれる）
  setup() {}

  // 1フレーム分の描画。引数は (開始からの秒数, 前フレームからの秒数, 進行度)
  draw() {}

  main(alpha = 1) {
    return `rgba(${this.palette.main}, ${alpha})`;
  }

  alert(alpha = 1) {
    return `rgba(${this.palette.alert}, ${alpha})`;
  }

  clear(color = '#000') {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(0, 0, this.width, this.height);
  }

  // 画面中央などに出す枠付きメッセージ
  drawBanner(text, y, color, background = 'rgba(0, 0, 0, 0.85)', fontFamily = '"Courier New", monospace') {
    const { ctx } = this;
    const size = Math.max(18, Math.min(44, this.width / 24));
    ctx.save();
    ctx.font = `bold ${size}px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const boxWidth = Math.min(ctx.measureText(text).width + size * 2, this.width - 16);
    const boxHeight = size * 2.2;
    const x = (this.width - boxWidth) / 2;
    ctx.fillStyle = background;
    ctx.fillRect(x, y - boxHeight / 2, boxWidth, boxHeight);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y - boxHeight / 2, boxWidth, boxHeight);
    ctx.fillStyle = color;
    ctx.fillText(text, this.width / 2, y, boxWidth - size);
    ctx.restore();
  }

  destroy() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
      this.resizeHandler = null;
    }
    if (this.canvas) {
      this.canvas.remove();
      this.canvas = null;
      this.ctx = null;
    }
  }

  static random(min, max) {
    return min + Math.random() * (max - min);
  }

  static pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  static clamp(value, min = 0, max = 1) {
    return Math.max(min, Math.min(max, value));
  }

  // 少し行き過ぎてから戻る「ポンッ」という動き
  static easeOutBack(t) {
    const x = CanvasEffect.clamp(t) - 1;
    return 1 + 2.7 * x * x * x + 1.7 * x * x;
  }

  // 架空のIPアドレス（RFC 5737 の文書用アドレスのみを使い、実在のホストを表示しない）
  static fakeIp() {
    const prefix = CanvasEffect.pick(['192.0.2', '198.51.100', '203.0.113']);
    return `${prefix}.${1 + Math.floor(Math.random() * 254)}`;
  }
}

// グローバルに公開
if (typeof window !== 'undefined') {
  window.CanvasEffect = CanvasEffect;
}
