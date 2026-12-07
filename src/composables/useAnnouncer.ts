import { ref, watch, provide } from 'vue'
import tagToText from '../utils/tagToText'
import { ANNOUNCE_DELAY } from '../timeouts'
import { appAnnounceKey } from '../injectionKeys'
import useSafeTimeout from './useSafeTimeout'
import type { UseAnnouncerDeps } from './types'

/**
 * 螢幕閱讀器公告：元件只有一個 polite 的 live region（main.vue 的 .v-tags-multiselect__live），
 * 公告都經過 announce()。tag 新增／刪除時念「Added Country Taiwan」「Removed Country Taiwan」；
 * 只在焦點在元件裡（使用者正在操作）時才念，掛載時套用 v-model、外部改值不念
 */
export default function useAnnouncer(dep: UseAnnouncerDeps) {
  const announcement = ref('')

  const { safeTimeout, safeClear } = useSafeTimeout()
  let timer: ReturnType<typeof setTimeout> | null = null

  /** 先清空再稍等一下才放上文字：讓焦點移動、選單變化的朗讀先念完，同一句話也能再念一次 */
  const announce = (message: string): void => {
    safeClear(timer)
    announcement.value = ''
    timer = safeTimeout(() => {
      announcement.value = message
    }, ANNOUNCE_DELAY)
  }

  // 上一次看到的 tag 文字（依 id）：刪除後 tag 已不在陣列裡，要用這份念出被刪的是哪一個
  let previousTexts = new Map<number, string>()

  watch(
    () => dep.tags.map((tag) => [tag.id, tagToText(tag)] as const),
    (entries) => {
      const texts = new Map(entries)
      const added = [...texts].filter(([id]) => !previousTexts.has(id)).map(([, text]) => text)
      const removed = [...previousTexts].filter(([id]) => !texts.has(id)).map(([, text]) => text)
      previousTexts = texts

      if (dep.isActive.value == false) {
        return
      }

      const labels = dep.ariaLabels.value
      const sentences = [
        added.length > 0 ? `${labels.tagAdded} ${added.join(', ')}` : '',
        removed.length > 0 ? `${labels.tagRemoved} ${removed.join(', ')}` : '',
      ].filter((sentence) => sentence !== '')
      if (sentences.length > 0) {
        announce(sentences.join('. '))
      }
    },
    { immediate: true }
  )

  provide(appAnnounceKey, announce)

  return {
    announcement,
  }
}
