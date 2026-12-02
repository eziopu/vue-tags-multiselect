import type {
  TagModel,
  PlaceholdersModel,
  KeydownModel,
  AppCallOptionSetTag,
  TagsGroupByKeyModel,
  TagsGroupByKeyValueModel,
} from './types'

/** 預設運算子「等於」；dropdown 沒有設定運算子時一律使用 */
export const DEFAULT_OPERATOR = '='

const defaultNumber = (input: unknown): number => {
  if (typeof input == 'number') {
    return input
  }
  return -1
}

export function getPlaceholdersModel(item: Partial<PlaceholdersModel> = {}): PlaceholdersModel {
  return {
    initial: item.initial || '',
    loading: item.loading || 'Wait a moment, please.',
    selectDown: item.selectDown || 'Selected End.',
    finish: item.finish || 'Finish.',
    tagValueRepeat: item.tagValueRepeat || 'repeat !',
  }
}

export function getKeydownModel(item: Partial<KeydownModel> = {}): KeydownModel {
  return {
    enterLock: item.enterLock || false,
    verticalIndex: defaultNumber(item.verticalIndex),
    verticalLock: item.verticalLock || false,
    horizontalIndex: defaultNumber(item.horizontalIndex),
    horizontalLock: item.horizontalLock || false,
    backspaceLock: item.backspaceLock || false,
  }
}

export function getTagModel(item: Partial<TagModel> = {}): TagModel {
  return {
    index: defaultNumber(item.index),
    key: item.key || null,
    value: item.value || null,
    valueElm: item.valueElm || null,
    titleElm: item.titleElm || null,
    classList: item.classList || [],
    custom: item.custom || false,
    displayValue: item.displayValue || false,
    // 明確給 null 代表「運算子尚未選定」，要保留；沒給才用預設
    operator: item.operator === undefined ? DEFAULT_OPERATOR : item.operator,
    operatorElm: item.operatorElm ?? null,
  }
}

export function getAppCallOptionSetTag(item: Partial<AppCallOptionSetTag> = {}): AppCallOptionSetTag {
  return {
    key: item.key || null,
    value: item.value || null,
    valueIsCustome: item.valueIsCustome || false,
    operator: item.operator ?? null,
  }
}

export function getTagsGroupByKeyModel(item: Partial<TagsGroupByKeyModel> = {}): TagsGroupByKeyModel {
  return {
    key: item.key || null,
    operator: item.operator ?? DEFAULT_OPERATOR,
    operatorElm: item.operatorElm ?? null,
    values: item.values || [],
    titleElm: item.titleElm || getTagModel().titleElm,
    classList: item.classList || getTagModel().classList,
  }
}

export function getTagsGroupByKeyValueModel(item: Partial<TagsGroupByKeyValueModel> = {}): TagsGroupByKeyValueModel {
  return {
    index: defaultNumber(item.index),
    key: item.key || getTagModel().key,
    operator: item.operator ?? DEFAULT_OPERATOR,
    custom: item.custom || getTagModel().custom,
    value: item.value || getTagModel().value,
    valueElm: item.valueElm || getTagModel().valueElm,
    displayValue: item.displayValue || getTagModel().displayValue,
  }
}
