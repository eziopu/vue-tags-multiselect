<template>
  <div id="basic" class="demo">
    <ToolTitle>Basic</ToolTitle>
    <div class="depiction">
      {{ $t(`ui.page.basic`) }}
    </div>

    <div class="demo-component relative">
      <v-tags-multiselect
        v-model="result"
        placeholder="Click and input enter me !"
      >
      </v-tags-multiselect>
      <DemoPanel :result="result">
        <template #code>
          <CodeBlock :code="code" />
        </template>
      </DemoPanel>
    </div>
  </div>
</template>

<script>
export default {
  name: "app-basic",
  data() {
    return {
      result: [],
      code: `<v-tags-multiselect
  v-model="result"
  placeholder="Click and input enter me !"
>
</v-tags-multiselect>`,
    }
  }
};
</script>