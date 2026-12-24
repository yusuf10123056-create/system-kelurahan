$ErrorActionPreference = "SilentlyContinue"
$host.UI.RawUI.WindowTitle = "Launcher Sistem Kelurahan (Wi-Fi / LAN)"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$serverDir = Join-Path $root "server"
$clientDir = Join-Path $root "client"

function Get-LanIPv4 {
    $candidates = Get-NetIPAddress -AddressFamily IPv4 |
        Where-Object {
            $_.IPAddress -ne "127.0.0.1" -and
            $_.IPAddress -notlike "169.254.*" -and
            $_.InterfaceAlias -notmatch "Loopback|vEthernet|WSL|Docker|VirtualBox|VMware"
        } |
        Sort-Object -Property @{
            Expression = { if ($_.InterfaceAlias -match "Wi-Fi|Wireless|WLAN") { 0 } else { 1 } }
        }, @{
            Expression = { $_.InterfaceMetric }
        }

    if ($candidates) {
        return $candidates[0].IPAddress
    }
    return "IP-TIDAK-TERDETEKSI"
}

function Test-PortOpen([int]$port) {
    $conn = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    return $null -ne $conn
}

$lanIp = Get-LanIPv4
$corsOrigins = "http://localhost:3000,http://127.0.0.1:3000,http://${lanIp}:3000"

Clear-Host
Write-Host "=====================================================" -ForegroundColor Cyan
Write-Host "   SISTEM INFORMASI SATU DATA KELURAHAN (MODE LAN)   " -ForegroundColor Cyan
Write-Host "=====================================================" -ForegroundColor Cyan
Write-Host ""

# 1. Start Server (port 3001)
if (Test-PortOpen 3001) {
    Write-Host "[OK] Server (port 3001) sudah berjalan." -ForegroundColor Yellow
} else {
    Write-Host "[..] Menjalankan Server (Bun + ElysiaJS di port 3001)..." -ForegroundColor Green
    $serverCmd = "Set-Location '$serverDir'; `$host.UI.RawUI.WindowTitle='Kelurahan Server (3001)'; `$env:CORS_ORIGIN='$corsOrigins'; bun run dev"
    Start-Process powershell -ArgumentList "-NoExit", "-ExecutionPolicy", "Bypass", "-Command", $serverCmd
}

# 2. Start Client (port 3000, bind 0.0.0.0 agar bisa diakses lewat Wi-Fi)
if (Test-PortOpen 3000) {
    Write-Host "[OK] Client (port 3000) sudah berjalan." -ForegroundColor Yellow
} else {
    Write-Host "[..] Menjalankan Client (Next.js di 0.0.0.0:3000)..." -ForegroundColor Green
    $clientCmd = "Set-Location '$clientDir'; `$host.UI.RawUI.WindowTitle='Kelurahan Client (3000)'; npm run dev -- -H 0.0.0.0 -p 3000"
    Start-Process powershell -ArgumentList "-NoExit", "-ExecutionPolicy", "Bypass", "-Command", $clientCmd
}

Write-Host ""
Write-Host "Menunggu server siap..." -ForegroundColor Gray
Start-Sleep -Seconds 3

Write-Host ""
Write-Host "-----------------------------------------------------" -ForegroundColor Green
Write-Host "  ALAMAT AKSES DI LAPTOP INI:" -ForegroundColor White
Write-Host "    http://localhost:3000" -ForegroundColor Cyan
Write-Host ""
Write-Host "  ALAMAT AKSES UNTUK ORANG LAIN (WI-FI YANG SAMA):" -ForegroundColor White
Write-Host "    http://${lanIp}:3000" -ForegroundColor Yellow
Write-Host "-----------------------------------------------------" -ForegroundColor Green
Write-Host ""
Write-Host "Tips:" -ForegroundColor White
Write-Host "- Bagikan alamat kuning di atas ke HP/laptop lain di Wi-Fi yang sama."
Write-Host "- Pastikan PostgreSQL sudah aktif."
Write-Host "- Jika tidak bisa dibuka dari perangkat lain, izinkan port 3000 di Windows Firewall."
Write-Host "- Untuk mematikan web, cukup tutup jendela 'Kelurahan Server' dan 'Kelurahan Client'."
Write-Host ""

Start-Process "http://localhost:3000"
Read-Host "Tekan ENTER untuk menutup jendela launcher ini (server & client tetap jalan)"
