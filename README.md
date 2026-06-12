# IME Enter Guard

日本語などの **IME変換中に押したEnter** で、Webサービスのメッセージが
送信されてしまうのを防ぐ Chrome 拡張機能です。

ChatGPT / Claude などの AI チャット系をはじめ、「変換確定のEnter」と
「送信のEnter」を区別できていないサイトでのイライラを解消します。

## 特徴

- **設定UIなし・全サイト一律で有効**（インストールするだけ）
- Manifest V3 / 素のJavaScript（ビルド不要・軽量）
- 変換確定のEnterはサイト側の送信処理に届かない
- `Shift+Enter`（改行）や、変換中でない通常のEnter送信には影響しない

## 仕組み

`content.js` がすべてのページのキーイベントを **capture phase** で
最優先に捕捉します。Enterキーが押されたとき、IME変換中であれば
`stopImmediatePropagation()` でサイト側のハンドラに届く前に止めます。

変換中かどうかは `KeyboardEvent.isComposing` と `keyCode === 229`
（変換中Enterのレガシー判定）で判定します。

サイトによっては「確定Enter」の `keyup`（このとき `isComposing` は
すでに `false` に戻っている）で送信するため、変換中Enterの `keydown` を
止めた時点で「次の末尾Enterを1回だけ止める」よう予約し、その `keyup` を
吸収します。これは同じ物理キー押下に続いて必ず発火するため、タイマーや
秒数の決め打ちは不要です。本物の送信Enterは別の押下なので素通りします。

## インストール（開発者モード）

1. Chrome で `chrome://extensions` を開く
2. 右上の「デベロッパー モード」をオンにする
3. 「パッケージ化されていない拡張機能を読み込む」をクリック
4. このフォルダ（`ime-enter-guard`）を選択する

以上で全サイトで有効になります。

## ファイル構成

```
ime-enter-guard/
├── manifest.json   # Manifest V3 定義
├── content.js      # Enter抑止のロジック本体
└── README.md
```

## 注意

- すでに正しくIME対応しているサイトでは、この拡張は何もしません（無害）。
- ページ内のすべてのフレーム（iframe含む）に適用されます。
