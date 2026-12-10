import type {
  TagModel,
  PlaceholdersModel,
  AriaLabelsModel,
  KeydownModel,
  TagsGroupByKeyModel,
  TagsGroupByKeyValueModel
} from './types'

/** 預設運算子「等於」；dropdown 沒有設定運算子時一律使用 */
export const DEFAULT_OPERATOR = '='

const defaultNumber = (input: unknown): number => {
  if (typeof input == 'number') {
    return input
  }
  return -1
}

export function getAriaLabelsModel(item: Partial<AriaLabelsModel> = {}): AriaLabelsModel {
  return {
    input: item.input ?? 'Search',
    listbox: item.listbox ?? 'Options',
    removeTag: item.removeTag ?? 'Remove',
    clear: item.clear ?? 'Clear',
    tagAdded: item.tagAdded ?? 'Added',
    tagRemoved: item.tagRemoved ?? 'Removed',
    editTag: item.editTag ?? 'Edit'
  }
}

export function getPlaceholdersModel(item: Partial<PlaceholdersModel> = {}): PlaceholdersModel {
  return {
    initial: item.initial || '',
    loading: item.loading || 'Loading…',
    selectDone: item.selectDone || 'All options selected',
    finish: item.finish || 'Nothing more to add',
    tagValueRepeat: item.tagValueRepeat || 'Already added'
  }
}

export function getKeydownModel(item: Partial<KeydownModel> = {}): KeydownModel {
  return {
    verticalIndex: defaultNumber(item.verticalIndex)
  }
}

export function getTagModel(item: Partial<TagModel> = {}): TagModel {
  return {
    id: defaultNumber(item.id),
    key: item.key || null,
    value: item.value || null,
    valueElm: item.valueElm || null,
    titleElm: item.titleElm || null,
    valueContent: item.valueContent ?? null,
    titleContent: item.titleContent ?? null,
    classList: item.classList || [],
    custom: item.custom || false,
    displayValue: item.displayValue || false,
    // 明確給 null 代表「運算子尚未選定」，要保留；沒給才用預設
    operator: item.operator === undefined ? DEFAULT_OPERATOR : item.operator,
    operatorElm: item.operatorElm ?? null
  }
}

/**
 * 一個 tag 當成只有一個值的一組：tag 元件只收一組（merge 時同 key、同運算子的值合併成一組）。
 * 還沒有值（選取中的暫存 tag）時 values 是空的；運算子照原樣（null = 還沒選）
 */
export function toTagGroup(tag: TagModel): TagsGroupByKeyModel {
  return {
    key: tag.key,
    operator: tag.operator,
    operatorElm: tag.operatorElm,
    values: tag.valueElm || tag.value ? [getTagsGroupByKeyValueModel(tag)] : [],
    titleElm: tag.titleElm,
    titleContent: tag.titleContent,
    classList: tag.classList
  }
}

export function getTagsGroupByKeyValueModel(
  item: Partial<TagsGroupByKeyValueModel> = {}
): TagsGroupByKeyValueModel {
  return {
    id: defaultNumber(item.id),
    key: item.key || getTagModel().key,
    operator: item.operator ?? DEFAULT_OPERATOR,
    custom: item.custom || getTagModel().custom,
    value: item.value || getTagModel().value,
    valueElm: item.valueElm || getTagModel().valueElm,
    valueContent: item.valueContent ?? null,
    displayValue: item.displayValue || getTagModel().displayValue
  }
}
