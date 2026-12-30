Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()

# Memisahkan identitas taskbar dari powershell.exe agar logo kelurahan tampil
try {
    Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;

public static class TaskbarIdentity {
    [DllImport("shell32.dll", SetLastError = true)]
    public static extern int SetCurrentProcessExplicitAppUserModelID([MarshalAs(UnmanagedType.LPWStr)] string AppID);

    [DllImport("shell32.dll", SetLastError = true)]
    private static extern int SHGetPropertyStoreForWindow(IntPtr hwnd, ref Guid iid, [Out, MarshalAs(UnmanagedType.Interface)] out IPropertyStore propertyStore);

    [DllImport("user32.dll", CharSet = CharSet.Auto)]
    public static extern IntPtr SendMessage(IntPtr hWnd, int Msg, IntPtr wParam, IntPtr lParam);

    [DllImport("user32.dll", CharSet = CharSet.Auto, SetLastError = true)]
    public static extern IntPtr LoadImage(IntPtr hinst, string lpszName, uint uType, int cxDesired, int cyDesired, uint fuLoad);

    public const int WM_SETICON = 0x0080;
    public const int ICON_SMALL = 0;
    public const int ICON_BIG = 1;
    public const uint IMAGE_ICON = 1;
    public const uint LR_LOADFROMFILE = 0x0010;

    [StructLayout(LayoutKind.Sequential, Pack = 4)]
    private struct PROPERTYKEY {
        public Guid fmtid;
        public uint pid;
    }

    [StructLayout(LayoutKind.Explicit)]
    private struct PROPVARIANT {
        [FieldOffset(0)] public ushort vt;
        [FieldOffset(8)] public IntPtr pointerValue;
    }

    [ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IPropertyStore {
        int GetCount(out uint cProps);
        int GetAt(uint iProp, out PROPERTYKEY pkey);
        int GetValue(ref PROPERTYKEY key, out PROPVARIANT pv);
        int SetValue(ref PROPERTYKEY key, ref PROPVARIANT pv);
        int Commit();
    }

    private static void SetStringProp(IPropertyStore store, uint pid, string value) {
        var key = new PROPERTYKEY { fmtid = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"), pid = pid };
        var pv = new PROPVARIANT { vt = 31, pointerValue = Marshal.StringToCoTaskMemUni(value) };
        try {
            store.SetValue(ref key, ref pv);
        } finally {
            Marshal.FreeCoTaskMem(pv.pointerValue);
        }
    }

    public static void ApplyToWindow(IntPtr hwnd, string appId, string iconPath, string displayName) {
        try {
            Guid iid = new Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99");
            IPropertyStore store;
            if (SHGetPropertyStoreForWindow(hwnd, ref iid, out store) == 0 && store != null) {
                SetStringProp(store, 5, appId);
                if (!string.IsNullOrEmpty(iconPath)) {
                    SetStringProp(store, 3, iconPath + ",0");
                }
                if (!string.IsNullOrEmpty(displayName)) {
                    SetStringProp(store, 4, displayName);
                }
                store.Commit();
            }
        } catch {}

        try {
            if (!string.IsNullOrEmpty(iconPath)) {
                IntPtr hBig = LoadImage(IntPtr.Zero, iconPath, IMAGE_ICON, 48, 48, LR_LOADFROMFILE);
                IntPtr hSmall = LoadImage(IntPtr.Zero, iconPath, IMAGE_ICON, 16, 16, LR_LOADFROMFILE);
                if (hBig != IntPtr.Zero) SendMessage(hwnd, WM_SETICON, (IntPtr)ICON_BIG, hBig);
                if (hSmall != IntPtr.Zero) SendMessage(hwnd, WM_SETICON, (IntPtr)ICON_SMALL, hSmall);
            }
        } catch {}
    }
}
"@ -ErrorAction Stop
    [void][TaskbarIdentity]::SetCurrentProcessExplicitAppUserModelID("Kelurahan.LebakGede.LauncherWiFi")
} catch {}

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$serverDir = Join-Path $root "server"
$clientDir = Join-Path $root "client"
$logDir = Join-Path $env:TEMP "kelurahan-launcher"
if (-not (Test-Path $logDir)) {
    New-Item -ItemType Directory -Path $logDir -Force | Out-Null
}
$serverLog = Join-Path $logDir "server.log"
$clientLog = Join-Path $logDir "client.log"

$script:serverProc = $null
$script:clientProc = $null
$script:dbPort = 5432

function Get-DbPort {
    $envPath = Join-Path $serverDir ".env"
    if (Test-Path $envPath) {
        $line = Get-Content $envPath -ErrorAction SilentlyContinue | Where-Object { $_ -match "^DATABASE_URL=" } | Select-Object -First 1
        if ($line -and $line -match ":(\d+)/") {
            return [int]$Matches[1]
        }
    }
    return 5432
}

$script:dbPort = Get-DbPort

function Get-LanIPv4 {
    try {
        $candidates = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction Stop |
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
    } catch {}
    return "IP-tidak-terdeteksi"
}

function Test-TcpPort([int]$port) {
    $client = New-Object System.Net.Sockets.TcpClient
    try {
        $iar = $client.BeginConnect("127.0.0.1", $port, $null, $null)
        $connected = $iar.AsyncWaitHandle.WaitOne(120, $false)
        if ($connected -and $client.Connected) {
            $client.EndConnect($iar)
            return $true
        }
        return $false
    } catch {
        return $false
    } finally {
        $client.Close()
    }
}

function Stop-PortProcesses([int]$port) {
    try {
        $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
        if ($conns) {
            $pids = $conns | Select-Object -ExpandProperty OwningProcess -Unique
            foreach ($procId in $pids) {
                if ($procId -gt 0) {
                    Start-Process "taskkill.exe" -ArgumentList "/PID $procId /T /F" -WindowStyle Hidden -Wait
                }
            }
        }
    } catch {}
}

function Start-AllServices {
    $lanIp = Get-LanIPv4
    $corsOrigins = "http://localhost:3000,http://127.0.0.1:3000,http://${lanIp}:3000"

    if (-not (Test-TcpPort 3001)) {
        "" | Set-Content -Path $serverLog -Encoding UTF8
        $serverCmd = "/c set ""CORS_ORIGIN=$corsOrigins"" && cd /d ""$serverDir"" && bun run dev > ""$serverLog"" 2>&1"
        $script:serverProc = Start-Process -FilePath "cmd.exe" -ArgumentList $serverCmd -WindowStyle Hidden -PassThru
    }

    if (-not (Test-TcpPort 3000)) {
        "" | Set-Content -Path $clientLog -Encoding UTF8
        $clientCmd = "/c cd /d ""$clientDir"" && npm run dev -- -H 0.0.0.0 -p 3000 > ""$clientLog"" 2>&1"
        $script:clientProc = Start-Process -FilePath "cmd.exe" -ArgumentList $clientCmd -WindowStyle Hidden -PassThru
    }

    $lblStatusMsg.Text = "Menjalankan server & client... tunggu beberapa detik sampai indikator hijau."
    $lblStatusMsg.ForeColor = [System.Drawing.Color]::FromArgb(30, 64, 175)
    Update-Indicators
}

function Stop-AllServices {
    $lblStatusMsg.Text = "Menghentikan server & client..."
    $lblStatusMsg.ForeColor = [System.Drawing.Color]::FromArgb(185, 28, 28)
    $form.Refresh()

    if ($script:serverProc -and -not $script:serverProc.HasExited) {
        Start-Process "taskkill.exe" -ArgumentList "/PID $($script:serverProc.Id) /T /F" -WindowStyle Hidden -Wait
    }
    if ($script:clientProc -and -not $script:clientProc.HasExited) {
        Start-Process "taskkill.exe" -ArgumentList "/PID $($script:clientProc.Id) /T /F" -WindowStyle Hidden -Wait
    }
    $script:serverProc = $null
    $script:clientProc = $null

    Stop-PortProcesses 3001
    Stop-PortProcesses 3000

    $lblStatusMsg.Text = "Server & client sudah dihentikan."
    $lblStatusMsg.ForeColor = [System.Drawing.Color]::FromArgb(71, 85, 105)
    Update-Indicators
}

# --- Palette ---
$bgPage    = [System.Drawing.Color]::FromArgb(241, 245, 249)
$bgCard    = [System.Drawing.Color]::White
$bgHeader  = [System.Drawing.Color]::FromArgb(15, 23, 42)
$borderCol = [System.Drawing.Color]::FromArgb(226, 232, 240)
$textDark  = [System.Drawing.Color]::FromArgb(15, 23, 42)
$textMuted = [System.Drawing.Color]::FromArgb(100, 116, 139)
$colGreen  = [System.Drawing.Color]::FromArgb(16, 185, 129)
$colRed    = [System.Drawing.Color]::FromArgb(239, 68, 68)
$colAmber  = [System.Drawing.Color]::FromArgb(245, 158, 11)
$colBlue   = [System.Drawing.Color]::FromArgb(37, 99, 235)

# --- Main Form ---
$form = New-Object System.Windows.Forms.Form
$form.Text = "Sistem Kelurahan — Launcher Wi-Fi"
$form.Size = New-Object System.Drawing.Size(540, 470)
$form.StartPosition = "CenterScreen"
$form.FormBorderStyle = "FixedDialog"
$form.MaximizeBox = $false
$form.BackColor = $bgPage
$form.Font = New-Object System.Drawing.Font("Segoe UI", 9.5)

$iconPath = Join-Path $root "launcher-icon.ico"
$form.ShowIcon = $true
$form.ShowInTaskbar = $true
if (Test-Path $iconPath) {
    try { $form.Icon = New-Object System.Drawing.Icon($iconPath) } catch {}
}
$form.Add_HandleCreated({
    if (Test-Path $iconPath) {
        try {
            [TaskbarIdentity]::ApplyToWindow($form.Handle, "Kelurahan.LebakGede.LauncherWiFi", $iconPath, "Sistem Kelurahan")
        } catch {}
    }
})

# Header Panel
$header = New-Object System.Windows.Forms.Panel
$header.Location = New-Object System.Drawing.Point(0, 0)
$header.Size = New-Object System.Drawing.Size(540, 78)
$header.BackColor = $bgHeader
$form.Controls.Add($header)

$logoPath = Join-Path $clientDir "public\logo-lebakgede.jpg"
$titleOffsetX = 22
if (Test-Path $logoPath) {
    $picLogo = New-Object System.Windows.Forms.PictureBox
    $picLogo.Size = New-Object System.Drawing.Size(46, 46)
    $picLogo.Location = New-Object System.Drawing.Point(20, 16)
    $picLogo.SizeMode = "Zoom"
    $picLogo.BackColor = [System.Drawing.Color]::White
    $picLogo.ImageLocation = $logoPath
    $header.Controls.Add($picLogo)
    $titleOffsetX = 78
}

$lblTitle = New-Object System.Windows.Forms.Label
$lblTitle.Text = "Sistem Informasi Satu Data Kelurahan"
$lblTitle.Font = New-Object System.Drawing.Font("Segoe UI", 13.5, [System.Drawing.FontStyle]::Bold)
$lblTitle.ForeColor = [System.Drawing.Color]::White
$lblTitle.Location = New-Object System.Drawing.Point($titleOffsetX, 16)
$lblTitle.Size = New-Object System.Drawing.Size(435, 28)
$header.Controls.Add($lblTitle)

$lblSub = New-Object System.Windows.Forms.Label
$lblSub.Text = "Kontrol Server Lokal & Berbagi Link Akses via Wi-Fi (LAN)"
$lblSub.Font = New-Object System.Drawing.Font("Segoe UI", 9)
$lblSub.ForeColor = [System.Drawing.Color]::FromArgb(148, 163, 184)
$lblSub.Location = New-Object System.Drawing.Point(($titleOffsetX + 1), 45)
$lblSub.Size = New-Object System.Drawing.Size(435, 22)
$header.Controls.Add($lblSub)

# Helper: Card Panel
function New-Card([int]$y, [int]$h) {
    $p = New-Object System.Windows.Forms.Panel
    $p.Location = New-Object System.Drawing.Point(20, $y)
    $p.Size = New-Object System.Drawing.Size(484, $h)
    $p.BackColor = $bgCard
    $p.BorderStyle = "FixedSingle"
    $form.Controls.Add($p)
    return $p
}

# --- Card 1: Status Indicators ---
$cardStatus = New-Card 94 128

$lblCardStatusTitle = New-Object System.Windows.Forms.Label
$lblCardStatusTitle.Text = "STATUS LAYANAN"
$lblCardStatusTitle.Font = New-Object System.Drawing.Font("Segoe UI", 8.5, [System.Drawing.FontStyle]::Bold)
$lblCardStatusTitle.ForeColor = $textMuted
$lblCardStatusTitle.Location = New-Object System.Drawing.Point(16, 12)
$lblCardStatusTitle.Size = New-Object System.Drawing.Size(200, 18)
$cardStatus.Controls.Add($lblCardStatusTitle)

function Add-StatusRow($parent, [int]$y, [string]$labelText) {
    $dot = New-Object System.Windows.Forms.Label
    $dot.Text = [char]0x25CF
    $dot.Font = New-Object System.Drawing.Font("Segoe UI", 12)
    $dot.ForeColor = $colRed
    $dot.Location = New-Object System.Drawing.Point(16, ($y - 2))
    $dot.Size = New-Object System.Drawing.Size(22, 24)
    $parent.Controls.Add($dot)

    $lbl = New-Object System.Windows.Forms.Label
    $lbl.Text = $labelText
    $lbl.Font = New-Object System.Drawing.Font("Segoe UI", 9.5)
    $lbl.ForeColor = $textDark
    $lbl.Location = New-Object System.Drawing.Point(40, $y)
    $lbl.Size = New-Object System.Drawing.Size(260, 22)
    $parent.Controls.Add($lbl)

    $badge = New-Object System.Windows.Forms.Label
    $badge.Text = "Mengecek..."
    $badge.Font = New-Object System.Drawing.Font("Segoe UI", 9, [System.Drawing.FontStyle]::Bold)
    $badge.ForeColor = $textMuted
    $badge.TextAlign = "MiddleRight"
    $badge.Location = New-Object System.Drawing.Point(310, $y)
    $badge.Size = New-Object System.Drawing.Size(156, 22)
    $parent.Controls.Add($badge)

    return @{ Dot = $dot; Badge = $badge }
}

$rowDb     = Add-StatusRow $cardStatus 38 "Database PostgreSQL (Port $($script:dbPort))"
$rowServer = Add-StatusRow $cardStatus 66 "Server API · Bun/Elysia (Port 3001)"
$rowClient = Add-StatusRow $cardStatus 94 "Client Web · Next.js (Port 3000)"

# --- Card 2: Access Link (Wi-Fi / LAN only) ---
$cardLinks = New-Card 236 96

$lblCardLinksTitle = New-Object System.Windows.Forms.Label
$lblCardLinksTitle.Text = "LINK AKSES BERSAMA (WI-FI / LAN)"
$lblCardLinksTitle.Font = New-Object System.Drawing.Font("Segoe UI", 8.5, [System.Drawing.FontStyle]::Bold)
$lblCardLinksTitle.ForeColor = $colBlue
$lblCardLinksTitle.Location = New-Object System.Drawing.Point(16, 12)
$lblCardLinksTitle.Size = New-Object System.Drawing.Size(280, 18)
$cardLinks.Controls.Add($lblCardLinksTitle)

$btnRefreshIp = New-Object System.Windows.Forms.Button
$btnRefreshIp.Text = "Refresh IP"
$btnRefreshIp.Font = New-Object System.Drawing.Font("Segoe UI", 8)
$btnRefreshIp.Location = New-Object System.Drawing.Point(388, 9)
$btnRefreshIp.Size = New-Object System.Drawing.Size(78, 24)
$btnRefreshIp.FlatStyle = "Flat"
$btnRefreshIp.FlatAppearance.BorderColor = $borderCol
$btnRefreshIp.BackColor = [System.Drawing.Color]::FromArgb(248, 250, 252)
$btnRefreshIp.ForeColor = $textDark
$cardLinks.Controls.Add($btnRefreshIp)

$lblLan = New-Object System.Windows.Forms.Label
$lblLan.Text = "Bagikan ke semua role (termasuk Lurah) di Wi-Fi yang sama:"
$lblLan.Font = New-Object System.Drawing.Font("Segoe UI", 8.5)
$lblLan.ForeColor = $textMuted
$lblLan.Location = New-Object System.Drawing.Point(16, 36)
$lblLan.Size = New-Object System.Drawing.Size(370, 18)
$cardLinks.Controls.Add($lblLan)

$initialIp = Get-LanIPv4
$txtLan = New-Object System.Windows.Forms.TextBox
$txtLan.Text = "http://${initialIp}:3000"
$txtLan.ReadOnly = $true
$txtLan.BackColor = [System.Drawing.Color]::FromArgb(239, 246, 255)
$txtLan.ForeColor = [System.Drawing.Color]::FromArgb(30, 58, 138)
$txtLan.Font = New-Object System.Drawing.Font("Consolas", 10.5, [System.Drawing.FontStyle]::Bold)
$txtLan.Location = New-Object System.Drawing.Point(16, 56)
$txtLan.Size = New-Object System.Drawing.Size(272, 28)
$cardLinks.Controls.Add($txtLan)

$btnCopyLan = New-Object System.Windows.Forms.Button
$btnCopyLan.Text = "Salin Link"
$btnCopyLan.Font = New-Object System.Drawing.Font("Segoe UI", 9, [System.Drawing.FontStyle]::Bold)
$btnCopyLan.Location = New-Object System.Drawing.Point(296, 55)
$btnCopyLan.Size = New-Object System.Drawing.Size(96, 28)
$btnCopyLan.FlatStyle = "Flat"
$btnCopyLan.FlatAppearance.BorderSize = 0
$btnCopyLan.BackColor = $colBlue
$btnCopyLan.ForeColor = [System.Drawing.Color]::White
$cardLinks.Controls.Add($btnCopyLan)

$btnOpenLan = New-Object System.Windows.Forms.Button
$btnOpenLan.Text = "Buka"
$btnOpenLan.Font = New-Object System.Drawing.Font("Segoe UI", 9)
$btnOpenLan.Location = New-Object System.Drawing.Point(398, 55)
$btnOpenLan.Size = New-Object System.Drawing.Size(68, 28)
$btnOpenLan.FlatStyle = "Flat"
$btnOpenLan.FlatAppearance.BorderColor = $borderCol
$btnOpenLan.BackColor = [System.Drawing.Color]::White
$btnOpenLan.ForeColor = $textDark
$cardLinks.Controls.Add($btnOpenLan)

# --- Action Buttons ---
$btnStart = New-Object System.Windows.Forms.Button
$btnStart.Text = "Jalankan Semua"
$btnStart.Font = New-Object System.Drawing.Font("Segoe UI", 10, [System.Drawing.FontStyle]::Bold)
$btnStart.Location = New-Object System.Drawing.Point(20, 346)
$btnStart.Size = New-Object System.Drawing.Size(172, 40)
$btnStart.FlatStyle = "Flat"
$btnStart.FlatAppearance.BorderSize = 0
$btnStart.BackColor = $colGreen
$btnStart.ForeColor = [System.Drawing.Color]::White
$form.Controls.Add($btnStart)

$btnStop = New-Object System.Windows.Forms.Button
$btnStop.Text = "Hentikan Semua"
$btnStop.Font = New-Object System.Drawing.Font("Segoe UI", 10, [System.Drawing.FontStyle]::Bold)
$btnStop.Location = New-Object System.Drawing.Point(202, 346)
$btnStop.Size = New-Object System.Drawing.Size(156, 40)
$btnStop.FlatStyle = "Flat"
$btnStop.FlatAppearance.BorderSize = 0
$btnStop.BackColor = $colRed
$btnStop.ForeColor = [System.Drawing.Color]::White
$form.Controls.Add($btnStop)

$btnLogServer = New-Object System.Windows.Forms.Button
$btnLogServer.Text = "Log Server"
$btnLogServer.Font = New-Object System.Drawing.Font("Segoe UI", 8.5)
$btnLogServer.Location = New-Object System.Drawing.Point(368, 346)
$btnLogServer.Size = New-Object System.Drawing.Size(66, 40)
$btnLogServer.FlatStyle = "Flat"
$btnLogServer.FlatAppearance.BorderColor = $borderCol
$btnLogServer.BackColor = [System.Drawing.Color]::White
$btnLogServer.ForeColor = $textDark
$form.Controls.Add($btnLogServer)

$btnLogClient = New-Object System.Windows.Forms.Button
$btnLogClient.Text = "Log Client"
$btnLogClient.Font = New-Object System.Drawing.Font("Segoe UI", 8.5)
$btnLogClient.Location = New-Object System.Drawing.Point(439, 346)
$btnLogClient.Size = New-Object System.Drawing.Size(65, 40)
$btnLogClient.FlatStyle = "Flat"
$btnLogClient.FlatAppearance.BorderColor = $borderCol
$btnLogClient.BackColor = [System.Drawing.Color]::White
$btnLogClient.ForeColor = $textDark
$form.Controls.Add($btnLogClient)

# --- Footer Status Bar ---
$lblStatusMsg = New-Object System.Windows.Forms.Label
$lblStatusMsg.Text = "Siap. Klik 'Jalankan Semua' untuk memulai web & berbagi link Wi-Fi."
$lblStatusMsg.Font = New-Object System.Drawing.Font("Segoe UI", 8.5)
$lblStatusMsg.ForeColor = $textMuted
$lblStatusMsg.Location = New-Object System.Drawing.Point(20, 398)
$lblStatusMsg.Size = New-Object System.Drawing.Size(484, 30)
$form.Controls.Add($lblStatusMsg)

# --- Update Indicators ---
function Update-Indicators {
    $dbUp     = Test-TcpPort $script:dbPort
    $serverUp = Test-TcpPort 3001
    $clientUp = Test-TcpPort 3000

    if ($dbUp) {
        $rowDb.Dot.ForeColor = $colGreen
        $rowDb.Badge.Text = "Aktif"
        $rowDb.Badge.ForeColor = $colGreen
    } else {
        $rowDb.Dot.ForeColor = $colAmber
        $rowDb.Badge.Text = "Tidak Terdeteksi"
        $rowDb.Badge.ForeColor = $colAmber
    }

    if ($serverUp) {
        $rowServer.Dot.ForeColor = $colGreen
        $rowServer.Badge.Text = "Aktif"
        $rowServer.Badge.ForeColor = $colGreen
    } else {
        $rowServer.Dot.ForeColor = $colRed
        $rowServer.Badge.Text = "Berhenti"
        $rowServer.Badge.ForeColor = $colRed
    }

    if ($clientUp) {
        $rowClient.Dot.ForeColor = $colGreen
        $rowClient.Badge.Text = "Aktif"
        $rowClient.Badge.ForeColor = $colGreen
    } else {
        $rowClient.Dot.ForeColor = $colRed
        $rowClient.Badge.Text = "Berhenti"
        $rowClient.Badge.ForeColor = $colRed
    }

    $btnStart.Enabled = -not ($serverUp -and $clientUp)
    $btnStart.BackColor = if ($btnStart.Enabled) { $colGreen } else { [System.Drawing.Color]::FromArgb(148, 163, 184) }
    $btnStop.Enabled = ($serverUp -or $clientUp -or $null -ne $script:serverProc -or $null -ne $script:clientProc)
    $btnStop.BackColor = if ($btnStop.Enabled) { $colRed } else { [System.Drawing.Color]::FromArgb(148, 163, 184) }
}

# --- Events ---
$resetCopyTimer = New-Object System.Windows.Forms.Timer
$resetCopyTimer.Interval = 1800
$resetCopyTimer.Add_Tick({
    $btnCopyLan.Text = "Salin Link"
    $btnCopyLan.BackColor = $colBlue
    $resetCopyTimer.Stop()
})

$btnCopyLan.Add_Click({
    [System.Windows.Forms.Clipboard]::SetText($txtLan.Text)
    $btnCopyLan.Text = "Tersalin!"
    $btnCopyLan.BackColor = $colGreen
    $lblStatusMsg.Text = "Link bersama disalin: $($txtLan.Text) — bagikan ke semua role."
    $lblStatusMsg.ForeColor = $colGreen
    $resetCopyTimer.Stop()
    $resetCopyTimer.Start()
})

function Open-InChrome([string]$url) {
    $chromePaths = @(
        "C:\Program Files\Google\Chrome\Application\chrome.exe",
        "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        (Join-Path $env:LOCALAPPDATA "Google\Chrome\Application\chrome.exe")
    )
    $chrome = $chromePaths | Where-Object { Test-Path $_ } | Select-Object -First 1
    if ($chrome) {
        Start-Process -FilePath $chrome -ArgumentList $url
    } else {
        try {
            Start-Process -FilePath "chrome.exe" -ArgumentList $url -ErrorAction Stop
        } catch {
            Start-Process $url
        }
    }
}

$btnOpenLan.Add_Click({
    Open-InChrome $txtLan.Text
})

$btnRefreshIp.Add_Click({
    $ip = Get-LanIPv4
    $txtLan.Text = "http://${ip}:3000"
    $lblStatusMsg.Text = "IP Wi-Fi diperbarui: $ip"
    $lblStatusMsg.ForeColor = $textDark
})

$btnStart.Add_Click({
    Start-AllServices
})

$btnStop.Add_Click({
    Stop-AllServices
})

$btnLogServer.Add_Click({
    if (-not (Test-Path $serverLog)) { "" | Set-Content -Path $serverLog -Encoding UTF8 }
    Start-Process "notepad.exe" -ArgumentList $serverLog
})

$btnLogClient.Add_Click({
    if (-not (Test-Path $clientLog)) { "" | Set-Content -Path $clientLog -Encoding UTF8 }
    Start-Process "notepad.exe" -ArgumentList $clientLog
})

# Auto-refresh timer
$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = 2000
$timer.Add_Tick({ Update-Indicators })
$timer.Start()

$form.Add_Shown({ Update-Indicators })

$form.Add_FormClosing({
    param($sender, $e)
    $running = (Test-TcpPort 3000) -or (Test-TcpPort 3001)
    if ($running) {
        $result = [System.Windows.Forms.MessageBox]::Show(
            "Server / Client masih berjalan.`n`nKlik 'Yes' untuk mematikan keduanya sebelum keluar.`nKlik 'No' agar tetap berjalan di belakang layar.",
            "Tutup Launcher Kelurahan",
            [System.Windows.Forms.MessageBoxButtons]::YesNoCancel,
            [System.Windows.Forms.MessageBoxIcon]::Question
        )
        if ($result -eq [System.Windows.Forms.DialogResult]::Cancel) {
            $e.Cancel = $true
            return
        }
        if ($result -eq [System.Windows.Forms.DialogResult]::Yes) {
            Stop-AllServices
        }
    }
    $timer.Stop()
    $resetCopyTimer.Stop()
})

[void]$form.ShowDialog()
