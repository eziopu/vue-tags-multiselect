import {
  ref,
  reactive,
  watch,
  watchEffect,
  computed,
  provide,
  inject,
  onBeforeUnmount,
} from "vue";

import clearHTML from "../../../utils/clearHTML";
import useDomVersion from "../../../composables/useDomVersion";
import normalizeOperators from "../../../utils/operators";
import createDict from "../../../utils/createDict";
import { DEFAULT_OPERATOR } from "../../../models";

import type { OptionStatusMap, VDropdownPropsType } from "../../../types";

// v-dropdown.vue 自己綁的 class，不是使用者給的，不能帶到 tag 上
const CLASS_BLACKLIST = new Set([
  "v-dropdown",
  "no-title",
  "display-all",
  "disabled",
  "divided",
  "selecting",
  "editing",
  "hidden",
  "hover",
]);

import {
  appTagsKey,
  appStashTagKey,
  appEditTagIdKey,
  appIsDuplicateTagByKeyKey,
  appIsUndoOptionVisibleKey,
  appIsORConjunctionOptionVisibleKey,
  appConjunctionKey,
  appDropdownStatusKey,
  dropdownPropsKey,
  dropdownIsDownKey,
  dropdownDisplayAllKey,
  dropdownGetTitleInnerHTMLKey,
  dropdownClassListKey,
  dropdownContentVersionKey,
  dropdownIsAnyOptionBeSearchedKey,
  dropdownOptionStatusKey,
  dropdownOperatorsKey,
} from "../../../injectionKeys";

export default function useDropdown(props: Readonly<VDropdownPropsType>) {
  // ============== DATA ================

  const optionStatus: OptionStatusMap = reactive(createDict());

  // ============== REFS ================

  const elDropdown = ref<HTMLElement | null>(null);

  // ============== INJECT DATA ================

  const appStashTag = inject(appStashTagKey)!;

  const appEditTagId = inject(appEditTagIdKey)!;

  // ============== COMPUTED ================

  const operators = computed(() => normalizeOperators(props.operators));

  // 有多個運算子時，同一個值可以搭配不同運算子重複使用，跟 custom 一樣不會「選完」
  const isOpenEnded = computed(() => props.custom == true || operators.value.length > 1);

  // 標題 HTML、option 的內容與使用者綁的 class 從 DOM 讀；掛載後改變（切換語系、綁定的 class）靠這兩個計數觸發重算。
  // 不改成等 option 註冊：`selected` option 在自己的 onMounted 就選取，那時標題 option 可能還沒註冊
  // 內容：整個 dropdown 一個 observer，option 共用（provide 給 option）。dropdown 與 option 元素自己的屬性
  // （hover、hidden、selecting 等 class、aria-*）是元件狀態不是內容，不算，否則滑鼠移動就讓所有 option 重讀 innerHTML
  const contentVersion = useDomVersion(
    elDropdown,
    { attributes: true, childList: true, subtree: true, characterData: true },
    (mutations) =>
      mutations.some((mutation) => {
        if (mutation.type !== "attributes") return true;
        const target = mutation.target as Element;
        return target !== elDropdown.value && !target.classList.contains("v-option");
      })
  );
  // dropdown 自己的 class（使用者綁的 class 會帶到新 tag 上）
  const classVersion = useDomVersion(elDropdown, { attributes: true, attributeFilter: ["class"] });

  const getTitleInnerHTML = computed(() => {
    void contentVersion.value;
    if (elDropdown.value == null) {
      return null;
    }
    const result = [...elDropdown.value.children].find((vnode) => {
      return [...vnode.classList].includes("title");
    });
    return result != undefined ? clearHTML(result.innerHTML) : null;
  });

  const hasVNodeTitle = computed(() => {
    return getTitleInnerHTML.value != null;
  });

  const isSelecting = computed(() => {
    return appStashTag.key == props.value;
  });

  const isChildEditing = computed(() => {
    if (appStashTag.key == props.value && appEditTagId.value != -1) {
      return true;
    }
    return false;
  });

  const appIsDuplicateTagByKey = inject(appIsDuplicateTagByKeyKey)!;

  const isHidden = computed(() => {
    if (props.system == true) {
      return isHiddenBySystem();
    }

    if (
      props.hidden == true ||
      (appEditTagId.value == -1 && isDown.value == true)
    ) {
      return true;
    }

    if (appEditTagId.value != -1) {
      if (isChildEditing.value == false) {
        return true;
      }
      if (isAllOptionSelected.value == false && isChildEditing.value == true) {
        return false;
      }
    }

    if (isAllOptionIsHidden.value == true) {
      return true;
    }

    if (isAllOptionSelected.value == true) {
      if (hasVNodeTitle.value == false || isChildEditing.value == true) {
        return true;
      }
      if (appConjunction.value != "OR" && isOpenEnded.value != true) {
        return true;
      }
    }

    return false;
  });

  const myDisplayAll = computed(() => {
    if (hasVNodeTitle.value == false) {
      return true;
    } else {
      return props.displayAll;
    }
  });

  // 使用者加在 dropdown 上的 class（新 tag 會帶上）。內容沒變就沿用舊陣列，
  // 避免 DOM 每次變動（option 的 hover 等）都讓依賴它的 watchEffect 重跑
  const classList = computed<string[]>((oldValue) => {
    void classVersion.value;
    if (elDropdown.value == null) return [];
    const list = [...elDropdown.value.classList].filter((x) => !CLASS_BLACKLIST.has(x));
    return oldValue != undefined && oldValue.join(" ") === list.join(" ") ? oldValue : list;
  });

  // == System hidden ==============

  const appIsUndoOptionVisible = inject(appIsUndoOptionVisibleKey)!;
  const appIsORConjunctionOptionVisible = inject(
    appIsORConjunctionOptionVisibleKey
  )!;
  const isHiddenBySystem = (): boolean => {
    return !(
      appIsUndoOptionVisible.value || appIsORConjunctionOptionVisible.value
    );
  };

  // == IsDown ==============

  const appConjunction = inject(appConjunctionKey)!;

  // 已註冊的值 option（不含標題）的內容。只讀內容欄位，選取／隱藏／搜尋狀態改變時不重算
  const valueOptions = computed(() =>
    Object.values(optionStatus)
      .filter((option) => !option.isTitle)
      .map((option) => ({ value: option.value, valueElm: option.valueElm, displayValue: option.displayValue }))
  );

  const appTags = inject(appTagsKey)!;

  // 依 tag 判斷（與 option 的 isSelected 同一個條件），不讀各 option 寫回的狀態：
  // 每個 option 的 isHidden 都會讀 isDown，若它依賴 option 逐一寫回的狀態，大量 option 時會變成 O(N²)
  const isAllOptionSelected = computed(() => {
    const operator =
      appStashTag.key == props.value && appStashTag.operator != null
        ? appStashTag.operator
        : operators.value[0].value;
    const selected = new Set(
      appTags
        .filter((tag) => tag.key == props.value && (tag.operator ?? DEFAULT_OPERATOR) == operator)
        .map((tag) => tag.value)
    );
    return valueOptions.value.every((option) => selected.has(option.value));
  });

  // 以下兩個只有 dropdown 自己（與標題 option）讀，分開算，互不觸發
  const isAllOptionIsHidden = computed(() =>
    Object.values(optionStatus).every((option) => option.isHidden)
  );

  const isAnyOptionBeSearched = computed(() =>
    Object.values(optionStatus).some((option) => option.isBeSearched)
  );

  const isDown = computed(() => {
    // AND 模式下 key 只能用一次，custom／多運算子的 dropdown 也一樣，要先於 isOpenEnded 判斷
    if (
      appConjunction.value == "AND" &&
      appIsDuplicateTagByKey(props.value) == true
    ) {
      return true;
    }

    if (isOpenEnded.value == true) {
      return false;
    }

    return isAllOptionSelected.value;
  });

  // == dropdownStatus 註冊 ==============
  // 以 value 為 key 寫進主元件的 dropdownStatus（只寫自己這一筆）；沒有 value（例如系統 dropdown）不註冊。
  // value 可能在掛載後改變，所以跟著 value 搬家，而不是只在 setup 時註冊一次

  const appDropdownStatus = inject(appDropdownStatusKey)!;

  const registerStatus = (key: string): void => {
    appDropdownStatus[key] = {
      isAllOptionSelected: false,
      isDown: false,
      values: [],
      titleElm: null,
      classList: [],
      custom: props.custom,
      options: {},
      operators: operators.value,
    };
  };

  watch(
    () => props.value,
    (value, oldValue) => {
      if (oldValue) delete appDropdownStatus[oldValue];
      if (value) registerStatus(value);
    },
    { immediate: true }
  );

  // 分兩個 effect：選取狀態每選一個值都會變；內容（值、HTML、運算子）只有 option 增減或內容改變才變。
  // 內容沒變就不換掉 status.values／options，主元件依內容重算的東西（v-model 補套用、tag HTML 同步）才不會每選一個值就全部重算
  const ownStatus = () => (props.value ? appDropdownStatus[props.value] : undefined);

  watchEffect(() => {
    const status = ownStatus();
    if (status == undefined) return;
    status.isAllOptionSelected = isAllOptionSelected.value;
    status.isHidden = isHidden.value;
    status.isDown = isDown.value;
  });

  watchEffect(() => {
    const status = ownStatus();
    if (status == undefined) return;
    const options = valueOptions.value;
    status.values = options.map((option) => option.value);
    status.titleElm = getTitleInnerHTML.value;
    status.classList = classList.value;
    status.custom = props.custom;
    status.operators = operators.value;
    status.options = createDict(
      options.map((option) => [option.value, { valueElm: option.valueElm, displayValue: option.displayValue }])
    );
  });

  onBeforeUnmount(() => {
    if (props.value) delete appDropdownStatus[props.value];
  });

  // ============== PROVIDE ==============

  provide(dropdownPropsKey, props);

  provide(dropdownIsDownKey, isDown);

  provide(dropdownDisplayAllKey, myDisplayAll);

  provide(dropdownGetTitleInnerHTMLKey, getTitleInnerHTML);

  provide(dropdownClassListKey, classList);

  provide(dropdownContentVersionKey, contentVersion);

  provide(dropdownIsAnyOptionBeSearchedKey, isAnyOptionBeSearched);

  provide(dropdownOptionStatusKey, optionStatus);

  provide(dropdownOperatorsKey, operators);

  return {
    elDropdown,

    props,
    myDisplayAll,
    hasVNodeTitle,
    isHidden,
    isSelecting,
    isChildEditing,

    getTitleInnerHTML,
  };
}
