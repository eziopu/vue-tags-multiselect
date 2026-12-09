import { ref, reactive, computed, watch } from 'vue'
import type {
  TagModel,
  TagsGroupByKeyModel,
  AppEmit,
  GroupedModelValue,
  SelectingTag
} from '../types'
import type { UseTagDeps } from './types'
import createDict from '../utils/createDict'
import toTagToken from '../utils/toTagToken'
import { DEFAULT_OPERATOR, getTagModel, getTagsGroupByKeyValueModel, toTagGroup } from '../models'

export default function useTag(emit: AppEmit, dep: UseTagDeps) {
  // ============== DATA ==============

  const tags: TagModel[] = reactive([])

  // 每個 tag 的穩定 id：刪除用 splice，陣列位置會變、id 不會；畫面上的 :key 也用它
  let nextTagId = 0

  const stashTag: TagModel = reactive(getTagModel())

  const editTagId = ref(-1)

  // ============== COMPUTED ==============

  const isEditMode = computed(() => {
    return editTagId.value != -1
  })

  const tagsGroupByTitle = computed<TagsGroupByKeyModel[]>(() => {
    const group: TagsGroupByKeyModel[] = tags.reduce(
      (result: TagsGroupByKeyModel[], item: TagModel) => {
        // merge 時同 key、同運算子的值合併成一個 tag；不同運算子各自一個 tag
        const existing = result.find(
          (i) => i.key === item.key && i.operator === item.operator && i.titleElm != null
        )
        if (existing) {
          existing.values.push(getTagsGroupByKeyValueModel(item))
        } else {
          result.push(toTagGroup(item))
        }
        return result
      },
      []
    )

    const lastTag = tags[tags.length - 1]
    if (tags.length <= 1 || lastTag == undefined) {
      return group
    }

    const lastGroup = group[group.length - 1]
    if (lastTag.key != lastGroup.key || lastTag.operator != lastGroup.operator) {
      // 找到包含指定鍵（與運算子）的物件
      const index = group.findIndex(
        (obj) => obj.key === lastTag.key && obj.operator === lastTag.operator
      )

      if (index !== -1) {
        // 將該物件從原始位置移除並放到陣列的最後
        const [removed] = group.splice(index, 1)
        group.push(removed)
      }
    }
    return group
  })

  // groupByKey 的 v-model：沒有 key 的 tag 歸在 "null" 底下（讀回時還原成 null）
  const tagsGroupByKey = computed<GroupedModelValue>(() => {
    return tags.reduce((result: GroupedModelValue, item: TagModel) => {
      // tags 裡的 tag 一定有值；TagModel 的 value 可為 null 是給選取中的暫存 tag
      if (item.value == null) {
        return result
      }
      const key = String(item.key)
      ;(result[key] ??= []).push(item.value)
      return result
    }, createDict())
  })

  // ============== METHODS ==============

  const log = dep.log
  const log2 = dep.log2
  const log3 = dep.log3
  const setStashTag = (item: Partial<TagModel> = {}): void => {
    Object.assign(stashTag, { ...getTagModel(item) })
    if (Object.keys(item).length === 0) {
      log(`setStashTag`, `object clear`)
    } else {
      log(`setStashTag`, `to set`, `success`)
      log3('item', item)
    }
  }

  /**
   * 加入一個完成的 tag。所有建立 tag 的路徑（點選 option、Enter、pushTag()、v-model）都經過這裡，
   * 重複（同 key、值、運算子）只在這裡擋，呼叫端不必各自檢查
   * @returns 是否有加入；重複時為 false
   */
  const setTagToTags = (item: Partial<TagModel> = {}): boolean => {
    // 完成的 tag 一定要有運算子；null 只允許出現在暫存 tag
    const tag = getTagModel({ ...item, operator: item.operator ?? DEFAULT_OPERATOR })
    if (isDuplicateTag(tag.key, tag.value, tag.operator)) {
      log(`setTagToTags`, `the tag already exists, not generated`, `warning`)
      return false
    }
    tags.push({ ...tag, id: nextTagId++ })
    log(`setTagToTags`, `the tag is added`, `success`)
    return true
  }

  /**
   * 整批換掉所有 tag（v-model 從外部設值）。重複的照 setTagToTags 的規則略過；
   * 只改一次陣列：逐一 push 時每加一個 tag，所有讀 tags 的 option 都要被通知一次，上百個 tag × 上千個 option 會很慢
   * @returns 因重複而略過的 tag
   */
  const replaceTags = (items: Partial<TagModel>[]): Partial<TagModel>[] => {
    const next: TagModel[] = []
    const seen = new Set<string>()
    const skipped: Partial<TagModel>[] = []
    for (const item of items) {
      const tag = getTagModel({ ...item, operator: item.operator ?? DEFAULT_OPERATOR })
      const signature = JSON.stringify([tag.key, tag.value, tag.operator])
      if (seen.has(signature)) {
        skipped.push(item)
        continue
      }
      seen.add(signature)
      next.push({ ...tag, id: nextTagId++ })
    }
    tags.splice(0, tags.length, ...next)
    log(`replaceTags`, `${next.length} tag(s)`, `success`)
    return skipped
  }

  /**
   * @param id 要改的 tag；預設是編輯中的 tag。就地編輯在失焦時才寫回，那時編輯對象可能已換成別的 tag（左右鍵切換），所以要指定
   */
  const updateTag = (item: Partial<TagModel> = {}, id: number = editTagId.value): boolean => {
    if (id == -1) {
      log(`updateTag`, `cannot update the tag, not in edit mode`, `error`)
      return false
    }

    const tag = tags.find((tag) => tag.id === id)
    if (tag == undefined) {
      log(`updateTag`, `cannot update the tag, tag is undefined`, `error`)
      return false
    }

    // 改成和別的 tag 一樣（同 key、值、運算子）就不改；改成自己原本的值不算重複
    const value = item.value || null
    if (
      tags.some(
        (other) =>
          other.id !== tag.id &&
          other.key == tag.key &&
          other.value == value &&
          other.operator == tag.operator
      )
    ) {
      log(`updateTag`, `${tag.key}: the tag already exists, not updated`, `warning`)
      return false
    }

    const oldValue = tag.value
    tag.value = item.value || null
    tag.valueElm = item.valueElm || null
    tag.valueContent = item.valueContent ?? null
    tag.displayValue = !!item.displayValue
    // 編輯中的 tag 同時也是暫存 tag（進入編輯時 setStashTag），保持一致
    if (tag.id === editTagId.value && stashTag.key === tag.key) {
      stashTag.value = tag.value
      stashTag.valueElm = tag.valueElm
      stashTag.valueContent = tag.valueContent
      stashTag.displayValue = tag.displayValue
    }
    log(`updateTag`, `${tag.key}: the tag is updated`, `success`)
    log2(`old value : ${oldValue}`)
    log2(`new value : ${item.value}`)
    return true
  }

  /** 清空全部 tag（清除鈕、expose 的 clearTags()／initialize()） */
  const clearTags = (): void => {
    tags.splice(0, tags.length)
  }

  const deleteTags = (ids: number[] = []): void => {
    if (ids.length == 0) {
      log(`deleteTags`, `no tag ids given`, `error`)
      return
    }

    for (const id of ids) {
      const position = tags.findIndex((tag) => tag.id === id)
      if (position === -1) {
        log(`deleteTags`, `no tag with id ${id}`, `error`)
        continue
      }
      emit('remove-tag', toTagToken(tags[position]))
      tags.splice(position, 1)
      log(`deleteTags`, `tag ${id} is deleted`, `success`)
    }
  }

  const isDuplicateTag = (
    keyName: string | null,
    value: string | null,
    operator: string | null = DEFAULT_OPERATOR
  ): boolean => {
    // 沒有 key 的 tag（從輸入框直接建立）也要比對
    return tags.some((tag) => tag.key == keyName && tag.value == value && tag.operator == operator)
  }

  const isDuplicateTagByKey = (keyName: string): boolean => {
    return tags.some((tag) => tag.key === keyName)
  }

  // ============== EMIT ==============

  // 只送純值（同 v-model 的元素）：custom 的意思也和 v-model 相同（值是使用者自行輸入的）
  watch(stashTag, (value) => {
    if (value.key) {
      const tag: SelectingTag = { key: value.key, operator: value.operator, value: value.value }
      if (value.value != null && value.valueElm == null) {
        tag.custom = true
      }
      emit('selecting-tag', tag)
    } else {
      emit('selecting-tag', {})
    }
  })

  return {
    tags,
    stashTag,
    isEditMode,

    editTagId,

    tagsGroupByKey,
    tagsGroupByTitle,

    updateTag,
    deleteTags,
    clearTags,
    replaceTags,
    setStashTag,
    setTagToTags,
    isDuplicateTag,
    isDuplicateTagByKey
  }
}
