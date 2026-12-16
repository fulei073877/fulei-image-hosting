import { createRouter, createWebHashHistory, RouteRecordRaw } from 'vue-router'
import login from '@/views/fulei-login/fulei-login.vue'
import upload from '@/views/upload-image/upload-image.vue'
import management from '@/views/imgs-management/imgs-management.vue'
import settings from '@/views/fulei-settings/fulei-settings.vue'
import toolbox from '@/views/fulei-toolbox/fulei-toolbox.vue'
import feedback from '@/views/feedback-info/feedback-info.vue'
import compressTool from '@/components/tools/compress-tool/compress-tool.vue'
import base64Tool from '@/components/tools/base64-tool/base64-tool.vue'
import watermarkTool from '@/components/tools/watermark-tool/watermark-tool.vue'
import { setWindowTitle } from '@/utils'

const routes: Array<RouteRecordRaw> = [
  {
    path: '/',
    name: 'login',
    component: login,
    meta: {
      title: 'login',
      desc: 'page_desc.login'
    }
  },
  {
    path: '/config',
    name: 'config',
    component: () => import('@/views/fulei-config/fulei-config.vue'),
    meta: {
      title: 'nav.config',
      desc: 'page_desc.config'
    }
  },
  {
    path: '/upload',
    name: 'upload',
    component: upload,
    meta: {
      title: 'nav.upload',
      desc: 'page_desc.upload'
    }
  },
  {
    path: '/management',
    name: 'management',
    component: management,
    meta: {
      title: 'nav.management',
      desc: 'page_desc.management'
    }
  },
  {
    path: '/settings',
    name: 'settings',
    component: settings,
    meta: {
      title: 'nav.settings',
      desc: 'page_desc.settings'
    }
  },
  {
    path: '/toolbox',
    name: 'toolbox',
    component: toolbox,
    meta: {
      title: 'nav.toolbox',
      desc: 'page_desc.toolbox'
    },
    children: [
      {
        path: '/toolbox/compress',
        name: 'compress',
        component: compressTool
      },
      {
        path: '/toolbox/base64',
        name: 'base64',
        component: base64Tool
      },
      {
        path: '/toolbox/watermark',
        name: 'watermark',
        component: watermarkTool
      }
    ]
  },
  {
    path: '/feedback',
    name: 'feedback',
    component: feedback,
    meta: {
      title: 'nav.feedback',
      desc: 'page_desc.feedback'
    }
  },
  {
    path: '/:catchAll(.*)',
    redirect: '/'
  }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  if (to.meta.title) {
    setWindowTitle(to.meta.title as string)
  }
  next()
})

export default router
