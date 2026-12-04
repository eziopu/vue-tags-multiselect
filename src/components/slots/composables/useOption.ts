import { ref, computed, watch, inject, onMounted } from "vue";

import {
  appTagsKey,
  appEditTagIdKey,
  appStashTagKey,
  appConjunctionKey,
  appIsORChosenKey,
  appKeyboardActiveOptionKey,
  appHasModelValueKey,
  dropdownPropsKey,
  dropdownIsDownKey,
  dropdownIsAnyOptionBeSearchedKey,
  dropdownDisplayAllKey,
  logKey,
  log2Key,
} from "../../../injectionKeys";

import { DEFAULT_OPERATOR } from "../../../models";
import { defaultDropdownProps } from "../models";
import type { VOptionPropsType } from "../../../types";
import type { UseOptionDeps } from "./types";

export default function useOption(props: Readonly<VOptionPropsType>, dep: UseOptionDeps) {
  // ============== INJECTs ================

  const appTags = inject(appTagsKey)!;
  const appEditTagId = inject(appEditTagIdKey)!;
  const appStashTag = inject(appStashTagKey)!;
  const appConjunction = inject(appConjunctionKey)!;
  const appIsORChosen = inject(appIsORChosenKey, computed(() => false));
  const appKeyboardActiveOption = inject(appKeyboardActiveOptionKey, null);

  const dropdownProps = inject(dropdownPropsKey, defaultDropdownProps);
  const dropdownIsDown = inject(dropdownIsDownKey, computed(() => false));
  const dropdownIsAnyOptionBeSearched = inject(dropdownIsAnyOptionBeSearchedKey, computed(() => false));
  const dropdownDisplayAll = inject(dropdownDisplayAllKey, computed(() => false));

  // ============== DATA ==============

  // 滑鼠停留
  const isHover = ref(false);

  // 鍵盤上下選到自己
  const isKeyboardActive = computed(
    () => appKeyboardActiveOption?.value != null && appKeyboardActiveOption.value === dep.elOption.value
  );

  // 按上下鍵時清掉滑鼠停留的高亮，畫面上只留鍵盤選到的那一個
  if (appKeyboardActiveOption != null) {
    watch(appKeyboardActiveOption, (option) => {
      if (option != null) {
        isHover.value = false;
      }
    });
  }

  const isHighlighted = computed(() => isHover.value || isKeyboardActive.value);

  // ============== COMPUTED ==============

  const { isCanSearch, isSearchable, currentOperator } = dep;

  // 同一個值可以搭配不同運算子各成一個 tag，所以只看目前運算子下有沒有選過
  const isSelected = computed(() => {
    return appTags.find((tag) => {
      return (
        tag.key == dropdownProps.value &&
        tag.value == props.value &&
        (tag.operator ?? DEFAULT_OPERATOR) == currentOperator.value.value
      );
    })
      ? true
      : false;
  });

  const isSelectedByKey = computed(() => {
    return appTags.find((tag) => {
      return tag.key == dropdownProps.value;
    })
      ? true
      : false;
  });

  const isHidden = computed(() => {
    if (dropdownProps.system == true) {
      return false;
    }

    // dropdown 設了 hidden：整組不顯示，option 也算隱藏，鍵盤上下鍵才不會選到看不見的 option
    if (dropdownProps.hidden == true) {
      return true;
    }

    const isTitle = props.title;
    // 已被選取
    if (isSelected.value == true) {
      return true;
    }

    // 編輯模式
    if (appEditTagId.value != -1) {
      if (isTitle) {
        return true;
      }
      return appStashTag.key != dropdownProps.value ? true : false;
    }

    // selecting no key
    if (appConjunction.value == "AND" || appConjunction.value == "") {
      if (isSelectedByKey.value == true) {
        return true;
      }
    }

    // 使用者點了 OR：只列出已用過的 key（為同一個 key 再加一個值），還沒用過的 key 不列
    if (appIsORChosen.value == true && isSelectedByKey.value == false) {
      return true;
    }

    // dropdown 已全部選擇過 且未啟用custom
    if (dropdownIsDown.value == true) {
      return true;
    }

    // 一般選擇情境
    if (appStashTag.key != undefined) {
      if (appStashTag.key != dropdownProps.value) {
        return true;
      }
      if (isTitle) {
        return true;
      }
      // 運算子還沒選（系統選單正在列出運算子）時，先不顯示值
      if (appStashTag.operator == null) {
        return true;
      }
      // 輸入框的字用來搜尋這個 dropdown 的值
      return isCanSearch.value == true && isSearchable.value == false;
    }

    if (isCanSearch.value == true) {
      if (isTitle == true) {
        return dropdownIsAnyOptionBeSearched.value == true
          ? false
          : !isSearchable.value;
      } else {
        return !isSearchable.value;
      }
    }

    if (isTitle == false) {
      return !dropdownDisplayAll.value;
    }

    return false;
  });

  // ============== Init to selected ====================

  const { selectOption } = dep;

  const log = inject(logKey)!;
  const log2 = inject(log2Key)!;
  const appHasModelValue = inject(appHasModelValueKey, computed(() => false));
  onMounted(() => {
    if (props.selected == true && appHasModelValue.value == true) {
      log(`option(key:${dropdownProps.value}, value:${props.value})`);
      log2(`props.selected is ignored because v-model has a value`);
      return;
    }
    if (props.selected == true) {
      log(`option(key:${dropdownProps.value}, value:${props.value})`);
      log2(`props.selected is true`);
      log2(`the tag will be automatically generated`);
      selectOption();
    }
  });

  return {
    props,
    isSelected,
    isHover,
    isHighlighted,
    isKeyboardActive,
    isHidden,
  };
}
