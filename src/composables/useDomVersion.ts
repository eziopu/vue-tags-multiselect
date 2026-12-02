import { ref, onMounted, onBeforeUnmount } from 'vue'
import type { Ref } from 'vue'

/**
 * 掛載後 target 的 DOM 每變動一次就加 1。
 * 從 DOM 讀狀態的 computed（slot 渲染出的 HTML、使用者綁的 class）一併讀它，
 * DOM 改了就會重算；Vue 不會通知這類變化（例如切換語系改了 option 的文字）。
 *
 * @param shouldCount 回傳 false 的變動不計（例如只有元素自己的 hover class 變了）
 */
export default function useDomVersion(
  target: Readonly<Ref<HTMLElement | null>>,
  options: MutationObserverInit,
  shouldCount: (mutations: MutationRecord[]) => boolean = () => true
): Readonly<Ref<number>> {
  const version = ref(0)
  let observer: MutationObserver | undefined

  onMounted(() => {
    if (target.value == null || typeof MutationObserver === 'undefined') {
      return
    }
    observer = new MutationObserver((mutations) => {
      if (shouldCount(mutations)) {
        version.value++
      }
    })
    observer.observe(target.value, options)
  })

  onBeforeUnmount(() => {
    observer?.disconnect()
  })

  return version
}
