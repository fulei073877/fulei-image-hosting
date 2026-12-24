/**
 * Zero config PWA for Vite
 * Plugin: vite-plugin-pwa
 * https://github.com/antfu/vite-plugin-pwa
 */
import { VitePWA } from 'vite-plugin-pwa'

export default function configPWAPlugin() {
  return VitePWA({
    registerType: 'autoUpdate',
    injectRegister: 'auto',
    manifest: {
      name: '拾光图床',
      short_name: 'Shiguang',
      description:
        '拾光图床是一款基于 GitHub API 的图床工具，提供图片上传托管、生成图片链接和常用图片工具箱服务。',
      icons: [
        {
          src: './logo@192x192.png',
          sizes: '192x192',
          type: 'image/png'
        },
        {
          src: './logo@512x512.png',
          sizes: '512x512',
          type: 'image/png'
        }
      ]
    },
    workbox: {
      skipWaiting: true,
      clientsClaim: true,
      cleanupOutdatedCaches: true,
      // 不预缓存 index.html、也不做导航回退：
      // 页面入口永远走网络，改样式后用户下次打开就是新版本，不会被旧 SW 长期钉住
      navigateFallback: null,
      globPatterns: ['**/*.{js,css,woff,woff2,ttf,svg,png,jpg,jpeg,webp,ico}']
    }
  })
}
