import request from '@/utils/request'
import { FULEI_REPO_NAME } from '@/common/constant'

/**
 * 获取 GitHub 用户信息
 * @param token
 */
export const getGitHubUserInfo = (token: string) => {
  return request({
    url: '/user',
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` }
  })
}

export const starredRepo = (repo: string = FULEI_REPO_NAME) => {
  return request({
    url: `/user/starred/${repo}`,
    method: 'PUT',
    data: {},
    noShowErrMsg: true
  })
}

/**
 * 获取当前用户已安装的 GitHub App 列表
 * @param token
 */
export const getUserInstallations = (token: string) => {
  return request({
    url: '/user/installations',
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
    noShowErrMsg: true,
    noCache: true
  })
}
