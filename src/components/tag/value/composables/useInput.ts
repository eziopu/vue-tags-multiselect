import { ref, computed, watch, inject } from "vue";
import useSafeTimeout from "../../../../composables/useSafeTimeout";

import {
  appIsEnableKey,
  appIsDuplicateTagKey,
  appIsOnlyOneTheTagKey,
  appEditTagIndexKey,
  appUpdateTagKey,
  appStashTagKey,
  appBlurKey,
  appIsActiveToFalseKey,
  isActiveElementContainAppKey,
  appIsPassTagInputBlurKey,
} from "../../../../injectionKeys";
import type { TagValueProps, UseInputDeps } from "./types";

export default function useInput(props: Readonly<TagValueProps>, dep: UseInputDeps) {

  // ============== REF ================

  const elInput = ref<HTMLInputElement | null>(null);

  // ============== DATA ================

  const inputValue = ref("");

  const isInputValueRepeat = ref(false);

  const nextWillDelete = ref(false);

  // ============== COMPUTED ==============

  const inputWidth = computed(() => {
    const value = inputValue.value || "";
    return (value.length || 2) + 1 + "em";
  });

  // ============== WATCH ==============

  const { safeTimeout, safeClear } = useSafeTimeout();
  let timer: ReturnType<typeof setTimeout> | null = null;
  let flashTimer: ReturnType<typeof setTimeout> | null = null;
  // 進入編輯時的 tag；輸入回原本的值時還原它的 HTML
  let orriginalTag = { ...props.tag };
  const appIsEnable = inject(appIsEnableKey)!;
  const appIsDuplicateTag = inject(appIsDuplicateTagKey)!;
  const appIsOnlyOneTheTag = inject(appIsOnlyOneTheTagKey)!;
  const appEditTagIndex = inject(appEditTagIndexKey)!;

  const editMyself = computed(() => {
    return appEditTagIndex.value == props.tag.index;
  });

  // 要比 useValue 把 tag 的值填進輸入框更早執行，所以註冊在 inputValue 的 watch 之前
  watch(editMyself, (value) => {
    if (value) {
      orriginalTag = { ...props.tag };
    }
  });

  watch(inputValue, (newValue) => {
    if (
      editMyself.value == false ||
      appIsEnable.value == false ||
      props.tag.custom == false
    ) {
      return;
    }
    // 和 tag 目前的值相同：是 tag 被改（例如從下拉選單挑值）後同步回輸入框，不是使用者輸入，
    // 不能再 updateTag，否則會把 option 的 HTML 蓋成純文字
    if (newValue == props.tag.value) {
      return;
    }

    const newTag: { value: string; valueElm: string | null; displayValue: boolean } = {
      value: newValue,
      valueElm: null,
      displayValue: true,
    };

    if (newValue == orriginalTag.value) {
      newTag.valueElm = orriginalTag.valueElm;
      newTag.displayValue = orriginalTag.displayValue;
    } else {
      if (appIsDuplicateTag(props.tag.key, newValue, props.tag.operator)) {
        timer = safeTimeout(() => {
          valueRepeatFlashing();
        }, 500);
      } else {
        safeClear(timer);
      }
    }
    updateTag(newTag);
  });

  // ============== METHODS ==============

  const appUpdateTag = inject(appUpdateTagKey)!;
  const appStashTag = inject(appStashTagKey)!;
  const updateTag = (newTag: { value: string; valueElm: string | null; displayValue: boolean }) => {
    appUpdateTag(newTag);
    appStashTag.value = newTag.value;
    appStashTag.valueElm = newTag.valueElm;
    appStashTag.displayValue = newTag.displayValue;
  };

  const valueRepeatFlashing = () => {
    isInputValueRepeat.value = true;
    safeClear(flashTimer);
    flashTimer = safeTimeout(() => {
      isInputValueRepeat.value = false;
    }, 1000);
  };

  const elInputFocus = (event: FocusEvent) => {
    const selectionStart = (event.target as HTMLInputElement).selectionStart;
    const value = inputValue.value || "";
    if (selectionStart == 0 || selectionStart == value.length) {
      nextWillDelete.value = false;
    }
  };

  const appBlur = inject(appBlurKey)!;
  const appIsActiveToFalse = inject(appIsActiveToFalseKey)!;
  const isActiveElementContainApp = inject(isActiveElementContainAppKey)!;

  const blur = () => {
    safeTimeout(() => {
      if (isActiveElementContainApp() == false) {
        appIsActiveToFalse();
      }
      appBlur();
    }, 50);
  };

  const deleteTag = dep.deleteTag;
  const appIsPassTagInputBlur = inject(appIsPassTagInputBlurKey)!;
  const elInputBlur = () => {
    if (appIsPassTagInputBlur.value == true) {
      appIsPassTagInputBlur.value = false;
      return;
    }

    if (inputValue.value == "" || inputValue.value == null) {
      deleteTag("elInputBlur", "value is empty");
    } else if (
      appIsOnlyOneTheTag(props.tag.key, inputValue.value, props.tag.operator) == false
    ) {
      deleteTag("elInputBlur", "value duplication");
    }
    blur();
  };

  return {
    elInput,
    inputValue,
    inputWidth,
    isInputValueRepeat,
    nextWillDelete,

    valueRepeatFlashing,
    elInputFocus,
    elInputBlur,
    blur,
  };
}
