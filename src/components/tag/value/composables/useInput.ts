import { ref, computed, watch, inject } from "vue";
import useSafeTimeout from "../../../../composables/useSafeTimeout";

import {
  appIsEnableKey,
  appIsDuplicateTagKey,
  appEditTagIdKey,
  appUpdateTagKey,
  appBlurKey,
  appIsActiveToFalseKey,
  isActiveElementContainAppKey,
  appConsumePassTagInputBlurKey,
  appAnnounceKey,
  appPlaceholdersKey,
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
  const appIsEnable = inject(appIsEnableKey)!;
  const appIsDuplicateTag = inject(appIsDuplicateTagKey)!;
  const appEditTagId = inject(appEditTagIdKey)!;

  const editMyself = computed(() => {
    return appEditTagId.value == props.tag.id;
  });

  // 打字中途不寫回 tag（v-model 只在確認時更新一次），只即時提示重複
  watch(inputValue, (newValue) => {
    if (
      editMyself.value == false ||
      appIsEnable.value == false ||
      props.tag.custom == false
    ) {
      return;
    }
    if (isDuplicateValue(newValue)) {
      timer = safeTimeout(() => {
        valueRepeatFlashing();
      }, 500);
    } else {
      safeClear(timer);
    }
  });

  // ============== METHODS ==============

  // 主元件的 updateTag 會一併同步暫存 tag
  const updateTag = inject(appUpdateTagKey)!;

  /** 輸入的值和別的 tag（同 key、同運算子）重複；和自己原本的值相同不算 */
  const isDuplicateValue = (value: string): boolean => {
    return value != props.tag.value && appIsDuplicateTag(props.tag.key, value, props.tag.operator);
  };

  /**
   * 確認編輯（Enter、失焦）：把輸入框的值寫回 tag，成為使用者輸入的純文字值。
   * 值沒變就不動 tag，option 的 HTML 保留。指定 tag id：失焦時編輯對象可能已換成別的 tag
   */
  const commitInput = (): void => {
    if (inputValue.value == props.tag.value) {
      return;
    }
    updateTag({ value: inputValue.value, valueElm: null, displayValue: true }, props.tag.id);
  };

  /** 放棄這次編輯：輸入框退回 tag 原本的值、收起重複提示（Esc、失焦時值重複） */
  const revertInput = (): void => {
    safeClear(timer);
    isInputValueRepeat.value = false;
    inputValue.value = props.tag.value ?? "";
  };

  // 提示只閃一下、而且是出現（不是內容改變），本身當 live region 念不出來；改由元件唯一的 live region 念
  const appAnnounce = inject(appAnnounceKey)!;
  const appPlaceholders = inject(appPlaceholdersKey)!;

  const valueRepeatFlashing = () => {
    appAnnounce(appPlaceholders.value.tagValueRepeat);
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
  const appConsumePassTagInputBlur = inject(appConsumePassTagInputBlurKey)!;
  const elInputBlur = () => {
    if (appConsumePassTagInputBlur()) {
      return;
    }

    if (inputValue.value == "" || inputValue.value == null) {
      deleteTag("elInputBlur", "value is empty");
    } else if (isDuplicateValue(inputValue.value)) {
      // 沒確認的編輯不生效：值退回 tag 原本的值，不刪掉原本的 tag
      revertInput();
    } else {
      commitInput();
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
    isDuplicateValue,
    commitInput,
    revertInput,
    elInputFocus,
    elInputBlur,
    blur,
  };
}
