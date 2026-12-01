import { ref, computed, watch, inject } from "vue";

import { getTagModel } from "../../../models";
import type { VOptionPropsType } from "../../../types";

import clearHTML from "../../../utils/clearHTML";

import {
  appPropsKey,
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

  const prototypeStashTag = computed(() => {
    const result = Object.seal({ ...getTagModel() });
    result.custom = dropdownProps.custom;
    result.classList = dropdownClassList.value;
    result.displayValue = props.displayValue;

    if (props.title) {
      result.key = dropdownProps.value;
      result.titleElm = innerHTML.value;
    } else {
      result.key = dropdownProps.value;
      result.titleElm = dropdownGetTitleInnerHTML.value;
      result.value = props.value;
      result.valueElm = innerHTML.value;
    }
    return result;
  });

  // 程式觸發的選取（selected prop、pushTag()、custom 值對應到 option）不檢查 disabled，
  // 語意同 HTML 的 <option disabled selected>：已選取、但使用者不能操作
  const selectOption = (event?: Event) => {
    emit('click', event);

    if (!props.title && props.value == "") {
      return;
    }

    // 編輯模式
    if (appEditTagIndex.value != -1) {
      appUpdateTag(prototypeStashTag.value);
      appReFocus();
      return;
    }

    if (prototypeStashTag.value.valueElm != null) {
      appSetTagToTags(prototypeStashTag.value);
      appSetStashTag();
    } else {
      appSetStashTag(prototypeStashTag.value);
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
      selectOption();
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
    innerHTML,
    handleClick,
  };
}
