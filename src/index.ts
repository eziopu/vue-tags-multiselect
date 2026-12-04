import type { App, Plugin } from 'vue'
import vTagsMultiselect from './main.vue'
import vTagDropdown from './components/slots/v-dropdown.vue'
import vTagOption from './components/slots/v-option.vue'

// PascalCase 是 Vue 元件的慣例寫法；camelCase 是 1.x 就有的名稱。兩種都匯出，指向同一個元件
export { vTagsMultiselect, vTagDropdown, vTagOption }
export { vTagsMultiselect as VTagsMultiselect, vTagDropdown as VTagDropdown, vTagOption as VTagOption }

// 只匯出使用端會用到的型別；內部型別（TagModel、dropdown 狀態表等）不公開，之後修改不算 breaking change
export type {
  // v-model
  TagToken,
  ModelValue,
  GroupedModelValue,
  // props
  VTagsMultiselectProps,
  Conjunction,
  DeleteIconMode,
  TagPosition,
  PlaceholdersModel,
  AriaLabelsModel,
  OptionsInput,
  DropdownInputObject,
  OptionInputObject,
  OperatorInput,
  VTagDropdownProps,
  VTagOptionProps,
  // events、slots、expose
  VTagsMultiselectEmits,
  StatusValue,
  RemovedTag,
  SelectingTag,
  VTagsMultiselectSlots,
  VTagsMultiselectExpose,
  PushTagInput,
} from './types'

const install: Plugin['install'] = (app: App) => {
  app.component('v-tags-multiselect', vTagsMultiselect)
  app.component('v-tag-dropdown', vTagDropdown)
  app.component('v-tag-option', vTagOption)
}

// 把 install 掛在主元件上，`app.use(VueTagsMultiselect)` 的型別也因此成立
export default Object.assign(vTagsMultiselect, { install })
