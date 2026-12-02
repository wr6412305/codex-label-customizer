# Starts the ChatGPT taskbar title helper if it is not already running.
$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$watch = Join-Path $root "Watch-ChatGPTTitle.ps1"
$pidPath = Join-Path $root "watcher.pid"

if (Test-Path -LiteralPath $pidPath) {
    $existingId = 0
    [void][int]::TryParse((Get-Content -LiteralPath $pidPath -ErrorAction SilentlyContinue | Select-Object -First 1), [ref]$existingId)
    if ($existingId -gt 0) {
        $existing = Get-Process -Id $existingId -ErrorAction SilentlyContinue
        if ($existing) {
            Write-Host ("already running pid={0}" -f $existingId)
            exit 0
        }
    }
}

$proc = Start-Process -FilePath "powershell.exe" -ArgumentList @(
    "-NoProfile",
    "-ExecutionPolicy", "Bypass",
    "-WindowStyle", "Hidden",
    "-File", $watch
) -WindowStyle Hidden -PassThru -WorkingDirectory $root

# The starter may write the pid file a moment later.
$deadline = (Get-Date).AddSeconds(5)
while ((Get-Date) -lt $deadline -and -not (Test-Path -LiteralPath $pidPath)) {
    Start-Sleep -Milliseconds 100
}
$startedId = $proc.Id
if (Test-Path -LiteralPath $pidPath) {
    $startedId = [int](Get-Content -LiteralPath $pidPath | Select-Object -First 1)
}
Write-Host ("started pid={0}" -f $startedId)