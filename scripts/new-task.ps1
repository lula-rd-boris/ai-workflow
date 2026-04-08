# AI Workflow — 新增任務腳本
# 用法: .\new-task.ps1 -Name "任務名稱" [-Stack "node"|"go"]

param(
    [Parameter(Mandatory = $true)]
    [string]$Name,
    
    [ValidateSet("node", "go")]
    [string]$Stack = "node",

    [string]$WorkflowRoot = ""
)

# 自動偵測工作流根目錄
if (-not $WorkflowRoot) {
    if ($PSScriptRoot) {
        $WorkflowRoot = Split-Path -Parent $PSScriptRoot
    } else {
        $WorkflowRoot = Get-Location
    }
}
if (-not (Test-Path "$WorkflowRoot\config.json")) {
    $WorkflowRoot = Split-Path -Parent $WorkflowRoot
}

$config = Get-Content "$WorkflowRoot\config.json" | ConvertFrom-Json
$tasksDir = Join-Path $WorkflowRoot $config.paths.tasks
$templateDir = Join-Path $WorkflowRoot $config.tasks.templateDir

# 取得下一個任務 ID
$existingTasks = Get-ChildItem -Path $tasksDir -Directory -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -match "^$($config.tasks.idPrefix)\d+" } |
    ForEach-Object { [int]($_.Name -replace "^$($config.tasks.idPrefix)", "" -replace "-.*$", "") }

$nextId = if ($existingTasks) { ($existingTasks | Measure-Object -Maximum).Maximum + 1 } else { 1 }
$taskId = "{0}{1:D3}" -f $config.tasks.idPrefix, $nextId

# 安全的目錄名稱
$safeName = $Name -replace '[^\w\-]', '_'
$taskDirName = "$taskId-$safeName"
$taskDir = Join-Path $tasksDir $taskDirName

# 建立任務目錄
New-Item -ItemType Directory -Path $taskDir -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $taskDir "src") -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $taskDir "logs") -Force | Out-Null

# 複製並填充模板
$timestamp = Get-Date -Format "yyyy-MM-dd HH:mm"
$templateFiles = Get-ChildItem -Path $templateDir -File

foreach ($file in $templateFiles) {
    $content = Get-Content $file.FullName -Raw
    $content = $content -replace '\{TASK_ID\}', $taskId
    $content = $content -replace '\{TASK_NAME\}', $Name
    $content = $content -replace '\{CREATED_AT\}', $timestamp
    $content = $content -replace '\{timestamp\}', $timestamp
    Set-Content -Path (Join-Path $taskDir $file.Name) -Value $content -Encoding UTF8
}

# 輸出結果
Write-Host ""
Write-Host "`n✅ 任務建立成功！" -ForegroundColor Green
Write-Host "   ID:   $taskId"
Write-Host "   名稱: $Name"
Write-Host "   路徑: $taskDir"
Write-Host "   技術: $Stack"
Write-Host ""
Write-Host "下一步：在 Copilot Chat 中使用 '/resume $taskId' 進入 INTAKE 階段" -ForegroundColor Yellow
Write-Host ""
