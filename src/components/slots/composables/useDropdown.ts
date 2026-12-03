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

  // 標題 HTML 與使用者綁的 class 從 DOM 讀；掛載後改變（切換語系、綁定的 class）由 domVersion 觸發重算。
  // 不改成等 option 註冊：`selected` option 在自己的 onMounted 就選取，那時標題 option 可能還沒註冊
  const domVersion = useDomVersion(elDropdown, {
    attributes: true,
    attributeFilter: ["class"],
    childList: true,
    subtree: true,
    characterData: true,
  });

  const getTitleInnerHTML = computed(() => {
    void domVersion.value;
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
    void domVersion.value;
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

  const optionStatusDerived = computed(() => {
    let allSelected = true;
    let allHidden = true;
    let anySearched = false;
    for (const status of Object.values(optionStatus)) {
      if (!status.isTitle) {
        if (!status.isSelected) allSelected = false;
      }
      if (!status.isHidden) allHidden = false;
      if (status.isBeSearched) anySearched = true;
    }
    return { allSelected, allHidden, anySearched };
  });

  const isAllOptionSelected = computed(() => optionStatusDerived.value.allSelected);

  const isAllOptionIsHidden = computed(() => optionStatusDerived.value.allHidden);

  const isAnyOptionBeSearched = computed(() => optionStatusDerived.value.anySearched);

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

  watchEffect(() => {
    const status = props.value ? appDropdownStatus[props.value] : undefined;
    if (status == undefined) return;
    status.isAllOptionSelected = isAllOptionSelected.value;
    status.isHidden = isHidden.value;
    status.isDown = isDown.value;
    // optionStatus 的 key 是「value_innerHTML」註冊名稱，這裡要的是 option 本身的 value
    const options = Object.values(optionStatus).filter((option) => !option.isTitle);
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
