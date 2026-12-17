import request from '@/utils/request'
import { encodeBase64Utf8 } from '@/utils'
import { INIT_SETTINGS_MSG, UPDATE_SETTINGS_MSG } from '@/common/constant'
import { UserConfigInfoModel, UserSettingsModel } from '@/common/model'

const filename = '.settings'

export const getCloudSettings = async (userConfigInfo: UserConfigInfoModel) => {
  const { owner, repo, branch } = userConfigInfo
  const res = await request({
    url: `/repos/${owner}/${repo}/contents/${filename}`,
    method: 'GET',
    noShowErrMsg: true,
    noCache: true,
    // 指定分支，否则自定义分支的仓库会读到默认分支的旧设置
    params: branch ? { ref: branch } : {}
  })

  return Promise.resolve(res)
}

export const saveCloudSettings = async (
  userSettings: UserSettingsModel,
  userConfigInfo: UserConfigInfoModel
) => {
  const { owner, repo, branch } = userConfigInfo

  const res = await getCloudSettings(userConfigInfo)

  const data: any = {
    message: res ? UPDATE_SETTINGS_MSG : INIT_SETTINGS_MSG,
    // 设置里可能带中文（水印文字、文件名前缀等），必须用 UTF-8 安全的编码
    content: encodeBase64Utf8(JSON.stringify(userSettings))
  }

  if (res) {
    data.sha = res.sha
  } else {
    data.branch = branch
  }

  const res2 = await request({
    url: `/repos/${owner}/${repo}/contents/${filename}`,
    method: 'PUT',
    data,
    noShowErrMsg: true
  })

  return Promise.resolve(res2)
}
