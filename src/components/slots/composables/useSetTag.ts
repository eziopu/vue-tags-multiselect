import { ref, computed, watch, inject } from "vue";

import { getTagModel } from "../../../models";
import type { OperatorOption, TagModel, VOptionPropsType } from "../../../types";

import clearHTML from "../../../utils/clearHTML";
import normalizeOperators from "../../../utils/operators";

import {
  appPropsKey,
  appStashTagKey,
  appEditTagIndexKey,
  appUpdateTagKey,
  appReFocusKey,
  appNextReFocusDontInitKey,
  appSetStashTagKey,
  appSetTagToTagsKey,
  appCallOptionSetTagKey,
  appCallOptionSetTagFinishKey,
  dropdownPropsKey,
  dropdownClassListKey,
  dropdownGetTitleInnerHTMLKey,
  dropdownOperatorsKey,
} from "../../../injectionKeys";

import { defaultDropdownProps } from "../models";

export default function useSetTag(
  props: Readonly<VOptionPropsType>,
  emit: (event: "click", e?: Event) => void
) {
  // ============== REFS ==============

  const elOption = ref<HTMLElement | null>(null);

  // ============== INJECTs ================

  const appProps = inject(appPropsKey)!;
  const appEditTagIndex = inject(appEditTagIndexKey)!;
  const appUpdateTag = inject(appUpdateTagKey)!;
  const appReFocus = inject(appReFocusKey)!;
  const appNextReFocusDontInit = inject(appNextReFocusDontInitKey)!;
  const appSetStashTag = inject(appSetStashTagKey)!;
  const appSetTagToTags = inject(appSetTagToTagsKey)!;
  const appCallOptionSetTag = inject(appCallOptionSetTagKey)!;
  const appCallOptionSetTagFinish = inject(appCallOptionSetTagFinishKey)!;

  const dropdownProps = inject(dropdownPropsKey, defaultDropdownProps);
  const dropdownClassList = inject(dropdownClassListKey, computed(() => [] as string[]));
  const dropdownGetTitleInnerHTML = inject(dropdownGetTitleInnerHTMLKey, computed((): string | null => ""));
  const dropdownOperators = inject(dropdownOperatorsKey, computed(() => normalizeOperators([])));
  const appStashTag = inject(appStashTagKey)!;

  // ============== COMPUTED ==============

  const isDisabled = computed(() => {
    if (dropdownProps.disabled == true) {
      return true;
    }
    return props.disabled || appProps.disabled;
  });

  const innerHTML = computed(() => {
    if (elOption.value == null) {
      return null;
    }
    return clearHTML(elOption.value.innerHTML) || "";
  });

  // 值要搭配的運算子：正在這個 dropdown 選值時，用暫存 tag 已選好的運算子；
  // 否則（例如 display-all 直接點值）用第一個運算子
  const currentOperator = computed<OperatorOption>(() => {
    if (appStashTag.key == dropdownProps.value && appStashTag.operator != null) {
      return { value: appStashTag.operator, label: appStashTag.operatorElm ?? appStashTag.operator };
    }
    return dropdownOperators.value[0];
  });

  const prototypeStashTag = computed(() => {
    const result = Object.seal({ ...getTagModel() });
    result.custom = dropdownProps.custom;
    result.classList = dropdownClassList.value;
    result.displayValue = props.displayValue;

    if (props.title) {
      result.key = dropdownProps.value;
      result.titleElm = innerHTML.value;
      // 有多個運算子時先留空（null），由使用者在下一步選；只有一個就直接帶入
      const operators = dropdownOperators.value;
      result.operator = operators.length > 1 ? null : operators[0].value;
      result.operatorElm = operators.length > 1 ? null : operators[0].label;
    } else {
      result.key = dropdownProps.value;
      result.titleElm = dropdownGetTitleInnerHTML.value;
      result.value = props.value;
      result.valueElm = innerHTML.value;
      result.operator = currentOperator.value.value;
      result.operatorElm = currentOperator.value.label;
    }
    return result;
  });

  /** pushTag() 指定運算子時，用它取代目前的運算子（找不到就維持原樣） */
  const withOperator = (tag: TagModel, operator: string | null): TagModel => {
    const matched = dropdownOperators.value.find((item) => item.value === operator);
    return matched ? { ...tag, operator: matched.value, operatorElm: matched.label } : tag;
  };

  // 程式觸發的選取（selected prop、pushTag()、custom 值對應到 option）不檢查 disabled，
  // 語意同 HTML 的 <option disabled selected>：已選取、但使用者不能操作
  const selectOption = (event?: Event, operator: string | null = null) => {
    emit('click', event);

    if (!props.title && props.value == "") {
      return;
    }

    const tag = props.title ? prototypeStashTag.value : withOperator(prototypeStashTag.value, operator);

    // 編輯模式
    if (appEditTagIndex.value != -1) {
      appUpdateTag(tag);
      appReFocus();
      return;
    }

    if (tag.valueElm != null) {
      appSetTagToTags(tag);
      appSetStashTag();
    } else {
      appSetStashTag(tag);
      appNextReFocusDontInit();
    }
    appReFocus();
  };

  // 使用者操作（滑鼠點擊、鍵盤 Enter 會呼叫 option.click()）才擋 disabled
  const handleClick = (event?: Event) => {
    if (isDisabled.value) return;
    selectOption(event);
  };

  watch(appCallOptionSetTag, (value) => {
    if (
      props.title == false &&
      value.key == dropdownProps.value &&
      value.value == props.value
    ) {
      selectOption(undefined, value.operator);
      appCallOptionSetTagFinish();
    } else if (
      props.title == true &&
      value.key == dropdownProps.value &&
      value.valueIsCustome == true
    ) {
      selectOption();
      appCallOptionSetTagFinish();
    }
  });

  return {
    elOption,
    isDisabled,
    selectOption,
    currentOperator,
    innerHTML,
    handleClick,
  };
}
