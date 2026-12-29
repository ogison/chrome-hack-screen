// animations/cat.js - ねこに乗っ取られるアニメーション（おバカ）

/* global CanvasEffect */

const CAT_COATS = [
  { body: '#f0a04b', stripe: '#c9742a', belly: '#ffe3bd' }, // 茶トラ
  { body: '#9aa3ad', stripe: '#6b747e', belly: '#e4e8ec' }, // サバトラ
  { body: '#f7f3ea', stripe: null, belly: '#ffffff' }, // 白
  { body: '#5b5560', stripe: null, belly: '#837c89' }, // 黒っぽい灰色
  { body: '#e8c9a0', stripe: '#8a5a3c', belly: '#fff2de' } // クリーム
];

const CAT_WORDS = ['ニャー', 'ごはん', 'なでて', 'あけて', 'zzz...', 'ニャッ', 'しらんけど'];

const CAT_LOG = [
  '$ ssh root@mainframe',
  'Password: ********',
  '$ aaaaaaaaaaaassssssssssddddddffff',
  '[警告] キーボード上にねこを検出しました',
  '$ ;;;;;;;;;;;;;lllllllkkkkkkkkkkkkk',
  'bash: ;;lk: command not found',
  '$ sudo どいて',
  'ねこ: その操作は許可されていません',
  '$ おねがいします',
  'ねこ: 検討します',
  '$ おやつ --give',
  'ねこ: 全権限を取得しました'
];

class CatEffect extends CanvasEffect {
  setup() {
    const count = 13;
    this.cats = Array.from({ length: count }, (_, i) => {
      const depth = ((i * 5) % count) / (count - 1); // 列が重ならないようにばらす
      const direction = i % 2 === 0 ? 1 : -1;
      const scale = 0.75 + depth * 0.75;
      return {
        coat: CAT_COATS[i % CAT_COATS.length],
        word: CAT_WORDS[i % CAT_WORDS.length],
        direction,
        scale,
        y: this.height * (0.5 + depth * 0.47),
        // 画面の幅によらず、だいたい同じ時間で横切る
        speed: Math.max(110, this.width / 7) * CanvasEffect.random(0.85, 1.25),
        spawnAt: (i / count) * 0.66,
        phase: Math.random() * Math.PI * 2
      };
    });
    this.cats.sort((a, b) => a.y - b.y);
  }

  draw(time, _delta, progress) {
    this.clear('#0a0d12');
    this.drawLog(time, progress);
    this.cats.forEach(cat => {
      const age = (progress - cat.spawnAt) * this.duration;
      if (age > 0) this.drawWalkingCat(cat, age);
    });
    this.drawBoss(time, progress);
    if (progress > 0.87) {
      this.drawBanner('ねこに占拠されました', this.height * 0.88, '#fff', 'rgba(210, 95, 30, 0.95)', 'sans-serif');
    }
  }

  drawLog(time, progress) {
    const { ctx } = this;
    const size = CanvasEffect.clamp(this.width / 62, 14, 22);
    const slot = 0.74 / CAT_LOG.length;
    ctx.font = `${size}px "Courier New", monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    CAT_LOG.forEach((line, i) => {
      const typed = (progress - 0.01 - i * slot) / (slot * 0.75);
      if (typed <= 0) return;
      const text = line.slice(0, Math.ceil(line.length * CanvasEffect.clamp(typed)));
      const current = progress < 0.01 + (i + 1) * slot;
      const cursor = current && time % 0.8 < 0.4 ? '█' : '';
      if (line.startsWith('ねこ')) {
        ctx.fillStyle = '#ffb35c';
      } else if (line.startsWith('[警告]')) {
        ctx.fillStyle = '#ff6b6b';
      } else {
        ctx.fillStyle = this.main(0.9);
      }
      ctx.fillText(text + cursor, 28, 28 + i * size * 1.6, this.width - 56);
    });
  }

  drawWalkingCat(cat, age) {
    const { ctx } = this;
    const margin = 130 * cat.scale;
    const span = this.width + margin * 2;
    const travelled = (age * cat.speed) % span;
    const x = cat.direction > 0 ? travelled - margin : this.width + margin - travelled;

    this.drawPawPrints(cat, x, travelled);

    ctx.save();
    ctx.translate(x, cat.y);
    ctx.scale(cat.scale * cat.direction, cat.scale);
    this.drawCatBody(cat, age * 9 + cat.phase);
    ctx.restore();

    // 数秒ごとに一言しゃべる
    if ((age + cat.phase) % 4.5 < 1.6) {
      this.drawSpeech(cat.word, x + 62 * cat.scale * cat.direction, cat.y - 112 * cat.scale);
    }
  }

  drawPawPrints(cat, x, travelled) {
    const { ctx } = this;
    const step = 42 * cat.scale;
    const latest = Math.floor(travelled / step);
    for (let i = 1; i <= 9; i++) {
      const behind = travelled - (latest - i) * step;
      if (behind > travelled) break;
      const px = x - behind * cat.direction;
      const py = cat.y + ((latest - i) % 2 === 0 ? -4 : 5) * cat.scale;
      ctx.fillStyle = `rgba(255, 190, 200, ${0.5 * (1 - i / 10)})`;
      ctx.beginPath();
      ctx.ellipse(px, py, 5 * cat.scale, 4 * cat.scale, 0, 0, Math.PI * 2);
      ctx.fill();
      [-0.7, 0, 0.7].forEach(angle => {
        ctx.beginPath();
        ctx.arc(
          px + Math.cos(angle) * 8.5 * cat.scale * cat.direction,
          py + Math.sin(angle) * 8.5 * cat.scale,
          2 * cat.scale, 0, Math.PI * 2
        );
        ctx.fill();
      });
    }
  }

  // 右向きのねこ。足元の中央を原点として描く
  drawCatBody(cat, walk) {
    const { ctx } = this;
    const { coat } = cat;
    const bob = Math.sin(walk * 2) * 1.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const leg = (hipX, phase, color) => {
      const swing = Math.sin(walk + phase);
      const lift = Math.max(0, Math.cos(walk + phase)) * 6;
      ctx.strokeStyle = color;
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(hipX, -34 + bob);
      ctx.lineTo(hipX + swing * 13, -5 - lift);
      ctx.stroke();
    };
    const shade = coat.stripe || coat.belly;
    leg(-30, Math.PI, shade);
    leg(30, 0, shade);

    ctx.strokeStyle = coat.body;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-44, -48 + bob);
    ctx.bezierCurveTo(-72, -46, -66, -84, -74 + Math.sin(walk * 0.6) * 11, -98);
    ctx.stroke();

    ctx.fillStyle = coat.body;
    ctx.beginPath();
    ctx.ellipse(0, -44 + bob, 52, 23, 0, 0, Math.PI * 2);
    ctx.fill();
    if (coat.stripe) {
      ctx.strokeStyle = coat.stripe;
      ctx.lineWidth = 5;
      [-26, -8, 10].forEach(x => {
        ctx.beginPath();
        ctx.moveTo(x, -62 + bob);
        ctx.lineTo(x - 3, -47 + bob);
        ctx.stroke();
      });
    }
    leg(-36, 0, coat.body);
    leg(36, Math.PI, coat.body);

    ctx.save();
    ctx.translate(56, -68 + bob);
    ctx.scale(0.26, 0.26);
    this.drawCatFace(coat, false);
    ctx.restore();
  }

  // 正面顔。顔の中心を原点、半径約100で描く
  drawCatFace(coat, blinking) {
    const { ctx } = this;
    [-1, 1].forEach(side => {
      ctx.fillStyle = coat.body;
      ctx.beginPath();
      ctx.moveTo(side * 92, -30);
      ctx.lineTo(side * 84, -132);
      ctx.lineTo(side * 18, -82);
      ctx.fill();
      ctx.fillStyle = '#f5a3ae';
      ctx.beginPath();
      ctx.moveTo(side * 78, -58);
      ctx.lineTo(side * 74, -108);
      ctx.lineTo(side * 40, -80);
      ctx.fill();
    });

    ctx.fillStyle = coat.body;
    ctx.beginPath();
    ctx.ellipse(0, 0, 104, 90, 0, 0, Math.PI * 2);
    ctx.fill();
    if (coat.stripe) {
      ctx.strokeStyle = coat.stripe;
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      [-24, 0, 24].forEach(x => {
        ctx.beginPath();
        ctx.moveTo(x, -80);
        ctx.lineTo(x * 0.8, -52);
        ctx.stroke();
      });
    }
    ctx.fillStyle = coat.belly;
    ctx.beginPath();
    ctx.ellipse(0, 40, 48, 34, 0, 0, Math.PI * 2);
    ctx.fill();

    [-42, 42].forEach(x => {
      if (blinking) {
        ctx.strokeStyle = '#2a2024';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(x, -10, 18, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
        return;
      }
      ctx.fillStyle = '#2a2024';
      ctx.beginPath();
      ctx.ellipse(x, -6, 19, 23, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(x + 6, -15, 7, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = '#e8798a';
    ctx.beginPath();
    ctx.moveTo(-11, 20);
    ctx.lineTo(11, 20);
    ctx.lineTo(0, 32);
    ctx.fill();
    ctx.strokeStyle = '#2a2024';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-13, 34, 13, 0, Math.PI * 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(13, 34, 13, Math.PI * 0.1, Math.PI);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 3;
    [-1, 1].forEach(side => [-12, 4, 20].forEach(offset => {
      ctx.beginPath();
      ctx.moveTo(side * 58, 32 + offset * 0.5);
      ctx.lineTo(side * 132, 26 + offset * 1.5);
      ctx.stroke();
    }));
  }

  drawSpeech(word, x, y) {
    const { ctx } = this;
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const width = ctx.measureText(word).width + 22;
    ctx.fillStyle = '#fff';
    ctx.fillRect(x - width / 2, y - 15, width, 30);
    ctx.beginPath();
    ctx.moveTo(x - 7, y + 14);
    ctx.lineTo(x + 7, y + 14);
    ctx.lineTo(x, y + 24);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.fillText(word, x, y + 1);
  }

  // 最後に下からせり上がってくる巨大なねこ
  drawBoss(time, progress) {
    const rise = CanvasEffect.easeOutBack((progress - 0.76) / 0.1);
    if (progress <= 0.76) return;
    const { ctx } = this;
    const scale = Math.min(this.width / 270, this.height / 250);
    const restY = this.height * 0.56;
    const hiddenY = this.height + scale * 140;
    ctx.save();
    ctx.translate(this.width / 2, hiddenY + (restY - hiddenY) * rise);
    ctx.rotate(Math.sin(time * 2) * 0.03);
    ctx.scale(scale, scale);
    this.drawCatFace(CAT_COATS[0], time % 1.7 < 0.18);
    ctx.restore();
  }
}

// グローバルに公開
if (typeof window !== 'undefined') {
  window.CatEffect = CatEffect;
}
