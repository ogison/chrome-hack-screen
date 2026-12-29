// animations/mushroom.js - 画面がキノコだらけになるアニメーション（おバカ）

/* global CanvasEffect */

const MUSHROOM_TYPES = [
  { shape: 'dome', cap: '#e23b2e', stem: '#fff3dc', dots: '#ffffff' }, // ベニテングタケ
  { shape: 'dome', cap: '#e23b2e', stem: '#fff3dc', dots: '#ffffff' }, // 主役なので多めに生やす
  { shape: 'dome', cap: '#7a4a2a', stem: '#ecd9b8', cross: '#d9b98a' }, // しいたけ
  { shape: 'dome', cap: '#f29a2e', stem: '#fff0cf', dots: '#ffe9a8' }, // オレンジのやつ
  { shape: 'dome', cap: '#8e5bd6', stem: '#eee2ff', dots: '#d9c2ff' }, // あやしい紫のやつ
  { shape: 'eringi', cap: '#b98d5e', stem: '#fbf3e4' }, // エリンギ
  { shape: 'cluster', cap: '#fff0c2', stem: '#fffaea', stalks: 7 }, // えのき
  { shape: 'cluster', cap: '#a9764a', stem: '#f3e4cb', stalks: 4 } // しめじ
];

class MushroomEffect extends CanvasEffect {
  setup() {
    // 奥（上）から手前（下）へ列を作り、画面を隙間なく埋める
    const columnGap = 74;
    const rowGap = 54;
    const rows = Math.ceil(this.height / rowGap) + 2;
    const columns = Math.ceil(this.width / columnGap) + 1;
    this.mushrooms = [];

    for (let row = 0; row < rows; row++) {
      const depth = row / (rows - 1); // 0: 奥, 1: 手前
      for (let column = 0; column < columns; column++) {
        // 手前から奥へ広がっていくが、ときどき変な場所にもいきなり生える
        const spread = Math.random() < 0.08
          ? Math.random()
          : (1 - depth) * 0.75 + Math.random() * 0.25;
        this.mushrooms.push({
          type: CanvasEffect.pick(MUSHROOM_TYPES),
          x: (column + (row % 2) * 0.5) * columnGap + CanvasEffect.random(-22, 22),
          y: (row + 1) * rowGap + CanvasEffect.random(-14, 14),
          size: (92 + depth * 26) * CanvasEffect.random(0.8, 1.25),
          birth: 0.02 + Math.pow(spread, 0.75) * 0.76,
          phase: Math.random() * Math.PI * 2,
          sway: CanvasEffect.random(1.6, 3.2),
          face: Math.random() < 0.6 ? CanvasEffect.pick(['smile', 'open', 'flat']) : null
        });
      }
    }
    this.mushrooms.sort((a, b) => a.y - b.y);

    this.spores = Array.from({ length: 70 }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: CanvasEffect.random(1, 3.5),
      speed: CanvasEffect.random(0.03, 0.09),
      phase: Math.random() * Math.PI * 2
    }));
  }

  draw(time, _delta, progress) {
    this.clear('#0b140c');
    let count = 0;
    this.mushrooms.forEach(mushroom => {
      const age = (progress - mushroom.birth) * this.duration;
      if (age <= 0) return;
      count++;
      this.drawMushroom(mushroom, age, time);
    });
    this.drawSpores(time, progress);
    this.drawStatus(count, progress);
    if (progress > 0.85) {
      this.drawBanner('キノコだらけになりました', this.height / 2, '#fff', 'rgba(200, 40, 30, 0.95)', 'sans-serif');
    }
  }

  drawMushroom(mushroom, age, time) {
    const { ctx } = this;
    const { type, size } = mushroom;
    const grow = CanvasEffect.easeOutBack(age / 0.55);
    if (grow <= 0) return;

    ctx.save();
    ctx.translate(mushroom.x, mushroom.y);
    ctx.rotate(Math.sin(time * mushroom.sway + mushroom.phase) * 0.07);
    // 横より縦が遅れて伸びると「にょきっ」と見える
    ctx.scale(size / 100 * Math.min(1, grow * 1.1), size / 100 * grow);

    if (type.shape === 'cluster') {
      this.drawCluster(type);
    } else if (type.shape === 'eringi') {
      this.drawEringi(type);
    } else {
      this.drawDome(type);
    }
    if (mushroom.face) {
      this.drawFace(mushroom, time);
    }
    ctx.restore();
  }

  // 以下は幅・高さ約100の座標系で、柄の根元を原点として描く
  drawStem(topWidth, bottomWidth, height, color) {
    const { ctx } = this;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-topWidth / 2, -height);
    ctx.quadraticCurveTo(-topWidth / 2, -height * 0.4, -bottomWidth / 2, -6);
    ctx.quadraticCurveTo(0, 8, bottomWidth / 2, -6);
    ctx.quadraticCurveTo(topWidth / 2, -height * 0.4, topWidth / 2, -height);
    ctx.fill();
  }

  drawDome(type) {
    const { ctx } = this;
    this.drawStem(30, 42, 56, type.stem);

    // かさの裏側
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, -48, 40, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    const capPath = () => {
      ctx.beginPath();
      ctx.moveTo(-50, -50);
      ctx.bezierCurveTo(-52, -118, 52, -118, 50, -50);
      ctx.quadraticCurveTo(0, -38, -50, -50);
      ctx.closePath();
    };
    capPath();
    ctx.fillStyle = type.cap;
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    if (type.dots) {
      ctx.fillStyle = type.dots;
      [[-28, -66, 8], [2, -84, 10], [30, -68, 7], [4, -57, 5], [-12, -95, 4]].forEach(([x, y, r]) => {
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    if (type.cross) {
      ctx.strokeStyle = type.cross;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-18, -86);
      ctx.lineTo(18, -66);
      ctx.moveTo(18, -86);
      ctx.lineTo(-18, -66);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.ellipse(-24, -84, 11, 5, -0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  drawEringi(type) {
    const { ctx } = this;
    this.drawStem(40, 54, 84, type.stem);
    ctx.fillStyle = type.cap;
    ctx.beginPath();
    ctx.moveTo(-36, -80);
    ctx.bezierCurveTo(-36, -108, 36, -108, 36, -80);
    ctx.quadraticCurveTo(0, -70, -36, -80);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  drawCluster(type) {
    const { ctx } = this;
    const { stalks } = type;
    const thickness = 52 / stalks;
    for (let i = 0; i < stalks; i++) {
      const offset = i - (stalks - 1) / 2;
      const x = offset * (76 / stalks);
      const height = 88 - Math.abs(offset) * (56 / stalks) - (i % 2) * 9;
      ctx.strokeStyle = type.stem;
      ctx.lineWidth = thickness;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(offset * (36 / stalks), -4);
      ctx.quadraticCurveTo(x * 0.8, -height * 0.5, x, -height);
      ctx.stroke();
      ctx.fillStyle = type.cap;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(x, -height, thickness * 0.95, thickness * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  drawFace(mushroom, time) {
    const { ctx } = this;
    const y = mushroom.type.shape === 'eringi' ? -46 : -28;
    const blinking = (time + mushroom.phase) % 2.8 < 0.13;
    ctx.fillStyle = '#2b1a12';
    ctx.strokeStyle = '#2b1a12';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    [-8, 8].forEach(x => {
      ctx.beginPath();
      ctx.ellipse(x, y, 2.8, blinking ? 0.6 : 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.beginPath();
    if (mushroom.face === 'smile') {
      ctx.arc(0, y + 4, 4.5, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else if (mushroom.face === 'open') {
      ctx.ellipse(0, y + 8, 3, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.moveTo(-4, y + 8);
      ctx.lineTo(4, y + 8);
      ctx.stroke();
    }
  }

  drawSpores(time, progress) {
    const { ctx } = this;
    const visible = Math.floor(this.spores.length * CanvasEffect.clamp(progress * 2));
    this.spores.slice(0, visible).forEach(spore => {
      const y = (((spore.y - time * spore.speed) % 1) + 1) % 1;
      const x = spore.x + Math.sin(time + spore.phase) * 0.015;
      ctx.fillStyle = `rgba(255, 240, 170, ${0.35 + 0.3 * Math.sin(time * 2 + spore.phase)})`;
      ctx.beginPath();
      ctx.arc(x * this.width, y * this.height, spore.size, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  drawStatus(count, progress) {
    const { ctx } = this;
    const steps = [
      [0, '胞子の侵入を検知しました'],
      [0.2, '菌糸がファイアウォールを通過中...'],
      [0.42, '駆除に失敗しました（おいしそうだったため）'],
      [0.64, '増殖が止まりません']
    ];
    const [, message] = steps.filter(([at]) => progress >= at).pop();
    const width = Math.min(430, this.width - 32);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
    ctx.fillRect(16, 16, width, 74);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`キノコ検出数: ${count} 本`, 32, 40, width - 32);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#ffd98a';
    ctx.fillText(message, 32, 68, width - 32);
  }
}

// グローバルに公開
if (typeof window !== 'undefined') {
  window.MushroomEffect = MushroomEffect;
}
