import { createApp } from 'vue'
import router from '@/router/index'
import { key, store } from '@/stores'
import App from './App.vue'
import i18n from '@/plugins/vue/i18n'
import 'element-plus/theme-chalk/dark/css-vars.css'
import '@/styles/base.styl'
import '@/styles/tool-mobile.styl'
import useDirective from '@/common/directive'

const app = createApp(App)

useDirective(app)

app.use(router).use(store, key).use(i18n).mount('#app')

// —— 版本更新兜底 ——
// 每次打开页面、以及从后台切回前台时，主动向浏览器要一次 Service Worker 更新，
// 避免手机端长期命中旧的 SW / 旧资源；确认拿到新版本后自动刷新一次。
if ('serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller
  let reloading = false

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return
    reloading = true
    window.location.reload()
  })

  const checkUpdate = () => {
    navigator.serviceWorker
      .getRegistration()
      .then(reg => reg && reg.update())
      .catch(() => {})
  }

  window.addEventListener('load', checkUpdate)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkUpdate()
  })
}
