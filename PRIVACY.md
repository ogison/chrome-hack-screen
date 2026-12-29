# プライバシーポリシー

**Hacking Animation Screen**（以下「本拡張機能」）のプライバシーポリシーです。

最終更新日: 2026年12月29日

## 収集する情報

本拡張機能は、個人情報、閲覧履歴、ページの内容、入力内容を収集しません。開発者や第三者のサーバーへの送信も行いません。

## 保存する情報

オプション画面で選んだ次の設定だけを、Chromeの拡張機能用ストレージ（`chrome.storage.sync`）に保存します。

- アニメーションの継続時間
- アニメーションのスタイル
- カラースキーム

Chromeの同期を有効にしている場合、これらの設定はChromeの機能により、同じGoogleアカウントでログインしている端末の間で同期されます。開発者がこの設定を見ることはできません。

本拡張機能をアンインストールすると、保存した設定は削除されます。

## 権限の用途

| 権限 | 用途 |
| --- | --- |
| `activeTab` | アイコンをクリックしたときに限り、表示中のタブにアニメーションを表示するため |
| `scripting` | アニメーションのスクリプトとスタイルを、表示中のタブで実行するため |
| `storage` | 上記の設定を保存するため |

アニメーションの表示中は、終了操作（`ESC` キーと画面のクリック）などを受け付けるためにキー入力を検知しますが、入力内容の記録や送信は行いません。

## 変更

本ポリシーを変更する場合は、このページを更新します。

## お問い合わせ

[GitHub Issues](https://github.com/ogison/chrome-hack-screen/issues) からご連絡ください。

---

# Privacy Policy (English)

Hacking Animation Screen does not collect, transmit, sell, or share any personal information, browsing history, page content, or keyboard input.

The only data it stores is your animation settings (duration, style, and color scheme), saved with `chrome.storage.sync`. If Chrome sync is enabled, Chrome syncs these settings across devices signed in to the same Google Account. The developer cannot access them. They are removed when you uninstall the extension.

While an animation is showing, the extension listens for key presses only to handle controls such as closing the animation with `ESC`. Key presses are never recorded or transmitted.

Contact: [GitHub Issues](https://github.com/ogison/chrome-hack-screen/issues)
