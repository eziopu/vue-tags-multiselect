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
import 'vue-tags-multiselect/dist/style.css'
import VueTagsMultiselect from 'vue-tags-multiselect'
createApp(App).use(VueTagsMultiselect).mount('#app')
```

or

- In a specific component (e.g.: Component.vue)

```js
import 'vue-tags-multiselect/dist/style.css'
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

In `options`, only `element` is rendered as HTML. Plain strings and `value` are data (often from an API), so they are always shown as plain text. `element` is used as HTML as is: never put user input or unchecked API data in it.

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

The input is a WAI-ARIA combobox and the dropdown a listbox: the option chosen with the arrow keys is announced while focus stays in the input. Only the input is in the Tab order; delete a tag with Backspace, or select it with the left/right arrow keys and press Backspace. Screen-reader texts can be changed with `aria-labels`:

```html
<v-tags-multiselect :aria-labels="{ input: 'Filter', listbox: 'Options', removeTag: 'Remove', clear: 'Clear' }" />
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

- `v-model` is an ordered array of `{ key, operator, value, custom? }`. Set `group-by-key` to keep the 1.x `{ key: values[] }` format (it cannot tell the order of the tags and loses operators).
- Tag values are rendered as plain text, never as HTML (they may come from user input or v-model). Use the option's content or the `tag-value` slot for HTML.
- In the `options` data, plain strings and `value` are shown as plain text; 1.x rendered them as HTML. Put HTML in `html` (`{ value: 'kr', html: '<b>Korea</b>' }`; 1.x called it `element`).
- `input-value` and `visible-change` send the plain value on every change.
- `selecting-tag` sends plain values, `{ key, operator, value, custom? }` (`operator` is null while it is not chosen yet, `value` is null before a value is chosen); 1.x sent internal fields such as `titleElm`, `valueElm` and `classList`.
- `remove-tag` sends the removed tag in the `v-model` format (`{ key, operator, value, custom? }`; 1.x sent `{ key, value }`).
- An option's `selected` only applies while `v-model` is empty (or not bound); when `v-model` has a value it wins, like a native `<select v-model>`.
- Editing a custom value inside a tag writes it back (and updates `v-model`) on Enter or blur, not on every keystroke. A value that duplicates another tag is not applied: Enter keeps editing, blur restores the original value.
- With `merge`, the values of a tag are separated by a comma by default (was `&`). Pass the `tag-separator` slot to use another symbol.
- With `conjunction` null, clicking the OR option lists only the keys already used (with Undo to go back), not every key; after one value is added, the list returns to the unused keys.
- Backspace (and the Undo option) goes back one step at a time: operator → title → the OR the user chose → the last value. With `merge`, it deletes one value, not the whole group.
- Slots renamed: `tag-conjunction` → `tag-separator`, `option-OR-conjunction` → `option-or` (an uppercase slot name does not work in in-DOM templates, where the browser lowercases attribute names).
- `pushTag()` takes `html`, `titleHtml` and `class` (a string or an array) instead of `valueElm`, `titleElm` and `classList`, matching the `options` data.
- `conjunction` and `tagPosition` default to `null` (1.x: an empty string, which is still treated as `null`).
- The exposed `clear()` is renamed `clearInput()`: it only clears the input text, while the `clear` event means the clear button removed all tags.
- The `status` value `delect-down` is renamed `select-done`, and `placeholders.selectDown` is renamed `selectDone` ("down" was a misspelling of "done").
- Internal types (`TagModel`, `DropdownStatusMap`, `ProcessedDropdown`, …) are no longer exported; see TypeScript Support for the public ones.
- Only the input is in the Tab order (the root element and tag values are not), and the delete buttons are `<button>`s with an accessible name.
