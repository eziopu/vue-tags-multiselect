import { ref, nextTick, inject, watch } from "vue";
import { TAG_INPUT_KEYDOWN_AUTO_UNLOCK } from "../../../../timeouts";
import useSafeTimeout from "../../../../composables/useSafeTimeout";
import isImeKeydown from "../../../../utils/isImeKeydown";

import {
  appPropsKey,
  appIsLockKey,
  appReFocusKey,
  appIsOnlyOneTheTagKey,
  appSelectOptionKey,
  logKey,
  appKeydownKey,
  appHandleKeydownKey,
  appDropdownStatusKey,
} from "../../../../injectionKeys";
import type { TagValueProps, UseKeyboardDeps } from "./types";

export default function useKeyboard(props: Readonly<TagValueProps>, dep: UseKeyboardDeps) {
  // ============== REF ================

  const elInput = dep.elInput;

  // ============== DATA ================

  const inputValue = dep.inputValue;

  const nextWillDelete = dep.nextWillDelete;

  const nextKeydownWillUseAppKeydown = ref(false);

  // In order to tag, if the Keydown event is passed during input editing, execute the app's Keydown again.
  const keydownHorizontalLock = dep.keydownHorizontalLock;

  // ============== COMPUTED ==============

  const editByInput = dep.editByInput;

  // ============== WATCH ==============

  const { safeTimeout } = useSafeTimeout();

  watch(editByInput, async () => {
    await nextTick();
    nextKeydownWillUseAppKeydown.value = isInputSelectionLimit();
    safeTimeout(() => {
      keydownHorizontalLock.value = false;
    }, TAG_INPUT_KEYDOWN_AUTO_UNLOCK);
  });

  watch(inputValue, (newValue) => {
    if (newValue != "" && newValue != null) {
      nextWillDelete.value = false;
    }
  });

  // ============== METHODS ==============

  const deleteTag = dep.deleteTag;
  const appProps = inject(appPropsKey)!;
  const appIsLock = inject(appIsLockKey)!;
  const appReFocus = inject(appReFocusKey)!;
  const appIsOnlyOneTheTag = inject(appIsOnlyOneTheTagKey)!;
  const appSelectOption = inject(appSelectOptionKey)!;

  const publicLog = inject(logKey)!;
  const log = (context: string, type = "info") => {
    publicLog("tag keyup", context, type);
  };

  // keyup 看不出輸入法狀態（macOS 確認選字的 keyup 已不在組字中），所以記下對應的 keydown
  let isLastKeydownIme = false;
  const handleKeydown = (event: KeyboardEvent): void => {
    isLastKeydownIme = isImeKeydown(event);
  };

  // using Keyup is to ensure that the input copy and other functions are executed first.
  const handleKeyup = async (event: KeyboardEvent) => {
    // 輸入法組字中或確認選字的按鍵：交給輸入法，不刪 tag、不確認編輯
    if (isLastKeydownIme || event.isComposing) {
      isLastKeydownIme = false;
      return;
    }

    if (appProps.keyboard == false) {
      if (event.key == "Backspace" || event.key == "Enter") {
        log(
          "method is not yet enabled because the props keyboard value is false.",
          "warning"
        );
      }
      return;
    }

    if (appIsLock.value == true) {
      log("method is not available while the app is locked", "warning");
      return;
    }

    switch (event.key) {
      case "Backspace":
        log(`get ${event.key}`);
        event.preventDefault();
        if (nextWillDelete.value == true) {
          log(`delete tag`);
          deleteTag("keyup Backspace");
        } else if (inputValue.value == "" || inputValue.value == null) {
          log(`pressing once will delete`);
          nextWillDelete.value = true;
        }

        break;

      case "Enter":
        log(`get ${event.key}`);
        event.preventDefault();
        await nextTick();
        handleEnter();
        break;

      case "ArrowLeft":
        log(`get ${event.key}`);
        event.preventDefault();
        await nextTick();
        if (keydownHorizontalLock.value == true) {
          keydownHorizontalLock.value = false;
          return;
        }
        if (getElInputSelectionStart() == 0) {
          handleKeydownVerticalBoundary(event);
        }
        nextKeydownWillUseAppKeydown.value = isInputSelectionLimit();
        break;

      case "ArrowRight": {
        log(`get ${event.key}`);
        event.preventDefault();
        await nextTick();
        if (keydownHorizontalLock.value == true) {
          keydownHorizontalLock.value = false;
          return;
        }
        if (getElInputSelectionStart() == inputValue.value.length) {
          handleKeydownVerticalBoundary(event);
        }
        nextKeydownWillUseAppKeydown.value = isInputSelectionLimit();

        break;
      }
    }
  };

  /** 確認編輯中的值：空值刪除 tag、重複時閃爍提示、對到既有 option 時改選該 option，其餘回到主輸入框 */
  const handleEnter = (): void => {
    // enterLock 為 false 代表有 option 被鍵盤選到，Enter 交給主元件處理
    if (appKeydown.enterLock == false) {
      return;
    }
    if (inputValue.value == "") {
      log(`value is empty, delete tag`);
      deleteTag("keyup Enter");
      return;
    }
    if (appKeydown.verticalIndex == -1) {
      if (appIsOnlyOneTheTag(props.tag.key, inputValue.value, props.tag.operator) == false) {
        log(`tag value is duplicated`);
        dep.valueRepeatFlashing();
        return;
      }

      if (props.tag.key != null && isHaveSameOptionValue(inputValue.value)) {
        log(`find the option with the same value and call the app to auto-match`);
        // 請該 option 自己選取：編輯中選 option 會用 option 的 HTML 更新這個 tag
        appSelectOption(props.tag.key, inputValue.value);
        return;
      }
    }

    appReFocus();
  };

  const getElInputSelectionStart = (): number => {
    return elInput.value ? elInput.value.selectionStart ?? 0 : 0;
  };

  const isInputSelectionLimit = (): boolean => {
    const selectionStart = getElInputSelectionStart();
    return selectionStart == 0 || selectionStart == inputValue.value.length;
  };

  const appKeydown = inject(appKeydownKey)!;
  const appHandleKeydown = inject(appHandleKeydownKey)!;
  const handleKeydownVerticalBoundary = (event: KeyboardEvent) => {
    log(`pressing the "${event.key}" once will exit the current tag`);
    if (nextKeydownWillUseAppKeydown.value == true) {
      appHandleKeydown(event, { fromTagInput: true });
    }
  };

  const appDropdownStatus = inject(appDropdownStatusKey)!;
  const isHaveSameOptionValue = (value: string): boolean => {
    if (props.tag.key == null) return false;
    return appDropdownStatus[props.tag.key]?.values.includes(value) ?? false;
  };

  return {
    handleKeydown,
    handleKeyup,
    nextKeydownWillUseAppKeydown,
  };
}
