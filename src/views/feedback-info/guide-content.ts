export interface GuideLink {
  text: string
  url: string
}

export interface GuideQA {
  q: string
  a: string
}

export interface GuideSection {
  key: string
  icon: string
  title: string
  desc?: string
  steps?: string[]
  tips?: string[]
  qa?: GuideQA[]
  links?: GuideLink[]
}

export const guideIntro = {
  title: '拾光图床使用指南',
  desc: '拾光图床是基于 GitHub API 的图床工具（Fulei 图床）。图片不会存在服务器上，而是提交进你自己的 GitHub 仓库，再通过 jsDelivr 这类 CDN 对外提供访问。下面按“登录 → 配置 → 上传 → 管理 → 取链接”的顺序走一遍。',
  tip: '建议把本站加入浏览器收藏夹，下次用直接打开。'
}

export const guideSections: GuideSection[] = [
  {
    key: 'login-oauth',
    icon: '🔐',
    title: '一、OAuth 授权登录（需装 GitHub APP）',
    desc: '登录页左侧的「GitHub OAuth 授权登录」走的就是这条，前提是必须先在 GitHub 账号上安装 Fulei GitHub APP。没装 App 直接授权，回来也建不了仓库。',
    steps: [
      '先装 App：点登录页下方的「安装 Fulei GitHub APP」（或本页末尾的链接），在 GitHub 页面点 Install。',
      '选授权范围：只勾 fulei-images-hosting 这一个仓库就够用，装到全部仓库也支持，按自己的习惯选。',
      '装完回到本站登录页，点「GitHub OAuth 授权登录」，浏览器跳转到 GitHub 授权页，点 Authorize 确认。',
      '授权成功会自动跳回本站并进入「图床配置」，不需要再粘 Token。',
      '装过 App 之后，登录页「安装 Fulei GitHub APP」后面会多出一个绿色对勾，可以用来确认装没装成功。'
    ],
    tips: [
      'OAuth 只是把「你是谁」告诉本站，图片依旧写进你自己的仓库，不经过任何第三方服务器。',
      '点了没反应、或跳转被公司网络拦下，直接用方式二填 Token，功能完全一样。',
      '同一个浏览器换了访问域名（IP:端口 → 正式域名）之后，需要重新授权一次。'
    ],
    links: [
      {
        text: '安装 Fulei GitHub APP',
        url: 'https://github.com/apps/picx-app/installations/select_target'
      }
    ]
  },
  {
    key: 'login-token',
    icon: '🔑',
    title: '二、Token 登录（需带操作权限）',
    desc: '登录页右侧的「填写 GitHub Token 登录」走的是这条，必须生成具有操作权限（repo）的 Token。权限不够会在建库或上传时直接 403。',
    steps: [
      '打开「创建 GitHub Token」页面（Settings → Developer settings → Personal access tokens → Tokens (classic)），链接里的 scope 已经预选了 repo。',
      'Note 填个好认的名字，例如 shiguang-fulei；Expiration 按习惯选，建议 90 天，到期重新生成一次。',
      '权限只勾 repo（整块勾上即可），admin:org、delete_repo 这些一律不用勾。',
      '点页面底部 Generate token，把那串只显示一次的 Token 复制下来，关掉页面就再也看不到了。',
      '回到本站登录页，点「填写 GitHub Token 登录」，把 Token 粘进输入框，回车确认。'
    ],
    tips: [
      '如果仓库属于某个组织，还要去组织的 Settings → Third-party access 给这个 Token 做一次 SSO 授权，否则照样 403。',
      'Token 只存在当前浏览器本地（按域名隔离），不会上传到任何服务器；公用电脑用完记得退出登录并吊销。',
      '漏勾 repo、或用了 fine-grained token 但没给 Contents 的读写权限，都会出现「登录成功、建库失败」。'
    ],
    links: [
      {
        text: '创建 GitHub Token（已预选 repo 权限）',
        url: 'https://github.com/settings/tokens/new?scopes=repo&description=shiguang-fulei'
      }
    ]
  },
  {
    key: 'config',
    icon: '🗂️',
    title: '三、图床配置：一键配置会替你建好仓库',
    desc: '点完「一键配置」会自动做三件事，不需要自己去 GitHub 手动建库。',
    steps: [
      '在你的 GitHub 账号下创建仓库 fulei-images-hosting。',
      '创建分支 master。',
      '把仓库、分支、目录写进图床配置，配置完成后直接进上传页。'
    ],
    tips: [
      'v3.0 起不再支持自由选择仓库和分支，统一使用内置的这套；想换仓库名要用图片迁移功能搬过去。',
      '仓库必须是 public。设成 private 之后 CDN 是匿名抓取的，所有图片链接都会 404。'
    ]
  },
  {
    key: 'upload',
    icon: '⬆️',
    title: '四、上传图片',
    steps: [
      '把图片拖进上传区，或按 Ctrl + V 直接粘贴截图，也可以点选本地文件。',
      '按 Ctrl + S 开始上传，每张图的进度和结果会显示在卡片上。',
      '上传完成后，图片链接会自动复制进剪贴板，直接粘到 Markdown 里即可。'
    ],
    tips: [
      '上传前可以重命名、哈希化（避免中文名和重名，也防止路径里出现空格）、加统一前缀。',
      '默认开启「上传前自动压缩」，建议保留：每传一张图就是一次 commit，不压历史和体积都涨得很快。',
      '配合多级目录按年月分（例如 2026/12/），以后翻图省事很多。'
    ]
  },
  {
    key: 'management',
    icon: '🖼️',
    title: '五、图床管理',
    steps: ['在左侧选目录，右侧看该目录下的图片。', '勾选多张可批量删除、批量复制图片链接。'],
    tips: [
      '删除是直接提交到 GitHub 仓库的，删错了要去仓库的提交历史里找回。',
      '刚上传完如果列表没刷新，切一下目录或刷新页面即可。'
    ]
  },
  {
    key: 'link',
    icon: '🔗',
    title: '六、图片链接格式与 CDN 线路',
    desc: '拿到的链接长什么样、走哪条 CDN，都可以在「图床设置」里改。',
    steps: [
      '链接格式可切 Markdown / HTML / BBCode，写 Hexo 博客用 Markdown 最省事。',
      '链接规则可选 GitHub raw、GitHub Pages、jsDelivr、Statically，也可以配置自定义规则。'
    ],
    tips: [
      '国内访问首推 jsDelivr，和 GitHub raw 相比速度差别肉眼可见。',
      '换规则只影响之后复制的链接，已经贴出去的旧链接不会变。'
    ]
  },
  {
    key: 'toolbox',
    icon: '🧰',
    title: '七、工具箱',
    desc: '三个常用小工具，全部在浏览器本地处理，图片不会离开你的电脑。',
    steps: [
      '图片压缩：上传前先压一遍，体积能明显下降。',
      '图片转 Base64：生成可直接内嵌到 CSS / HTML 的编码。',
      '图片水印：批量加文字或图片水印。'
    ]
  },
  {
    key: 'faq',
    icon: '❓',
    title: '八、常见问题',
    qa: [
      {
        q: 'OAuth 授权完，页面还提示没装 GitHub APP',
        a: '多半是 App 装到了另一个 GitHub 账号，或者装在组织上但没勾到目标仓库。重新点「安装 Fulei GitHub APP」，在仓库选择里勾上 fulei-images-hosting 再回来授权。'
      },
      {
        q: 'Token 明明勾了 repo，还是 403',
        a: '三种常见原因：仓库属于组织但没做 SSO 授权；Token 已过期；用了 fine-grained token 却没给 Contents 读写权限。换一个 classic token、整块勾 repo 最省事。'
      },
      {
        q: '上传一直转圈或直接失败',
        a: '上传是浏览器直接请求 api.github.com，连不通就会卡住。先确认本机网络能访问 GitHub，再看登录方式和 Token 是否有效。'
      },
      {
        q: '链接能生成，但图片打不开',
        a: '先确认仓库是 public，再确认文件确实提交成功。jsDelivr 对刚提交的文件可能有缓存延迟，等几分钟或换 GitHub raw 规则试一下。'
      },
      {
        q: '换了域名要重新登录',
        a: '配置、Token 和 OAuth 授权结果都存在浏览器本地存储里，按域名隔离。从 IP:端口 换成正式域名，需要重新授权或重新粘一次 Token。'
      },
      {
        q: '能不能当相册用',
        a: '不建议。GitHub 仓库和 jsDelivr 对单文件大小都有上限，几 MB 的原图偶尔能过，堆多了就会开始出现打不开的图。适合放博客插图、截图、表情包。'
      }
    ]
  },
  {
    key: 'more',
    icon: '📚',
    title: '九、更多资料',
    links: [
      { text: 'Fulei 项目仓库（AGPL-3.0）', url: 'https://github.com/fulei073877/picx' },
      {
        text: '拾光小记：用 Docker 搭一个 Fulei 图床',
        url: 'https://blog.073877.xyz/2026/12/10/Docker-%E6%90%AD%E5%BB%BA-picx-%E5%9B%BE%E5%BA%8A/'
      }
    ]
  }
]
