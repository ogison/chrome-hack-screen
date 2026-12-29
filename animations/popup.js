// animations/popup.js - しょうもない警告ウィンドウが増殖するアニメーション（おバカ）

/* global CanvasEffect */

const POPUP_MESSAGES = [
  { icon: 'error', title: '重大なエラー', lines: ['冷蔵庫のプリンが', '何者かに食べられました。'], buttons: ['許さない'] },
  { icon: 'question', title: '確認', lines: ['やる気が見つかりません。', '検索しますか？'], buttons: ['はい', '明日から'] },
  { icon: 'warning', title: '強打検知', lines: ['Enterキーを強く', '叩きすぎています。'], buttons: ['ッターン！'] },
  { icon: 'info', title: 'スキャン完了', lines: ['ウイルスは見つかりませんでした。', 'すこしさびしいですね。'], buttons: ['はい', 'はい（強め）'] },
  { icon: 'error', title: '検出エラー', lines: ['左の靴下を検出できません。', '右だけで続行します。'], buttons: ['続行', 'はだし'] },
  { icon: 'warning', title: 'メモリ不足', lines: ['昨日の晩ごはんを', '思い出せません。'], buttons: ['カレー', 'たぶんカレー'] },
  { icon: 'question', title: '不正アクセス', lines: ['ハッカーがお茶を要求しています。', 'どれを出しますか？'], buttons: ['緑茶', '麦茶', '水道水'] },
  { icon: 'error', title: 'エラーのエラー', lines: ['エラーが見つからないという', 'エラーが発生しました。'], buttons: ['？'] },
  { icon: 'info', title: '更新プログラム', lines: ['更新しています...', '残り時間: 約 400 年'], buttons: ['待つ'], bar: true },
  { icon: 'warning', title: '姿勢センサー', lines: ['猫背を検出しました。', '背筋をのばしてください。'], buttons: ['のばした', 'うそです'] },
  { icon: 'question', title: 'パスワード', lines: ['パスワードが短すぎます。', '短歌で入力してください。'], buttons: ['詠む', 'あきらめる'] },
  { icon: 'info', title: 'お知らせ', lines: ['このお知らせには', '特に内容がありません。'], buttons: ['なるほど'] }
];

class PopupEffect extends CanvasEffect {
  setup() {
    const single = 16;
    const cascades = 6;
    const cascadeLength = 9;
    const total = single + cascades * cascadeLength;
    this.popups = [];

    // 前半は1枚ずつ、後半は同じウィンドウが階段状に増殖する
    for (let i = 0; i < total; i++) {
      const chain = i - single;
      const message = chain < 0
        ? POPUP_MESSAGES[i % POPUP_MESSAGES.length]
        : POPUP_MESSAGES[(Math.floor(chain / cascadeLength) * 5 + 3) % POPUP_MESSAGES.length];
      const popup = {
        ...message,
        // 後になるほど出現間隔が短くなる
        birth: 0.02 + Math.pow(i / total, 0.55) * 0.76,
        phase: Math.random() * Math.PI * 2,
        scale: 1,
        ...this.measure(message)
      };
      if (chain > 0 && chain % cascadeLength !== 0) {
        const previous = this.popups[i - 1];
        popup.x = previous.x + previous.stepX;
        popup.y = previous.y + 24;
        popup.stepX = previous.stepX;
      } else {
        popup.x = CanvasEffect.random(0, Math.max(0, this.width - popup.width));
        popup.y = CanvasEffect.random(0, Math.max(0, this.height - popup.height - (chain < 0 ? 0 : 180)));
        popup.stepX = popup.x > (this.width - popup.width) / 2 ? -26 : 26;
      }
      this.popups.push(popup);
    }

    const finale = {
      icon: 'info',
      title: '侵入完了',
      lines: ['すべてのシステムに侵入しましたが、', '特に何もしませんでした。'],
      buttons: ['おつかれさまでした']
    };
    const size = this.measure(finale);
    const scale = Math.min(2, (this.width - 24) / size.width);
    this.finale = {
      ...finale,
      ...size,
      scale,
      birth: 0.85,
      phase: 0,
      x: (this.width - size.width * scale) / 2,
      y: (this.height - size.height * scale) / 2
    };
  }

  measure(message) {
    const { ctx } = this;
    ctx.font = '15px sans-serif';
    const textWidth = Math.max(...message.lines.map(line => ctx.measureText(line).width));
    const buttonsWidth = message.buttons.reduce((sum, label) => sum + this.buttonWidth(label) + 10, 0);
    return {
      width: Math.max(textWidth + 100, buttonsWidth + 40, 260),
      height: message.bar ? 166 : 140
    };
  }

  buttonWidth(label) {
    this.ctx.font = '14px sans-serif';
    return Math.max(76, this.ctx.measureText(label).width + 24);
  }

  draw(time, _delta, progress) {
    this.clear('#0b6e6e');
    const visible = this.popups.filter(popup => progress >= popup.birth);
    visible.forEach((popup, i) => this.drawPopup(popup, time, progress, i === visible.length - 1));

    if (progress >= this.finale.birth) {
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      this.ctx.fillRect(0, 0, this.width, this.height);
      this.drawPopup(this.finale, time, progress, true);
    }
  }

  drawPopup(popup, time, progress, active) {
    const { ctx } = this;
    const age = (progress - popup.birth) * this.duration;
    const pop = Math.max(0, CanvasEffect.easeOutBack(0.4 + age / 0.18));
    const { width, height } = popup;

    ctx.save();
    ctx.translate(popup.x + width * popup.scale / 2, popup.y + height * popup.scale / 2);
    ctx.scale(pop * popup.scale, pop * popup.scale);
    ctx.translate(-width / 2, -height / 2);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(5, 5, width, height);
    this.drawBevel(0, 0, width, height);

    // タイトルバー（一番手前だけ色がつく）
    ctx.fillStyle = active ? '#10107e' : '#7d7d7d';
    ctx.fillRect(4, 4, width - 8, 24);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(popup.title, 11, 17);
    this.drawBevel(width - 26, 7, 18, 18);
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(width - 21, 12);
    ctx.lineTo(width - 13, 20);
    ctx.moveTo(width - 13, 12);
    ctx.lineTo(width - 21, 20);
    ctx.stroke();

    this.drawIcon(popup.icon, 38, 63);
    ctx.fillStyle = '#000';
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'left';
    popup.lines.forEach((line, i) => ctx.fillText(line, 72, 53 + i * 22));

    if (popup.bar) {
      // 99%まで行っては戻る、終わらないプログレスバー
      const ratio = 0.5 + 0.49 * Math.sin(time * 1.4 + popup.phase);
      ctx.fillStyle = '#fff';
      ctx.fillRect(20, 92, width - 40, 16);
      ctx.fillStyle = '#10107e';
      ctx.fillRect(22, 94, (width - 44) * ratio, 12);
    }

    const widths = popup.buttons.map(label => this.buttonWidth(label));
    let x = (width - widths.reduce((sum, w) => sum + w + 10, -10)) / 2;
    popup.buttons.forEach((label, i) => {
      this.drawBevel(x, height - 40, widths[i], 27);
      ctx.fillStyle = '#000';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + widths[i] / 2, height - 26);
      x += widths[i] + 10;
    });
    ctx.restore();
  }

  // 昔のOS風の立体的な枠
  drawBevel(x, y, width, height) {
    const { ctx } = this;
    ctx.fillStyle = '#404040';
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = '#fff';
    ctx.fillRect(x, y, width - 2, height - 2);
    ctx.fillStyle = '#c6c6c6';
    ctx.fillRect(x + 2, y + 2, width - 4, height - 4);
  }

  drawIcon(icon, x, y) {
    const { ctx } = this;
    const styles = {
      error: ['#d42a2a', '#fff', '×'],
      question: ['#2a62d4', '#fff', '?'],
      info: ['#2a62d4', '#fff', 'i'],
      warning: ['#f5c518', '#000', '!']
    };
    const [background, color, symbol] = styles[icon];
    ctx.fillStyle = background;
    ctx.beginPath();
    if (icon === 'warning') {
      ctx.moveTo(x, y - 19);
      ctx.lineTo(x + 20, y + 16);
      ctx.lineTo(x - 20, y + 16);
    } else {
      ctx.arc(x, y, 18, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.fillStyle = color;
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(symbol, x, y + (icon === 'warning' ? 4 : 1));
  }
}

// グローバルに公開
if (typeof window !== 'undefined') {
  window.PopupEffect = PopupEffect;
}
