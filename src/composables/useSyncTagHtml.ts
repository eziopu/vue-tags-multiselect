import { watch } from 'vue'
import type { TagModel } from '../types'
import type { UseSyncTagHtmlDeps } from './types'
import createDict from '../utils/createDict'

/** 某個 dropdown 目前的顯示 HTML：標題、各 option（以 value 為 key）、各運算子的 label */
interface DropdownHtml {
  title: string | null
  options: Record<string, string | null>
  operators: Record<string, string>
}

/**
 * tag 建立時會複製一份標題／值／運算子的 HTML。option 的內容之後改變（例如切換語系），
 * 把還是舊 HTML 的 tag 換成新的；和舊 HTML 不同的（`pushTag()` 自帶的 HTML）不動。
 */
export default function useSyncTagHtml(dep: UseSyncTagHtmlDeps) {
  const { tags, stashTag, dropdownStatus } = dep

  const snapshot = (): Record<string, DropdownHtml> =>
    createDict(
      Object.entries(dropdownStatus).map(([key, status]) => [
        key,
        {
          title: status.titleElm,
          options: createDict(
            Object.entries(status.options).map(([value, option]) => [value, option.valueElm])
          ),
          operators: createDict(
            status.operators.map((operator) => [operator.value, operator.label])
          )
        }
      ])
    )

  // 舊 HTML 和 tag 上的一樣、而且有新的 HTML，才換掉
  const replaced = (
    current: string | null,
    before: string | null | undefined,
    after: string | null | undefined
  ) =>
    current != null && current === before && after != null && after !== before ? after : current

  const sync = (tag: TagModel, before: DropdownHtml, after: DropdownHtml): void => {
    tag.titleElm = replaced(tag.titleElm, before.title, after.title)
    if (tag.value != null) {
      tag.valueElm = replaced(tag.valueElm, before.options[tag.value], after.options[tag.value])
    }
    if (tag.operator != null) {
      tag.operatorElm = replaced(
        tag.operatorElm,
        before.operators[tag.operator],
        after.operators[tag.operator]
      )
    }
  }

  watch(snapshot, (after, before) => {
    for (const tag of [...tags, stashTag]) {
      if (tag.key != null && before[tag.key] != undefined && after[tag.key] != undefined) {
        sync(tag, before[tag.key], after[tag.key])
      }
    }
  })
}
