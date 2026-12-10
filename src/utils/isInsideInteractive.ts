/** 使用者能直接操作的元素：點擊、按鍵都該交給它自己處理 */
const INTERACTIVE_SELECTOR = [
  'a[href]',
  'button',
  'input',
  'select',
  'textarea',
  'label',
  'summary',
  '[contenteditable]:not([contenteditable="false"])'
].join(',')

/**
 * 事件的 target 是否在 container 裡的互動元素上（或其內部）。
 * tag 直接渲染 option 的內容，裡面的按鈕、連結要照常運作，不能被 tag 自己的點擊處理（進入編輯）攔下
 */
export default function isInsideInteractive(
  target: EventTarget | null,
  container: Element | null
): boolean {
  if (!(target instanceof Element) || container == null) {
    return false
  }
  const interactive = target.closest(INTERACTIVE_SELECTOR)
  return interactive != null && interactive !== container && container.contains(interactive)
}
