# 一键发布到 GitHub
# 用法：.\publish.ps1
#       .\publish.ps1 -Owner jhr123 -Repo lx-merge
#
# 本机 git 已存有 github 凭据，正常情况下不会让你重新登录。
param(
  [string]$Owner = 'jhr123',
  [string]$Repo  = 'lx-merge-source'
)

$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot

Write-Host ''
Write-Host '=== 发布 lx-merge 到 GitHub ===' -ForegroundColor Cyan

# ---------- 0. 推送工具（带 TLS 后端兜底） ----------
function Invoke-Push {
  param([string[]]$GitArgs)
  $out = & git @GitArgs 2>&1
  if ($LASTEXITCODE -eq 0) { return @{ ok = $true; out = $out } }
  # 有些环境 schannel 取不到凭据，退回 openssl
  if (($out -join ' ') -match 'schannel|SEC_E_NO_CREDENTIALS|SSL certificate') {
    Write-Host '  schannel 失败，改用 openssl 后端重试...' -ForegroundColor Yellow
    $out = & git -c http.sslBackend=openssl @GitArgs 2>&1
    if ($LASTEXITCODE -eq 0) { return @{ ok = $true; out = $out } }
  }
  return @{ ok = $false; out = $out }
}

# ---------- 1. 检查仓库是否存在 ----------
$exists = $false
try {
  Invoke-RestMethod -Uri "https://api.github.com/repos/$Owner/$Repo" `
    -Headers @{ 'User-Agent' = 'lx-merge-publish' } -TimeoutSec 15 | Out-Null
  $exists = $true
} catch {
  $exists = $false
}

if (-not $exists) {
  Write-Host ''
  Write-Host "仓库 $Owner/$Repo 还不存在，需要你点一下创建。" -ForegroundColor Yellow
  Write-Host '  要点：' -ForegroundColor Cyan
  Write-Host '    · Visibility 选 Public（私密仓库洛雪在线导入拉不到）'
  Write-Host '    · 不要勾 Add a README file / .gitignore / license'
  Write-Host ''
  Start-Process "https://github.com/new?name=$Repo&visibility=public"
  Read-Host '建好后按回车继续'
}

# ---------- 2. 配置远端 ----------
$remote = "https://github.com/$Owner/$Repo.git"
git remote remove origin 2>$null | Out-Null
git remote add origin $remote
Write-Host ''
Write-Host "远端：$remote"

# ---------- 3. 推送两个分支 ----------
Write-Host ''
Write-Host '推送 main（源码 + CI 配置）...'
$r1 = Invoke-Push @('push', '-u', 'origin', 'main', '--force')
if (-not $r1.ok) {
  Write-Host ($r1.out -join "`n") -ForegroundColor Red
  throw 'main 推送失败'
}

Write-Host '推送 build（洛雪在线导入用的产物）...'
$r2 = Invoke-Push @('push', 'origin', 'build', '--force')
if (-not $r2.ok) {
  Write-Host ($r2.out -join "`n") -ForegroundColor Red
  throw 'build 推送失败'
}

# ---------- 4. 收尾 ----------
$raw = "https://raw.githubusercontent.com/$Owner/$Repo/build/lx-merge.js"
Write-Host ''
Write-Host '========================================' -ForegroundColor Green
Write-Host ' 发布完成' -ForegroundColor Green
Write-Host '========================================' -ForegroundColor Green
Write-Host ''
Write-Host '洛雪在线导入链接：' -ForegroundColor Yellow
Write-Host "  $raw"
Write-Host ''
Write-Host '国内打不开就加加速前缀：' -ForegroundColor Yellow
Write-Host "  https://gh-proxy.org/raw.githubusercontent.com/$Owner/$Repo/build/lx-merge.js"
Write-Host ''
Write-Host '仓库已带 .github/workflows/build.yml，' -ForegroundColor Cyan
Write-Host '以后每天北京时间 02:30 自动重建并更新 build 分支，不用再管。' -ForegroundColor Cyan
Write-Host ''

