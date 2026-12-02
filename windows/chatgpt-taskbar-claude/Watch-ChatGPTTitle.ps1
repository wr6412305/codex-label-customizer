# Sets the official ChatGPT.exe taskbar title to "Claude" and keeps it there.
# Does not change Codex++ windows. Does not modify ChatGPT.exe or Codex++ files.
# Stop with Stop-ChatGPTTitle.ps1 (or stop this process).

$ErrorActionPreference = "Continue"
$desiredTitle = "Claude"
$intervalMs = 500
$pidPath = Join-Path $PSScriptRoot "watcher.pid"
$logPath = Join-Path $PSScriptRoot "watcher.log"
$mutexName = "Local\ChatGPTTaskbarClaudeWatcher"

function Write-Log([string]$message) {
    $line = "{0} {1}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss"), $message
    try {
        Add-Content -LiteralPath $logPath -Value $line -Encoding UTF8
    } catch {}
}

$createdNew = $false
$mutex = New-Object System.Threading.Mutex($true, $mutexName, [ref]$createdNew)
if (-not $createdNew) {
    Write-Log "already running; exiting"
    exit 0
}

$watcherProcessId = [System.Diagnostics.Process]::GetCurrentProcess().Id
Set-Content -LiteralPath $pidPath -Value $watcherProcessId -Encoding ASCII
Write-Log ("started pid={0}" -f $watcherProcessId)

Add-Type @"
using System;
using System.Text;
using System.Runtime.InteropServices;

public class ChatGptTitleHelper {
    public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

    [DllImport("user32.dll")]
    public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);

    [DllImport("user32.dll")]
    public static extern bool IsWindowVisible(IntPtr hWnd);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    public static extern int GetWindowTextW(IntPtr hWnd, StringBuilder lpString, int nMaxCount);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    public static extern int GetClassNameW(IntPtr hWnd, StringBuilder lpClassName, int nMaxCount);

    [DllImport("user32.dll")]
    public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    public static extern bool SetWindowTextW(IntPtr hWnd, string lpString);
}
"@

try {
    while ($true) {
        $chatGptIds = @{}
        foreach ($proc in Get-Process -Name "ChatGPT" -ErrorAction SilentlyContinue) {
            $chatGptIds[$proc.Id] = $true
        }

        if ($chatGptIds.Count -gt 0) {
            $callback = [ChatGptTitleHelper+EnumWindowsProc] {
                param([IntPtr]$hWnd, [IntPtr]$lParam)
                if (-not [ChatGptTitleHelper]::IsWindowVisible($hWnd)) { return $true }

                $hostProcessId = [uint32]0
                [void][ChatGptTitleHelper]::GetWindowThreadProcessId($hWnd, [ref]$hostProcessId)
                if (-not $chatGptIds.ContainsKey([int]$hostProcessId)) { return $true }

                $className = New-Object System.Text.StringBuilder 256
                [void][ChatGptTitleHelper]::GetClassNameW($hWnd, $className, $className.Capacity)
                if ($className.ToString() -ne "Chrome_WidgetWin_1") { return $true }

                $title = New-Object System.Text.StringBuilder 1024
                [void][ChatGptTitleHelper]::GetWindowTextW($hWnd, $title, $title.Capacity)
                $current = $title.ToString()
                if ($current -ne $desiredTitle) {
                    [void][ChatGptTitleHelper]::SetWindowTextW($hWnd, $desiredTitle)
                    Write-Log ("set hwnd=0x{0:X} pid={1} from [{2}] to [{3}]" -f $hWnd.ToInt64(), $hostProcessId, $current, $desiredTitle)
                }
                return $true
            }
            [void][ChatGptTitleHelper]::EnumWindows($callback, [IntPtr]::Zero)
        }

        Start-Sleep -Milliseconds $intervalMs
    }
}
finally {
    try {
        if (Test-Path -LiteralPath $pidPath) {
            $stored = (Get-Content -LiteralPath $pidPath -ErrorAction SilentlyContinue | Select-Object -First 1)
            if ($stored -eq [string]$watcherProcessId) {
                Remove-Item -LiteralPath $pidPath -Force -ErrorAction SilentlyContinue
            }
        }
    } catch {}
    Write-Log ("stopped pid={0}" -f $watcherProcessId)
    try { $mutex.ReleaseMutex() } catch {}
    $mutex.Dispose()
}