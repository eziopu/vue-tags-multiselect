import { ref, computed, watch, watchEffect, inject, onBeforeUnmount } from "vue";

import type { OptionStatusMap, VOptionPropsType } from "../../../types";

import {
  appRegisterOptionKey,
  dropdownPropsKey,
  dropdownOptionStatusKey,
  logKey,
  log2Key,
} from "../../../injectionKeys";

import { defaultDropdownProps } from "../models";
import type { UseRegistrationDeps } from "./types";

/**
 * option 註冊到所屬 dropdown 的 optionStatus（只寫自己這一筆），並偵測重複 option。
 * 註冊名稱是「value_innerHTML」：innerHTML 要掛載後才有，value 也可能改變，所以名稱變了就重新註冊。
 */
export default function useRegistration(props: Readonly<VOptionPropsType>, dep: UseRegistrationDeps) {
  // ============== INJECT ================

  const dropdownProps = inject(dropdownPropsKey) || defaultDropdownProps;
  const dropdownOptionStatus = inject(dropdownOptionStatusKey) || ({} as OptionStatusMap);
  const log = inject(logKey, () => {});
  const log2 = inject(log2Key, () => {});

  // ============== DATA ================

  const isDuplicateOption = ref(false);

  // 目前由這個 option 註冊、之後要負責刪掉的名稱
  const ownedName = ref<string | null>(null);

  // 標題 option 以所屬 dropdown 的 value 註冊
  const value = computed(() => (props.title ? dropdownProps.value : props.value));

  const registrationName = computed(() => {
    if (dropdownProps.system == true || dep.innerHTML.value == null) {
      return null;
    }
    return `${value.value}_${dep.innerHTML.value}`;
  });

  // ============== METHODS ================

  const unregister = (): void => {
    if (ownedName.value != null) {
      delete dropdownOptionStatus[ownedName.value];
      ownedName.value = null;
    }
  };

  const register = (name: string | null): void => {
    unregister();
    isDuplicateOption.value = false;
    if (name == null) {
      return;
    }

    if (dropdownOptionStatus[name] != undefined) {
      isDuplicateOption.value = true;
      log(
        `option register`,
        `Duplicate ${props.title ? "title" : ""} options! last option will be forced to be hidden.`,
        `error`
      );
      log2(`dropdown key:${dropdownProps.value}`);
      log2(`value:${value.value}`);
      return;
    }

    dropdownOptionStatus[name] = {
      value: value.value,
      valueElm: dep.innerHTML.value,
      displayValue: props.displayValue,
      isTitle: props.title,
      isHidden: false,
      isBeSearched: false,
      isDisabled: dep.isDisabled.value,
    };
    ownedName.value = name;
  };

  // ============== WATCH ================

  watch(registrationName, register, { immediate: true });

  watchEffect(() => {
    const status = ownedName.value != null ? dropdownOptionStatus[ownedName.value] : undefined;
    if (status == undefined) {
      return;
    }
    status.displayValue = props.displayValue;
    status.isHidden = dep.isHidden.value;
    status.isBeSearched = dep.isSearchable.value;
    status.isDisabled = dep.isDisabled.value;
  });

  onBeforeUnmount(unregister);

  // ============== OPTION REGISTRY ================
  // 讓主元件能直接請這個 option 選取（pushTag()、tag 輸入框按 Enter 對到既有 option）

  const registerOption = inject(appRegisterOptionKey, undefined);
  if (registerOption != undefined && dropdownProps.system != true) {
    const unregisterHandle = registerOption({
      key: () => dropdownProps.value,
      value: () => props.value,
      isTitle: () => props.title,
      isUsable: () => !isDuplicateOption.value,
      select: (operator) => dep.selectOption(undefined, operator),
    });
    onBeforeUnmount(unregisterHandle);
  }

  return { isDuplicateOption };
}
