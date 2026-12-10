/**
 * 這個按鍵是輸入法在用（組字中、或確認選字），不是使用者對元件下的指令。
 * - 組字中：`isComposing` 為 true（macOS 的 Chrome 會送真正的 key，例如 Backspace、Enter、方向鍵）
 * - Safari 確認選字的 Enter 在 compositionend 之後才送，`isComposing` 已是 false，但 `keyCode` 為 229
 */
export default function isImeKeydown(event: KeyboardEvent): boolean {
  return event.isComposing || event.keyCode === 229
}
