#!/usr/bin/env bash
# 部署到阿里云 OSS 静态网站托管
# 依赖：ossutil（https://help.aliyun.com/zh/oss/developer-reference/ossutil）
# 用法：
#   export OSS_BUCKET=your-bucket
#   export OSS_ENDPOINT=oss-cn-beijing.aliyuncs.com
#   bash scripts/deploy-oss.sh
set -euo pipefail

: "${OSS_BUCKET:?请先 export OSS_BUCKET=你的bucket名}"
: "${OSS_ENDPOINT:?请先 export OSS_ENDPOINT=oss-cn-xxx.aliyuncs.com}"

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "==> 构建"
HUSKY=0 pnpm build

echo "==> 上传 dist/ 到 oss://${OSS_BUCKET}/"
ossutil cp -r -f --update "dist/" "oss://${OSS_BUCKET}/" --endpoint "https://${OSS_ENDPOINT}"

echo "==> 修正缓存策略"
ossutil set-meta "oss://${OSS_BUCKET}/index.html" Cache-Control:no-cache -f --endpoint "https://${OSS_ENDPOINT}"
ossutil set-meta "oss://${OSS_BUCKET}/sw.js" Cache-Control:no-cache -f --endpoint "https://${OSS_ENDPOINT}"
ossutil set-meta "oss://${OSS_BUCKET}/assets/" Cache-Control:"public, max-age=31536000, immutable" -r -f --endpoint "https://${OSS_ENDPOINT}"

echo "==> 完成，访问 https://${OSS_BUCKET}.${OSS_ENDPOINT} 或你绑定的自定义域名"
echo "    别忘了在 OSS 控制台开启「静态页面」，默认首页设为 index.html"
