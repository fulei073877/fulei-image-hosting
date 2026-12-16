import { createRouter, createWebHashHistory, RouteRecordRaw } from 'vue-router'
import login from '@/views/fulei-login/fulei-login.vue'
import upload from '@/views/upload-image/upload-image.vue'
import management from '@/views/imgs-management/imgs-management.vue'
import settings from '@/views/fulei-settings/fulei-settings.vue'
import toolbox from '@/views/fulei-toolbox/fulei-toolbox.vue'
import feedback from '@/views/feedback-info/feedback-info.vue'
import compressTool from '@/components/tools/compress-tool/compress-tool.vue'
import convertTool from '@/components/tools/convert-tool/convert-tool.vue'
import cropTool from '@/components/tools/crop-tool/crop-tool.vue'
import gridTool from '@/components/tools/grid-tool/grid-tool.vue'
import mosaicTool from '@/components/tools/mosaic-tool/mosaic-tool.vue'
import base64Tool from '@/components/tools/base64-tool/base64-tool.vue'
import watermarkTool from '@/components/tools/watermark-tool/watermark-tool.vue'
import markdownTool from '@/components/tools/markdown-tool/markdown-tool.vue'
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
    redirect: '/toolbox/compress',
    children: [
      {
        path: 'compress',
        name: 'compress',
        component: compressTool,
        meta: { title: 'toolbox.tool_1', desc: 'toolbox.tool_1_desc' }
      },
      {
        path: 'convert',
        name: 'convert',
        component: convertTool,
        meta: { title: 'toolbox.tool_5', desc: 'toolbox.tool_5_desc' }
      },
      {
        path: 'crop',
        name: 'crop',
        component: cropTool,
        meta: { title: 'toolbox.tool_4', desc: 'toolbox.tool_4_desc' }
      },
      {
        path: 'grid',
        name: 'grid',
        component: gridTool,
        meta: { title: 'toolbox.tool_6', desc: 'toolbox.tool_6_desc' }
      },
      {
        path: 'mosaic',
        name: 'mosaic',
        component: mosaicTool,
        meta: { title: 'toolbox.tool_7', desc: 'toolbox.tool_7_desc' }
      },
      {
        path: 'watermark',
        name: 'watermark',
        component: watermarkTool,
        meta: { title: 'toolbox.tool_3', desc: 'toolbox.tool_3_desc' }
      },
      {
        path: 'base64',
        name: 'base64',
        component: base64Tool,
        meta: { title: 'toolbox.tool_2', desc: 'toolbox.tool_2_desc' }
      },
      {
        path: 'markdown',
        name: 'markdown',
        component: markdownTool,
        meta: { title: 'toolbox.tool_8', desc: 'toolbox.tool_8_desc' }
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

  // 记下最近访问的非登录页，登录框关闭后可回到这里
  if (from.name && from.name !== 'login' && from.fullPath) {
    sessionStorage.setItem('FULEI_LAST_ROUTE', from.fullPath)
  }

  next()
})

export default router
