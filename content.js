// IME Enter Guard
// IME(日本語入力など)の変換確定で押したEnterが、
// Webサービス側の「送信」処理に届かないように抑止する。
//
// 仕組み:
//  - keydown を capture phase で最優先に捕捉し、変換中のEnterなら伝播を止める。
//  - 判定は3重: KeyboardEvent.isComposing / keyCode===229 / 自前のcompositionフラグ。
//  - 一部環境では「変換確定Enter」の keyup が compositionend の直後に来るため、
//    その末尾の keyup / keypress も短時間だけ抑止する。
(() => {
  "use strict";

  // 変換中フラグ(compositionstart〜compositionend)
  let isComposing = false;

  // compositionend 直後の「確定Enter」末尾イベントを吸収するための猶予フラグ。
  // compositionend と keyup/keypress の発火順序が環境で異なるため保険として持つ。
  let justEndedComposition = false;
  let justEndedTimer = 0;

  const COMPOSITION_TAIL_MS = 10;

  document.addEventListener(
    "compositionstart",
    () => {
      isComposing = true;
      justEndedComposition = false;
      clearTimeout(justEndedTimer);
    },
    true
  );

  document.addEventListener(
    "compositionend",
    () => {
      isComposing = false;
      // 確定直後に来る末尾Enterイベントを、ごく短時間だけ抑止対象にする。
      justEndedComposition = true;
      clearTimeout(justEndedTimer);
      justEndedTimer = window.setTimeout(() => {
        justEndedComposition = false;
      }, COMPOSITION_TAIL_MS);
    },
    true
  );

  // 変換中(または確定直後)かどうか
  const composing = (e) =>
    isComposing ||
    e.isComposing === true ||
    e.keyCode === 229 ||
    justEndedComposition;

  const isPlainEnter = (e) =>
    e.key === "Enter" && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey;

  const guard = (e) => {
    // Enter以外は無関係。Shift+Enter等の改行系も対象外。
    if (!isPlainEnter(e)) return;
    if (!composing(e)) return;

    // サイト側のハンドラ(送信処理)へ届く前に止める。
    // stopImmediatePropagation で同要素の他リスナーも含めて遮断する。
    e.stopImmediatePropagation();
    e.stopPropagation();
    // preventDefault は付けない:
    //   変換確定そのものはブラウザ/IMEの既定動作なので妨げない。
  };

  // capture=true で、サイト側リスナーより先に捕捉する。
  document.addEventListener("keydown", guard, true);
  document.addEventListener("keypress", guard, true);
  document.addEventListener("keyup", guard, true);
})();
