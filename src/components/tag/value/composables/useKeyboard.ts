import { ref, nextTick, inject, watch } from "vue";
import isImeKeydown from "../../../../utils/isImeKeydown";

import {
  appPropsKey,
  appIsLockKey,
  appReFocusKey,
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

  // ============== COMPUTED ==============

  const editByInput = dep.editByInput;

  // ============== WATCH ==============

  watch(editByInput, async () => {
    await nextTick();
    nextKeydownWillUseAppKeydown.value = isInputSelectionLimit();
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
  const appSelectOption = inject(appSelectOptionKey)!;

  const publicLog = inject(logKey)!;
  const log = (context: string, type = "info") => {
    publicLog("tag keyup", context, type);
  };

  /**
   * 在這個輸入框按下、還沒放開的鍵，與按下當時的狀態。keyup 只處理這裡按下的鍵：
   * 從主輸入框按 ← 進入編輯時，焦點在放開前就移過來，那次的 keyup 不能當成在這裡按的。
   * 依鍵記錄（不只記最後一個）：打字快時按鍵會重疊（按下 Enter 時前一個字還沒放開）
   */
  const pressedKeys = new Map<string, { isIme: boolean; isOptionChosen: boolean }>();

  const handleKeydown = (event: KeyboardEvent): void => {
    const isIme = isImeKeydown(event);
    pressedKeys.set(event.key, {
      // keyup 看不出輸入法狀態（macOS 確認選字的 keyup 已不在組字中），所以記下對應的 keydown
      isIme,
      // 有 option 被鍵盤選到：這次 Enter 由主元件選取該 option（主元件的 keydown 之後會清掉選取），這裡不再確認
      isOptionChosen: appKeydown.verticalIndex != -1,
    });

    // Esc 放棄這次編輯：要在 keydown 先退回原值。事件接著冒泡到主元件，由它結束編輯、把焦點移回主輸入框，
    // 這個輸入框失焦時會把值寫回 tag（值沒變就不動 tag）
    if (event.key == "Escape" && !isIme && appProps.keyboard != false && appIsLock.value == false) {
      log(`get ${event.key}, revert the value`);
      dep.revertInput();
    }
  };

  const handleBlur = (): void => {
    pressedKeys.clear();
  };

  // using Keyup is to ensure that the input copy and other functions are executed first.
  const handleKeyup = async (event: KeyboardEvent) => {
    const pressed = pressedKeys.get(event.key);
    pressedKeys.delete(event.key);
    if (pressed == undefined) {
      return;
    }
    // 輸入法組字中或確認選字的按鍵：交給輸入法，不刪 tag、不確認編輯
    if (pressed.isIme || event.isComposing) {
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
        if (pressed.isOptionChosen) {
          return;
        }
        await nextTick();
        handleEnter();
        break;

      case "ArrowLeft":
        log(`get ${event.key}`);
        event.preventDefault();
        await nextTick();
        if (getElInputSelectionStart() == 0) {
          handleKeydownVerticalBoundary(event);
        }
        nextKeydownWillUseAppKeydown.value = isInputSelectionLimit();
        break;

      case "ArrowRight": {
        log(`get ${event.key}`);
        event.preventDefault();
        await nextTick();
        if (getElInputSelectionStart() == inputValue.value.length) {
          handleKeydownVerticalBoundary(event);
        }
        nextKeydownWillUseAppKeydown.value = isInputSelectionLimit();

        break;
      }
    }
  };

  /** 確認編輯中的值：空值刪除 tag、重複時閃爍提示、對到既有 option 時改選該 option，其餘寫回 tag 並回到主輸入框 */
  const handleEnter = (): void => {
    if (inputValue.value == "") {
      log(`value is empty, delete tag`);
      deleteTag("keyup Enter");
      return;
    }
    if (appKeydown.verticalIndex == -1) {
      if (dep.isDuplicateValue(inputValue.value)) {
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

    dep.commitInput();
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
    handleBlur,
    nextKeydownWillUseAppKeydown,
  };
}
