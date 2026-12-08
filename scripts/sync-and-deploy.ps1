param(
  [switch]$NoPush
)

# 每天把三平台的新内容同步进 data/channels.json，构建并推送。
# 头条不需要登录；抖音需要 channels.json 里有 profileUrl；公众号目前只刷新手工指定的最新一篇。

$ErrorActionPreference = 'Continue'

$Root = 'C:\Users\15449\Desktop\个人博客'
$Node = 'C:\Users\15449\AppData\Local\Programs\DeepSeek Harness\resources\runtime\primary-runtime\dependencies\node\bin\node.exe'
$Git = 'C:\Program Files\Git\cmd\git.exe'
$Log = Join-Path $Root 'scripts\sync.log'

function Write-Log($Message) {
  $line = '{0} {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $Message
  Write-Host $line
  Add-Content -LiteralPath $Log -Value $line -Encoding utf8
}

function Invoke-Push {
  if ($NoPush) {
    Write-Log 'NoPush：跳过推送'
    return $true
  }
  for ($i = 1; $i -le 3; $i++) {
    Write-Log ("推送第 {0} 次" -f $i)
    & $Git -C $Root -c http.version=HTTP/1.1 push origin main 2>&1 |
      Tee-Object -FilePath $Log -Append | Out-Host
    if ($LASTEXITCODE -eq 0) {
      Write-Log '推送成功'
      return $true
    }
    Start-Sleep -Seconds 20
  }
  Write-Log '推送失败，提交留在本地，下次再推'
  return $false
}

Push-Location -LiteralPath $Root
try {
  Write-Log '开始同步'

  # 上次没推成功的提交，先补推
  $ahead = & $Git rev-list --count 'origin/main..HEAD' 2>$null
  if ($ahead -and [int]$ahead -gt 0) {
    Write-Log ("本地领先远端 {0} 个提交，先补推" -f $ahead)
    Invoke-Push | Out-Null
  }

  & $Node 'scripts\sync-channels.mjs' 2>&1 |
    Tee-Object -FilePath $Log -Append | Out-Host
  if ($LASTEXITCODE -ne 0) {
    throw ("同步脚本退出码 {0}" -f $LASTEXITCODE)
  }

  $changed = & $Git status --porcelain data/channels.json
  if (-not $changed) {
    Write-Log '内容没有变化，结束'
    exit 0
  }

  Write-Log '生成页面数据'
  $gen = @(
    'gen-modules.mjs',
    'gen-details.mjs',
    'gen-posts.mjs',
    'gen-home.mjs',
    'gen-rss.mjs',
    'gen-status.mjs',
    'gen-images.mjs'
  )
  foreach ($name in $gen) {
    & $Node ("scripts\{0}" -f $name) 2>&1 |
      Tee-Object -FilePath $Log -Append | Out-Host
    if ($LASTEXITCODE -ne 0) {
      throw ("{0} 退出码 {1}" -f $name, $LASTEXITCODE)
    }
  }

  Write-Log '构建站点'
  # 本地预览可能占着 dist 目录，先停掉 4173
  try {
    Get-NetTCPConnection -LocalPort 4173 -State Listen -ErrorAction SilentlyContinue |
      ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }
  } catch { }
  & $Node 'node_modules\vitepress\bin\vitepress.js' build docs 2>&1 |
    Tee-Object -FilePath $Log -Append | Out-Host
  $buildCode = $LASTEXITCODE
  if ($buildCode -ne 0) {
    throw ("vitepress build 退出码 {0}" -f $buildCode)
  }

  & $Git -C $Root add data/channels.json
  & $Git -C $Root commit -m ("chore: 同步三平台内容 {0}" -f (Get-Date -Format 'yyyy-MM-dd')) 2>&1 |
    Tee-Object -FilePath $Log -Append | Out-Host
  if ($LASTEXITCODE -ne 0) {
    throw ("git commit 退出码 {0}" -f $LASTEXITCODE)
  }

  $ok = Invoke-Push
  if (-not $ok) { exit 1 }
  Write-Log '完成'
  exit 0
}
catch {
  Write-Log ("失败：{0}" -f $_)
  exit 1
}
finally {
  Pop-Location
}
