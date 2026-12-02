import { computed } from 'vue'
import type { AppProps, ProcessedDropdown, ProcessedOption, OptionsInput, DropdownInputObject, OptionInputObject } from '../types'
import type { UseProcessOptionsDeps } from './types'
import { vDropdownProps, vOptionProps } from '../components/slots/models'

// 陣列／物件 prop 的 default 是工廠函式，要呼叫後才是預設值
type DefaultValue<D> = D extends (...args: never[]) => infer R ? R : D
type PropsDefaults<T extends Record<string, { default: unknown }>> = { [K in keyof T]: DefaultValue<T[K]['default']> }

function extractDefaults<T extends Record<string, { default: unknown }>>(propsDefinition: T): PropsDefaults<T> {
  const defaults = {} as PropsDefaults<T>

  for (const key of Object.keys(propsDefinition) as (keyof T)[]) {
    const value = propsDefinition[key].default
    defaults[key] = (typeof value === 'function' ? value() : value) as PropsDefaults<T>[typeof key]
  }

  return defaults
}

export default function useProcessOptions(props: Readonly<AppProps>, dep: UseProcessOptionsDeps) {

  const options: OptionsInput = props.options || {}

  const vDropdownTemplate = { ...extractDefaults(vDropdownProps()), values: [] as ProcessedOption[] }
  const vOptionTemplate: ProcessedOption = { ...extractDefaults(vOptionProps()), element: undefined }

  const processedOptions = computed<ProcessedDropdown[]>(() => {
    return convert(options)
  })

  function convertOption(input: string | OptionInputObject): ProcessedOption {
    if (Array.isArray(input)) {
      dep.log(`props options convert()`, `option ${input} Invalid input format, string or object please`, `error`)
      // 不合法的 option 以全預設值渲染（與傳入空物件時 v-tag-option 套用 props 預設值的結果相同）
      return { ...vOptionTemplate }
    }
    if (typeof input === 'string') {
      return { ...vOptionTemplate, element: input, value: input }
    }
    return {
      ...vOptionTemplate,
      ...input,
      element: input.element ?? input.value
    }
  }

  function convert(input: OptionsInput): ProcessedDropdown[] {
    if (Array.isArray(input)) {
      // [{ value: 'country', disabled: true, values: ['Māre', 'Eldia'] }, ... ]
      return input.map((item: DropdownInputObject) => ({
        ...vDropdownTemplate,
        ...item,
        values: item.values.map(convertOption),
      }))
    } else if (typeof input === 'object') {
      // { country: ['Māre', 'Eldia'], remark: ['yes'] }
      // { country: [{ title: true, value: 'country' }, 'Māre', 'Eldia'], remark: ['yes'] }
      return Object.keys(input).map((key: string) => ({
        ...vDropdownTemplate,
        value: key,
        values: input[key].map(convertOption),
      }))

    } else {
      dep.log('props options convert()', 'Invalid input format', 'error')
      throw new Error('Invalid input format')
    }
  }

  return {
    processedOptions
  }
}
