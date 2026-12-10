import type { TagModel, TagToken } from '../types'
import { DEFAULT_OPERATOR } from '../models'

/**
 * 內部 tag 轉成對外的 `TagToken`（v-model 輸出與 `tag-value` slot 共用）。
 * 從 option 選出來的 tag 一定有 valueElm（option 的 innerHTML）；沒有代表是使用者自己輸入的。
 */
export default function toTagToken(
  tag: Pick<TagModel, 'key' | 'operator' | 'value' | 'valueElm'>
): TagToken {
  const token: TagToken = {
    key: tag.key,
    operator: tag.operator ?? DEFAULT_OPERATOR,
    value: tag.value ?? ''
  }
  if (tag.valueElm == null) {
    token.custom = true
  }
  return token
}
