// IME Enter Guard
// IME(日本語入力など)の変換確定で押したEnterが、
// サイト側の「送信」処理に届かないように抑止する。
//
// 仕組み:
//   1. 変換中の Enter(isComposing もしくは keyCode 229)の keydown を抑止し、
//      「次の Enter 末尾(keyup/keypress)を 1 回止める」よう予約する。
//   2. 確定直後に来る末尾 Enter(isComposing は false に戻っている)を 1 回だけ抑止。
//   本物の送信 Enter は別の押下なので、予約されておらず素通りする。
(() => {
  "use strict";

  let swallowTail = false; // 末尾 Enter を 1 回だけ抑止する予約

  const isEnter = (e) =>
    !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey &&
    (e.key === "Enter" || e.keyCode === 13 || e.code === "Enter" || e.code === "NumpadEnter");

  const composing = (e) => e.isComposing || e.keyCode === 229;

  const block = (e) => {
    e.stopImmediatePropagation();
    e.stopPropagation();
    // preventDefault は付けない(変換確定そのものは妨げない)
  };

  document.addEventListener("keydown", (e) => {
    if (isEnter(e) && composing(e)) {
      block(e);
      swallowTail = true; // 同じ押下の末尾 keyup を待つ
    }
  }, true);

  const onTail = (e) => {
    if (!isEnter(e)) return;
    if (composing(e) || swallowTail) {
      block(e);
      swallowTail = false;
    }
  };
  document.addEventListener("keyup", onTail, true);
  document.addEventListener("keypress", onTail, true);
})();
