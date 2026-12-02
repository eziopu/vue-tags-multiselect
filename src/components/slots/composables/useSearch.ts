import { computed, inject } from "vue";

import {
  appPropsKey,
  appElInputValueKey,
  dropdownPropsKey,
} from "../../../injectionKeys";

import escapeRegExp from "../../../utils/escapeRegExp";
import { defaultDropdownProps } from "../models";
import type { VOptionPropsType } from "../../../types";
import type { UseSearchDeps } from "./types";

export default function useSearch(props: Readonly<VOptionPropsType>, dep: UseSearchDeps) {
  // ============== INJECT ================

  const appProps = inject(appPropsKey)!;
  const appElInputValue = inject(appElInputValueKey)!;

  const dropdownProps = inject(dropdownPropsKey) || defaultDropdownProps;

  // ============== DATA ================

  // 標題 option 以所屬 dropdown 的 value 搜尋；用 computed，prop 改變時才會跟著變
  const value = computed(() => (props.title ? dropdownProps.value : props.value));

  const innerHTML = dep.innerHTML;

  // ============== COMPUTED ==============

  const strippedInnerHTML = computed(() => {
    return String(innerHTML.value).replace(/<\/?[^>]+(>|$)/g, "");
  });

  // v-tag-option 沒有 system prop（原本的 `props.system == false` 恆為 false），
  // 所以條件等同「有開 search 且輸入框有值」
  const isCanSearch = computed(() => {
    return appProps.search == true && appElInputValue.value != "";
  });

  const isSearchable = computed(() => {
    if (isCanSearch.value == false) {
      return false;
    }

    // 輸入當字面文字比對，不當正則（輸入 "(" 之類的字元原本會丟 SyntaxError）
    const regex = new RegExp(escapeRegExp(appElInputValue.value), "i");
    const searchValue = String(value.value).search(regex);
    const searchInnerHTML =
      strippedInnerHTML.value == "null"
        ? -1
        : String(strippedInnerHTML.value).search(regex);

    if (searchValue != -1 || searchInnerHTML != -1) {
      return true;
    }

    return false;
  });

  return {
    isCanSearch,
    isSearchable,
  };
}
