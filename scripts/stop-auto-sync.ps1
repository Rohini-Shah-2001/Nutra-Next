$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$PidFile   = Join-Path $ScriptDir ".auto-sync.pid"

if (Test-Path $PidFile) {
    $targetPid = (Get-Content $PidFile -Raw).Trim()
    if ($targetPid -match '^\d+$') {
        $proc = Get-Process -Id ([int]$targetPid) -ErrorAction SilentlyContinue
        if ($proc) {
            Stop-Process -Id $proc.Id -Force
            Write-Host "Stopped Nutra Next GitHub Auto-Sync watcher (PID $targetPid)."
        } else {
            Write-Host "Watcher process (PID $targetPid) was not active."
        }
    }
    Remove-Item $PidFile -Force -ErrorAction SilentlyContinue
} else {
    Write-Host "No active watcher PID file found."
}
