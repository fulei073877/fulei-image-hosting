"""一次性清理脚本：移除已下线的 GitHub OAuth 授权登录残留（代码、配置、文案）。

由 .github/workflows/oauth-cleanup.yml 在 CI 中执行，跑完自行提交；
本地预演：在仓库根目录 python3 scripts/_oauth_cleanup.py
"""

import json
import shutil
from pathlib import Path

ROOT = Path.cwd()
NL = chr(10)


def edit(rel, pairs):
    p = ROOT / rel
    s = p.read_text(encoding='utf-8')
    for old, new in pairs:
        if old not in s:
            raise SystemExit('片段缺失: %s -> %r' % (rel, old[:60]))
        s = s.replace(old, new, 1)
    p.write_text(s, encoding='utf-8')
    print('edited', rel)


def write(rel, text):
    p = ROOT / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text, encoding='utf-8')
    print('wrote', rel)


def drop(rel):
    p = ROOT / rel
    if p.is_dir():
        shutil.rmtree(p)
    elif p.exists():
        p.unlink()
    print('removed', rel)


# 1. 删除整套 OAuth 文件：前端工具函数、Vuex 模块、状态条组件、换 Token 后端、边缘函数
for rel in [
    'server',
    'functions/api/github-authorize.js',
    'src/views/fulei-login/fulei-login.util.ts',
    'src/stores/modules/github-authorize',
    'src/components/authorization-status-bar',
]:
    drop(rel)

# 2. 前端代码
write('src/views/fulei-login/fulei-login.model.ts', """export enum UrlTypeEnum {
  // eslint-disable-next-line no-unused-vars
  generateTokenURL,
  // eslint-disable-next-line no-unused-vars
  tokenLoginDocs
}
""")

edit('src/views/fulei-login/fulei-login.vue', [
("""const authorizationInfo = computed(() => store.getters.getGitHubAuthorizationInfo).value
const userConfigInfo = computed(() => store.getters.getUserConfigInfo).value

const verifyLoading = ref(false)
const tokenVisible = ref(false)
const tokenInput = ref(authorizationInfo.manualToken || userConfigInfo.token || '')""",
"""const userConfigInfo = computed(() => store.getters.getUserConfigInfo).value

const verifyLoading = ref(false)
const tokenVisible = ref(false)
const tokenInput = ref(userConfigInfo.token || '')"""),
("""    await store.dispatch('SET_GITHUB_AUTHORIZATION_INFO', {
      isAutoAuthorize: false,
      manualToken: token
    })

    await store.dispatch('SET_USER_CONFIG_INFO', {
      token
    })""",
"""    await store.dispatch('SET_USER_CONFIG_INFO', {
      token
    })"""),
])

edit('src/stores/index.ts', [
("import githubAuthorizeModule from './modules/github-authorize'" + NL, ''),
("    githubAuthorizeModule," + NL, ''),
])

edit('src/stores/types.ts', [
("import GitHubAuthorizeStateTypes from './modules/github-authorize/types'" + NL, ''),
('  githubAuthorizeModule: GitHubAuthorizeStateTypes' + NL, ''),
])

edit('src/components.d.ts', [
("    AuthorizationStatusBar: typeof import('./components/authorization-status-bar/authorization-status-bar.vue')['default']" + NL, ''),
])

edit('src/views/fulei-config/fulei-config.vue', [
('    <authorization-status-bar class="row-item" />' + NL + NL, ''),
("import { isAuthorizeExpire } from '@/views/fulei-login/fulei-login.util'" + NL, ''),
("""const authorizeAutoConfig = () => {
  const { token, isAutoAuthorize } = computed(() => store.getters.getGitHubAuthorizationInfo).value

  if (isAutoAuthorize && token && !isAuthorizeExpire() && router.currentRoute.value.query.auto) {
    oneClickAutoConfig(tokenInputRef.value)
  }
}

""", ''),
('    authorizeAutoConfig()' + NL, ''),
])

edit('src/views/fulei-config/fulei-config.util.ts', [
("""/**
 * 授权状态处理
 * 本站已取消「必须安装 GitHub App」的前置要求（改用 Token 登录），
 * 这里只保留一个空实现，避免旧版本用 App 授权过的用户再被弹安装提示。
 */
export const installedStatusHandle = async () => {
  const authorizationInfo = store.getters.getGitHubAuthorizationInfo

  if (authorizationInfo.installed !== true) {
    await store.dispatch('SET_GITHUB_AUTHORIZATION_INFO', {
      installed: true
    })
  }
}

""", ''),
("""      // 走到这里基本是 Token 失效（GitHub 返回 401 Bad credentials），
      // 先把本地失效凭据清掉，再引导重新授权，避免用户反复点一键配置都失败
      await store.dispatch('SET_GITHUB_AUTHORIZATION_INFO', {
        token: '',
        tokenCreateTime: 0,
        authorized: false,
        code: ''
      })
      await store.dispatch('SET_USER_CONFIG_INFO', { token: '' })""",
"""      // 走到这里基本是 Token 失效（GitHub 返回 401 Bad credentials），
      // 先把本地失效凭据清掉，再引导重新登录，避免用户反复点一键配置都失败
      await store.dispatch('SET_USER_CONFIG_INFO', { token: '' })"""),
("""    // 保存 Token 到授权信息 store
    if (!store.getters.getGitHubAuthorizationInfo.isAutoAuthorize) {
      await store.dispatch('SET_GITHUB_AUTHORIZATION_INFO', {
        manualToken: userConfigInfo.token
      })
    }

""", ''),
("""    // ---- Fulei GitHub APP 安装状态处理
    const authorizationInfo = computed(() => store.getters.getGitHubAuthorizationInfo).value
    const { token, authorized } = authorizationInfo
    await installedStatusHandle()
    if (!repoInfo) {
      loading.close()
      if (!(authorized && token)) {
        ElMessage.error({ message: i18n.global.t('config_page.message_3') })
      }
      return
    }
    // --------------------------------
""",
"""    if (!repoInfo) {
      loading.close()
      ElMessage.error({ message: i18n.global.t('config_page.message_3') })
      return
    }
"""),
])

edit('src/views/app-wrap/app-wrap.vue', [
("import { initGithubAuthorize } from '@/views/fulei-login/fulei-login.util'" + NL, ''),
('  initSetLanguage()' + NL + '  initGithubAuthorize()' + NL, '  initSetLanguage()' + NL),
])

edit('src/common/constant/init.ts', [
("""
// GitHub App 的 slug（安装页地址 /api 里比对用的那段），App 改名后改 .env 的 VITE_APP_SLUG
export const APP_SLUG = (import.meta.env.VITE_APP_SLUG as string) || 'shiguang-image-hosting'
""", ''),
])

edit('src/common/constant/storage.ts', [
('export const LS_AUTHORIZATION = `${PREFIX}AUTHORIZATION`' + NL, ''),
])

edit('src/common/constant/settings.ts', [
("""

/**
 * GitHub APP 授权 Token 过期时间（5 天）
 */
export const GITHUB_AUTHORIZE_EXPIRE: number = 5 * 24 * 60 * 60 * 1000""", ''),
])

edit('src/common/model/vite-config.ts', [
("""  VITE_CLIENT_ID?: string // Fulei GitHub APP Client ID
  VITE_REDIRECT_URI?: string // Fulei GitHub APP Callback URL
  VITE_AUTHORIZE_URI?: string // GitHub Authorize URI
  VITE_AUTHORIZE_API?: string // 授权换 Token 的后端接口
  VITE_INSTALL_URL?: string
  VITE_INSTALL_URL_USER?: string
""", ''),
])

edit('src/common/api/user.ts', [
("""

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
}""", ''),
])

edit('vite.config.ts', [
("import fuleiOAuthPlugin from './server/vite-plugin-oauth.mjs'" + NL, ''),
('    plugins: [...createVitePlugins(viteEnv, isBuild), fuleiOAuthPlugin()],',
 '    plugins: [...createVitePlugins(viteEnv, isBuild)],'),
])

# 3. 构建与部署配置
edit('Dockerfile', [
("""# Docker 部署时前端与换 Token 后端同源，走 Nginx 反代 /api/github-authorize
# 进程环境变量优先级高于 .env 文件，会覆盖 .env.production 里的绝对地址
ARG VITE_AUTHORIZE_API=/api/github-authorize
ENV VITE_AUTHORIZE_API=$VITE_AUTHORIZE_API

""", ''),
])

write('docker-compose.yml', """services:
  # 前端静态站点（Nginx）；图片直连 GitHub API，不经过服务器
  fulei-web:
    build:
      context: .
      dockerfile: Dockerfile
    image: fulei-image-hosting:latest
    container_name: fulei-web
    ports:
      - "8080:80"
    restart: unless-stopped
""")

edit('nginx.conf', [
("""
  # OAuth 换 Token 后端：前端用相对路径 /api/github-authorize 即同源，无需处理跨域
  location /api/github-authorize {
    proxy_pass http://fulei-oauth:4010/api/github-authorize;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
""", ''),
])

SKIP_KEYS = {
    'VITE_CLIENT_ID', 'VITE_REDIRECT_URI', 'VITE_AUTHORIZE_URI', 'VITE_INSTALL_URL',
    'VITE_INSTALL_URL_USER', 'VITE_AUTHORIZE_API', 'VITE_APP_SLUG',
}
for envf in ['.env.development', '.env.production']:
    p = ROOT / envf
    out = []
    for line in p.read_text(encoding='utf-8').splitlines(True):
        if line.split('=')[0].strip() in SKIP_KEYS:
            while out and out[-1].lstrip().startswith('#'):
                out.pop()
            if out and out[-1].strip() == '':
                out.pop()
            continue
        out.append(line)
    text = ''.join(out).replace(NL + NL + NL, NL + NL)
    p.write_text(text, encoding='utf-8')
    print('cleaned', envf)

edit('.gitignore', [
("""

# GitHub App 凭据（本地生成，切勿提交）
/server/app-credentials.json
/server/app-private-key.pem
/server/oauth.env""", ''),
])

edit('package.json', [
('    "prepare": "husky install",' + NL + '    "server": "node server/node.mjs"' + NL,
 '    "prepare": "husky install"' + NL),
])

# 4. 语言包：authorization 命名空间只保留 Token 登录还在用的键
KEEP = {'close', 'login_sub', 'login_title', 'text_12', 'text_16', 'text_17', 'text_19', 'text_21', 'text_22'}
for loc in ['src/locales/zh-CN.json', 'src/locales/zh-TW.json', 'src/locales/en.json']:
    p = ROOT / loc
    raw = p.read_text(encoding='utf-8')
    removed = [k for k in json.loads(raw)['authorization'] if k not in KEEP]
    out, in_auth = [], False
    for ln in raw.split(NL):
        stripped = ln.strip()
        if ln.startswith('  "authorization":'):
            in_auth = True
            out.append(ln)
            continue
        if in_auth and stripped in ('},', '}'):
            in_auth = False
            out.append(ln)
            continue
        if in_auth and stripped.startswith('"'):
            key = stripped.split('"')[1]
            if key in removed:
                continue
        out.append(ln)
    # 删到对象末尾时可能留下尾逗号：闭合行前面那行结尾的逗号要去掉
    for i, ln in enumerate(out):
        if i > 0 and ln.strip() in ('}', '},') and out[i - 1].rstrip().endswith(','):
            out[i - 1] = out[i - 1].rstrip()[:-1]
    new = NL.join(out)
    data = json.loads(new)
    if set(data['authorization']) != KEEP:
        raise SystemExit(loc + ' 语言键清理结果不符')
    p.write_text(new, encoding='utf-8')
    print('pruned', loc, len(removed))

# 5. 使用指南：删掉已下线功能的问答与说法
edit('src/views/feedback-info/guide-content.ts', [
("desc: '本站只提供 Token 登录，没有 GitHub 一键授权。这样你的 Token 只留在自己的浏览器里，站点背后没有任何第三方能替你读写仓库。'",
 "desc: '本站只提供 Token 登录。这样你的 Token 只留在自己的浏览器里，站点背后没有任何第三方能替你读写仓库。'"),
("""        {
          q: 'OAuth 授权完，页面还提示没装 GitHub APP',
          a: '多半是 App 装到了另一个 GitHub 账号，或者装在组织上但没勾到目标仓库。重新点「安装拾光 GitHub APP」，在仓库选择里勾上 shiguang-images-hosting 再回来授权。'
        },
""", ''),
("a: '配置、Token 和 OAuth 授权结果都存在浏览器本地存储里，按域名隔离。从 IP:端口 换成正式域名，需要重新授权或重新粘一次 Token。'",
 "a: '配置和 Token 都存在浏览器本地存储里，按域名隔离。从 IP:端口 换成正式域名，需要重新粘一次 Token。'"),
("desc: '本站只提供 Token 登入，沒有 GitHub 一鍵授權。這樣你的 Token 只留在自己的瀏覽器裡，站點背後沒有任何第三方能替你讀寫倉庫。'",
 "desc: '本站只提供 Token 登入。這樣你的 Token 只留在自己的瀏覽器裡，站點背後沒有任何第三方能替你讀寫倉庫。'"),
("""        {
          q: 'OAuth 授權完，頁面還提示沒裝 GitHub APP',
          a: '多半是 App 裝到了另一個 GitHub 帳號，或者裝在組織上但沒勾到目標倉庫。重新點「安裝 拾光 GitHub APP」，在倉庫選擇裡勾上 shiguang-images-hosting 再回來授權。'
        },
""", ''),
("a: '設定、Token 和 OAuth 授權結果都存在瀏覽器本機儲存裡，按網域隔離。從 IP:連接埠 換成正式網域，需要重新授權或重新貼一次 Token。'",
 "a: '設定和 Token 都存在瀏覽器本機儲存裡，按網域隔離。從 IP:連接埠 換成正式網域，需要重新貼一次 Token。'"),
("desc: 'This site offers token sign-in only, with no GitHub one-click authorization. Your token stays in your own browser, and nobody behind this site can read or write your repositories.'",
 "desc: 'This site offers token sign-in only. Your token stays in your own browser, and nobody behind this site can read or write your repositories.'"),
("""        {
          q: 'After authorizing, the page still says the GitHub App is missing',
          a: 'Usually the App was installed on a different account, or on an organization without the target repository ticked. Click “Install Shiguang GitHub APP” again, tick shiguang-images-hosting and authorize once more.'
        },
""", ''),
("a: 'Settings, token and OAuth results are stored in browser local storage per domain. Moving from IP:port to a real domain means authorizing or pasting the token again.'",
 "a: 'Settings and token are stored in browser local storage per domain. Moving from IP:port to a real domain means pasting the token again.'"),
])

print('清理完成')
