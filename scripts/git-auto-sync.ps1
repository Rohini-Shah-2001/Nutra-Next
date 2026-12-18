# ==============================================================================
# Nutra Next - Real-Time Background GitHub Auto-Sync Watcher
# Watches E:\AG NUTRA NEXT for file changes and automatically commits & pushes
# updates to origin/main after a 5-second quiet debounce.
# ==============================================================================

$ErrorActionPreference = "Continue"

$RepoPath    = "e:\AG NUTRA NEXT"
$Branch      = "main"
$DebounceSec = 5
$SweepSec    = 20

$ScriptDir   = Split-Path -Parent $MyInvocation.MyCommand.Path
$LogFile     = Join-Path $ScriptDir ".auto-sync.log"
$PidFile     = Join-Path $ScriptDir ".auto-sync.pid"

function Write-SyncLog {
    param([string]$Message)
    $ts = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    $line = "[$ts] $Message"
    try {
        Add-Content -Path $LogFile -Value $line -Encoding UTF8
        # Keep log file trimmed to max ~300 lines
        if ((Test-Path $LogFile) -and (Get-Item $LogFile).Length -gt 65536) {
            $tail = Get-Content -Path $LogFile -Tail 200
            Set-Content -Path $LogFile -Value $tail -Encoding UTF8
        }
    } catch {}
}

# Prevent duplicate background watchers using a Local Windows Mutex
$createdNew = $false
$mutex = New-Object System.Threading.Mutex($true, "Local\NutraNextGitAutoSyncMutex", [ref]$createdNew)
if (-not $createdNew) {
    Write-SyncLog "Another NutraNext watcher instance is already running. Exiting PID $PID."
    exit 0
}

try {
    # Save PID for clean stop management
    Set-Content -Path $PidFile -Value $PID -Encoding ASCII -Force
    Set-Location -Path $RepoPath
    Write-SyncLog "Watcher started (PID: $PID) monitoring $RepoPath -> origin/$Branch"

    function Test-IgnoredPath {
        param([string]$RelPath)
        if ([string]::IsNullOrWhiteSpace($RelPath)) { return $true }
        $norm = $RelPath.Replace('/', '\')
        if ($norm -match '^(\.git\\|\.git$|node_modules\\)') { return $true }
        if ($norm -match '^scripts\\\.auto-sync\.(log|pid|lock)$') { return $true }
        if ($norm -match '(\.tmp|\.swp|\.swo|\.crdownload)$') { return $true }
        if ($norm -match '(^|\\)~') { return $true }
        return $false
    }

    function Invoke-GitSync {
        Set-Location -Path $RepoPath

        # Wait briefly if another git operation holds index.lock
        $lockPath = Join-Path $RepoPath ".git\index.lock"
        $waited = 0
        while ((Test-Path $lockPath) -and ($waited -lt 10)) {
            Start-Sleep -Seconds 1
            $waited++
        }
        if (Test-Path $lockPath) {
            Write-SyncLog "Skipped sync: .git/index.lock is busy."
            return
        }

        $status = git status --porcelain 2>$null
        if ([string]::IsNullOrWhiteSpace(($status -join "`n"))) {
            return
        }

        git add -A 2>$null | Out-Null
        $staged = @(git diff --cached --name-only 2>$null | Where-Object { -not [string]::IsNullOrWhiteSpace($_) })
        if ($staged.Count -eq 0) {
            return
        }

        $preview = ($staged | Select-Object -First 3) -join ", "
        if ($staged.Count -gt 3) {
            $preview += " (+" + ($staged.Count - 3) + " more)"
        }
        $ts = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
        $commitMsg = "Auto-update: $preview [$ts]"

        $commitOut = git commit -m $commitMsg 2>&1
        if ($LASTEXITCODE -ne 0) {
            Write-SyncLog "Commit failed: $($commitOut -join ' ')"
            return
        }

        $pushOut = git push origin $Branch 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-SyncLog "Synced ($($staged.Count) file(s)): $preview"
        } else {
            Write-SyncLog "Initial push failed ($($pushOut -join ' ')); attempting safe rebase..."
            $pullOut = git pull --rebase origin $Branch 2>&1
            if ($LASTEXITCODE -eq 0) {
                $retryOut = git push origin $Branch 2>&1
                if ($LASTEXITCODE -eq 0) {
                    Write-SyncLog "Synced after rebase ($($staged.Count) file(s)): $preview"
                } else {
                    Write-SyncLog "Retry push failed: $($retryOut -join ' ')"
                }
            } else {
                git rebase --abort 2>$null | Out-Null
                Write-SyncLog "Rebase aborted cleanly to protect local files: $($pullOut -join ' ')"
            }
        }
    }

    # Initial check in case changes were already pending before startup
    Invoke-GitSync

    $watcher = New-Object System.IO.FileSystemWatcher
    $watcher.Path = $RepoPath
    $watcher.IncludeSubdirectories = $true
    $watcher.NotifyFilter = [System.IO.NotifyFilters]'FileName, DirectoryName, LastWrite, Size'
    $watcher.InternalBufferSize = 65536
    $watcher.EnableRaisingEvents = $true

    $pendingSync    = $false
    $lastChangeTime = Get-Date
    $lastSweepTime  = Get-Date

    while ($true) {
        $result = $watcher.WaitForChanged([System.IO.WatcherChangeTypes]::All, 2000)

        if (-not $result.TimedOut) {
            if (-not (Test-IgnoredPath $result.Name)) {
                $pendingSync    = $true
                $lastChangeTime = Get-Date
            }
        }

        $now = Get-Date

        if ($pendingSync -and (($now - $lastChangeTime).TotalSeconds -ge $DebounceSec)) {
            Invoke-GitSync
            $pendingSync   = $false
            $lastSweepTime = Get-Date
        }
        elseif (($now - $lastSweepTime).TotalSeconds -ge $SweepSec) {
            Invoke-GitSync
            $lastSweepTime = Get-Date
        }
    }
}
finally {
    if ($watcher) { $watcher.Dispose() }
    if (Test-Path $PidFile) { Remove-Item $PidFile -Force -ErrorAction SilentlyContinue }
    if ($mutex) {
        try { $mutex.ReleaseMutex() } catch {}
        $mutex.Dispose()
    }
    Write-SyncLog "Watcher stopped (PID: $PID)."
}
