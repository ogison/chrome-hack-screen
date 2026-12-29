// animations/decrypt.js - 暗号解読アニメーション（真面目）

/* global CanvasEffect */

class DecryptEffect extends CanvasEffect {
  setup() {
    if (!this.key) {
      const hex = '0123456789ABCDEF';
      this.key = Array.from({ length: 16 }, () => CanvasEffect.pick(hex));
      // 左から順ではなく、ばらばらの順番で桁が確定していく
      const order = this.key.map((_, i) => i).sort(() => Math.random() - 0.5);
      this.lockAt = [];
      order.forEach((slot, i) => {
        this.lockAt[slot] = 0.1 + (i / (order.length - 1)) * 0.7;
      });
    }

    this.rowHeight = 18;
    this.blockWidth = 640;
    const rowCount = Math.ceil(this.height / this.rowHeight) + 2;
    const blockCount = Math.ceil(this.width / this.blockWidth);
    this.blocks = Array.from({ length: blockCount }, () => (
      Array.from({ length: rowCount }, () => this.createRow())
    ));
    this.scroll = 0;
    this.address = 0x40000;
  }

  createRow() {
    const bytes = Array.from({ length: 16 }, () => Math.floor(Math.random() * 256));
    const hex = bytes.map(b => b.toString(16).padStart(2, '0')).join(' ');
    const ascii = bytes.map(b => (b >= 33 && b < 127 ? String.fromCharCode(b) : '.')).join('');
    return { text: `${hex}  ${ascii}`, hot: Math.random() < 0.08 };
  }

  draw(time, delta, progress) {
    this.clear();
    this.drawHexDump(delta);
    this.drawKey(time, progress);
    if (progress > 0.85) {
      this.drawBanner('KEY FOUND - ACCESS GRANTED', this.height * 0.8, this.alert());
    }
  }

  drawHexDump(delta) {
    const { ctx } = this;
    this.scroll += delta * 70;
    while (this.scroll >= this.rowHeight) {
      this.scroll -= this.rowHeight;
      this.address += 16;
      this.blocks.forEach(rows => {
        rows.shift();
        rows.push(this.createRow());
      });
    }

    ctx.font = '13px "Courier New", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    this.blocks.forEach((rows, blockIndex) => {
      rows.forEach((row, rowIndex) => {
        const address = this.address + rowIndex * 16 + blockIndex * 0x10000;
        ctx.fillStyle = this.main(row.hot ? 0.65 : 0.22);
        ctx.fillText(
          `${address.toString(16).padStart(8, '0')}  ${row.text}`,
          blockIndex * this.blockWidth + 8,
          rowIndex * this.rowHeight - this.scroll
        );
      });
    });
  }

  drawKey(time, progress) {
    const { ctx } = this;
    const columns = this.width > 760 ? 16 : 8;
    const slot = Math.min(64, (this.width - 80) / columns);
    const rows = this.key.length / columns;
    const panelWidth = slot * columns + 48;
    const panelHeight = slot * 1.35 * rows + 130;
    const left = (this.width - panelWidth) / 2;
    const top = this.height * 0.45 - panelHeight / 2;
    const locked = this.lockAt.filter(at => progress >= at).length;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.92)';
    ctx.fillRect(left, top, panelWidth, panelHeight);
    ctx.strokeStyle = this.main();
    ctx.lineWidth = 2;
    ctx.strokeRect(left, top, panelWidth, panelHeight);

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = 'bold 16px "Courier New", monospace';
    ctx.fillStyle = this.main();
    ctx.fillText('DECRYPTING MASTER KEY', left + 24, top + 28, panelWidth - 130);
    ctx.textAlign = 'right';
    ctx.fillText(`${locked} / 16`, left + panelWidth - 24, top + 28);

    this.key.forEach((char, i) => {
      const isLocked = progress >= this.lockAt[i];
      const x = left + 24 + (i % columns) * slot;
      const y = top + 52 + Math.floor(i / columns) * slot * 1.35;
      const width = slot - 6;
      const height = slot * 1.2;
      // 確定した瞬間だけ枠の中が明るくなり、すぐ落ち着く
      const flash = isLocked ? Math.max(0, 1 - (progress - this.lockAt[i]) * this.duration / 0.5) : 0;

      ctx.fillStyle = isLocked ? this.alert(0.15 + 0.5 * flash) : this.main(0.06);
      ctx.fillRect(x, y, width, height);
      ctx.strokeStyle = isLocked ? this.alert() : this.main(0.4);
      ctx.lineWidth = isLocked ? 2 : 1;
      ctx.strokeRect(x, y, width, height);

      ctx.font = `bold ${slot * 0.7}px "Courier New", monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = isLocked ? '#fff' : this.main(0.75);
      const spinning = '0123456789ABCDEF#$%&*+?'[Math.floor(time * 24 + i * 7) % 23];
      ctx.fillText(isLocked ? char : spinning, x + width / 2, y + height / 2);
    });

    const attempts = Math.floor(progress * 8.4e12 + (locked < 16 ? Math.random() * 1e9 : 0));
    ctx.font = '14px "Courier New", monospace';
    ctx.fillStyle = this.main(0.9);
    ctx.textAlign = 'left';
    ctx.fillText(`ATTEMPTS ${attempts.toLocaleString('en-US')}`, left + 24, top + panelHeight - 48, panelWidth - 48);
    ctx.strokeStyle = this.main(0.6);
    ctx.lineWidth = 1;
    ctx.strokeRect(left + 24, top + panelHeight - 30, panelWidth - 48, 10);
    ctx.fillStyle = this.main(0.9);
    ctx.fillRect(left + 24, top + panelHeight - 30, (panelWidth - 48) * locked / 16, 10);
  }
}

// グローバルに公開
if (typeof window !== 'undefined') {
  window.DecryptEffect = DecryptEffect;
}
