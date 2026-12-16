import { shallowRef } from 'vue'
import { getUuid } from '@/utils'

export const navInfoList = shallowRef([
  {
    uuid: getUuid(),
    name: 'nav.config',
    group: 'imageHost',
    icon: IEpEdit,
    isActive: false,
    path: '/config',
    isShow: true
  },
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
    name: 'nav.settings',
    group: 'imageHost',
    icon: IEpSetting,
    isActive: false,
    path: '/settings',
    isShow: true
  },
  {
    uuid: getUuid(),
    name: 'nav.toolbox',
    group: 'tools',
    icon: IEpFiles,
    isActive: false,
    path: '/toolbox',
    isShow: true
  },
  {
    uuid: getUuid(),
    name: 'nav.feedback',
    group: 'tools',
    icon: IEpChatDotRound,
    isActive: false,
    path: '/feedback',
    isShow: true
  }
])

export const navGroupList = [
  { key: 'imageHost', name: 'nav_group.image_host' },
  { key: 'tools', name: 'nav_group.tools' }
]
