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

export interface GuideContent {
  intro: {
    title: string
    desc: string
    tip: string
  }
  sections: GuideSection[]
}

const APP_INSTALL_URL = 'https://github.com/apps/shiguang-image-hosting/installations/select_target'
const TOKEN_CREATE_URL =
  'https://github.com/settings/tokens/new?scopes=repo&description=shiguang-image-hosting'
const REPO_URL = 'https://github.com/fulei073877/fulei-image-hosting'
const POST_URL =
  'https://blog.073877.xyz/2026/12/10/Docker-%E6%90%AD%E5%BB%BA-picx-%E5%9B%BE%E5%BA%8A/'

const zhCN: GuideContent = {
  intro: {
    title: '拾光图床使用指南',
    desc: '拾光图床是基于 GitHub API 的图床工具。图片不会存在服务器上，而是提交进你自己的 GitHub 仓库，再通过 jsDelivr 这类 CDN 对外提供访问。下面按“登录 → 配置 → 上传 → 管理 → 取链接”的顺序走一遍。',
    tip: '建议把本站加入浏览器收藏夹，下次用直接打开。'
  },
  sections: [
    {
      key: 'login-oauth',
      icon: '🔐',
      title: '一、OAuth 授权登录（需装 GitHub APP）',
      desc: '登录页左侧的「GitHub OAuth 授权登录」走的就是这条，前提是必须先在 GitHub 账号上安装拾光 GitHub APP。没装 App 直接授权，回来也建不了仓库。',
      steps: [
        '先装 App：点登录页下方的「安装拾光 GitHub APP」（或本页末尾的链接），在 GitHub 页面点 Install。',
        '选授权范围：只勾 shiguang-images-hosting 这一个仓库就够用，装到全部仓库也支持，按自己的习惯选。',
        '装完回到本站登录页，点「GitHub OAuth 授权登录」，浏览器跳转到 GitHub 授权页，点 Authorize 确认。',
        '授权成功会自动跳回本站并进入「图床配置」，不需要再粘 Token。',
        '装过 App 之后，登录页「安装拾光 GitHub APP」后面会多出一个绿色对勾，可以用来确认装没装成功。'
      ],
      tips: [
        'OAuth 只是把「你是谁」告诉本站，图片依旧写进你自己的仓库，不经过任何第三方服务器。',
        '点了没反应、或跳转被公司网络拦下，直接用方式二填 Token，功能完全一样。',
        '同一个浏览器换了访问域名（IP:端口 → 正式域名）之后，需要重新授权一次。'
      ],
      links: [{ text: '安装拾光 GitHub APP', url: APP_INSTALL_URL }]
    },
    {
      key: 'login-token',
      icon: '🔑',
      title: '二、Token 登录（需带操作权限）',
      desc: '登录页右侧的「填写 GitHub Token 登录」走的是这条，必须生成具有操作权限（repo）的 Token。权限不够会在建库或上传时直接 403。',
      steps: [
        '打开「创建 GitHub Token」页面（Settings → Developer settings → Personal access tokens → Tokens (classic)），链接里的 scope 已经预选了 repo。',
        'Note 填个好认的名字，例如 shiguang-image-hosting；Expiration 按习惯选，建议 90 天，到期重新生成一次。',
        '权限只勾 repo（整块勾上即可），admin:org、delete_repo 这些一律不用勾。',
        '点页面底部 Generate token，把那串只显示一次的 Token 复制下来，关掉页面就再也看不到了。',
        '回到本站登录页，点「填写 GitHub Token 登录」，把 Token 粘进输入框，回车确认。'
      ],
      tips: [
        '如果仓库属于某个组织，还要去组织的 Settings → Third-party access 给这个 Token 做一次 SSO 授权，否则照样 403。',
        'Token 只存在当前浏览器本地（按域名隔离），不会上传到任何服务器；公用电脑用完记得退出登录并吊销。',
        '漏勾 repo、或用了 fine-grained token 但没给 Contents 的读写权限，都会出现「登录成功、建库失败」。'
      ],
      links: [{ text: '创建 GitHub Token（已预选 repo 权限）', url: TOKEN_CREATE_URL }]
    },
    {
      key: 'config',
      icon: '🗂️',
      title: '三、图床配置：一键配置会替你建好仓库',
      desc: '点完「一键配置」会自动做三件事，不需要自己去 GitHub 手动建库。',
      steps: [
        '在你的 GitHub 账号下创建仓库 shiguang-images-hosting。',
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
      key: 'tool-compress',
      icon: '🗜️',
      title: '七、图片压缩',
      desc: '不限制张数和单张体积的离线压缩，压完体积能明显下降，适合上传前先过一遍。',
      steps: [
        '把图片拖进选图区，或直接粘贴截图。',
        '在「选择图片压缩算法」里挑一种，质量越低体积越小。',
        '点开始压缩，处理完在结果卡片里逐张下载或批量下载。'
      ],
      tips: [
        '截图类图片压太狠文字会发虚，压完放大看一眼再决定要不要降质量。',
        '只是想把图变小，压缩比格式转换更省事；要换扩展名才去格式转换。'
      ]
    },
    {
      key: 'tool-crop',
      icon: '✂️',
      title: '八、图片裁剪',
      desc: '自由裁剪，或直接套 1:1、4:3、16:9 等固定比例，拖动选框即时预览。',
      steps: [
        '选图后在「裁剪比例」里选自由或某个固定比例。',
        '拖动选框移动位置，拖四角改变大小。',
        '点「裁剪并下载」拿到裁好的图。'
      ],
      tips: [
        '选固定比例后宽高比会锁死，怎么拖都不会裁歪。',
        '原图不会被覆盖，裁得不满意重新选一次就行。'
      ]
    },
    {
      key: 'tool-convert',
      icon: '🔄',
      title: '九、格式转换',
      desc: 'PNG、JPG、WebP 互转，可调质量与宽度，全程本地完成。',
      steps: [
        '选图后在「输出格式」里选目标格式。',
        '需要的话改「质量」和「宽度」，宽度留空就是保持原尺寸。',
        '点「开始转换」，完成后下载。'
      ],
      tips: [
        'PNG 转 JPG 会把透明区域填成白色，带透明底的图慎转。',
        '目标格式选成和原图一样、只改宽度，就等于等比缩放。',
        'WebP 体积最小，但很老的系统或软件可能打不开。'
      ]
    },
    {
      key: 'tool-grid',
      icon: '⬜',
      title: '十、九宫格切图',
      desc: '把一张图切成 2×2、3×3、4×4 网格，朋友圈、小红书的九宫格就靠它。',
      steps: [
        '选图后在网格选项里挑 2×2、3×3 或 4×4。',
        '看预览确认切片的顺序和边界。',
        '逐张下载，或一次性批量下载全部切片。'
      ],
      tips: [
        '切之前先用「图片裁剪」把主体挪到正中，拼回去才对得上。',
        '原图不是正方形时边缘会被裁掉，先裁成 1:1 再切最稳。'
      ]
    },
    {
      key: 'tool-mosaic',
      icon: '▩',
      title: '十一、图片打码',
      desc: '马赛克涂抹、矩形打码，还能加文字与箭头标注，用来遮住手机号、地址这类隐私信息。',
      steps: [
        '选图后在上方工具条里选马赛克、矩形、文字或箭头。',
        '按住拖动涂抹，或框选一块区域。',
        '调笔刷大小与强度，满意后下载。'
      ],
      tips: [
        '涂完放大到 100% 检查一遍，边角最容易漏。',
        '打码直接改像素，下载后不可逆，别忘了原始图另存一份。'
      ]
    },
    {
      key: 'tool-watermark',
      icon: '💧',
      title: '十二、图片水印',
      desc: '自定义水印文字、字号、颜色、透明度与位置，给图片加个出处。',
      steps: [
        '选图后输入水印文字。',
        '调字号、颜色、透明度，再选位置（含九宫格位置）。',
        '确认预览后下载。'
      ],
      tips: [
        '浅色底用深色水印、深色底用浅色水印，透明度 30%~50% 最不碍眼。',
        '水印只在当前这张图上生效，换图要重新设一次。'
      ]
    },
    {
      key: 'tool-base64',
      icon: '🔁',
      title: '十三、图片 Base64 互转',
      desc: '图片与 Base64 编码双向互转，纯本地处理，适合做小图标内嵌。',
      steps: [
        '图片转 Base64：选图后自动生成编码，点复制就能粘进 CSS / HTML / Markdown。',
        'Base64 转图片：把编码（可以带 data:image/... 前缀）粘进输入框，预览正常就能下载成图片文件。'
      ],
      tips: [
        'Base64 会让体积涨约三分之一，只适合小图标、小表情，别整张大图内嵌。',
        '提示「这段内容不是有效的 Base64 图片」，通常是编码被截断或粘的不是图片数据。'
      ]
    },
    {
      key: 'tool-markdown',
      icon: '📝',
      title: '十四、Markdown 转图片',
      desc: '把 Markdown 渲染成一张分享长图，支持标题、列表、代码块与图片，左边写右边实时预览。',
      steps: [
        '左侧输入或粘贴 Markdown，右侧立刻出效果（4:6 分栏）。',
        '需要的话在侧栏换背景、调主题。',
        '点导出，把长图存到本地。'
      ],
      tips: [
        '代码块标上语言，导出才有语法高亮。',
        '文中的外链图片必须公网可访问，否则导出来是空白。'
      ]
    },
    {
      key: 'faq',
      icon: '❓',
      title: '十五、常见问题',
      qa: [
        {
          q: '工具箱会消耗图床流量或上传图片吗',
          a: '不会。八个小工具全部在浏览器本地用 Canvas 处理，图片不会发到任何服务器，也不占用 GitHub 仓库和 jsDelivr 流量。只有你主动去「上传图片」页才会写进仓库。'
        },
        {
          q: 'OAuth 授权完，页面还提示没装 GitHub APP',
          a: '多半是 App 装到了另一个 GitHub 账号，或者装在组织上但没勾到目标仓库。重新点「安装拾光 GitHub APP」，在仓库选择里勾上 shiguang-images-hosting 再回来授权。'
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
      title: '十六、更多资料',
      links: [
        { text: '拾光项目仓库（AGPL-3.0）', url: REPO_URL },
        { text: '拾光小记：用 Docker 搭一个 拾光图床', url: POST_URL }
      ]
    }
  ]
}

const zhTW: GuideContent = {
  intro: {
    title: '拾光圖床使用指南',
    desc: '拾光圖床是基於 GitHub API 的圖床工具。圖片不會存在伺服器上，而是提交進你自己的 GitHub 倉庫，再透過 jsDelivr 這類 CDN 對外提供存取。下面按「登入 → 設定 → 上傳 → 管理 → 取連結」的順序走一遍。',
    tip: '建議把本站加入瀏覽器書籤，下次使用直接開啟。'
  },
  sections: [
    {
      key: 'login-oauth',
      icon: '🔐',
      title: '一、OAuth 授權登入（需安裝 GitHub APP）',
      desc: '登入頁左側的「GitHub OAuth 授權登入」走的就是這條，前提是必須先在 GitHub 帳號上安裝 拾光 GitHub APP。沒裝 App 直接授權，回來也建不了倉庫。',
      steps: [
        '先裝 App：點登入頁下方的「安裝 拾光 GitHub APP」（或本頁末尾的連結），在 GitHub 頁面點 Install。',
        '選授權範圍：只勾 shiguang-images-hosting 這一個倉庫就夠用，裝到全部倉庫也支援，按自己的習慣選。',
        '裝完回到本站登入頁，點「GitHub OAuth 授權登入」，瀏覽器跳轉到 GitHub 授權頁，點 Authorize 確認。',
        '授權成功會自動跳回本站並進入「圖床設定」，不需要再貼 Token。',
        '裝過 App 之後，登入頁「安裝 拾光 GitHub APP」後面會多出一個綠色勾勾，可以用來確認裝沒裝成功。'
      ],
      tips: [
        'OAuth 只是把「你是誰」告訴本站，圖片依舊寫進你自己的倉庫，不經過任何第三方伺服器。',
        '點了沒反應、或跳轉被公司網路攔下，直接用方式二填 Token，功能完全一樣。',
        '同一個瀏覽器換了存取網域（IP:連接埠 → 正式網域）之後，需要重新授權一次。'
      ],
      links: [{ text: '安裝 拾光 GitHub APP', url: APP_INSTALL_URL }]
    },
    {
      key: 'login-token',
      icon: '🔑',
      title: '二、Token 登入（需帶操作權限）',
      desc: '登入頁右側的「填寫 GitHub Token 登入」走的是這條，必須產生具有操作權限（repo）的 Token。權限不夠會在建立倉庫或上傳時直接 403。',
      steps: [
        '開啟「建立 GitHub Token」頁面（Settings → Developer settings → Personal access tokens → Tokens (classic)），連結裡的 scope 已經預選了 repo。',
        'Note 填個好認的名字，例如 shiguang-image-hosting；Expiration 按習慣選，建議 90 天，到期重新產生一次。',
        '權限只勾 repo（整塊勾上即可），admin:org、delete_repo 這些一律不用勾。',
        '點頁面底部 Generate token，把那串只顯示一次的 Token 複製下來，關掉頁面就再也看不到了。',
        '回到本站登入頁，點「填寫 GitHub Token 登入」，把 Token 貼進輸入框，按 Enter 確認。'
      ],
      tips: [
        '如果倉庫屬於某個組織，還要去組織的 Settings → Third-party access 給這個 Token 做一次 SSO 授權，否則照樣 403。',
        'Token 只存在目前瀏覽器本機（按網域隔離），不會上傳到任何伺服器；公用電腦用完記得登出並撤銷。',
        '漏勾 repo、或用了 fine-grained token 但沒給 Contents 的讀寫權限，都會出現「登入成功、建立倉庫失敗」。'
      ],
      links: [{ text: '建立 GitHub Token（已預選 repo 權限）', url: TOKEN_CREATE_URL }]
    },
    {
      key: 'config',
      icon: '🗂️',
      title: '三、圖床設定：一鍵設定會替你建好倉庫',
      desc: '點完「一鍵設定」會自動做三件事，不需要自己去 GitHub 手動建立倉庫。',
      steps: [
        '在你的 GitHub 帳號下建立倉庫 shiguang-images-hosting。',
        '建立分支 master。',
        '把倉庫、分支、目錄寫進圖床設定，設定完成後直接進上傳頁。'
      ],
      tips: [
        'v3.0 起不再支援自由選擇倉庫和分支，統一使用內建的這套；想換倉庫名要用圖片遷移功能搬過去。',
        '倉庫必須是 public。設成 private 之後 CDN 是匿名抓取的，所有圖片連結都會 404。'
      ]
    },
    {
      key: 'upload',
      icon: '⬆️',
      title: '四、上傳圖片',
      steps: [
        '把圖片拖進上傳區，或按 Ctrl + V 直接貼上截圖，也可以點選本機檔案。',
        '按 Ctrl + S 開始上傳，每張圖的進度和結果會顯示在卡片上。',
        '上傳完成後，圖片連結會自動複製進剪貼簿，直接貼到 Markdown 裡即可。'
      ],
      tips: [
        '上傳前可以重新命名、雜湊化（避免中文名和重名，也防止路徑裡出現空格）、加上統一前綴。',
        '預設開啟「上傳前自動壓縮」，建議保留：每傳一張圖就是一次 commit，不壓縮歷史和體積都漲得很快。',
        '配合多層目錄按年月分（例如 2026/12/），以後翻圖省事很多。'
      ]
    },
    {
      key: 'management',
      icon: '🖼️',
      title: '五、圖床管理',
      steps: ['在左側選目錄，右側看該目錄下的圖片。', '勾選多張可批次刪除、批次複製圖片連結。'],
      tips: [
        '刪除是直接提交到 GitHub 倉庫的，刪錯了要去倉庫的提交歷史裡找回。',
        '剛上傳完如果清單沒刷新，切一下目錄或重新整理頁面即可。'
      ]
    },
    {
      key: 'link',
      icon: '🔗',
      title: '六、圖片連結格式與 CDN 線路',
      desc: '拿到的連結長什麼樣、走哪條 CDN，都可以在「圖床設定」裡改。',
      steps: [
        '連結格式可切換 Markdown / HTML / BBCode，寫 Hexo 部落格用 Markdown 最省事。',
        '連結規則可選 GitHub raw、GitHub Pages、jsDelivr、Statically，也可以設定自訂規則。'
      ],
      tips: [
        '台灣、香港與中國大陸存取首推 jsDelivr，和 GitHub raw 相比速度差別肉眼可見。',
        '換規則只影響之後複製的連結，已經貼出去的舊連結不會變。'
      ]
    },
    {
      key: 'tool-compress',
      icon: '🗜️',
      title: '七、圖片壓縮',
      desc: '不限制張數與單張體積的離線壓縮，壓完體積能明顯下降，適合上傳前先過一遍。',
      steps: [
        '把圖片拖進選圖區，或直接貼上截圖。',
        '在「選擇圖片壓縮演算法」裡挑一種，品質越低體積越小。',
        '點開始壓縮，處理完在結果卡片裡逐張下載或批次下載。'
      ],
      tips: [
        '截圖類圖片壓太狠文字會發虛，壓完放大看一眼再決定要不要降品質。',
        '只是想把圖變小，壓縮比格式轉換更省事；要換副檔名才去格式轉換。'
      ]
    },
    {
      key: 'tool-crop',
      icon: '✂️',
      title: '八、圖片裁剪',
      desc: '自由裁剪，或直接套 1:1、4:3、16:9 等固定比例，拖動選框即時預覽。',
      steps: [
        '選圖後在「裁剪比例」裡選自由或某個固定比例。',
        '拖動選框移動位置，拖四角改變大小。',
        '點「裁剪並下載」拿到裁好的圖。'
      ],
      tips: [
        '選固定比例後寬高比會鎖死，怎麼拖都不會裁歪。',
        '原圖不會被覆蓋，裁得不滿意重新選一次就行。'
      ]
    },
    {
      key: 'tool-convert',
      icon: '🔄',
      title: '九、格式轉換',
      desc: 'PNG、JPG、WebP 互轉，可調品質與寬度，全程本機完成。',
      steps: [
        '選圖後在「輸出格式」裡選目標格式。',
        '需要的話改「品質」和「寬度」，寬度留空就是保持原尺寸。',
        '點「開始轉換」，完成後下載。'
      ],
      tips: [
        'PNG 轉 JPG 會把透明區域填成白色，帶透明底的圖慎轉。',
        '目標格式選成和原圖一樣、只改寬度，就等於等比縮放。',
        'WebP 體積最小，但很舊的系統或軟體可能打不開。'
      ]
    },
    {
      key: 'tool-grid',
      icon: '⬜',
      title: '十、九宮格切圖',
      desc: '把一張圖切成 2×2、3×3、4×4 網格，朋友圈、小紅書的九宮格就靠它。',
      steps: [
        '選圖後在網格選項裡挑 2×2、3×3 或 4×4。',
        '看預覽確認切片的順序與邊界。',
        '逐張下載，或一次批次下載全部切片。'
      ],
      tips: [
        '切之前先用「圖片裁剪」把主體挪到正中，拼回去才對得上。',
        '原圖不是正方形時邊緣會被裁掉，先裁成 1:1 再切最穩。'
      ]
    },
    {
      key: 'tool-mosaic',
      icon: '▩',
      title: '十一、圖片打碼',
      desc: '馬賽克塗抹、矩形打碼，還能加文字與箭頭標註，用來遮住手機號、地址這類隱私資訊。',
      steps: [
        '選圖後在上方工具列選馬賽克、矩形、文字或箭頭。',
        '按住拖動塗抹，或框選一塊區域。',
        '調筆刷大小與強度，滿意後下載。'
      ],
      tips: [
        '塗完放大到 100% 檢查一遍，邊角最容易漏。',
        '打碼直接改像素，下載後不可逆，別忘了原始圖另存一份。'
      ]
    },
    {
      key: 'tool-watermark',
      icon: '💧',
      title: '十二、圖片浮水印',
      desc: '自訂浮水印文字、字級、顏色、透明度與位置，給圖片加個出處。',
      steps: [
        '選圖後輸入浮水印文字。',
        '調字級、顏色、透明度，再選位置（含九宮格位置）。',
        '確認預覽後下載。'
      ],
      tips: [
        '淺色底用深色浮水印、深色底用淺色浮水印，透明度 30%~50% 最不礙眼。',
        '浮水印只在當前這張圖上生效，換圖要重新設一次。'
      ]
    },
    {
      key: 'tool-base64',
      icon: '🔁',
      title: '十三、圖片 Base64 互轉',
      desc: '圖片與 Base64 編碼雙向互轉，純本機處理，適合做小圖示內嵌。',
      steps: [
        '圖片轉 Base64：選圖後自動產生編碼，點複製就能貼進 CSS / HTML / Markdown。',
        'Base64 轉圖片：把編碼（可以帶 data:image/... 前綴）貼進輸入框，預覽正常就能下載成圖片檔。'
      ],
      tips: [
        'Base64 會讓體積漲約三分之一，只適合小圖示、小表情，別整張大圖內嵌。',
        '提示「這段內容不是有效的 Base64 圖片」，通常是編碼被截斷或貼的不是圖片資料。'
      ]
    },
    {
      key: 'tool-markdown',
      icon: '📝',
      title: '十四、Markdown 轉圖片',
      desc: '把 Markdown 渲染成一張分享長圖，支援標題、清單、程式碼區塊與圖片，左邊寫右邊即時預覽。',
      steps: [
        '左側輸入或貼上 Markdown，右側立刻出效果（4:6 分欄）。',
        '需要的話在側欄換背景、調主題。',
        '點匯出，把長圖存到本機。'
      ],
      tips: [
        '程式碼區塊標上語言，匯出才有語法高亮。',
        '文中的外連圖片必須公開可存取，否則匯出來是空白。'
      ]
    },
    {
      key: 'faq',
      icon: '❓',
      title: '十五、常見問題',
      qa: [
        {
          q: '工具箱會消耗圖床流量或上傳圖片嗎',
          a: '不會。八個小工具全部在瀏覽器本機用 Canvas 處理，圖片不會送到任何伺服器，也不佔用 GitHub 倉庫和 jsDelivr 流量。只有你主動去「上傳圖片」頁才會寫進倉庫。'
        },
        {
          q: 'OAuth 授權完，頁面還提示沒裝 GitHub APP',
          a: '多半是 App 裝到了另一個 GitHub 帳號，或者裝在組織上但沒勾到目標倉庫。重新點「安裝 拾光 GitHub APP」，在倉庫選擇裡勾上 shiguang-images-hosting 再回來授權。'
        },
        {
          q: 'Token 明明勾了 repo，還是 403',
          a: '三種常見原因：倉庫屬於組織但沒做 SSO 授權；Token 已過期；用了 fine-grained token 卻沒給 Contents 讀寫權限。換一個 classic token、整塊勾 repo 最省事。'
        },
        {
          q: '上傳一直轉圈或直接失敗',
          a: '上傳是瀏覽器直接請求 api.github.com，連不通就會卡住。先確認本機網路能存取 GitHub，再看登入方式和 Token 是否有效。'
        },
        {
          q: '連結能產生，但圖片打不開',
          a: '先確認倉庫是 public，再確認檔案確實提交成功。jsDelivr 對剛提交的檔案可能有快取延遲，等幾分鐘或換 GitHub raw 規則試一下。'
        },
        {
          q: '換了網域要重新登入',
          a: '設定、Token 和 OAuth 授權結果都存在瀏覽器本機儲存裡，按網域隔離。從 IP:連接埠 換成正式網域，需要重新授權或重新貼一次 Token。'
        },
        {
          q: '能不能當相簿用',
          a: '不建議。GitHub 倉庫和 jsDelivr 對單檔大小都有上限，幾 MB 的原圖偶爾能過，堆多了就會開始出現打不開的圖。適合放部落格插圖、截圖、表情包。'
        }
      ]
    },
    {
      key: 'more',
      icon: '📚',
      title: '十六、更多資料',
      links: [
        { text: '拾光專案倉庫（AGPL-3.0）', url: REPO_URL },
        { text: '拾光小記：用 Docker 架一個 拾光圖床', url: POST_URL }
      ]
    }
  ]
}

const en: GuideContent = {
  intro: {
    title: 'Shiguang Image Hosting Guide',
    desc: 'Shiguang Image Hosting is a GitHub API based image host. Images are never stored on a server: they are committed to your own GitHub repository and served through a CDN such as jsDelivr. The steps below follow one pass of sign in, configure, upload, manage and copy links.',
    tip: 'Bookmark this site so you can open it next time in one click.'
  },
  sections: [
    {
      key: 'login-oauth',
      icon: '🔐',
      title: '1. OAuth sign in (requires the GitHub App)',
      desc: 'This is the “GitHub OAuth” button on the left of the login page. It requires the Shiguang GitHub App to be installed on your GitHub account first; authorizing without the App cannot create a repository.',
      steps: [
        'Install the App: click “Install Shiguang GitHub APP” at the bottom of the login page (or the link at the end of this page), then click Install on GitHub.',
        'Pick the scope: ticking only shiguang-images-hosting is enough, but all repositories also works. Choose what you prefer.',
        'Back on the login page, click “GitHub OAuth” and confirm with Authorize on GitHub.',
        'You are sent back to this site and land on the repository setup page. No token to paste.',
        'Once the App is installed, a green check appears after “Install Shiguang GitHub APP” on the login page.'
      ],
      tips: [
        'OAuth only tells this site who you are. Images still go into your own repository and never touch a third-party server.',
        'If nothing happens or your company network blocks the redirect, use the token method below. It has the same features.',
        'Changing the site domain in the same browser (IP:port to a real domain) requires authorizing again.'
      ],
      links: [{ text: 'Install Shiguang GitHub APP', url: APP_INSTALL_URL }]
    },
    {
      key: 'login-token',
      icon: '🔑',
      title: '2. Token sign in (needs repo scope)',
      desc: 'This is the “GitHub Token” button on the right of the login page. The token must carry the repo scope, otherwise creating a repository or uploading returns 403.',
      steps: [
        'Open the token creation page (Settings → Developer settings → Personal access tokens → Tokens (classic)). The link already preselects the repo scope.',
        'Give it a recognizable note such as shiguang-image-hosting, and pick an expiration. 90 days is a good default; regenerate when it expires.',
        'Tick only repo (the whole block). Leave admin:org and delete_repo unchecked.',
        'Click Generate token at the bottom of the page and copy the value. It is shown only once.',
        'Back on the login page, click “GitHub Token”, paste it into the input and press Enter.'
      ],
      tips: [
        'If the repository belongs to an organization, authorize the token for SSO under the organization Settings → Third-party access, or you still get 403.',
        'The token lives only in this browser local storage (isolated per domain) and is never uploaded. On a shared machine, sign out and revoke it afterwards.',
        'Forgetting the repo scope, or using a fine-grained token without Contents read and write, produces “login succeeded but repository creation failed”.'
      ],
      links: [{ text: 'Create a GitHub Token (repo preselected)', url: TOKEN_CREATE_URL }]
    },
    {
      key: 'config',
      icon: '🗂️',
      title: '3. Repository setup: one click creates everything',
      desc: 'One click does three things, so you never create the repository by hand.',
      steps: [
        'Create the repository shiguang-images-hosting under your GitHub account.',
        'Create the master branch.',
        'Write repository, branch and directory into the settings and continue to upload.'
      ],
      tips: [
        'Since v3.0 the repository and branch are fixed. To use another repository name, migrate the images with the migration tool.',
        'The repository must be public. A private repository breaks every image link because the CDN fetches anonymously.'
      ]
    },
    {
      key: 'upload',
      icon: '⬆️',
      title: '4. Uploading images',
      steps: [
        'Drag images into the drop area, paste a screenshot with Ctrl + V, or pick local files.',
        'Press Ctrl + S to start. Progress and results appear on each card.',
        'When done, the image link is copied to your clipboard ready for Markdown.'
      ],
      tips: [
        'Before uploading you can rename, hash the file name (avoids Chinese characters, duplicates and spaces in the path) and add a common prefix.',
        '“Compress before upload” is on by default and worth keeping: every image is a commit, and history grows fast without it.',
        'Split files into year and month folders (for example 2026/12/). Finding an image later becomes much easier.'
      ]
    },
    {
      key: 'management',
      icon: '🖼️',
      title: '5. Managing images',
      steps: [
        'Pick a folder on the left and browse its images on the right.',
        'Select several images to delete them or copy their links in bulk.'
      ],
      tips: [
        'Deleting commits to the GitHub repository directly. A wrong delete must be recovered from the repository commit history.',
        'If the list looks stale right after uploading, switch folders or reload the page.'
      ]
    },
    {
      key: 'link',
      icon: '🔗',
      title: '6. Link formats and CDN routes',
      desc: 'Both the link format and the CDN route are configurable on the settings page.',
      steps: [
        'Formats: Markdown, HTML and BBCode. Markdown is the easiest for a Hexo blog.',
        'Routes: GitHub raw, GitHub Pages, jsDelivr, Statically, or a custom rule.'
      ],
      tips: [
        'jsDelivr is the fastest of the built-in routes for readers in mainland China.',
        'Switching the rule only affects links you copy afterwards. Old links keep working.'
      ]
    },
    {
      key: 'tool-compress',
      icon: '🗜️',
      title: '7. Compress',
      desc: 'Offline compression with no limit on count or file size. Compress before uploading to cut down repo growth.',
      steps: [
        'Drop images into the picker, or paste a screenshot.',
        'Pick an algorithm under “Choose a compression algorithm”; lower quality means a smaller file.',
        'Start compression, then download each result or grab them all at once.'
      ],
      tips: [
        'Screenshots with text look mushy when pushed too far, so zoom in after compressing.',
        'Compress is the fastest way to shrink a file; switch to Convert only when you need a different extension.'
      ]
    },
    {
      key: 'tool-crop',
      icon: '✂️',
      title: '8. Crop',
      desc: 'Crop freely, or lock to 1:1, 4:3, 16:9 and other ratios with a live preview while you drag.',
      steps: [
        'Pick an image, then choose free mode or a fixed ratio.',
        'Drag inside the box to move it, drag a corner to resize.',
        'Click “Crop and download” to save the result.'
      ],
      tips: [
        'A fixed ratio locks the aspect ratio, so the crop can never come out skewed.',
        'The original file is untouched — just pick the image again if you crop badly.'
      ]
    },
    {
      key: 'tool-convert',
      icon: '🔄',
      title: '9. Format conversion',
      desc: 'Convert between PNG, JPG and WebP with adjustable quality and width, all locally.',
      steps: [
        'Pick an image, then choose the target format under “Output format”.',
        'Adjust quality and width if needed; leaving width empty keeps the original size.',
        'Click “Start conversion”, then download.'
      ],
      tips: [
        'PNG to JPG fills transparent areas with white, so be careful with logos.',
        'Keeping the same format and only changing width is a plain resize.',
        'WebP is the smallest, but very old systems may not open it.'
      ]
    },
    {
      key: 'tool-grid',
      icon: '⬜',
      title: '10. Grid split',
      desc: 'Slice one image into a 2×2, 3×3 or 4×4 grid — the usual way to post a nine-tile set.',
      steps: [
        'Pick an image, then choose 2×2, 3×3 or 4×4.',
        'Check the preview to confirm tile order and edges.',
        'Download tiles one by one, or grab them all at once.'
      ],
      tips: [
        'Crop the subject to the centre first, otherwise the tiles will not line up when reassembled.',
        'A non-square source loses its edges; crop to 1:1 before splitting.'
      ]
    },
    {
      key: 'tool-mosaic',
      icon: '▩',
      title: '11. Blur and annotate',
      desc: 'Mosaic brush, rectangular blur, plus text and arrow annotations — handy for hiding phone numbers or addresses.',
      steps: [
        'Pick an image, then choose mosaic, rectangle, text or arrow in the toolbar.',
        'Drag to paint, or drag out a rectangle.',
        'Tune brush size and strength, then download.'
      ],
      tips: [
        'Zoom to 100% afterwards — edges are where leaks happen.',
        'Blurring rewrites pixels and cannot be undone, so keep the original file.'
      ]
    },
    {
      key: 'tool-watermark',
      icon: '💧',
      title: '12. Watermark',
      desc: 'Custom watermark text with your own size, colour, opacity and position.',
      steps: [
        'Pick an image and type the watermark text.',
        'Adjust size, colour and opacity, then pick a position (nine anchors available).',
        'Check the preview and download.'
      ],
      tips: [
        'Dark watermark on light images and vice versa; 30–50% opacity is usually invisible enough.',
        'The watermark applies to the current image only — set it again for the next one.'
      ]
    },
    {
      key: 'tool-base64',
      icon: '🔁',
      title: '13. Image ↔ Base64',
      desc: 'Two-way conversion between images and Base64 strings, processed locally. Best for inlining small icons.',
      steps: [
        'Image to Base64: pick an image and the string is generated; copy it into CSS, HTML or Markdown.',
        'Base64 to image: paste the string (a data:image/... prefix is fine), and download the preview as a file.'
      ],
      tips: [
        'Base64 grows a file by roughly a third, so keep it to small icons and emoji.',
        '“This is not valid Base64 image data” usually means the string was truncated.'
      ]
    },
    {
      key: 'tool-markdown',
      icon: '📝',
      title: '14. Markdown to image',
      desc: 'Render Markdown into a shareable long image, with headings, lists, code blocks and images, previewing live as you type.',
      steps: [
        'Type or paste Markdown on the left; the right pane renders it instantly (4:6 split).',
        'Change the background or theme from the side panel if you like.',
        'Export to save the long image locally.'
      ],
      tips: [
        'Tag code blocks with a language to get syntax highlighting in the export.',
        'Linked images must be publicly reachable, otherwise they export as blank.'
      ]
    },
    {
      key: 'faq',
      icon: '❓',
      title: '15. FAQ',
      qa: [
        {
          q: 'Do the toolbox tools use up hosting traffic or upload anything',
          a: 'No. All eight tools run locally with Canvas; images never reach a server and never consume repository or jsDelivr traffic. Only the Upload page writes into your repository.'
        },
        {
          q: 'After authorizing, the page still says the GitHub App is missing',
          a: 'Usually the App was installed on a different account, or on an organization without the target repository ticked. Click “Install Shiguang GitHub APP” again, tick shiguang-images-hosting and authorize once more.'
        },
        {
          q: 'The token has repo scope but uploads still return 403',
          a: 'Three common causes: the repository belongs to an organization without SSO authorization, the token expired, or a fine-grained token lacks Contents read and write. A classic token with the whole repo block ticked is the simplest fix.'
        },
        {
          q: 'Uploads spin forever or fail immediately',
          a: 'Uploads call api.github.com straight from the browser. If that host is unreachable the request hangs. Check GitHub connectivity first, then the sign-in method and token.'
        },
        {
          q: 'Links are generated but images do not open',
          a: 'Confirm the repository is public and the file was really committed. A freshly committed file may take a few minutes to appear on jsDelivr; switching to GitHub raw helps meanwhile.'
        },
        {
          q: 'Signing in again after changing the domain',
          a: 'Settings, token and OAuth results are stored in browser local storage per domain. Moving from IP:port to a real domain means authorizing or pasting the token again.'
        },
        {
          q: 'Can I use it as a photo album',
          a: 'Not recommended. GitHub repositories and jsDelivr cap single file size, and large originals start failing as the repository grows. It suits blog images, screenshots and stickers.'
        }
      ]
    },
    {
      key: 'more',
      icon: '📚',
      title: '16. More resources',
      links: [
        { text: 'Shiguang repository (AGPL-3.0)', url: REPO_URL },
        { text: 'Shiguang Notes: hosting Shiguang with Docker', url: POST_URL }
      ]
    }
  ]
}

export const guideContentMap: Record<string, GuideContent> = {
  'zh-CN': zhCN,
  'zh-TW': zhTW,
  en
}

export const getGuideContent = (locale: string): GuideContent =>
  guideContentMap[locale] || guideContentMap['zh-CN']
