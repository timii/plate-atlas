import './assets/base.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { useAppUpdatesStore } from './stores/appUpdates'

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')
useAppUpdatesStore().start()
