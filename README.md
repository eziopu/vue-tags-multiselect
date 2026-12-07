# Vue Tags Multiselect

> A complex multi-selector.

<a href="https://github.com/eziopu/vue-tags-multiselect/blob/main/LICENSE">
  <img alt="" src="https://img.shields.io/github/license/eziopu/vue-tags-multiselect?style=flat-square">
</a>
<a href="https://npmjs.com/package/vue-tags-multiselect">
  <img alt="" src="https://img.shields.io/npm/v/vue-tags-multiselect.svg?style=flat-square">
</a>
<a href="https://npmjs.com/package/vue-tags-multiselect">
  <img alt="npm bundle size" src="https://img.shields.io/bundlephobia/min/vue-tags-multiselect">
</a>
<a href="https://npmjs.com/package/vue-tags-multiselect">
  <img alt="" src="https://img.shields.io/npm/dt/vue-tags-multiselect.svg?style=flat-square">
</a>

-  This package consists of a two-layer structure, similar to a dropdown wrapping another dropdown.
- It copies the HTML content of the option as the display for the tag.

    or you can also generate options using data
- Finally, it will output an object containing keys and values.

![11111](https://github.com/user-attachments/assets/ce8e99e4-e548-4806-83a1-9449a5821bb0)

or use external component.
![2222](https://github.com/user-attachments/assets/36fd1805-49d0-40fb-9bc7-1afc3755f0eb)


## Demo

[https://eziopu.github.io/vue-tags-multiselect/](https://eziopu.github.io/vue-tags-multiselect/#/?framework=bootstrap)

## Install

```sh
npm install vue-tags-multiselect
```

### Setup

- In main.js you can mount it as a global Vue component

```js
// vue install
import 'vue-tags-multiselect/style.css'
import VueTagsMultiselect from 'vue-tags-multiselect'
createApp(App).use(VueTagsMultiselect).mount('#app')
```

`app.use()` registers `VTagsMultiselect`, `VTagDropdown` and `VTagOption`: templates can use `<VTagsMultiselect>` or `<v-tags-multiselect>`, and with TypeScript (Volar / vue-tsc) their props, events and slots are type-checked.

or

- In a specific component (e.g.: Component.vue)

```js
import 'vue-tags-multiselect/style.css'
import { VTagsMultiselect, VTagDropdown, VTagOption } from 'vue-tags-multiselect'
```

The 1.x camelCase names (`vTagsMultiselect`, `vTagDropdown`, `vTagOption`) still work and point to the same components.

### Usage

```html
<v-tags-multiselect v-model="result">
    <v-tag-dropdown value="country">
    <v-tag-option title>
      <i class="fa fa-flag"></i> Country
    </v-tag-option>
    <v-tag-option value="Māre"> Māre </v-tag-option>
    <v-tag-option value="Eldia"> Eldia </v-tag-option>
  </v-tag-dropdown>
    ...
</v-tags-multiselect>
```

or

```js
<v-tags-multiselect
  v-model="result"
  :options="{
    country: [
      {
        title: true,
        html: `<i class='fa fa-flag'></i> Country`
      },
      'Māre',
      'Eldia'
    ]
  }"
>
  ...
</v-tags-multiselect>
```

In `options`, only `html` is rendered as HTML. Plain strings and `value` are data (often from an API), so they are always shown as plain text. `html` is used as HTML as is: never put user input or unchecked API data in it.

### Custom tag values (`tag-value` slot)

Tag values are always rendered as plain text. To show HTML, put it in the option's content, or render the value yourself with the `tag-value` slot. The slot receives `{ tag }` (`{ key, operator, value, custom? }`, the same shape as a v-model item); when it renders nothing for a tag, the default content is shown.

```html
<v-tags-multiselect v-model="result">
  <v-tag-dropdown value="color" custom>
    <v-tag-option title>Color</v-tag-option>
  </v-tag-dropdown>

  <template #tag-value="{ tag }">
    <span v-if="tag.key === 'color'" class="swatch" :style="{ background: tag.value }"></span>
  </template>
</v-tags-multiselect>
```

### Accessibility

The input is a WAI-ARIA combobox and the dropdown a listbox: the option chosen with the arrow keys is announced while focus stays in the input. Only the input is in the Tab order; delete a tag with Backspace, or select it with the left/right arrow keys and press Backspace. Esc closes the dropdown (the arrow keys, typing or a click open it again); pressed again it clears the input and the unfinished tag, and while editing a tag it cancels the edit. When there is nothing to close, Esc is left to the page, so a dialog around the component still closes.

While the user is using the component, added and removed tags are announced through one polite live region ("Added Country Taiwan"); tags set through `v-model` from outside are not announced. The input that edits a tag value is named after the tag's title ("Edit Age"), and a value that is already added is announced and marks that input `aria-invalid`.

Screen-reader texts can be changed with `aria-labels`:

```html
<v-tags-multiselect
  :aria-labels="{
    input: 'Filter',
    listbox: 'Options',
    removeTag: 'Remove',
    clear: 'Clear',
    tagAdded: 'Added',
    tagRemoved: 'Removed',
    editTag: 'Edit',
  }"
/>
```

### TypeScript Support

```ts
import type {
  TagToken,                // One item of v-model: { key, operator, value, custom? }
  ModelValue,              // v-model value (TagToken[], or { key: values[] } with groupByKey)
  VTagsMultiselectProps,   // Props of <v-tags-multiselect>
  OptionsInput,            // `options` prop (DropdownInputObject / OptionInputObject)
  OperatorInput,           // `operators` of <v-tag-dropdown>
  VTagsMultiselectEmits,   // Events (StatusValue, RemovedTag, SelectingTag)
  VTagsMultiselectSlots,   // Slots
  VTagsMultiselectExpose,  // Methods on the component ref
  PushTagInput,            // Argument of pushTag()
} from 'vue-tags-multiselect'
```

## Upgrading from 1.x

2.0 is a major release. This section lists every change that can affect a 1.x app. The demo site has the same list in English and Chinese: [Upgrading from 1.x](https://eziopu.github.io/vue-tags-multiselect/#/upgrading).

### Install

- `vue` is now a peer dependency (Vue 3.5.2 or later); 1.x listed it under `dependencies`.
- The components are also exported as `VTagsMultiselect`, `VTagDropdown` and `VTagOption`. The 1.x camelCase names still work.
- `app.use()` registers the components under those PascalCase names, so `<VTagsMultiselect>` works in templates as well as `<v-tags-multiselect>` (1.x registered only the kebab-case names); they are also typed as global components.
- Internal types (`TagModel`, `DropdownStatusMap`, `ProcessedDropdown`, …) are no longer exported; see TypeScript Support for the public ones.
- The stylesheet can be imported as `vue-tags-multiselect/style.css` (`vue-tags-multiselect/dist/style.css` still works).
- The types resolve with every TypeScript `moduleResolution`: `bundler`, `node16`/`nodenext`, and from CommonJS.

### Renamed

| Where | 1.x | 2.0 |
|---|---|---|
| Prop | `search` | `searchable` |
| Prop | `create` | `creatable` |
| Slot | `tag-conjunction` | `tag-separator` |
| Slot | `option-OR-conjunction` | `option-or` |
| `status` event value | `delect-down` | `select-done` |
| `placeholders` | `selectDown` | `selectDone` |
| Exposed method | `clear()` | `clearInput()` |
| Option in the `options` data | `element` | `html` |
| `pushTag()` argument | `valueElm` | `html` |
| `pushTag()` argument | `titleElm` | `titleHtml` |
| `pushTag()` argument | `classList` (an array) | `class` (a string or an array) |
| CSS class | `v-tag__values--conjunction` | `v-tag__separator` |
| UMD global (`<script>` from a CDN) | `window['vue-tags-multiselect']` | `VueTagsMultiselect` |

Why:

- Boolean props read like `clearable`: `searchable`, `creatable`.
- The symbol between merged values is a separator (now a comma), not a conjunction.
- In in-DOM templates (no build step) the browser lowercases attribute names, so an uppercase slot name never matched.
- "down" was a misspelling of "done".
- `clear()` only cleared the input text, while the `clear` event means the clear button removed every tag.
- The HTML and class of a tag now have the same names in the `options` data and in `pushTag()`.
- `vue-tags-multiselect` is not a valid JavaScript name, so the UMD global could only be read as `window['vue-tags-multiselect']`.

### Defaults

| | 1.x | 2.0 |
|---|---|---|
| `conjunction` | `''` | `null` (an empty string still works) |
| `tagPosition` | `''` | `'inline'` (an empty string still works) |
| Symbol between merged values | `'&'` | `','` (change it with the `tag-separator` slot) |
| `placeholders.loading` | `'Wait a moment, please.'` | `'Loading…'` |
| `placeholders.selectDone` | `'Selected End.'` | `'All options selected'` |
| `placeholders.finish` | `'Finish.'` | `'Nothing more to add'` |
| `placeholders.tagValueRepeat` | `'repeat !'` | `'Already added'` |

### v-model and events

- `v-model` is an ordered array of `{ key, operator, value, custom? }`. Set `group-by-key` to keep the 1.x `{ key: values[] }` format (it cannot tell the order of the tags and loses operators).
- `input-value` and `visible-change` send the plain value on every change.
- `selecting-tag` sends plain values, `{ key, operator, value, custom? }` (`operator` is null while it is not chosen yet, `value` is null before a value is chosen); 1.x sent internal fields such as `titleElm`, `valueElm` and `classList`.
- `remove-tag` sends the removed tag in the `v-model` format (`{ key, operator, value, custom? }`; 1.x sent `{ key, value }`).

### Behavior

- Tag values are rendered as plain text, never as HTML (they may come from user input or v-model). Use the option's content or the `tag-value` slot for HTML.
- In the `options` data, plain strings and `value` are shown as plain text; 1.x rendered them as HTML. Put HTML in `html` (`{ value: 'kr', html: '<b>Korea</b>' }`).
- An option's `selected` only applies while `v-model` is empty (or not bound); when `v-model` has a value it wins, like a native `<select v-model>`.
- Editing a custom value inside a tag writes it back (and updates `v-model`) on Enter or blur, not on every keystroke. A value that duplicates another tag is not applied: Enter keeps editing, blur restores the original value.
- With `conjunction` null, clicking the OR option lists only the keys already used (with Undo to go back), not every key; after one value is added, the list returns to the unused keys. OR only appears when a used key can still take a value.
- Backspace (and the Undo option) goes back one step at a time: operator → title → the OR the user chose → the last value. With `merge`, it deletes one value, not the whole group.
- Only the input is in the Tab order (the root element and tag values are not), and the delete buttons are `<button>`s with an accessible name.
- The dropdown stops growing at 300px and scrolls; the arrow keys scroll the chosen option into view. Change the height with the CSS variable `--v-tags-multiselect__dropdown-max-height`. The options now sit in an inner `.v-tags-multiselect__main--dropdowns__list` element, which is the listbox.

### New in 2.0

- Operators: `operators` on `<v-tag-dropdown>` (or on a dropdown object in `options`) adds a step to choose an operator such as `>` or `<` between the key and the value.
- `v-model` is two-way: setting it from outside updates the tags, and values whose options load later are applied when they arrive.
- The `tag-value` slot lets you render tag values yourself.
- The `aria-labels` prop, WAI-ARIA combobox/listbox roles, and screen-reader announcements of added and removed tags.
- After choosing a title, typing searches that dropdown's values.
- Faster with large option lists.
- Esc closes the dropdown, then clears the input and the unfinished tag; while editing a tag it cancels the edit (1.x ignored Esc).
- Colors are CSS variables (`--v-tags-multiselect__tag-background`, `--v-tags-multiselect__dropdown-background`…), so a theme no longer has to override internal selectors. `--v-tags-multiselect__tag-spacing` is no longer declared on `:root`; set it on the component or any ancestor.
- Right-to-left layouts (`dir="rtl"`) and the reduced-motion preference are supported.
