<template>
  <div class="general-demo-template">
    <div class="output" v-if="displayOutput == true">v-model output value: {{ v_model }}</div>
    <div class="demo-component relative">
      <v-tags-multiselect
        v-model="v_model"
        ref="VTagsMultiselect"
        @focus="() => $emit(`focus`)"
        @blur="() => $emit(`blur`)"
        @clear="() => $emit(`clear`)"
        @status="
          (e) => {
            $emit(`update:modelValue`, e)
            $emit(`status`, e)
          }
        "
        @input-value="(String) => $emit(`input-value`, String)"
        @visible-change="(Boolean) => $emit(`visible-change`, Boolean)"
        @remove-tag="(Object) => $emit(`remove-tag`, Object)"
        @selecting-tag="(Object) => $emit(`selecting-tag`, Object)"
        :options="appAttributes.options"
        :disabled="appAttributes.disabled"
        :loading="appAttributes.loading"
        :dropdownLoading="appAttributes.dropdownLoading"
        :searchable="appAttributes.searchable"
        :transition="appAttributes.transition"
        :tagPosition="appAttributes.tagPosition"
        :groupByKey="appAttributes.groupByKey"
        :creatable="appAttributes.creatable"
        :clearable="appAttributes.clearable"
        :merge="appAttributes.merge"
        :deleteIcon="appAttributes.deleteIcon"
        :conjunction="appAttributes.conjunction == 'null' ? null : appAttributes.conjunction"
        :keyboard="appAttributes.keyboard"
        :debugLog="appAttributes.debugLog"
        :placeholder="appAttributes.placeholder"
        :placeholders="appAttributes.placeholders"
      >
        <template v-slot:tag-separator v-if="appSlots.tagSeparator != ''">
          <span v-html="appSlots.tagSeparator"></span>
        </template>
        <template v-slot:loading v-if="appSlots.loading != ''">
          <span v-html="appSlots.loading"></span>
        </template>
        <template v-slot:option-undo v-if="appSlots.optionUndo != ''">
          <span v-html="appSlots.optionUndo"></span>
        </template>
        <template v-slot:option-or v-if="appSlots.optionOr != ''">
          <span v-html="appSlots.optionOr"></span>
        </template>
        <template v-slot:dropdown-loading v-if="appSlots.dropdownLoading != ''">
          <span v-html="appSlots.dropdownLoading"></span>
        </template>

        <slot name="country">
          <v-tag-dropdown
            value="country"
            v-if="appDropdown.country.isDisplayForDemo"
            :disabled="appDropdown.country.disabled"
            :divided="appDropdown.country.divided"
            :displayAll="appDropdown.country.displayAll"
            :hidden="appDropdown.country.hidden"
            :custom="appDropdown.country.custom"
          >
            <v-tag-option
              v-for="(item, index) in appOption.country"
              v-show="item.isDisplayForDemo"
              :key="`option_country_${index}`"
              :value="item.value"
              :title="item.title"
              :displayValue="item.displayValue"
              :disabled="item.disabled"
              :divided="item.divided"
              :selected="item.selected"
            >
              <template v-if="index == 0">
                <i class="fa fa-flag"></i> {{ $t(`ui.general.Country`) }}
              </template>
              <template v-else>
                {{ $t(`ui.data.country.${item.valueForDemo}`) }}
              </template>
            </v-tag-option>
          </v-tag-dropdown>
        </slot>

        <slot name="name">
          <v-tag-dropdown
            value="name"
            v-if="appDropdown.name.isDisplayForDemo"
            :disabled="appDropdown.name.disabled"
            :divided="appDropdown.name.divided"
            :displayAll="appDropdown.name.displayAll"
            :hidden="appDropdown.name.hidden"
            :custom="appDropdown.name.custom"
          >
            <v-tag-option
              v-for="(item, index) in appOption.name"
              v-show="item.isDisplayForDemo"
              :key="`option_name_${index}`"
              :value="item.value"
              :title="item.title"
              :displayValue="item.displayValue"
              :disabled="item.disabled"
              :divided="item.divided"
              :selected="item.selected"
            >
              <template v-if="index == 0">
                <i class="fa fa-user"></i> {{ $t(`ui.general.Name`) }}
              </template>
              <template v-else>
                {{ $t(`ui.data.name.${item.valueForDemo}`) }}
              </template>
            </v-tag-option>
          </v-tag-dropdown>
        </slot>

        <slot name="remark">
          <v-tag-dropdown
            value="remark"
            v-if="appDropdown.remark.isDisplayForDemo"
            :disabled="appDropdown.remark.disabled"
            :divided="appDropdown.remark.divided"
            :displayAll="appDropdown.remark.displayAll"
            :hidden="appDropdown.remark.hidden"
            :custom="appDropdown.remark.custom"
          >
            <v-tag-option
              v-for="(item, index) in appOption.remark"
              v-show="item.isDisplayForDemo"
              :key="`option_remark_${index}`"
              :value="item.value"
              :title="item.title"
              :displayValue="item.displayValue"
              :disabled="item.disabled"
              :divided="item.divided"
              :selected="item.selected"
            >
              <template v-if="index == 0">
                <i class="fa fa-sticky-note"></i> {{ $t(`ui.general.Remark`) }}
              </template>
              <template v-if="item.value == 'yes'">
                <i class="fa fa-check"></i>
              </template>
              <template v-if="item.value == 'no'">
                <i class="fa fa-close"></i>
              </template>
            </v-tag-option>
          </v-tag-dropdown>
        </slot>
      </v-tags-multiselect>

      <div class="demo-control">
        <span v-if="displayRefreshBtn" class="show-code-btn pointer" @click="reload()">
          <i class="fa fa-refresh"></i>
        </span>
        <span
          v-if="displayShowCodeBtn"
          class="show-code-btn pointer"
          :class="{ active: showCode }"
          @click="showCode = !showCode"
        >
          &lt; / &gt;
          <!-- < / > -->
        </span>
      </div>

      <!-- v-if：程式碼打開時才產生與上色 -->
      <transition name="slide">
        <div v-if="showCode">
          <slot name="show-code">
            <ShowHtmlCode
              :app="appAttributes"
              :slots="appSlots"
              :dropdown="appDropdown"
              :option="appOption"
            ></ShowHtmlCode>
          </slot>
        </div>
      </transition>
    </div>
  </div>
</template>

<script>
import ShowHtmlCode from './show-html-code/main.vue'
import PackageAttributes from './mixins/package-attributes.js'

// 不需要打字的輸入框：焦點在這些上面時可以把焦點移回 demo
const NON_TEXT_INPUT_TYPES = ['checkbox', 'radio', 'button', 'submit', 'reset', 'range', 'color', 'file']

/**
 * 焦點正在用：在 demo 以外的文字輸入框（例如 slot 內容、placeholder 的輸入框），使用者正在打字，不能搶走；
 * 或已經在 demo 裡面，不用再移
 */
function isFocusInUse(elDemo) {
  const element = document.activeElement
  if (!element || element === document.body) return false
  if (elDemo.contains(element)) return true
  if (element.isContentEditable || element.tagName === 'TEXTAREA') return true
  return element.tagName === 'INPUT' && !NON_TEXT_INPUT_TYPES.includes(element.type)
}

export default {
  mixins: [PackageAttributes],
  props: {
    modelValue: {
      type: Array
    },
    autoFocus: {
      type: Boolean,
      default: () => {
        return false
      }
    },
    displayOutput: {
      type: Boolean,
      default: () => {
        return false
      }
    },
    displayShowCodeBtn: {
      type: Boolean,
      default: () => {
        return true
      }
    },
    displayRefreshBtn: {
      type: Boolean,
      default: () => {
        return true
      }
    }
  },
  components: {
    ShowHtmlCode
  },
  data() {
    return {
      search: 'true',
      showCode: false,
      v_model: []
    }
  },
  emits: [
    'update:modelValue',
    // app
    'focus',
    'blur',
    'clear',
    'status',
    'input-value',
    // dropdown
    'visible-change',
    // tag
    'remove-tag',
    'selecting-tag'
  ],
  computed: {
    /**
     * 設定的內容（序列化）。頁面每次重繪都會傳新的物件字面值（例如 v-model 狀態一變，:dropdown="{ ... }" 就換一個），
     * 只看物件會在失焦後又把焦點拉回來，所以比對內容
     */
    settingsSnapshot() {
      return JSON.stringify([this.appAttributes, this.appSlots, this.appDropdown, this.appOption])
    }
  },
  watch: {
    // 使用者切換了這個 demo 的控制項（開關、radio、select、按鈕），焦點被控制項拿走、選單關掉；把焦點放回 demo，選單重新打開，看得到設定的效果
    settingsSnapshot() {
      if (isFocusInUse(this.$el)) return
      this.focusinApp()
    },
    '$i18n.locale': {
      handler() {
        this.$nextTick(() => {
          setTimeout(() => {
            if (this.autoFocus == true) {
              this.focusinApp()
            }
          }, 10)
        })
      },
      deep: true
    },
    autoFocus: {
      handler(value) {
        if (value == true) {
          this.focusinApp()
        }
      },
      immediate: true
    }
  },
  methods: {
    focusinApp() {
      this.$nextTick(() => {
        const app = this.$refs.VTagsMultiselect
        app.focus()
        // document.removeEventListener("focusin", app.focusChanged);
      })
    },
    reload() {
      this.$nextTick(() => {
        const app = this.$refs.VTagsMultiselect
        app.initialize()

        if (this.autoFocus == true) {
          this.focusinApp()
        }
      })
    }
  }
}
</script>
