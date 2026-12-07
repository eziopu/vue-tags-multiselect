import { createWebHashHistory, createRouter } from 'vue-router'

import HowToUse from '../components/how-to-use/main.vue'
import Attributes from '../components/app/main.vue'
import VModel from '../components/v-model/main.vue'
import Slots from '../components/slots/main.vue'
import SlotDropdown from '../components/slot-dropdown/main.vue'
import SlotOption from '../components/slot-option/main.vue'
import Exposes from '../components/exposes/main.vue'
import Events from '../components/events/main.vue'
import Play from '../components/play-helps/main.vue'
import CustomStyle from '../components/custom-style/main.vue'
import DataMode from '../components/data-mode/main.vue'
import Recipes from '../components/recipes/main.vue'
import Upgrading from '../components/upgrading/main.vue'

const routes = [
  { path: '/', name: 'Install', component: HowToUse },
  { path: '/attributes', name: 'Attributes', component: Attributes },
  { path: '/v-model', name: 'v-model', component: VModel },
  { path: '/slots', name: 'Slots', component: Slots },
  { path: '/slot-dropdown', name: 'Slot Dropdown', component: SlotDropdown },
  { path: '/slot-option', name: 'Slot Option', component: SlotOption },
  { path: '/exposes', name: 'Exposes', component: Exposes },
  { path: '/events', name: 'Events', component: Events },
  { path: '/play', name: 'Play', component: Play },
  { path: '/data-mode', name: 'Data Mode', component: DataMode },
  { path: '/custom-style', name: 'Custom Style', component: CustomStyle },
  { path: '/recipes', name: 'Recipes', component: Recipes },
  { path: '/upgrading', name: 'Upgrading from 1.x', component: Upgrading },
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior(to, from) {
    // 只換 query（例如 Recipes 頁把篩選條件寫進網址）時不捲動
    if (to.path === from.path) {
      return false
    }
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  },
})

export default router