# 部署到阿里云 OSS 静态网站托管（Windows / PowerShell 版）
# 依赖：ossutil.exe 已在 PATH 中
# 用法：
#   $env:OSS_BUCKET="your-bucket"
#   $env:OSS_ENDPOINT="oss-cn-beijing.aliyuncs.com"
#   pwsh -File scripts/deploy-oss.ps1
$ErrorActionPreference = 'Stop'

if (-not $env:OSS_BUCKET) { throw '请先设置 $env:OSS_BUCKET' }
if (-not $env:OSS_ENDPOINT) { throw '请先设置 $env:OSS_ENDPOINT' }

$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$endpoint = "https://$($env:OSS_ENDPOINT)"
$bucket = "oss://$($env:OSS_BUCKET)"

Write-Host '==> 构建'
$env:HUSKY = '0'
corepack pnpm build
if ($LASTEXITCODE -ne 0) { throw '构建失败' }

Write-Host "==> 上传 dist/ 到 $bucket"
ossutil cp -r -f --update dist/ "$bucket/" --endpoint $endpoint
if ($LASTEXITCODE -ne 0) { throw '上传失败' }

Write-Host '==> 修正缓存策略'
ossutil set-meta "$bucket/index.html" 'Cache-Control:no-cache' -f --endpoint $endpoint
ossutil set-meta "$bucket/sw.js" 'Cache-Control:no-cache' -f --endpoint $endpoint
ossutil set-meta "$bucket/assets/" 'Cache-Control:public, max-age=31536000, immutable' -r -f --endpoint $endpoint

Write-Host "==> 完成，访问 https://$($env:OSS_BUCKET).$($env:OSS_ENDPOINT)"
Write-Host '    别忘了在 OSS 控制台开启「静态页面」，默认首页设为 index.html'
