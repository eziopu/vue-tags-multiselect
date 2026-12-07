<script>
import ReloadByI18n from '@tools/mixins/reload-by-i18n.js'

export default {
  name: 'recipes-remote-search',
  mixins: [ReloadByI18n]
}
</script>

<script setup>
import { ref, onBeforeUnmount } from 'vue'
import { searchUsers } from './fake-users.js'

const i18n = 'ui.page.recipes.remoteSearch'

const assigned = ref([])
const assignees = ref([]) // the options under Assignee
const loading = ref(false)
let selectingKey = null
let timer = null
let lastRequest = 0

async function load(text) {
  const request = ++lastRequest
  loading.value = true
  const users = await searchUsers(text) // your API
  if (request !== lastRequest) return // a newer search has started
  assignees.value = users
  loading.value = false
}

function onSelectingTag(tag) {
  selectingKey = tag.key
}

function onInputValue(text) {
  if (selectingKey !== 'assignee') return
  clearTimeout(timer)
  timer = setTimeout(() => load(text), 300) // wait until the user pauses
}

load('') // the first suggestions
onBeforeUnmount(() => clearTimeout(timer))

const scriptCode = `const assignees = ref([])   // the options under Assignee
const loading = ref(false)
let selectingKey = null
let timer = null
let lastRequest = 0

async function load(text) {
  const request = ++lastRequest
  loading.value = true
  const users = await searchUsers(text)   // your API
  if (request !== lastRequest) return     // a newer search has started
  assignees.value = users
  loading.value = false
}

function onSelectingTag(tag) {
  selectingKey = tag.key
}

function onInputValue(text) {
  if (selectingKey !== 'assignee') return
  clearTimeout(timer)
  timer = setTimeout(() => load(text), 300)   // wait until the user pauses
}

load('')   // the first suggestions`

const templateCode = `<v-tags-multiselect
  v-model="assigned"
  conjunction="OR"
  :dropdown-loading="loading"
  @selecting-tag="onSelectingTag"
  @input-value="onInputValue"
>
  <v-tag-dropdown value="assignee">
    <v-tag-option title>Assignee</v-tag-option>
    <v-tag-option v-for="user in assignees" :key="user.login" :value="user.login">
      <span class="avatar">{{ user.initials }}</span> {{ user.name }}
    </v-tag-option>
  </v-tag-dropdown>
</v-tags-multiselect>`
</script>

<template>
  <div id="recipes-remote-search" class="demo">
    <ToolTitle>{{ $t(`${i18n}.title`) }}</ToolTitle>
    <div class="depiction">
      <p v-for="index in [1, 2, 3, 4, 5]" :key="index" v-html="$t(`${i18n}.mains.${index}`)"></p>
    </div>
    <div class="demo-component relative">
      <v-tags-multiselect
        v-if="reloadByI18n"
        v-model="assigned"
        conjunction="OR"
        :dropdown-loading="loading"
        @selecting-tag="onSelectingTag"
        @input-value="onInputValue"
      >
        <v-tag-dropdown value="assignee">
          <v-tag-option title>{{ $t(`ui.page.recipes.fields.assignee`) }}</v-tag-option>
          <v-tag-option v-for="user in assignees" :key="user.login" :value="user.login">
            <span class="recipes-avatar">{{ user.initials }}</span> {{ user.name }}
          </v-tag-option>
        </v-tag-dropdown>
      </v-tags-multiselect>
    </div>
    <pre class="recipes-output"><code>{{ JSON.stringify(assigned) }}</code></pre>
    <pre class="prettyprint lang-js"><code>{{ scriptCode }}</code></pre>
    <pre class="prettyprint lang-html"><code>{{ templateCode }}</code></pre>
  </div>
</template>
