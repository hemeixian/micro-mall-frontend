import './assets/main.css'
import 'element-plus/dist/index.css'

import { createApp } from 'vue'
import {
  ElAside,
  ElAvatar,
  ElBreadcrumb,
  ElBreadcrumbItem,
  ElButton,
  ElCard,
  ElContainer,
  ElEmpty,
  ElHeader,
  ElIcon,
  ElLoading,
  ElMain,
  ElMenu,
  ElMenuItem,
  ElTag,
} from 'element-plus'
import App from './App.vue'
import router from './router'

const app = createApp(App)

app.use(router)
app.use(ElAside)
app.use(ElAvatar)
app.use(ElBreadcrumb)
app.use(ElBreadcrumbItem)
app.use(ElButton)
app.use(ElCard)
app.use(ElContainer)
app.use(ElEmpty)
app.use(ElHeader)
app.use(ElIcon)
app.directive('loading', ElLoading.directive)
app.use(ElMain)
app.use(ElMenu)
app.use(ElMenuItem)
app.use(ElTag)
app.mount('#app')
