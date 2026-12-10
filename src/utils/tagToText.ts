import htmlToText from './htmlToText'
import { DEFAULT_OPERATOR } from '../models'

interface TextValue {
  value?: string | null
  valueElm?: string | null
  displayValue?: boolean
}

interface TextTag extends TextValue {
  titleElm?: string | null
  operator?: string | null
  operatorElm?: string | null
  /** merge 時一組 tag 的各個值 */
  values?: readonly TextValue[] | null
}

/** 值的文字：option 的 HTML 轉成純文字；使用者輸入的值（displayValue）或沒有 HTML 時用 value */
export function tagValueText(value: TextValue): string {
  return !value.displayValue && value.valueElm ? htmlToText(value.valueElm) : (value.value ?? '')
}

/**
 * tag 給螢幕閱讀器念的文字：標題、運算子（預設的「等於」不念，畫面上也不顯示）、值，
 * 例如「Country Taiwan」「Age > 18」
 */
export default function tagToText(tag: TextTag): string {
  const operator =
    tag.operator != null && tag.operator !== DEFAULT_OPERATOR
      ? tag.operatorElm
        ? htmlToText(tag.operatorElm)
        : tag.operator
      : ''
  const parts = [
    tag.titleElm ? htmlToText(tag.titleElm) : '',
    operator,
    ...(tag.values ? tag.values.map(tagValueText) : [tagValueText(tag)])
  ]
  return parts.filter((part) => part !== '').join(' ')
}
