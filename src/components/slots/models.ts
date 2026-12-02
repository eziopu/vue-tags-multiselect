import type { PropType } from 'vue';
import type { OperatorInput, VDropdownPropsType } from '../../types';

export const defaultDropdownProps: Readonly<VDropdownPropsType> = {
  disabled: false,
  divided: false,
  displayAll: false,
  hidden: false,
  custom: false,
  system: false,
  value: '',
  operators: [],
};

export function vDropdownProps() {
  return {
    disabled: { type: Boolean as PropType<boolean>, default: false },
    divided: { type: Boolean as PropType<boolean>, default: false },
    displayAll: { type: Boolean as PropType<boolean>, default: false },
    hidden: { type: Boolean as PropType<boolean>, default: false },
    custom: { type: Boolean as PropType<boolean>, default: false },
    system: { type: Boolean as PropType<boolean>, default: false },
    value: { type: String as PropType<string>, default: '' },
    /** 運算子；沒設定時只有預設的「等於」，流程與 1.x 相同 */
    operators: { type: Array as PropType<OperatorInput[]>, default: () => [] },
  };
}

export function vOptionProps() {
  return {
    title: { type: Boolean as PropType<boolean>, default: false },
    displayValue: { type: Boolean as PropType<boolean>, default: false },
    disabled: { type: Boolean as PropType<boolean>, default: false },
    divided: { type: Boolean as PropType<boolean>, default: false },
    selected: { type: Boolean as PropType<boolean>, default: false },
    value: { type: String as PropType<string>, default: '' },
  };
}
