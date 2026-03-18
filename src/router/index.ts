import { createWebHashHistory, createRouter } from 'vue-router'

import InputPortView from '../views/InputPortView.vue'
import LogicView from '../views/LogicView.vue'
// import ParamView from '../views/ParamView.vue'
import ContextView from '../views/ContextView.vue'
import TimerView from '../views/TimerView.vue'

const routes = [
  { path: '/gpioin', component: InputPortView },
  { path: '/logic', component: LogicView },
  { path: '/context', component: ContextView },
  { path: '/timer', component: TimerView },
]

export const router = createRouter({
  history: createWebHashHistory(),
  routes,
})