# 一键更新 lx-merge
# 用法：.\update.ps1            拉最新子源 + 健康过滤 + 重建
#       .\update.ps1 -Offline   只用本地子源，不联网
#       .\update.ps1 -All       不过滤健康状态，全打
param(
  [switch]$Offline,
  [switch]$All
)

$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot

Write-Host ''
Write-Host '=== lx-merge 更新 ===' -ForegroundColor Cyan

$args = @('build.js')
if ($Offline) { $args += '--offline' }
if ($All)     { $args += '--all' }

node @args
if ($LASTEXITCODE -ne 0) {
  Write-Host ''
  Write-Host '构建失败，看上面的报错。' -ForegroundColor Red
  exit $LASTEXITCODE
}

Write-Host ''
Write-Host '下一步：' -ForegroundColor Yellow
Write-Host '  1. 打开洛雪 → 设置 → 音乐来源 → 自定义源管理'
Write-Host '  2. 找到「四平台 Hi-Res 合并音源」→ 重新导入 → 选 dist\lx-merge.js'
Write-Host '  3. 确认列表里是勾选启用状态'
Write-Host ''
Write-Host ('产物：' + (Resolve-Path 'dist\lx-merge.js').Path) -ForegroundColor Green
