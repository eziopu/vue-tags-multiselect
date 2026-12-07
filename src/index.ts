import type { App, Plugin } from 'vue'
import vTagsMultiselect from './main.vue'
import vTagDropdown from './components/slots/v-dropdown.vue'
import vTagOption from './components/slots/v-option.vue'

// PascalCase 是 Vue 元件的慣例寫法；camelCase 是 1.x 就有的名稱。兩種都匯出，指向同一個元件
export { vTagsMultiselect, vTagDropdown, vTagOption }
export {
  vTagsMultiselect as VTagsMultiselect,
  vTagDropdown as VTagDropdown,
  vTagOption as VTagOption
}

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
  PushTagInput
} from './types'

// 用 PascalCase 註冊：template 寫 <VTagsMultiselect> 或 <v-tags-multiselect> 都解析得到
// （只用 kebab-case 註冊時，PascalCase 的寫法會 Failed to resolve component）
const install: Plugin['install'] = (app: App) => {
  app.component('VTagsMultiselect', vTagsMultiselect)
  app.component('VTagDropdown', vTagDropdown)
  app.component('VTagOption', vTagOption)
}

// 把 install 掛在主元件上，`app.use(VueTagsMultiselect)` 的型別也因此成立
export default Object.assign(vTagsMultiselect, { install })

// app.use() 註冊的全域元件：Volar／vue-tsc 在 template 裡才查得到 props、事件與 slots 的型別
declare module 'vue' {
  export interface GlobalComponents {
    VTagsMultiselect: typeof vTagsMultiselect
    VTagDropdown: typeof vTagDropdown
    VTagOption: typeof vTagOption
  }
}
