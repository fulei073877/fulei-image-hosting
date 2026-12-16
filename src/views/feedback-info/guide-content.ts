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
      title: '九、更多资料',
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
      key: 'toolbox',
      icon: '🧰',
      title: '七、工具箱',
      desc: '三個常用小工具，全部在瀏覽器本機處理，圖片不會離開你的電腦。',
      steps: [
        '圖片壓縮：上傳前先壓一遍，體積能明顯下降。',
        '圖片轉 Base64：產生可直接內嵌到 CSS / HTML 的編碼。',
        '圖片浮水印：批次加上文字或圖片浮水印。'
      ]
    },
    {
      key: 'faq',
      icon: '❓',
      title: '八、常見問題',
      qa: [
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
      title: '九、更多資料',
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
      key: 'toolbox',
      icon: '🧰',
      title: '7. Toolbox',
      desc: 'Three small tools that run entirely in your browser. Images never leave your computer.',
      steps: [
        'Compress: shrink images before uploading.',
        'To Base64: produce an encoded string for inline CSS or HTML.',
        'Watermark: add text or image watermarks in bulk.'
      ]
    },
    {
      key: 'faq',
      icon: '❓',
      title: '8. FAQ',
      qa: [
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
      title: '9. More resources',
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
