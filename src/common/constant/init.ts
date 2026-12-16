export const PROJECT_REPO =
  (import.meta.env.VITE_PROJECT_REPO as string) || 'fulei073877/fulei-image-hosting'

// GitHub App 的 slug（安装页地址 /api 里比对用的那段），App 改名后改 .env 的 VITE_APP_SLUG
export const APP_SLUG = (import.meta.env.VITE_APP_SLUG as string) || 'shiguang-image-hosting'

// 图床仓库名：必须与 GitHub 上真实仓库名的大小写完全一致，
// 否则 GitHub Pages 链接（https://user.github.io/repo/...）会 404。
export const INIT_REPO_NAME = 'Fulei-images-hosting'
export const INIT_REPO_DESC = '拾光图床 · 图片托管仓库'
export const INIT_REPO_BARNCH = 'master'
export const GH_PAGES = 'gh-pages'

export const UPLOAD_IMG_DESC = '拾光图床：上传图片 (https://img.073877.xyz)'
export const UPLOAD_IMGS_DESC = '拾光图床：批量上传图片 (https://img.073877.xyz)'
export const DEL_IMG_DESC = '拾光图床：删除图片 (https://img.073877.xyz)'
export const INIT_SETTINGS_MSG = '拾光图床：初始化配置 (https://img.073877.xyz)'
export const UPDATE_SETTINGS_MSG = '拾光图床：更新配置 (https://img.073877.xyz)'
export const INIT_REPO_MSG = '拾光图床：初始化仓库 (https://img.073877.xyz)'
export const INIT_DEPLOY_MSG = '拾光图床：初始化部署信息 (https://img.073877.xyz)'
export const UPDATE_DEPLOY_MSG = '拾光图床：更新部署信息 (https://img.073877.xyz)'
