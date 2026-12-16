import { shallowRef } from 'vue'
import { getUuid } from '@/utils'

export const navInfoList = shallowRef([
  {
    uuid: getUuid(),
    name: 'nav.upload',
    group: 'imageHost',
    icon: IEpUpload,
    isActive: false,
    path: '/upload',
    isShow: true
  },
  {
    uuid: getUuid(),
    name: 'nav.management',
    group: 'imageHost',
    icon: IEpPicture,
    isActive: false,
    path: '/management',
    isShow: true
  },
  // 基础处理：压缩 / 裁剪 / 格式转换 / 切图
  {
    uuid: getUuid(),
    name: 'toolbox.tool_1',
    group: 'basic',
    icon: IEpMagicStick,
    isActive: false,
    path: '/toolbox/compress',
    isShow: true
  },
  {
    uuid: getUuid(),
    name: 'toolbox.tool_4',
    group: 'basic',
    icon: IEpCrop,
    isActive: false,
    path: '/toolbox/crop',
    isShow: true
  },
  {
    uuid: getUuid(),
    name: 'toolbox.tool_5',
    group: 'basic',
    icon: IEpRefresh,
    isActive: false,
    path: '/toolbox/convert',
    isShow: true
  },
  {
    uuid: getUuid(),
    name: 'toolbox.tool_6',
    group: 'basic',
    icon: IEpGrid,
    isActive: false,
    path: '/toolbox/grid',
    isShow: true
  },
  // 图片编辑：打码 / 水印
  {
    uuid: getUuid(),
    name: 'toolbox.tool_7',
    group: 'edit',
    icon: IEpAim,
    isActive: false,
    path: '/toolbox/mosaic',
    isShow: true
  },
  {
    uuid: getUuid(),
    name: 'toolbox.tool_3',
    group: 'edit',
    icon: IEpPostcard,
    isActive: false,
    path: '/toolbox/watermark',
    isShow: true
  },
  // 格式互转：Base64 / Markdown
  {
    uuid: getUuid(),
    name: 'toolbox.tool_2',
    group: 'convert',
    icon: IEpPaperclip,
    isActive: false,
    path: '/toolbox/base64',
    isShow: true
  },
  {
    uuid: getUuid(),
    name: 'toolbox.tool_8',
    group: 'convert',
    icon: IEpDocument,
    isActive: false,
    path: '/toolbox/markdown',
    isShow: true
  },
  {
    uuid: getUuid(),
    name: 'nav.feedback',
    group: 'help',
    icon: IEpChatDotRound,
    isActive: false,
    path: '/feedback',
    isShow: true
  }
])

export const navGroupList = [
  { key: 'imageHost', name: 'nav_group.image_host' },
  { key: 'basic', name: 'nav_group.basic' },
  { key: 'edit', name: 'nav_group.edit' },
  { key: 'convert', name: 'nav_group.convert' },
  { key: 'help', name: 'nav_group.help' }
]
