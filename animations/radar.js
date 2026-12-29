// animations/radar.js - レーダー索敵アニメーション（真面目）

/* global CanvasEffect */

class RadarEffect extends CanvasEffect {
  setup() {
    this.sweepSpeed = Math.PI * 2 / 3; // 3秒で1周
    this.showList = this.width > 900;
    this.radius = Math.min(this.width * (this.showList ? 0.3 : 0.44), this.height * 0.42);
    this.centerX = this.showList ? this.width * 0.36 : this.width / 2;
    this.centerY = this.height / 2;

    const count = 12;
    this.targets = Array.from({ length: count }, (_, i) => ({
      id: `TGT-${String(i + 1).padStart(2, '0')}`,
      ip: CanvasEffect.fakeIp(),
      // 角度を均等に割ってから揺らし、ラベル同士の重なりを減らす
      angle: ((i * 5) % count + CanvasEffect.random(0.2, 0.8)) / count * Math.PI * 2,
      distance: CanvasEffect.random(0.3, 0.92),
      detectAt: 0.04 + (i / count) * 0.6,
      lockAt: 0.16 + (i / count) * 0.66
    }));
  }

  draw(time, _delta, progress) {
    this.clear();
    const sweep = (time * this.sweepSpeed) % (Math.PI * 2);
    this.drawGrid();
    this.drawSweep(sweep);
    this.targets.forEach(target => this.drawTarget(target, sweep, time, progress));
    if (this.showList) {
      this.drawList(progress);
    }
    if (progress > 0.85) {
      this.drawBanner('ALL TARGETS LOCKED', this.height * 0.9, this.alert());
    }
  }

  drawGrid() {
    const { ctx, centerX, centerY, radius } = this;
    ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      ctx.strokeStyle = this.main(i === 4 ? 0.9 : 0.3);
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius * i / 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.font = '11px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let degree = 0; degree < 360; degree += 10) {
      const major = degree % 30 === 0;
      const angle = (degree - 90) * Math.PI / 180;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const inner = radius * (major ? 0.95 : 0.975);
      ctx.strokeStyle = this.main(major ? 0.9 : 0.5);
      ctx.beginPath();
      ctx.moveTo(centerX + cos * inner, centerY + sin * inner);
      ctx.lineTo(centerX + cos * radius, centerY + sin * radius);
      ctx.stroke();
      if (major) {
        ctx.fillStyle = this.main(0.7);
        ctx.fillText(String(degree).padStart(3, '0'), centerX + cos * (radius + 18), centerY + sin * (radius + 14));
      }
    }

    ctx.strokeStyle = this.main(0.25);
    ctx.beginPath();
    ctx.moveTo(centerX - radius, centerY);
    ctx.lineTo(centerX + radius, centerY);
    ctx.moveTo(centerX, centerY - radius);
    ctx.lineTo(centerX, centerY + radius);
    ctx.stroke();
  }

  drawSweep(sweep) {
    const { ctx, centerX, centerY, radius } = this;
    // 走査線を終点にした扇形を重ねて残像を作る（隣り合う扇形の継ぎ目が出ない）
    const layers = 32;
    const trail = Math.PI * 0.6;
    ctx.fillStyle = this.main(0.016);
    for (let i = 1; i <= layers; i++) {
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, sweep - trail * i / layers, sweep);
      ctx.fill();
    }
    ctx.strokeStyle = this.main();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(centerX + Math.cos(sweep) * radius, centerY + Math.sin(sweep) * radius);
    ctx.stroke();
  }

  drawTarget(target, sweep, time, progress) {
    if (progress < target.detectAt) return;
    const { ctx } = this;
    const x = this.centerX + Math.cos(target.angle) * target.distance * this.radius;
    const y = this.centerY + Math.sin(target.angle) * target.distance * this.radius;
    const locked = progress >= target.lockAt;

    // 走査線が通過した直後ほど明るく光る
    const passed = (sweep - target.angle + Math.PI * 4) % (Math.PI * 2);
    const glow = Math.max(0, 1 - passed / (Math.PI * 1.6));
    const color = alpha => (locked ? this.alert(alpha) : this.main(alpha));

    ctx.fillStyle = color(0.25 * glow);
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color(0.35 + 0.65 * glow);
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();

    if (!locked) return;

    // ロックオンの四隅ブラケット（大きい枠から縮んで捕捉する）
    const settle = CanvasEffect.clamp((progress - target.lockAt) * this.duration / 0.4);
    const size = 12 + (1 - settle) * 40;
    ctx.strokeStyle = this.alert(0.95);
    ctx.lineWidth = 2;
    ctx.beginPath();
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {
      ctx.moveTo(x + sx * size, y + sy * size * 0.5);
      ctx.lineTo(x + sx * size, y + sy * size);
      ctx.lineTo(x + sx * size * 0.5, y + sy * size);
    });
    ctx.stroke();

    ctx.font = 'bold 11px "Courier New", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = this.alert(0.95);
    ctx.fillText(target.id, x + 18, y);
  }

  drawList(progress) {
    const { ctx } = this;
    const x = this.width * 0.7;
    const lineHeight = Math.min(30, this.height / 20);
    let y = this.centerY - lineHeight * 7.5;
    const lockedCount = this.targets.filter(t => progress >= t.lockAt).length;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 18px "Courier New", monospace';
    ctx.fillStyle = this.main();
    ctx.fillText('TARGET ACQUISITION', x, y);
    y += lineHeight;
    ctx.font = '14px "Courier New", monospace';
    ctx.fillText(`LOCKED ${String(lockedCount).padStart(2, '0')} / ${this.targets.length}`, x, y);
    y += lineHeight * 1.2;

    this.targets.forEach(target => {
      if (progress >= target.detectAt) {
        const locked = progress >= target.lockAt;
        ctx.fillStyle = locked ? this.alert() : this.main(0.8);
        ctx.fillText(`${target.id}  ${target.ip.padEnd(15)} ${locked ? '[LOCKED]' : 'TRACKING'}`, x, y);
      }
      y += lineHeight;
    });
  }
}

// グローバルに公開
if (typeof window !== 'undefined') {
  window.RadarEffect = RadarEffect;
}
