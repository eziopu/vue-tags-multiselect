# Vue Tags Multiselect

> A complex multi-selector for Vue 3: pick a key, then its values, and build structured tags with HTML content, inline editing and full keyboard control.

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

A normal multiselect has one level: you pick values. Here each tag has a structure. The user picks a key (a dropdown's title, such as **Status**), optionally an operator (**is not**), then a value (**Open**), and `v-model` gets an ordered array of tags:

```js
[
  { key: 'status', operator: '=', value: 'open' },
  { key: 'priority', operator: '!=', value: 'P1' },
  { key: 'assignee', operator: '=', value: 'carol', custom: true },
]
```

- **Options are HTML.** A tag shows the option's content as it is: icons, badges, formatted text, even components.
- **Custom values.** A dropdown can let users type their own value, and the value can be edited inside the tag later.
- **Operators.** A dropdown can add a step to choose an operator such as `!=` or `>`.
- **Keyboard.** Arrow keys choose options and tags, Backspace goes back one step, Esc closes and clears.
- **Slots or data.** Write the dropdowns as components, or pass them as data with the `options` prop. `pushTag()` adds a tag from your own UI.
- **No UI framework.** The only runtime dependency is Vue.

![Choosing tags with the mouse and the keyboard: pick a key such as Country, then one of its values; Undo goes back a step, OR adds another value to a key already used](https://github.com/user-attachments/assets/ce8e99e4-e548-4806-83a1-9449a5821bb0)

Tags can also be added from another component with `pushTag()`:

![Adding tags from other components with pushTag(): a list of car brands, a color picker and a date range picker each add a tag](https://github.com/user-attachments/assets/36fd1805-49d0-40fb-9bc7-1afc3755f0eb)

## Demo

[https://eziopu.github.io/vue-tags-multiselect/](https://eziopu.github.io/vue-tags-multiselect/#/?framework=bootstrap)

## Requirements

- Vue 3.5.2 or later (a peer dependency).
- Chrome and Edge 111+, Firefox 114+, Safari 16.4+. Right-to-left layouts need Chrome and Edge 120+.

## Install

```sh
npm install vue-tags-multiselect
```

Register the components for the whole app:

```js
// main.js
import { createApp } from 'vue'
import VueTagsMultiselect from 'vue-tags-multiselect'
import 'vue-tags-multiselect/style.css'

createApp(App).use(VueTagsMultiselect).mount('#app')
```

`app.use()` registers `VTagsMultiselect`, `VTagDropdown` and `VTagOption`. Templates can use `<VTagsMultiselect>` or `<v-tags-multiselect>`, and with TypeScript (Volar / vue-tsc) their props, events and slots are type-checked.

Or import them in one component:

```js
import { VTagsMultiselect, VTagDropdown, VTagOption } from 'vue-tags-multiselect'
import 'vue-tags-multiselect/style.css'
```

The 1.x camelCase names (`vTagsMultiselect`, `vTagDropdown`, `vTagOption`) still work and point to the same components.

### Without a build step

Load the ES module with an import map:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/vue-tags-multiselect@2/dist/style.css">
<script type="importmap">
  {
    "imports": {
      "vue": "https://cdn.jsdelivr.net/npm/vue@3/dist/vue.esm-browser.prod.js",
      "vue-tags-multiselect": "https://cdn.jsdelivr.net/npm/vue-tags-multiselect@2/dist/vue-tags-multiselect.js"
    }
  }
</script>
<script type="module">
  import { createApp } from 'vue'
  import VueTagsMultiselect from 'vue-tags-multiselect'

  createApp({ data: () => ({ filters: [] }) }).use(VueTagsMultiselect).mount('#app')
</script>
```

Or load it with a plain `<script>`. The package URL on jsDelivr or unpkg serves `dist/vue-tags-multiselect.iife.js`, which defines the global `VueTagsMultiselect`:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/vue-tags-multiselect@2/dist/style.css">
<script src="https://cdn.jsdelivr.net/npm/vue@3/dist/vue.global.prod.js"></script>
<script src="https://cdn.jsdelivr.net/npm/vue-tags-multiselect@2"></script>
<script>
  Vue.createApp({ data: () => ({ filters: [] }) }).use(VueTagsMultiselect.default).mount('#app')
</script>
```

In templates written in the HTML page, use the kebab-case names (`<v-tags-multiselect>`).

## Usage

An issue filter: **Status** shows HTML in its options, **Priority** has two operators, and **Assignee** accepts names that are not in the list.

```html
<script setup lang="ts">
import { ref } from 'vue'
import type { TagToken } from 'vue-tags-multiselect'

const filters = ref<TagToken[]>([])
</script>

<template>
  <v-tags-multiselect v-model="filters" placeholder="Filter issues">
    <v-tag-dropdown value="status">
      <v-tag-option title>Status</v-tag-option>
      <v-tag-option value="open"><span class="dot dot--open"></span> Open</v-tag-option>
      <v-tag-option value="closed"><span class="dot dot--closed"></span> Closed</v-tag-option>
    </v-tag-dropdown>

    <v-tag-dropdown value="priority" :operators="[{ value: '=', label: 'is' }, { value: '!=', label: 'is not' }]">
      <v-tag-option title>Priority</v-tag-option>
      <v-tag-option value="P1">P1</v-tag-option>
      <v-tag-option value="P2">P2</v-tag-option>
      <v-tag-option value="P3">P3</v-tag-option>
    </v-tag-dropdown>

    <v-tag-dropdown value="assignee" custom>
      <v-tag-option title>Assignee</v-tag-option>
      <v-tag-option value="alice">Alice</v-tag-option>
      <v-tag-option value="bob">Bob</v-tag-option>
    </v-tag-dropdown>
  </v-tags-multiselect>
</template>
```

Choosing Status → Open, Priority → is not → P1, then Assignee and typing `carol` + Enter gives the array at the top of this page. The default operator `=` is not shown on the tag; other operators appear between the key and the value.

- A dropdown's `value` is the tag's `key`. The `title` option is the key's label; until it is chosen, the other options stay hidden.
- The tag renders the option's content again. Put `class="v-hidden-in-dropdown"` or `class="v-hidden-in-tag"` on part of it to show that part in only one place.
- By default (`conjunction` null) a key that is used disappears from the list, and an **OR** option lets the user add another value to it. `conjunction="OR"` always lists every key; `conjunction="AND"` never lets a key be used twice. What two tags with the same key mean (and or or) is up to your app: it is not in the `v-model` output.
- `merge` (on by default) shows the values of one key and operator in one tag, separated by commas.

### The same filter as data

```js
const options = [
  {
    value: 'status',
    values: [
      { title: true, html: 'Status' },
      { value: 'open', html: '<span class="dot dot--open"></span> Open' },
      { value: 'closed', html: '<span class="dot dot--closed"></span> Closed' },
    ],
  },
  {
    value: 'priority',
    operators: [{ value: '=', label: 'is' }, { value: '!=', label: 'is not' }],
    values: [{ title: true, html: 'Priority' }, 'P1', 'P2', 'P3'],
  },
  {
    value: 'assignee',
    custom: true,
    values: [{ title: true, html: 'Assignee' }, { value: 'alice', html: 'Alice' }, { value: 'bob', html: 'Bob' }],
  },
]
```

```html
<v-tags-multiselect v-model="filters" :options="options" placeholder="Filter issues" />
```

`options` can also be an object of `{ key: values[] }` when the dropdowns need no settings: `{ status: [{ title: true, html: 'Status' }, 'open', 'closed'] }`.

Only `html` is rendered as HTML. Plain strings and `value` are data (often from an API), so they are always shown as plain text. `html` is used as HTML as it is: never put user input or unchecked API data in it.

### Setting v-model from outside

`v-model` is two-way: set it and the tags change. A value is matched to an option of the dropdown whose `value` is the tag's `key`.

- If no option matches and the dropdown is `custom`, the tag shows the value as plain text.
- Otherwise the tag waits: when options are added later (for example after an API call), the value is applied then. `debug-log` prints a warning for it.
- The component does not write unmatched values back to your `v-model`, like a native `<select v-model>`. Once the user changes the tags, `v-model` is set to the tags on screen.

With `group-by-key`, `v-model` uses the 1.x format `{ key: values[] }`. That format cannot tell the order of the tags, and it loses the operators. Tags without a key (created from the input) are listed under the key `"null"`, and a `"null"` key you set is read back as tags without a key.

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

## API

### `<v-tags-multiselect>` props

| Prop | Type | Default | Description |
|---|---|---|---|
| `v-model` | `TagToken[]` | | The tags in order: `{ key, operator, value, custom? }`. `key` is null for a tag created from the input; `custom` is true for a value the user typed that matches no option. With `group-by-key`: `{ [key]: string[] }` (tags without a key under `"null"`) |
| `group-by-key` | `boolean` | `false` | Use the 1.x `{ key: values[] }` format for `v-model` (loses the order and the operators) |
| `options` | `OptionsInput` | `{}` | Dropdowns as data, instead of (or with) `<v-tag-dropdown>` slots. See [Data mode](#data-mode-options) |
| `searchable` | `boolean` | `true` | Typing filters the options by their value and shown text, ignoring case only (no accent or width folding). After a title is chosen, it filters that dropdown's values |
| `creatable` | `boolean` | `true` | Enter creates a tag without a key from the text in the input. When both `creatable` and `searchable` are false, the input does not take text |
| `clearable` | `boolean` | `true` | Show the clear button, which removes every tag |
| `merge` | `boolean` | `true` | Show the values of one key and operator in one tag |
| `keyboard` | `boolean` | `true` | Keyboard control (see [Keyboard](#keyboard)). When false, Enter still turns the typed text into a tag (`creatable`, or a `custom` dropdown's value) and confirms an edit inside a tag; the other keys do nothing |
| `conjunction` | `'OR' \| 'AND' \| null` | `null` | Whether a used key can be chosen again. `null`: it is hidden, and an OR option lists the used keys. `'OR'`: always. `'AND'`: never |
| `delete-icon` | `'always' \| 'edit' \| 'none'` | `'always'` | When tags show a delete button: always, only while the tag is edited, or never (Backspace still deletes) |
| `tag-position` | `'inline' \| 'top' \| 'bottom'` | `'inline'` | Tags on the same line as the input, above it, or below it |
| `placeholder` | `string` | `''` | One placeholder shown whenever no key is being chosen, instead of the texts in `placeholders` |
| `placeholders` | `object` | see below | Placeholder text for each state |
| `aria-labels` | `object` | see below | Texts for screen readers |
| `disabled` | `boolean` | `false` | Disable the component |
| `loading` | `boolean` | `false` | Show the `loading` slot; the user cannot change the tags meanwhile |
| `dropdown-loading` | `boolean` | `false` | Show the `dropdown-loading` slot over the dropdown; the user cannot change the tags meanwhile |
| `transition` | `boolean` | `true` | Animate the dropdown (it never animates when the user prefers reduced motion) |
| `debug-log` | `boolean` | `false` | Log what the component does, and warnings, to the console |

`placeholders`:

| Key | Default | Shown when |
|---|---|---|
| `initial` | `''` | There are no tags |
| `loading` | `'Loading…'` | `loading` is true |
| `selectDone` | `'All options selected'` | Every option is chosen (the user can still create tags) |
| `finish` | `'Nothing more to add'` | Every option is chosen and `creatable` is false |
| `tagValueRepeat` | `'Already added'` | Inside a tag being edited, when the new value duplicates another tag |

`aria-labels`: see [Accessibility](#accessibility).

### `<v-tag-dropdown>` props

One dropdown is one key.

| Prop | Type | Default | Description |
|---|---|---|---|
| `value` | `string` | `''` | The tag's `key`. Keep it unique: with duplicates only the first dropdown is used (`debug-log` warns) |
| `operators` | `(string \| { value, label? })[]` | `[]` | Operators to choose from. `label` can be HTML; `v-model` gets `value`. With one operator it is used without asking; without any, the operator is `=` |
| `custom` | `boolean` | `false` | Users can type their own value, and edit it inside the tag. A typed value equal to an option's value chooses that option |
| `display-all` | `boolean` | `false` | Show the title and all the values at once (no need to choose the title first) |
| `hidden` | `boolean` | `false` | Hide this dropdown |
| `disabled` | `boolean` | `false` | Disable all its options |
| `divided` | `boolean` | `false` | Draw a line above it |

A `class` on `<v-tag-dropdown>` is also added to the tags created from it.

### `<v-tag-option>` props

The option's content (its default slot) is what the dropdown shows, and the tag renders it again.

| Prop | Type | Default | Description |
|---|---|---|---|
| `title` | `boolean` | `false` | This option is the dropdown's title (the key's label). A dropdown without a title shows all its options |
| `value` | `string` | `''` | The tag's `value` |
| `display-value` | `boolean` | `false` | The tag shows `value` as plain text instead of the option's content |
| `selected` | `boolean` | `false` | Choose this option when it mounts. Applied once; ignored when `v-model` has a value |
| `disabled` | `boolean` | `false` | The option cannot be chosen |
| `divided` | `boolean` | `false` | Draw a line above it |

### Data mode (`options`)

`options` is either an array of dropdown objects or an object of `{ key: values[] }`. Only the array form can set dropdown settings such as `operators`.

```ts
type OptionsInput = Record<string, (string | OptionInputObject)[]> | DropdownInputObject[]

interface DropdownInputObject {
  value?: string                 // the key
  values: (string | OptionInputObject)[]
  operators?: (string | { value: string; label?: string })[]
  custom?: boolean
  displayAll?: boolean
  hidden?: boolean
  disabled?: boolean
  divided?: boolean
  class?: string | string[]      // also added to the tags
}

interface OptionInputObject {
  value?: string
  html?: string                  // rendered as HTML; without it, value is shown as plain text
  title?: boolean
  displayValue?: boolean
  selected?: boolean
  disabled?: boolean
  divided?: boolean
  class?: string | string[]      // only on the option, not on the tag
}
```

A string in `values` is an option whose value and plain-text content are that string.

### Events

| Event | Payload | When |
|---|---|---|
| `update:modelValue` | `TagToken[]` (or `{ [key]: string[] }`) | The tags change |
| `remove-tag` | `TagToken` | The user removes a tag: the delete button, Backspace, or emptying a custom value. Not sent for the clear button (it sends `clear`), `clearTags()`, `initialize()` or changes made through `v-model`; watch `v-model` to see every change |
| `clear` | | The user clicks the clear button |
| `selecting-tag` | `{ key, operator, value, custom? }` or `{}` | The tag being chosen changes: a title or an operator is chosen, or a tag is being edited. `operator` is null until it is chosen, `value` is null until a value is chosen; `{}` when it ends |
| `input-value` | `string` | The text in the input changes |
| `visible-change` | `boolean` | The dropdown opens or closes |
| `status` | `StatusValue[]` | The state changes. Values: `selecting` (the dropdown is open), `searching`, `editing`, `disabled`, `loading`, `select-done`, `finish` |
| `focus` / `blur` | | The component gains or loses focus |

### Slots

| Slot | Props | Content |
|---|---|---|
| default | | `<v-tag-dropdown>` components |
| `tag-value` | `{ tag: TagToken }` | A tag's value; when it renders nothing for a tag, the default content is shown |
| `tag-separator` | | Between merged values (a comma by default) |
| `loading` | | Shown while `loading` is true |
| `dropdown-loading` | | Shown over the dropdown while `dropdown-loading` is true (falls back to `loading`) |
| `option-undo` | | The Undo option, which goes back one step |
| `option-or` | | The OR option (only with `conjunction` null) |

### Methods

Call them on a template ref:

| Method | Description |
|---|---|
| `focus()` | Focus the input |
| `blur()` | Remove focus and close the dropdown |
| `clearInput()` | Clear the text in the input (tags stay) |
| `clearTags()` | Remove every tag |
| `initialize()` | Remove the tags, clear the input and render the options again (so `selected` applies again) |
| `pushTag(tag)` | Add a tag from code: `{ key?, value, operator?, html?, titleHtml?, class?, custom?, displayValue?, force? }`. Without `key` it uses the dropdown being chosen, or creates a tag without a key. A value that matches an option chooses that option, as a click would; otherwise the tag shows `html`, or `value` as plain text. Like a click, nothing is added while the component is disabled or loading, or when the tag would have no matching dropdown and `creatable` is false; `force: true` adds it anyway. A tag that already exists is never added. Returns `true` when a tag was added or changed, `false` otherwise (`debug-log` says why) |

```html
<v-tags-multiselect ref="filter" v-model="filters">…</v-tags-multiselect>
<button @click="$refs.filter.pushTag({ key: 'status', value: 'open' })">Open issues</button>
```

## Keyboard

With `keyboard` on and the input focused:

| Key | Action |
|---|---|
| ↑ ↓ | Move through the options (opens a closed dropdown) |
| Enter | Choose the highlighted option. With text and nothing highlighted: create a tag (`creatable`), or use the text as the value of a `custom` dropdown |
| ← → | Select a tag value to edit (when the input is empty) |
| Backspace / Delete | When the input is empty, go back one step: operator → title → OR → the last value |
| Esc | Close the dropdown. Pressed again, clear the input and the unfinished tag. While editing a tag, cancel the edit |

Only the input is in the Tab order. Delete a tag with Backspace, or select it with ← → and press Backspace.

With `keyboard` off, ↑ ↓, ← →, Backspace and Esc do nothing, and options are chosen with the mouse. Enter with text in the input still creates a tag (`creatable`) or uses the text as the value of a `custom` dropdown, and Enter while editing a value inside a tag still confirms the edit.

## Styling

Import `vue-tags-multiselect/style.css` once. Colors, spacing and the dropdown height are CSS variables. Each has a default, and none is declared on `:root`, so set only the ones you need, on the component or any ancestor:

```css
.dark .v-tags-multiselect {
  --v-tags-multiselect__background: #28282b;
  --v-tags-multiselect__color: #ddd;
  --v-tags-multiselect__dropdown-background: #2d2d30;
  --v-tags-multiselect__option-hover-background: #1e1e1e;
  --v-tags-multiselect__tag-background: #1e1e1e;
  --v-tags-multiselect__tag-title-background: black;
  --v-tags-multiselect__tag-title-color: #999;
}
```

| Variable (`--v-tags-multiselect__…`) | Default | What it changes |
|---|---|---|
| `tag-spacing` | `3px` | Space between tags and around them |
| `border-color` | `#22242626` | Border of the input box and the dropdown |
| `divider-color` | `border-color` | Lines drawn by `divided` |
| `background` | `transparent` | Background of the input box |
| `color` | `inherit` | Text of the input box |
| `dropdown-background` | `white` | Background of the dropdown |
| `dropdown-color` | `inherit` | Text of the dropdown |
| `dropdown-max-height` | `300px` | Height at which the dropdown scrolls |
| `dropdown-loading-background` | `#f2f2f2a1` | Overlay while `dropdown-loading` is true |
| `option-hover-background` | `#f2f2f2` | Option under the mouse or chosen with the arrow keys |
| `option-hover-color` | `inherit` | Text of that option |
| `tag-background` | `#ebebeb` | Background of a tag's values |
| `tag-color` | `inherit` | Text of a tag's values |
| `tag-title-background` | `#d8d8d8` | Background of a tag's title |
| `tag-title-color` | `CanvasText` | Text of a tag's title |
| `tag-operator-background` | `#e4e4e4` | Background of a tag's operator |
| `tag-operator-color` | `inherit` | Text of a tag's operator |
| `icon-color` | `#a2a2a2` | The × of the delete and clear buttons |
| `loading-color` | `#c8c8c8` | Moving part of the loading icon |
| `loading-track-color` | `#ebebeb` | Ring behind it |
| `error-color` | `red` | Border and glow when an edited value duplicates another tag |

The layout follows `dir="rtl"`. When the user prefers reduced motion, the dropdown and tags do not move and the loading icon slows down.

Where the browser supports the Popover API, the dropdown opens in the top layer: an ancestor with `overflow: hidden` does not cut it off, and it needs no `z-index`. It sits under the input (or under the tag value being edited) with CSS anchor positioning, or with JavaScript where anchor positioning is missing, and moves above the input or lines up with its end edge when there is no room. Without the Popover API it stays inside the component. Its maximum width is the width of the input row, which the dropdown gets as `--v-tags-multiselect__input-width`; use that variable to size it, for example `.v-tags-multiselect__main--dropdowns { min-width: var(--v-tags-multiselect__input-width); }`.

A tag renders the option's content from your component, so your component's scoped styles apply to it in the tag as they do in the dropdown.

## Accessibility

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

| Key | Default | Used for |
|---|---|---|
| `input` | `'Search'` | Name of the input (the placeholder changes with the state, so it is not the name) |
| `listbox` | `'Options'` | Name of the dropdown |
| `removeTag` | `'Remove'` | Delete button, followed by the tag's text ("Remove Country Taiwan") |
| `clear` | `'Clear'` | Clear button |
| `tagAdded` | `'Added'` | Announced when a tag is added, followed by its text |
| `tagRemoved` | `'Removed'` | Announced when a tag is removed |
| `editTag` | `'Edit'` | Name of the input that edits a tag value, followed by the tag's title |

## Server-side rendering

The component renders with Vue's server renderer (Nuxt, Vite SSR) without errors, and its ids come from Vue's `useId()`, so they match when the page hydrates. The server HTML has no tags: tags from `v-model` are matched to options once the options are mounted, so they appear when the component mounts in the browser. If that is visible on your page, wrap the component in `<ClientOnly>` (Nuxt) and give it a placeholder of the same height.

With several Vue apps on one page, give each a different `app.config.idPrefix`.

## Limitations

- The tag renders the option's content a second time, so a component inside an option exists twice (once in the dropdown, once in the tag), each with its own state, and runs its setup (for example a request) twice. Clicking a button, link or input inside a tag uses that element and does not start editing the tag; keys pressed in it are left to it. After the option is removed (for example when search results are replaced), the tag keeps rendering its last content.
- Every option is rendered in the dropdown (the component reads each option's content, and registers it, when it mounts), so there is no virtual scrolling. Two dropdowns of 1,000 options each stay responsive; for more, search on the server: listen to `input-value`, show `dropdown-loading`, and replace the options.
- Search compares text literally, ignoring case only. To match full-width or accented input, put those characters in the option's value or content.

## TypeScript Support

Every public type is exported from the package:

```ts
import type {
  // v-model
  TagToken,                // One item of v-model: { key, operator, value, custom? }
  ModelValue,              // v-model value: TagToken[], or GroupedModelValue with group-by-key
  GroupedModelValue,       // { [key]: string[] } (tags without a key under "null")

  // props of <v-tags-multiselect>
  VTagsMultiselectProps,   // All props
  Conjunction,             // `conjunction`: 'OR' | 'AND' | null
  DeleteIconMode,          // `delete-icon`: 'always' | 'edit' | 'none'
  TagPosition,             // `tag-position`: 'inline' | 'top' | 'bottom'
  PlaceholdersModel,       // `placeholders`
  AriaLabelsModel,         // `aria-labels`
  OptionsInput,            // `options` (data mode)
  DropdownInputObject,     // One dropdown in `options`
  OptionInputObject,       // One option in `options`
  OperatorInput,           // One item of `operators`: string or { value, label }

  // props of the child components
  VTagDropdownProps,       // <v-tag-dropdown>
  VTagOptionProps,         // <v-tag-option>

  // events, slots, methods
  VTagsMultiselectEmits,   // All events
  StatusValue,             // Items of the `status` event
  RemovedTag,              // Payload of `remove-tag`
  SelectingTag,            // Payload of `selecting-tag`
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
- A build for `<script>`, `dist/vue-tags-multiselect.iife.js`, defines the global `VueTagsMultiselect`. The package URL on unpkg and jsDelivr now serves it; in 1.x it served the `.umd.cjs` file, which jsDelivr sends with a type that browsers refuse to run.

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
| Global variable (`<script>` from a CDN) | `window['vue-tags-multiselect']` | `VueTagsMultiselect` |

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
- The dropdown opens in the top layer (Popover API), so ancestors with `overflow: hidden` no longer cut it off, and near the bottom of the window it moves above the input. Its `z-index` no longer matters, and CSS that placed or sized it relative to the component (`top`, `left`, `width: 100%`) no longer applies; size it with `--v-tags-multiselect__input-width`, the width of the input row (see [Styling](#styling)).
- A tag renders the option's content (its slot) instead of copying its HTML. Your component's scoped styles now apply to tags (remove `:deep()` workarounds if they now style tags twice), components and event listeners inside an option work in the tag, and a component inside an option is created twice (dropdown and tag). Clicking a button, link or input inside a tag no longer starts editing it. Tag HTML now carries Vue's `data-v-*` attributes; tests that compare tag HTML may need updating. Values from `pushTag()`'s `html` and the `options` data's `html` are still inserted as HTML.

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
- `pushTag()` returns whether a tag was added or changed, and takes `force: true` to add a tag while the component is disabled or loading, or when `creatable` is false.
