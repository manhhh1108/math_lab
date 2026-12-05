# Chạy MỘT LẦN ở nhà, khi laptop còn Internet.
# Dựng toàn bộ ảnh Docker của MathLab VN rồi đóng thành file mathlab-demo.tar
# để chép sang USB dự phòng. Sau bước này, chay.ps1 không cần mạng nữa.
#
#   powershell -ExecutionPolicy Bypass -File deploy\demo\chuan-bi.ps1

$ErrorActionPreference = 'Stop'
$goc = Resolve-Path (Join-Path $PSScriptRoot '..\..')
$goi = Join-Path $PSScriptRoot 'mathlab-demo.tar'
$compose = @('-f', (Join-Path $goc 'docker-compose.yml'), '-f', (Join-Path $PSScriptRoot 'docker-compose.demo.yml'), '--profile', 'full')

function Chay([string[]]$thamSo) {
    # PowerShell 5.1 coi mọi dòng docker in ra stderr (cảnh báo, thanh tiến trình của
    # docker compose) là lỗi khi đặt Stop. Ở đây chỉ tin vào mã thoát của docker.
    $ErrorActionPreference = 'Continue'
    & docker @thamSo 2>&1 | ForEach-Object { "$_" }
    if ($LASTEXITCODE -ne 0) { throw "Lệnh docker $($thamSo -join ' ') thất bại (mã $LASTEXITCODE)." }
}

function DockerDangChay {
    $ErrorActionPreference = 'Continue'
    docker info *> $null
    return $LASTEXITCODE -eq 0
}

if (-not (DockerDangChay)) { throw 'Docker chưa chạy. Hãy mở Docker Desktop, chờ biểu tượng cá voi hết nhấp nháy rồi chạy lại.' }

Write-Host '1/3  Tải ảnh PostgreSQL và Redis...' -ForegroundColor Cyan
Chay (@('compose') + $compose + @('pull', 'db', 'redis'))

Write-Host '2/3  Dựng ảnh backend và frontend (lần đầu mất 5-10 phút)...' -ForegroundColor Cyan
Chay (@('compose') + $compose + @('build', '--pull'))

Write-Host '3/3  Đóng gói vào mathlab-demo.tar...' -ForegroundColor Cyan
# Chỉ cần các ảnh lúc chạy; ảnh node/maven/nginx dùng lúc dựng đã nằm sẵn bên trong.
Chay @('save', '-o', $goi, 'mathlab-backend:demo', 'mathlab-frontend:demo', 'postgres:16-alpine', 'redis:7-alpine')

$mb = [math]::Round((Get-Item $goi).Length / 1MB)
Write-Host ''
Write-Host "Xong. Gói ảnh: $goi ($mb MB)" -ForegroundColor Green
Write-Host 'Chép file này cùng cả thư mục dự án sang USB để dự phòng.'
Write-Host 'Thử ngay: deploy\demo\chay.cmd'
