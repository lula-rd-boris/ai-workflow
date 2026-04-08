# AI Workflow Engine — 指令速查手冊

## 一、Copilot Chat 指令

在 VS Code 的 Copilot Chat 輸入框中輸入 `/` 即可看到所有可用指令。

### `/new-task`
**用途**：建立新任務並進入需求收集階段

```
/new-task 我的 REST API 伺服器
/new-task 自動化部署腳本
```

AI 會自動：
1. 建立任務目錄 `tasks/T001-xxx/`
2. 複製所有模板檔案（SPEC / PROGRESS / DECISIONS / BLOCKERS / OUTPUT）
3. 進入 INTAKE 階段，開始向你提問

---

### `/resume`
**用途**：接續未完成的任務

```
/resume            ← 自動選擇最適合接續的任務
/resume T001       ← 指定接續 T001
/resume T003       ← 指定接續 T003
```

**自動選擇邏輯（未指定任務 ID 時）**：
1. 讀取所有任務的 `PROGRESS.md` 和控制檔案
2. 排除已暫停的任務（有 `_PAUSE` 檔案）
3. 排除已完成的任務（Phase = DELIVER 且 Progress = 100%）
4. 優先級排序：
   - 🥇 有 `_PRIORITY` 檔案的任務（數字越小越優先）
   - 🥈 有 `_RESUME` 控制檔案的任務
   - 🥉 有使用者新反饋（`FEEDBACK.md` 被修改）的任務
   - 4️⃣ 有阻塞已被使用者回覆的任務
   - 5️⃣ 有被否決決策（❌）需要重做的任務
   - 6️⃣ 最近更新過的任務（`_LAST_ACTIVE` 時間戳）
   - 7️⃣ 進度最高的任務

AI 會先報告摘要，再開始推進。

---

### `/status`
**用途**：查看所有任務的目前狀態

```
/status            ← 查看所有任務概覽
/status T002       ← 查看 T002 的詳細狀態（在對話中指定）
```

輸出包含：所有任務的階段、進度、阻塞項、待審核決策。

---

### `/review-decisions`
**用途**：審核 AI 做出的設計決策

```
/review-decisions         ← 查看所有待審核決策
/review-decisions T001    ← 只看 T001 的決策
```

對每個 ⏳ 待審核的決策，你可以：
- ✅ 確認（同意 AI 的選擇）
- ❌ 否決（說明理由，AI 會重做）
- 🔄 修改（提供你的方案）

---

## 二、PowerShell 腳本

### 建立任務
```powershell
# 基本用法
.\scripts\new-task.ps1 -Name "任務名稱"

# 指定技術棧
.\scripts\new-task.ps1 -Name "高效能服務" -Stack go
.\scripts\new-task.ps1 -Name "API 伺服器" -Stack node    # 預設值
```

### 查看狀態
```powershell
# 所有任務概覽
.\scripts\status.ps1

# 特定任務詳情
.\scripts\status.ps1 -TaskId T001 -Detailed
```

### 啟動 Web Dashboard
```powershell
# 前景執行
node scripts\dashboard\server.js

# 背景執行（不佔終端機）
Start-Job { node C:\Users\user\projects\ai-workflow\scripts\dashboard\server.js }

# 開啟瀏覽器
Start-Process http://localhost:3099
```

---

## 三、檔案操作介入（不需開 Chat）

你可以直接在檔案總管或 VS Code 中操作這些檔案來控制 AI 行為：

### 控制檔案（建立在任務目錄中，例如 `tasks/T001-xxx/`）

| 檔案名稱 | 操作 | 效果 |
|----------|------|------|
| `_PAUSE` | 建立空檔案 | AI 跳過此任務，不再推進 |
| `_RESUME` | 建立空檔案 | 告訴 AI 優先接續此任務（刪除 `_PAUSE` 也可以恢復）|
| `_PRIORITY` | 內容寫數字 1-5 | 設定優先級，1 = 最高（覆蓋預設排序）|
| `_LAST_ACTIVE` | AI 自動維護 | 記錄最後活動時間，用於 resume 排序 |

```powershell
# 範例：暫停 T002
New-Item tasks\T002-xxx\_PAUSE -ItemType File

# 範例：設定 T001 為最高優先
Set-Content tasks\T001-xxx\_PRIORITY -Value "1"

# 範例：恢復 T002
Remove-Item tasks\T002-xxx\_PAUSE
```

### 內容檔案（直接編輯）

| 檔案 | 你可以做什麼 |
|------|-------------|
| `FEEDBACK.md` | 建立此檔案，寫任何反饋、修改方向、想法。AI 下次啟動會讀取 |
| `SPEC.md` | 直接修改需求規格，AI 會偵測變更並調整計畫 |
| `BLOCKERS.md` | 在「使用者回覆」區域填寫答案，解除 AI 的阻塞 |
| `DECISIONS.md` | 把 ⏳ 改為 ✅（確認）或 ❌（否決，需附理由）|

### BLOCKERS.md 回覆範例

AI 寫了這段：
```markdown
## B001: 資料庫選擇
- **描述**: 不確定要用 PostgreSQL 還是 SQLite
- **需要**: 使用者確認資料庫偏好
- **狀態**: 🔴 等待中
- **使用者回覆**: 
```

你填入：
```markdown
- **使用者回覆**: 用 PostgreSQL，之後要上雲端
```

AI 下次 resume 時會自動讀取並繼續。

### DECISIONS.md 審核範例

AI 寫了這段：
```markdown
## D001: API 框架選擇
- **決策**: 使用 Fastify
- **替代方案**: Express, Koa, Hono
- **理由**: 效能好、TypeScript 支援佳
- **狀態**: ⏳ 待審核
```

你要否決：
```markdown
- **狀態**: ❌ 被否決
- **使用者備註**: 改用 Hono，我們要部署到 edge runtime
```

---

## 四、Web Dashboard (http://localhost:3099)

- 自動每 30 秒更新（可在 `config.json` 的 `dashboard.autoRefreshSeconds` 調整）
- 點擊任務卡片展開詳情
- 顏色代碼：
  - 🔵 藍色左邊框 = 進行中
  - 🔴 紅色左邊框 = 有阻塞
  - 🟢 綠色左邊框 = 已完成
  - ⚫ 灰色左邊框 + 半透明 = 暫停中
- API 端點：`GET http://localhost:3099/api/tasks` 回傳 JSON

---

## 五、典型工作流程

```
第一天上午：
  你：/new-task 使用者管理 API
  AI：提問 3-5 輪（INTAKE）
  你：回答問題
  AI：產出 SPEC.md（⏳ 待審核）
  你：看 SPEC.md，確認或修改

第一天下午：
  你：/resume
  AI：讀到 SPEC 已確認 → 進入 PLAN → 開始 EXECUTE
  （你去做別的事）

第二天：
  你：開瀏覽器看 Dashboard，發現 T001 進度 40%，有 2 個待審核決策
  你：/review-decisions → 確認 1 個，否決 1 個
  你：/resume → AI 繼續

第三天：
  你：/status → T001 進度 85%，有 1 個阻塞
  你：打開 BLOCKERS.md 填寫回覆
  你：/resume → AI 讀到回覆，繼續完成
  AI：進入 REVIEW → 跑測試 → 產出 OUTPUT.md → DELIVER
```
