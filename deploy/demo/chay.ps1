# Chạy MathLab VN trên laptop cho buổi trình diễn, KHÔNG cần Internet.
# Điều kiện: đã chạy chuan-bi.ps1 một lần (hoặc có file mathlab-demo.tar bên cạnh).
#
#   deploy\demo\chay.cmd            khởi động và tạo tài khoản mẫu
#   deploy\demo\chay.cmd -Dung      tắt hệ thống (dữ liệu vẫn giữ lại)
#   deploy\demo\chay.cmd -Cong 8000 dùng cổng khác nếu 5173 đang bận
#
# Hướng dẫn đầy đủ: docs/trinh-dien-offline.md

param(
    [int]$Cong = 5173,
    [switch]$Dung
)

$ErrorActionPreference = 'Stop'
$goc = Resolve-Path (Join-Path $PSScriptRoot '..\..')
$goi = Join-Path $PSScriptRoot 'mathlab-demo.tar'
$compose = @('-f', (Join-Path $goc 'docker-compose.yml'), '-f', (Join-Path $PSScriptRoot 'docker-compose.demo.yml'), '--profile', 'full')

# Tài khoản mẫu CHỈ dùng cho buổi trình diễn. Không tạo bài nộp hay kết quả nào:
# số liệu thực nghiệm sư phạm phải lấy từ học sinh thật.
$matKhau = 'TrinhDien-2026'
$giaoVien = @{ email = 'giaovien@demo.mathlab.vn'; fullName = 'Cô giáo trình diễn' }
$hocSinh = 1..3 | ForEach-Object { @{ email = "hocsinh$_@demo.mathlab.vn"; fullName = "Học sinh trình diễn $_" } }
$tenLop = 'Lớp trình diễn'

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

if ($Dung) {
    Chay (@('compose') + $compose + @('down'))
    Write-Host 'Đã tắt MathLab VN. Dữ liệu vẫn còn, lần sau chạy lại là thấy.' -ForegroundColor Green
    return
}

# 1. Có đủ ảnh Docker chưa? Thiếu thì nạp từ gói .tar, tuyệt đối không tải từ mạng.
$canCo = 'mathlab-backend:demo', 'mathlab-frontend:demo', 'postgres:16-alpine', 'redis:7-alpine'
function CoAnh([string]$ten) {
    $ErrorActionPreference = 'Continue'
    return [bool](docker images -q $ten 2>$null)
}
$thieu = $canCo | Where-Object { -not (CoAnh $_) }
if ($thieu) {
    if (-not (Test-Path $goi)) {
        throw "Thiếu ảnh Docker: $($thieu -join ', '). Hãy chạy chuan-bi.ps1 khi có mạng, hoặc chép mathlab-demo.tar vào $PSScriptRoot."
    }
    Write-Host 'Nạp ảnh Docker từ mathlab-demo.tar (khoảng 1 phút)...' -ForegroundColor Cyan
    Chay @('load', '-i', $goi)
}

# 2. Tìm địa chỉ IP của laptop trong mạng wifi để điện thoại truy cập.
# Bỏ qua card ảo của Docker/WSL/Hyper-V (vEthernet) và địa chỉ tự cấp 169.254.x.x.
# Card có cổng mặc định (gateway) được xếp lên đầu vì đó gần như chắc chắn là wifi đang dùng.
$ip = @(Get-NetIPConfiguration |
    Where-Object { $_.NetAdapter.Status -eq 'Up' -and $_.InterfaceAlias -notmatch 'vEthernet|WSL|Docker|Loopback|VirtualBox|VMware' } |
    Sort-Object { -not $_.IPv4DefaultGateway } |
    ForEach-Object { $_.IPv4Address.IPAddress } |
    Where-Object { $_ -and $_ -notlike '169.254.*' } |
    Select-Object -Unique)

# Máy chủ chỉ cho các nguồn này mở WebSocket trình chiếu, nên phải liệt kê cả địa chỉ wifi.
$nguon = @("http://localhost:$Cong") + ($ip | ForEach-Object { "http://${_}:$Cong" })
$env:MATHLAB_ALLOWED_ORIGINS = $nguon -join ','
$env:MATHLAB_WEB_PORT = "$Cong"

# 3. Khởi động. --no-build và --pull never bảo đảm Docker không đòi mạng.
Write-Host 'Khởi động MathLab VN (lần đầu khoảng 1 phút)...' -ForegroundColor Cyan
Chay (@('compose') + $compose + @('up', '-d', '--no-build', '--pull', 'never'))

$web = "http://localhost:$Cong"
$hetHan = (Get-Date).AddMinutes(3)
while ($true) {
    try {
        Invoke-WebRequest "$web/api/auth/me" -UseBasicParsing -TimeoutSec 5 | Out-Null
        break
    } catch {
        # 401 nghĩa là trang web và máy chủ đều đã sẵn sàng, chỉ là chưa đăng nhập.
        $r = $_.Exception.Response
        if ($r -and [int]$r.StatusCode -eq 401) { break }
    }
    if ((Get-Date) -gt $hetHan) { throw "Sau 3 phút vẫn chưa mở được $web. Xem lỗi bằng: docker logs mathlab-backend" }
    Start-Sleep -Seconds 3
}

# 4. Tạo tài khoản và lớp mẫu. Chạy lại nhiều lần vẫn an toàn: có rồi thì dùng lại.
function Goi([string]$phuongThuc, [string]$duongDan, $duLieu, [string]$token) {
    $tieuDe = @{}
    if ($token) { $tieuDe.Authorization = "Bearer $token" }
    $thamSo = @{ Method = $phuongThuc; Uri = "$web$duongDan"; Headers = $tieuDe; UseBasicParsing = $true }
    if ($null -ne $duLieu) {
        # PowerShell 5.1 mặc định gửi chuỗi theo bảng mã ANSI, làm hỏng tên tiếng Việt.
        $thamSo.Body = [Text.Encoding]::UTF8.GetBytes(($duLieu | ConvertTo-Json -Compress))
        $thamSo.ContentType = 'application/json; charset=utf-8'
    }
    # Máy chủ trả 'application/json' không kèm charset, nên PowerShell 5.1 đọc
    # theo Latin-1 và tên tiếng Việt thành chữ lỗi. Tự giải mã UTF-8 cho chắc.
    $phanHoi = Invoke-WebRequest @thamSo
    $chu = [Text.Encoding]::UTF8.GetString($phanHoi.RawContentStream.ToArray())
    if ($chu) { return $chu | ConvertFrom-Json }
}

function DangNhap($nguoi, [string]$vaiTro) {
    try {
        return (Goi POST '/api/auth/login' @{ email = $nguoi.email; password = $matKhau }).accessToken
    } catch {
        $dangKy = @{ email = $nguoi.email; password = $matKhau; fullName = $nguoi.fullName; role = $vaiTro }
        if ($vaiTro -eq 'TEACHER') { $dangKy.school = 'Trường trình diễn' }
        return (Goi POST '/api/auth/register' $dangKy).accessToken
    }
}

$tokenGv = DangNhap $giaoVien 'TEACHER'
if ((Goi GET '/api/auth/me' $null $tokenGv).role -eq 'STUDENT') {
    # Tài khoản mẫu đã xác thực trên bản offline. Cấp quyền trong database của gói demo.
    $sql = "BEGIN; UPDATE users SET role = 'TEACHER' WHERE email = 'giaovien@demo.mathlab.vn' AND role = 'STUDENT'; DELETE FROM teacher_requests WHERE user_id = (SELECT id FROM users WHERE email = 'giaovien@demo.mathlab.vn'); COMMIT;"
    Chay (@('compose') + $compose + @('exec', '-T', 'db', 'psql', '-U', 'mathlab', '-d', 'mathlab', '-v', 'ON_ERROR_STOP=1', '-c', $sql))
    $tokenGv = DangNhap $giaoVien 'TEACHER'
}
$lop = @(Goi GET '/api/classrooms' $null $tokenGv) | Where-Object { $_.name -eq $tenLop } | Select-Object -First 1
if (-not $lop) { $lop = Goi POST '/api/classrooms' @{ name = $tenLop; grade = 8 } $tokenGv }

foreach ($hs in $hocSinh) {
    $tokenHs = DangNhap $hs 'STUDENT'
    $daVao = @(Goi GET '/api/classrooms' $null $tokenHs) | Where-Object { $_.id -eq $lop.id }
    if (-not $daVao) { Goi POST '/api/classrooms/join' @{ joinCode = $lop.joinCode } $tokenHs | Out-Null }
}

# 5. In hướng dẫn cho người trình diễn.
Write-Host ''
Write-Host '================ MathLab VN đã sẵn sàng ================' -ForegroundColor Green
Write-Host "Trên laptop:   $web"
if ($ip) {
    foreach ($dc in $ip) { Write-Host "Trên điện thoại (cùng wifi): http://${dc}:$Cong" }
} else {
    Write-Host 'Chưa thấy laptop vào wifi nào: điện thoại sẽ chưa truy cập được.' -ForegroundColor Yellow
    Write-Host 'Bật wifi (hoặc điểm phát của điện thoại) rồi chạy lại chay.cmd.' -ForegroundColor Yellow
}
Write-Host ''
Write-Host "Mật khẩu mọi tài khoản: $matKhau"
Write-Host "  Giáo viên: $($giaoVien.email)"
foreach ($hs in $hocSinh) { Write-Host "  Học sinh:  $($hs.email)" }
Write-Host "Lớp: $tenLop, mã vào lớp $($lop.joinCode)"
Write-Host ''
Write-Host 'Tắt khi xong: deploy\demo\chay.cmd -Dung'
