$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
try {
    docker info --format '{{.OSType}}' | Out-Null
    if ($LASTEXITCODE) { throw '请先启动 Docker Desktop 并切换到 Linux 容器，然后重新双击 start.cmd。' }
    if (!(Test-Path -LiteralPath '.env')) {
        $password = [guid]::NewGuid().ToString('N')
        "CAFE_DB_PASSWORD=$password" | Out-File .env -Encoding ascii -NoClobber
    }
    docker compose up -d --build
    if ($LASTEXITCODE) { throw '启动失败。请查看上方 Docker 报错。' }
    $url = 'http://localhost:18080/cafe'
    for ($attempt = 0; $attempt -lt 90; $attempt++) {
        try { $page = Invoke-WebRequest $url -UseBasicParsing -TimeoutSec 3 } catch { Start-Sleep 2; continue }
        if ($page.StatusCode -eq 200) { Start-Process $url; exit 0 }
    }
    throw '页面尚未就绪。在项目目录运行 docker compose logs --tail 80 app db 查看原因。'
} catch { Write-Host $_ -ForegroundColor Red; exit 1 }
