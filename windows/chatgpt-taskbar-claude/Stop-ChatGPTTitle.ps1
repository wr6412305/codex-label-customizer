# Stops the ChatGPT taskbar title helper started from this folder.
# Only matches this folder's Watch-ChatGPTTitle.ps1, so another copy
# running from a different directory is left alone.
$ErrorActionPreference = "Continue"
$root = $PSScriptRoot
$pidPath = Join-Path $root "watcher.pid"
$watchFull = [System.IO.Path]::GetFullPath((Join-Path $root "Watch-ChatGPTTitle.ps1"))
$stopped = @()

if (Test-Path -LiteralPath $pidPath) {
    $existingId = 0
    [void][int]::TryParse((Get-Content -LiteralPath $pidPath -ErrorAction SilentlyContinue | Select-Object -First 1), [ref]$existingId)
    if ($existingId -gt 0) {
        $existing = Get-Process -Id $existingId -ErrorAction SilentlyContinue
        if ($existing) {
            Stop-Process -Id $existingId -Force -ErrorAction SilentlyContinue
            $stopped += $existingId
        }
    }
}

# Fallback: find a leftover watcher whose command line points at this folder's script.
foreach ($proc in Get-CimInstance Win32_Process -Filter "Name = 'powershell.exe' OR Name = 'pwsh.exe'") {
    if ($proc.CommandLine -and $proc.CommandLine.IndexOf($watchFull, [System.StringComparison]::OrdinalIgnoreCase) -ge 0) {
        Stop-Process -Id $proc.ProcessId -Force -ErrorAction SilentlyContinue
        $stopped += $proc.ProcessId
    }
}

Start-Sleep -Milliseconds 300
Remove-Item -LiteralPath $pidPath -Force -ErrorAction SilentlyContinue

if ($stopped.Count -eq 0) {
    Write-Host "not running"
} else {
    Write-Host ("stopped pid={0}" -f (($stopped | Select-Object -Unique) -join ","))
}
