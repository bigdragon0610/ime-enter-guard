// IME Enter Guard
// IME(日本語入力など)の変換確定で押したEnterが、
// Webサービス側の「送信」処理に届かないように抑止する。
//
// 対応する代表的な送信実装:
//   (A) keydown で送信する実装        → 変換中(isComposing / keyCode 229)なら抑止
//   (B) keyup / keypress で送信する実装 → 確定直後の末尾Enterを 1 回だけ抑止
//
// 判定はブラウザ/IME差を吸収するため多重化している。
(() => {
  "use strict";

  // === デバッグ用 =========================================================
  // 原因切り分けのため true にすると、対象キーイベントを console に出力する。
  // 問題が解決したら false に戻す。
  const DEBUG = false;
  // ========================================================================

  // 変換中フラグ(compositionstart 〜 compositionend)
  let isComposing = false;

  // compositionend 直後の「確定Enter」末尾イベント(keyup/keypress)を
  // 1 回だけ吸収するためのフラグ。
  // compositionend と keyup の発火順序・間隔は環境依存のため、
  // 時間ではなく「次の Enter 末尾イベント 1 回」を対象にする。
  let swallowNextEnterTail = false;
  // 安全ネット用タイムアウト(末尾イベントが来ないまま放置されないように)
  let tailTimer = 0;

  const log = (...args) => {
    if (DEBUG) console.log("[IME-Guard]", ...args);
  };

  const clearTail = () => {
    swallowNextEnterTail = false;
    if (tailTimer) {
      clearTimeout(tailTimer);
      tailTimer = 0;
    }
  };

  document.addEventListener(
    "compositionstart",
    () => {
      isComposing = true;
      clearTail();
      log("compositionstart");
    },
    true
  );

  document.addEventListener(
    "compositionend",
    () => {
      isComposing = false;
      // 同じ物理キー押下に属する末尾 Enter(keyup/keypress)を 1 回吸収する。
      swallowNextEnterTail = true;
      if (tailTimer) clearTimeout(tailTimer);
      tailTimer = window.setTimeout(clearTail, 500); // 安全ネット
      log("compositionend -> arm tail swallow");
    },
    true
  );

  // Enter を表すか(環境差を吸収: key / keyCode の双方を見る)
  const isEnterKey = (e) =>
    e.key === "Enter" || e.keyCode === 13 || e.code === "Enter" || e.code === "NumpadEnter";

  const hasModifier = (e) => e.shiftKey || e.ctrlKey || e.metaKey || e.altKey;

  // 変換中(または変換に消費されたキー)か
  const composingNow = (e) => isComposing || e.isComposing === true || e.keyCode === 229;

  const block = (e, reason) => {
    e.stopImmediatePropagation();
    e.stopPropagation();
    // preventDefault は付けない(変換確定そのものは妨げない)
    log("BLOCK", e.type, reason, {
      key: e.key,
      code: e.code,
      keyCode: e.keyCode,
      isComposing: e.isComposing,
    });
  };

  const onKeyDown = (e) => {
    if (DEBUG)
      log("keydown", {
        key: e.key,
        code: e.code,
        keyCode: e.keyCode,
        isComposing: e.isComposing,
        composingFlag: isComposing,
      });

    // 新しい物理キー押下が始まったら、前回の末尾吸収予約は破棄する
    // (これにより本物の「送信Enter」は素通りさせる)。
    if (!composingNow(e)) {
      // ただし keyup より先に keydown が来るのが通常なので、
      // ここでは tail を消さない(消すと末尾 keyup を取りこぼす)。
    }

    if (!isEnterKey(e) || hasModifier(e)) return;

    // (A) 変換中の Enter(keydown)を抑止
    if (composingNow(e)) {
      block(e, "composing-keydown");
    }
  };

  const onKeyTail = (e) => {
    if (DEBUG)
      log(e.type, {
        key: e.key,
        code: e.code,
        keyCode: e.keyCode,
        isComposing: e.isComposing,
        swallowArmed: swallowNextEnterTail,
      });

    if (!isEnterKey(e) || hasModifier(e)) return;

    // 変換中ならそのまま抑止
    if (composingNow(e)) {
      block(e, "composing-tail");
      return;
    }

    // (B) 確定直後の末尾 Enter を 1 回だけ抑止
    if (swallowNextEnterTail) {
      block(e, "post-composition-tail");
      clearTail();
    }
  };

  // capture=true で、サイト側リスナーより先に捕捉する。
  document.addEventListener("keydown", onKeyDown, true);
  document.addEventListener("keypress", onKeyTail, true);
  document.addEventListener("keyup", onKeyTail, true);

  log("installed");
})();
