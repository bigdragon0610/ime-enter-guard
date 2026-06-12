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

変換中かどうかの判定は、環境差を吸収するため3重にチェックしています。

- `KeyboardEvent.isComposing`
- `keyCode === 229`（変換中Enterのレガシー判定）
- `compositionstart` / `compositionend` で管理する自前フラグ

さらに、一部環境で「確定Enter」の `keyup` が `compositionend` の直後に
来る挙動に備え、確定直後のごく短時間（10ms）も末尾Enterを抑止します。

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
