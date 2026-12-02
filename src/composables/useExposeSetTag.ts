import { reactive, provide } from 'vue'
import type { TagModel, AppCallOptionSetTag, AppProps } from '../types'
import type { UseExposeSetTagDeps } from './types'
import { DEFAULT_OPERATOR, getTagModel, getAppCallOptionSetTag } from '../models'
import {
  appCallOptionSetTagKey,
  appCallOptionSetTagFinishKey,
} from '../injectionKeys'

export default function useExposeSetTag(props: Readonly<AppProps>, dep: UseExposeSetTagDeps) {
  // ============== DATA ==============

  const appIsLock = dep.appIsLock

  const dropdownStatus = dep.dropdownStatus

  const isEditMode = dep.isEditMode

  const stashTag = dep.stashTag

  const appCallOptionSetTag: AppCallOptionSetTag = reactive(getAppCallOptionSetTag())

  provide(appCallOptionSetTagKey, appCallOptionSetTag)

  // ============== METHODS ==============

  const focusApp = dep.focusApp

  const updateTag = dep.updateTag

  const isDuplicateTag = dep.isDuplicateTag

  const setStashTag = dep.setStashTag

  const setTagToTags = dep.setTagToTags

  const tagsGroupByKey = dep.tagsGroupByKey

  const callOptionSetTag = (item: Partial<AppCallOptionSetTag> = {}): void => {
    Object.assign(appCallOptionSetTag, { ...getAppCallOptionSetTag(item) })
  }

  provide(appCallOptionSetTagFinishKey, () => {
    if (appCallOptionSetTag.valueIsCustome == true) {
      mergeStashTagToFinish({ value: appCallOptionSetTag.value, operator: appCallOptionSetTag.operator })
    }
    callOptionSetTag()
  })

  /**
   * 依 dropdown 的運算子清單決定最終運算子：指定的有在清單裡就用，否則用第一個。
   * key 對不到 dropdown（例如沒有 key 的 tag）時直接用指定值或預設「等於」；
   * 這時沒有 label，operatorElm 留 null，tag 會以純文字顯示運算子（指定值可能來自外部資料，不能當 HTML）
   */
  const resolveOperator = (key: string | null, requested: string | null | undefined): Pick<TagModel, 'operator' | 'operatorElm'> => {
    const operators = key != null ? dropdownStatus[key]?.operators : undefined
    if (operators == undefined) {
      return { operator: requested ?? DEFAULT_OPERATOR, operatorElm: null }
    }
    const matched = operators.find((item) => item.value === requested) ?? operators[0]
    return { operator: matched.value, operatorElm: matched.label }
  }

  const getIsMach = (inputKey: string = '', inputValue: string = ''): { key: boolean; value: boolean } => {
    let isMachKey = false
    let isMachValue = false
    if (inputKey != '') {
      // const dropdownStatus = { country: { isDown: true, isAllOptionSelected: true }, country2: { isDown: false, isAllOptionSelected: false }, ... } (reactive)
      const targetDropdown = dropdownStatus[inputKey]
      if (targetDropdown != undefined) {
        isMachKey =
          typeof targetDropdown == 'object' &&
          Object.keys(targetDropdown).length != 0
        isMachValue = targetDropdown.values.includes(inputValue)
      }
    }
    return { key: isMachKey, value: isMachValue }
  }

  /**
   * parameter object <tagModel>
   * retunt void
   **/
  const mergeStashTagToFinish = (input: Partial<TagModel> = {}): void => {
    const newTag: Partial<TagModel> = {
      value: input.value,
      valueElm: input.valueElm || null,
      classList: input.classList,
      // 暫存 tag 可能還在「選運算子」階段（operator 為 null），這裡一定要決定出運算子
      ...resolveOperator(stashTag.key, input.operator ?? stashTag.operator),
    }
    if (input.titleElm) {
      newTag.titleElm = input.titleElm || null
    }
    setTagToTags({
      ...stashTag,
      ...newTag,
    })
    setStashTag()
    focusApp()
  }

  const pushTag = (item: Partial<TagModel> = {}): void => {
    const input = getTagModel(item)
    // 沒指定運算子時交給 dropdown 決定（用它的第一個運算子）
    const requestedOperator = item.operator ?? null
    dep.log('pushTag', 'starts executing')
    dep.log3('get parameter', item)

    try {
      if (input.value == null) throw ['error', 'value is empty']
      if (appIsLock.value == true) throw ['error', 'app is lock']

      const targetKey =
        input.key == null && stashTag.key != null ? stashTag.key : input.key

        // 是否已存在
      if (isDuplicateTag(targetKey, input.value, resolveOperator(targetKey, requestedOperator).operator)) {
        // 例外狀況, 編輯中 且該tagkey 只有一個時 不回傳錯誤
        // const tagsGroupByKey = { "country": ["val1", "val2"], "country2": ["val1"] } (computed)
        const isPass =
          isEditMode.value == true &&
          tagsGroupByKey.value[String(targetKey)].length == 1
        if (isPass == false) {
          throw ['error', 'tag value is repeat']
        }
      }

      // 是否有對應的value
      const isMach = getIsMach(targetKey!, input.value!)
      if (isMach.value == true) {
        // 有對應的value 請求 該option 觸發自動點擊
        callOptionSetTag({ key: targetKey!, value: input.value!, operator: requestedOperator })
        throw ['success', 'call option set tag']
      }

      if (
        stashTag.key != null &&
        (input.key == stashTag.key || input.key == null)
      ) {
        // 編輯模式
        if (isEditMode.value == true) {
          updateTag({
            value: input.value,
            valueElm: input.valueElm,
            classList: input.classList,
          })
          focusApp()
          throw ['success', 'update tag']
        } else {
          // 選擇中
          // 沒指定運算子時沿用暫存 tag 已選的（getTagModel 會把 undefined 補成預設，這裡要用原始值）
          mergeStashTagToFinish({ ...input, operator: requestedOperator })
          throw ['success', 'merge stash tag']
        }
      }

      // input 自己有key 且 有對應的key
      const isInputKeyMach = getIsMach(input.key!, input.value!)
      if (isInputKeyMach.key == true) {
        callOptionSetTag({
          key: input.key!,
          value: input.value!,
          valueIsCustome: isInputKeyMach.value == false,
          operator: requestedOperator,
        })
        throw ['success', 'call option set tag']
      }

      if (props.create == false) {
        throw ['error', 'key not found and props create is false']
      } else {
        setTagToTags({ ...input, ...resolveOperator(input.key, requestedOperator) })
        setStashTag()
        throw ['success', 'generate a tag']
      }
    } catch (result) {
      if ((result as string[])[0] == 'error') {
        dep.log('pushTag', (result as string[])[1], 'error')
      } else {
        dep.log('pushTag', `to do ${(result as string[])[1]}`, (result as string[])[0])
      }
    }
    dep.log('pushTag', 'function finished executing')
  }

  return {
    pushTag,
  }
}
