// animations/network.js - ネットワーク侵食アニメーション（真面目）

/* global CanvasEffect */

class NetworkEffect extends CanvasEffect {
  setup() {
    this.createNodes();
    this.connectNodes();
  }

  createNodes() {
    // 格子を揺らした配置にして、画面全体へ偏りなく散らす
    const cell = Math.max(90, Math.sqrt(this.width * this.height / 75));
    const columns = Math.max(3, Math.floor(this.width / cell));
    const rows = Math.max(3, Math.floor((this.height - 90) / cell));
    this.nodes = [];
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const x = (column + 0.5 + CanvasEffect.random(-0.32, 0.32)) * this.width / columns;
        this.nodes.push({
          x: CanvasEffect.clamp(x, 52, this.width - 52), // ラベルが画面端で切れない範囲に収める
          y: 80 + (row + 0.5 + CanvasEffect.random(-0.32, 0.32)) * (this.height - 110) / rows,
          ip: CanvasEffect.fakeIp(),
          size: CanvasEffect.random(4, 8),
          distance: Infinity,
          infectAt: 0
        });
      }
    }
  }

  connectNodes() {
    const { nodes } = this;
    const length = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    this.edges = [];

    // 左端のノードを侵入口にして、近い順に木を伸ばす（全ノードが必ずつながる）
    const entry = nodes.reduce((a, b) => (b.x < a.x ? b : a));
    entry.distance = 0;
    const reached = [entry];
    const waiting = new Set(nodes.filter(node => node !== entry));
    while (waiting.size > 0) {
      let best = null;
      reached.forEach(from => waiting.forEach(to => {
        const d = length(from, to);
        if (!best || d < best.d) best = { from, to, d };
      }));
      best.to.distance = best.from.distance + best.d;
      this.edges.push({ from: best.from, to: best.to, phase: Math.random(), tree: true });
      reached.push(best.to);
      waiting.delete(best.to);
    }

    // 見た目を網らしくするための追加の線
    const maxLength = Math.sqrt(this.width * this.height / nodes.length) * 1.25;
    nodes.forEach((a, i) => nodes.slice(i + 1).forEach(b => {
      const linked = this.edges.some(e => (e.from === a && e.to === b) || (e.from === b && e.to === a));
      if (!linked && length(a, b) < maxLength && Math.random() < 0.55) {
        this.edges.push({ from: a, to: b, phase: Math.random(), tree: false });
      }
    }));

    // 侵入口からの道のりに応じて乗っ取られる時刻を決める
    const farthest = Math.max(...nodes.map(node => node.distance));
    nodes.forEach(node => {
      node.infectAt = 0.05 + (node.distance / farthest) * 0.75;
    });
  }

  draw(time, _delta, progress) {
    this.clear();
    this.edges.forEach(edge => this.drawEdge(edge, time, progress));
    this.nodes.forEach(node => this.drawNode(node, progress));
    this.drawStatus(progress);
    if (progress > 0.85) {
      this.drawBanner('NETWORK UNDER CONTROL', this.height / 2, this.alert());
    }
  }

  drawEdge(edge, time, progress) {
    const { ctx } = this;
    const { from, to } = edge;
    const bothInfected = progress >= from.infectAt && progress >= to.infectAt;
    ctx.lineWidth = 1;
    ctx.strokeStyle = bothInfected ? this.alert(0.45) : this.main(0.22);
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();

    // 侵食の先端: 乗っ取られたノードから次のノードへ線が伸びる
    if (edge.tree && progress >= from.infectAt && progress < to.infectAt) {
      const t = (progress - from.infectAt) / (to.infectAt - from.infectAt);
      const x = from.x + (to.x - from.x) * t;
      const y = from.y + (to.y - from.y) * t;
      ctx.lineWidth = 3;
      ctx.strokeStyle = this.alert(0.9);
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    // 流れるパケット
    const t = (time * 0.45 + edge.phase) % 1;
    ctx.fillStyle = bothInfected ? this.alert(0.9) : this.main(0.7);
    ctx.fillRect(from.x + (to.x - from.x) * t - 1.5, from.y + (to.y - from.y) * t - 1.5, 3, 3);
  }

  drawNode(node, progress) {
    const { ctx } = this;
    const infected = progress >= node.infectAt;
    const color = alpha => (infected ? this.alert(alpha) : this.main(alpha));

    if (infected) {
      // 乗っ取られた瞬間に広がる波紋
      const ripple = (progress - node.infectAt) * this.duration / 0.7;
      if (ripple < 1) {
        ctx.strokeStyle = this.alert(1 - ripple);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.size + ripple * 40, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.fillStyle = color(0.2);
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.size * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color(1);
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.size, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '10px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = color(infected ? 0.95 : 0.55);
    ctx.fillText(infected ? 'COMPROMISED' : node.ip, node.x, node.y + node.size * 2 + 3);
  }

  drawStatus(progress) {
    const { ctx } = this;
    const infected = this.nodes.filter(node => progress >= node.infectAt).length;
    const ratio = infected / this.nodes.length;
    const barWidth = Math.min(420, this.width - 48);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = 'bold 16px "Courier New", monospace';
    ctx.fillStyle = this.main();
    ctx.fillText(`NODES COMPROMISED  ${infected} / ${this.nodes.length}`, 24, 20, barWidth);
    ctx.strokeStyle = this.main(0.8);
    ctx.lineWidth = 1;
    ctx.strokeRect(24, 46, barWidth, 14);
    ctx.fillStyle = this.alert(0.9);
    ctx.fillRect(26, 48, (barWidth - 4) * ratio, 10);
  }
}

// グローバルに公開
if (typeof window !== 'undefined') {
  window.NetworkEffect = NetworkEffect;
}
