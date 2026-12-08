import type { TagModel, AppProps, PushTagInput } from '../types'
import type { UseExposeSetTagDeps } from './types'
import { DEFAULT_OPERATOR, getTagModel } from '../models'

export default function useExposeSetTag(props: Readonly<AppProps>, dep: UseExposeSetTagDeps) {
  // ============== DATA ==============

  const appIsLock = dep.appIsLock

  const dropdownStatus = dep.dropdownStatus

  const isEditMode = dep.isEditMode

  const stashTag = dep.stashTag

  // ============== METHODS ==============

  const refocus = dep.refocus

  const updateTag = dep.updateTag

  const isDuplicateTag = dep.isDuplicateTag

  const setStashTag = dep.setStashTag

  const setTagToTags = dep.setTagToTags

  const selectOption = dep.selectOption

  const findTitleOption = dep.findTitleOption

  /**
   * 依 dropdown 的運算子清單決定最終運算子：指定的有在清單裡就用，否則用第一個。
   * key 對不到 dropdown（例如沒有 key 的 tag）時直接用指定值或預設「等於」；
   * 這時沒有 label，operatorElm 留 null，tag 會以純文字顯示運算子（指定值可能來自外部資料，不能當 HTML）
   */
  const resolveOperator = (
    key: string | null,
    requested: string | null | undefined
  ): Pick<TagModel, 'operator' | 'operatorElm'> => {
    const operators = key != null ? dropdownStatus[key]?.operators : undefined
    if (operators == undefined) {
      return { operator: requested ?? DEFAULT_OPERATOR, operatorElm: null }
    }
    const matched = operators.find((item) => item.value === requested) ?? operators[0]
    return { operator: matched.value, operatorElm: matched.label }
  }

  /** key 對不對得到 dropdown、value 對不對得到該 dropdown 的 option */
  const getMatch = (
    inputKey: string | null,
    inputValue: string
  ): { key: boolean; value: boolean } => {
    const targetDropdown = inputKey != null && inputKey != '' ? dropdownStatus[inputKey] : undefined
    if (targetDropdown == undefined) {
      return { key: false, value: false }
    }
    return { key: true, value: targetDropdown.values.includes(inputValue) }
  }

  /** 把值併進暫存 tag，完成這個 tag */
  const mergeStashTagToFinish = (input: Partial<TagModel> = {}): void => {
    const newTag: Partial<TagModel> = {
      value: input.value,
      valueElm: input.valueElm || null,
      // 值不是來自 option（pushTag() 給的 HTML 或純文字）
      valueContent: null,
      // 沒指定 class 時沿用暫存 tag 的（dropdown 給的 class），不要蓋成空陣列
      classList: input.classList?.length ? input.classList : stashTag.classList,
      // 暫存 tag 可能還在「選運算子」階段（operator 為 null），這裡一定要決定出運算子
      ...resolveOperator(stashTag.key, input.operator ?? stashTag.operator)
    }
    // 指定了 titleHtml 就用它，不渲染標題 option 的內容
    if (input.titleElm) {
      newTag.titleElm = input.titleElm
      newTag.titleContent = null
    }
    dep.finishTag({
      ...stashTag,
      ...newTag
    })
  }

  /** 對外的參數名稱（html、titleHtml、class）轉成內部 tag 的欄位 */
  const toTagFields = (item: PushTagInput): Partial<TagModel> => ({
    key: item.key,
    value: item.value,
    operator: item.operator,
    valueElm: item.html ?? null,
    titleElm: item.titleHtml ?? null,
    classList:
      typeof item.class === 'string' ? item.class.split(/\s+/).filter(Boolean) : (item.class ?? []),
    custom: item.custom,
    displayValue: item.displayValue
  })

  type PushTagResult = { ok: boolean; message: string }
  const done = (message: string): PushTagResult => ({ ok: true, message })
  const fail = (message: string): PushTagResult => ({ ok: false, message })

  const addTag = (item: PushTagInput): PushTagResult => {
    const input = getTagModel(toTagFields(item))

    // force：不看給使用者操作的限制（disabled、loading、creatable），程式化的新增照樣生效
    const isForced = item.force == true

    if (input.value == null) return fail('value is empty')
    if (appIsLock.value == true && !isForced) {
      return fail('app is lock (use force: true to add anyway)')
    }

    const targetKey = input.key == null && stashTag.key != null ? stashTag.key : input.key

    // 實際會用的運算子：指定的 → 正在這個 dropdown 選值（或編輯）時暫存 tag 已選的 → 交給 dropdown（第一個）。
    // 重複判斷與之後的選取都用它，否則已選 < 時會拿第一個運算子去比
    const isOnStashDropdown = stashTag.key != null && targetKey == stashTag.key
    const requestedOperator = item.operator ?? (isOnStashDropdown ? stashTag.operator : null)

    // 重複由 setTagToTags／updateTag 擋（編輯時排除自己）；不是編輯時先在這裡擋，免得選了標題才發現重複
    if (
      isEditMode.value == false &&
      isDuplicateTag(targetKey, input.value, resolveOperator(targetKey, requestedOperator).operator)
    ) {
      return fail('tag value is repeat')
    }

    // 對得到既有 option：請該 option 自己選取（與使用者點選相同）
    if (targetKey != null && getMatch(targetKey, input.value).value) {
      selectOption(targetKey, input.value, requestedOperator)
      return done('select the matching option')
    }

    // 正在這個 dropdown 選值或編輯
    if (stashTag.key != null && (input.key == stashTag.key || input.key == null)) {
      if (isEditMode.value == true) {
        const isUpdated = updateTag({
          value: input.value,
          valueElm: input.valueElm,
          classList: input.classList
        })
        refocus()
        return isUpdated ? done('update tag') : fail('tag value is repeat')
      }
      // 用上面決定的運算子（getTagModel 會把 undefined 補成預設，不能用 input.operator）
      mergeStashTagToFinish({ ...input, operator: requestedOperator })
      return done('merge stash tag')
    }

    // key 對得到 dropdown、值對不到 option：先選該 dropdown 的標題，再把值併進暫存 tag
    if (getMatch(input.key, input.value).key) {
      const title = findTitleOption(input.key!)
      if (title == undefined) {
        return fail(`dropdown "${input.key}" has no title option to select`)
      }
      title.select()
      mergeStashTagToFinish({
        value: input.value,
        valueElm: input.valueElm,
        titleElm: input.titleElm,
        classList: input.classList,
        operator: requestedOperator
      })
      return done('select the title and merge the value')
    }

    if (props.creatable == false && !isForced) {
      return fail('key not found and props creatable is false (use force: true to add anyway)')
    }
    setTagToTags({ ...input, ...resolveOperator(input.key, requestedOperator) })
    setStashTag()
    return done('generate a tag')
  }

  const pushTag = (item: PushTagInput): void => {
    dep.log('pushTag', 'starts executing')
    dep.log3('get parameter', item)
    const result = addTag(item)
    if (result.ok) {
      dep.log('pushTag', `to do ${result.message}`, 'success')
    } else {
      dep.log('pushTag', result.message, 'error')
    }
    dep.log('pushTag', 'function finished executing')
  }

  return {
    pushTag
  }
}
