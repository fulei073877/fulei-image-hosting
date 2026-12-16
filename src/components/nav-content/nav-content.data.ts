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
  {
    uuid: getUuid(),
    name: 'toolbox.tool_1',
    group: 'tools',
    icon: IEpMagicStick,
    isActive: false,
    path: '/toolbox/compress',
    isShow: true
  },
  {
    uuid: getUuid(),
    name: 'toolbox.tool_5',
    group: 'tools',
    icon: IEpRefresh,
    isActive: false,
    path: '/toolbox/convert',
    isShow: true
  },
  {
    uuid: getUuid(),
    name: 'toolbox.tool_4',
    group: 'tools',
    icon: IEpCrop,
    isActive: false,
    path: '/toolbox/crop',
    isShow: true
  },
  {
    uuid: getUuid(),
    name: 'toolbox.tool_6',
    group: 'tools',
    icon: IEpGrid,
    isActive: false,
    path: '/toolbox/grid',
    isShow: true
  },
  {
    uuid: getUuid(),
    name: 'toolbox.tool_7',
    group: 'tools',
    icon: IEpAim,
    isActive: false,
    path: '/toolbox/mosaic',
    isShow: true
  },
  {
    uuid: getUuid(),
    name: 'toolbox.tool_3',
    group: 'tools',
    icon: IEpPostcard,
    isActive: false,
    path: '/toolbox/watermark',
    isShow: true
  },
  {
    uuid: getUuid(),
    name: 'toolbox.tool_2',
    group: 'tools',
    icon: IEpPaperclip,
    isActive: false,
    path: '/toolbox/base64',
    isShow: true
  },
  {
    uuid: getUuid(),
    name: 'toolbox.tool_8',
    group: 'tools',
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
  { key: 'tools', name: 'nav_group.tools' },
  { key: 'help', name: 'nav_group.help' }
]
