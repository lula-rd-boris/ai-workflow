# AI Workflow — 狀態查看腳本
# 用法: .\status.ps1 [-TaskId "T001"] [-Verbose]

param(
    [string]$TaskId = "",
    [switch]$Detailed,
    [string]$WorkflowRoot = ""
)

# 自動偵測工作流根目錄
if (-not $WorkflowRoot) {
    $WorkflowRoot = Split-Path -Parent $PSScriptRoot
}
if (-not (Test-Path "$WorkflowRoot\config.json")) {
    $WorkflowRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
}

$config = Get-Content "$WorkflowRoot\config.json" | ConvertFrom-Json
$tasksDir = Join-Path $WorkflowRoot $config.paths.tasks

Write-Host ""
Write-Host "═══════════════════════════════════════════" -ForegroundColor DarkCyan
Write-Host "  🎯 AI Workflow Status" -ForegroundColor Cyan
Write-Host "═══════════════════════════════════════════" -ForegroundColor DarkCyan
Write-Host ""

# 取得所有任務目錄
$taskDirs = Get-ChildItem -Path $tasksDir -Directory -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -match "^$($config.tasks.idPrefix)\d+" }

if (-not $taskDirs) {
    Write-Host "  （無任何任務）" -ForegroundColor DarkGray
    Write-Host ""
    return
}

# 如果指定了特定任務
if ($TaskId) {
    $taskDirs = $taskDirs | Where-Object { $_.Name -like "$TaskId*" }
}

foreach ($dir in $taskDirs) {
    $progressFile = Join-Path $dir.FullName "PROGRESS.md"
    $blockersFile = Join-Path $dir.FullName "BLOCKERS.md"
    $decisionsFile = Join-Path $dir.FullName "DECISIONS.md"
    $pauseFile = Join-Path $dir.FullName "_PAUSE"
    
    $isPaused = Test-Path $pauseFile
    
    # 解析 PROGRESS.md
    $phase = "UNKNOWN"
    $progress = "0%"
    $updated = "N/A"
    
    if (Test-Path $progressFile) {
        $content = Get-Content $progressFile -Raw
        if ($content -match "Phase:\s*(.+)") { $phase = $Matches[1].Trim() }
        if ($content -match "Progress:\s*(.+)") { $progress = $Matches[1].Trim() }
        if ($content -match "Updated:\s*(.+)") { $updated = $Matches[1].Trim() }
    }
    
    # 計算阻塞數
    $blockerCount = 0
    if (Test-Path $blockersFile) {
        $blockerContent = Get-Content $blockersFile -Raw
        $blockerCount = ([regex]::Matches($blockerContent, '🔴')).Count
    }
    
    # 計算待審核決策數
    $pendingDecisions = 0
    if (Test-Path $decisionsFile) {
        $decContent = Get-Content $decisionsFile -Raw
        $pendingDecisions = ([regex]::Matches($decContent, '⏳')).Count
    }
    
    # 狀態顏色
    $statusColor = if ($isPaused) { "DarkYellow" }
                   elseif ($blockerCount -gt 0) { "Red" }
                   elseif ($phase -eq "DELIVER") { "Green" }
                   else { "White" }
    
    $pauseIndicator = if ($isPaused) { " ⏸️ PAUSED" } else { "" }
    
    Write-Host "  ┌─ $($dir.Name)$pauseIndicator" -ForegroundColor $statusColor
    Write-Host "  │  階段: $phase  |  進度: $progress  |  更新: $updated" -ForegroundColor Gray
    
    if ($blockerCount -gt 0) {
        Write-Host "  │  🔴 阻塞: $blockerCount 個待處理" -ForegroundColor Red
    }
    if ($pendingDecisions -gt 0) {
        Write-Host "  │  ⏳ 決策: $pendingDecisions 個待審核" -ForegroundColor Yellow
    }
    
    if ($Detailed -and (Test-Path $progressFile)) {
        Write-Host "  │" -ForegroundColor DarkGray
        $lines = Get-Content $progressFile
        $inSection = $false
        foreach ($line in $lines) {
            if ($line -match "^## [✅🔄📋]") { $inSection = $true }
            elseif ($line -match "^## " -and $inSection) { $inSection = $false }
            
            if ($inSection -and $line.Trim()) {
                Write-Host "  │  $line" -ForegroundColor DarkGray
            }
        }
    }
    
    Write-Host "  └─────────────────────────────────" -ForegroundColor DarkGray
    Write-Host ""
}

# 摘要
$totalTasks = $taskDirs.Count
$blockedTasks = ($taskDirs | Where-Object {
    $bf = Join-Path $_.FullName "BLOCKERS.md"
    (Test-Path $bf) -and ((Get-Content $bf -Raw) -match '🔴')
}).Count
$pausedTasks = ($taskDirs | Where-Object { Test-Path (Join-Path $_.FullName "_PAUSE") }).Count

$summaryLine = "  Total: $totalTasks tasks | Blocked: $blockedTasks | Paused: $pausedTasks"
Write-Host $summaryLine -ForegroundColor Cyan
Write-Host ""
