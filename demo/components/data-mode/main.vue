<script>
export default {
  name: 'data-mode'
}
</script>
<script setup>
import DemoTemplate from './tool/demo-template.vue'
import ShowCodeBasic from './show-html-code/basic.vue'
import Parameter from './parameter.vue'

const options = { country: ['Māre', 'Eldia'], remark: ['yes'] }
const options2 = {
  country: [{ title: true, element: 'country' }, 'Māre', 'Eldia'],
  remark: ['yes']
}
const options3 = [
  { value: 'country', disabled: true, values: ['Māre', 'Eldia'] },
  { value: 'remark', values: ['yes'] }
]
const options4 = [
  {
    value: 'country',
    displayAll: true,
    class: ['v-red'],
    values: [{ title: true, element: '-country-'}, { divided: true, value: 'Māre', class: ['v-green'] }, 'Eldia']
  },
  { value: 'remark', values: ['yes'] }
]
const options5 = [
  {
    value: 'age',
    custom: true,
    operators: ['=', '>', '<'],
    values: [{ title: true, element: 'age' }, '18', '30']
  },
  { value: 'remark', values: ['yes'] }
]

// element 以 HTML 渲染；字串與 value 是資料，以純文字顯示
const options6 = {
  country: [
    { title: true, element: `<i class='fa fa-flag'></i> country` },
    { value: 'Māre', element: '<b>Māre</b>' },
    '<b>Eldia</b>'
  ],
  remark: ['yes']
}

const i18n = 'ui.page.dataMode'
</script>

<template>
  <div id="data-mode" class="demo">
    <div class="depiction">
      <p v-html="$t(`${i18n}.mains.1`)"></p>
      <p v-html="$t(`${i18n}.mains.2`)"></p>
      <p v-html="$t(`${i18n}.mains.3`)"></p>
      <p v-html="$t(`${i18n}.mains.4`)"></p>
    </div>

    <DemoTemplate label="demo1: {strings: [strings, strings]}" :datas="options">
      <template #depiction>
        <ShowCodeBasic></ShowCodeBasic>
      </template>
    </DemoTemplate>

    <DemoTemplate label="demo2: {strings: [object, strings]}" :datas="options2"></DemoTemplate>
    <DemoTemplate
      label="demo3: [object(values:[strings, strings]), object]"
      :datas="options3"
    ></DemoTemplate>
    <DemoTemplate
      label="demo4: [object(values:[object, object]), object]"
      :datas="options4"
    >
      <template #depiction>
        <p>class: <code class="tag">v-red</code>, styled like on the Custom Style page</p>
      </template>
    </DemoTemplate>

    <DemoTemplate label="demo5: [object(operators: [strings]), object]" :datas="options5">
      <template #depiction>
        <p>operators: same as <code class="tag">&lt;v-tag-dropdown :operators&gt;</code> (see the Slot Dropdown page)</p>
      </template>
    </DemoTemplate>

    <DemoTemplate label="demo6: element (HTML) / strings (text)" :datas="options6">
      <template #depiction>
        <p v-html="$t(`${i18n}.demo6`)"></p>
      </template>
    </DemoTemplate>

    <Parameter />
  </div>
</template>
