import { objectKeyToArray, toBoolean, toHeading, toKebabCase, toCamelCase } from "./utils.js";
import { createApp } from "vue";
import App from "./App.vue";
import i18n from "./config/i18n";
import router from "./config/router.js";

import GeneralDemo from "./components/tools/general-demo.vue";
import LabelAndControls from "./components/tools/label-and-controls.vue";
import ToolTitle from "./components/tools/title.vue";
import CodeBlock from "./components/tools/code-block/index.vue";
import DemoPanel from "./components/tools/demo-panel.vue";
import "intro.js/introjs.css";

import VueTagsMultiselect from "../src/index";

const app = createApp(App);

app.config.globalProperties.$objectKeyToArray = objectKeyToArray;
app.config.globalProperties.$toBoolean = toBoolean;
app.config.globalProperties.$toHeading = toHeading;
app.config.globalProperties.$toKebabCase = toKebabCase;
app.config.globalProperties.$toCamelCase = toCamelCase;

app.component('GeneralDemo', GeneralDemo);
app.component('LabelAndControls', LabelAndControls);
app.component('ToolTitle', ToolTitle);
app.component('CodeBlock', CodeBlock);
app.component('DemoPanel', DemoPanel);

app.use(i18n);
app.use(VueTagsMultiselect);
app.use(router);
app.mount("#app");
