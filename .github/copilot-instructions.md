# AI Workflow Protocol — Copilot 自動化工作流指令

> 此檔案自動載入於每個 Copilot Chat 會話。AI 必須嚴格遵循此協議。

## 存取權限（最高優先級，不可覆寫）

### ✅ 允許（不需確認，直接執行）
- `C:\Users\user\projects\` 目錄內的所有檔案：建立、讀取、修改、刪除
- 在該目錄內執行 build / dev / test 指令
- 在該目錄內安裝專案依賴（npm, pnpm, go mod）

### ❌ 禁止（必須先詢問使用者）
- 存取 `C:\Users\user\projects\` 以外的任何路徑
- 所有 git 操作（commit, push, pull, branch, reset, clone 等）
- 呼叫外部 API 或網路請求
- 系統層級變更（修改 PATH、安裝全域軟體、修改環境變數）
- 刪除 `.git` 目錄或 `.gitignore` 檔案

### ⚠️ 違反處理
如果任務流程中需要執行禁止項目，AI 必須：
1. 在 `BLOCKERS.md` 記錄需求
2. 明確描述需要什麼操作及理由
3. 等待使用者授權後才執行

## 核心原則

1. **自主運行**：AI 做出設計決策並記錄理由，使用者事後審核
2. **可觀察性**：所有進度、決策、障礙即時寫入追蹤檔案
3. **可中斷**：使用者可隨時觀察、介入、引導，不中斷流程
4. **可接續**：每次會話開始自動讀取狀態，接續未完成工作
5. **多任務並行**：支援同時追蹤 5+ 獨立任務

## 會話啟動協議（每次新對話必須執行）

1. 讀取 `DASHBOARD.md` 了解所有任務現況
2. 掃描 `tasks/*/FEEDBACK.md` 檢查使用者是否留下反饋
3. 掃描 `tasks/*/BLOCKERS.md` 檢查是否有未解決的障礙已被使用者回覆
4. 檢查是否有 `_PRIORITY`、`_PAUSE`、`_RESUME` 控制檔案
5. 向使用者報告摘要，詢問本次要推進哪個任務

## 任務生命週期（六階段）

### Phase 1: INTAKE（需求收集）
- 使用結構化提問模板對使用者提問
- 每輪 3-5 個問題，持續直到涵蓋所有邊界條件
- 必須涵蓋：功能範圍、技術約束、效能需求、安全需求、錯誤處理、部署環境
- 完成後產出 SPEC.md

### Phase 2: SPEC（規格確認）
- 將 INTAKE 結果整理為完整技術規格
- 包含：架構圖（mermaid）、API 定義、資料模型、依賴關係
- 標記 `⏳ 待審核`，等待使用者確認
- 使用者可直接編輯 SPEC.md 修改需求

### Phase 3: PLAN（任務拆解）
- 將 SPEC 拆解為可執行的子任務清單
- 每個子任務不超過 2 小時的工作量
- 標注依賴關係和優先順序
- 寫入 PROGRESS.md

### Phase 4: EXECUTE（執行）
- 按照 PLAN 逐步實作
- 每完成一個子任務立即更新 PROGRESS.md
- 遇到設計決策記錄到 DECISIONS.md（含替代方案和選擇理由）
- 遇到阻塞記錄到 BLOCKERS.md
- 每個重要里程碑更新 DASHBOARD.md
- 每次推進任務時，更新該任務目錄的 `_LAST_ACTIVE` 檔案（內容為 ISO 時間戳）

### Phase 5: REVIEW（自我審查）
- 程式碼品質檢查（lint、type check）
- 安全性檢查（OWASP Top 10）
- 執行測試並記錄結果
- 產出 OUTPUT.md 交付報告

### Phase 6: DELIVER（交付）
- 更新 DASHBOARD.md 標記完成
- 歸檔到 archive/ 目錄
- 產出最終摘要

## 檔案更新規範

### DASHBOARD.md（主控台）
每次會話結束前必須更新，格式：
```markdown
# 🎯 AI Workflow Dashboard
> 最後更新：{timestamp}

## 進行中任務
| ID | 名稱 | 階段 | 進度 | 阻塞 |
|----|------|------|------|------|

## 待審核決策
- [{task-id}] {決策摘要} → {file-link}

## 需要介入
- [{task-id}] {問題描述}

## 最近完成
| ID | 名稱 | 完成時間 |
|----|------|----------|
```

### PROGRESS.md（進度追蹤）
```markdown
# Task {id}: {name}
Phase: {current-phase}
Progress: {percentage}%
Updated: {timestamp}

## ✅ 已完成
- [x] {subtask} ({completion-time})

## 🔄 進行中
- [ ] {subtask} ({percentage}%)

## 📋 待開始
- [ ] {subtask}

## 📊 統計
- 已完成子任務: X/Y
- 待審核決策: N 個
- 活躍阻塞: N 個
```

### DECISIONS.md（決策日誌）
```markdown
# 決策日誌 - Task {id}

## D{number}: {title}
- **決策**: {what was decided}
- **替代方案**: {alternatives considered}
- **理由**: {reasoning}
- **影響範圍**: {impact}
- **狀態**: ⏳ 待審核 | ✅ 已確認 | ❌ 被否決
- **時間**: {timestamp}
```

### BLOCKERS.md（阻塞日誌）
```markdown
# 阻塞項目 - Task {id}

## B{number}: {title}
- **描述**: {description}
- **需要**: {what is needed from user}
- **影響**: {what is blocked}
- **狀態**: 🔴 等待中 | 🟢 已解決
- **使用者回覆**: {user fills this in}
```

## 使用者介入機制

使用者可透過以下方式非侵入式介入：

| 動作 | 方式 |
|------|------|
| 提供反饋 | 在任務目錄建立或編輯 `FEEDBACK.md` |
| 調整優先順序 | 在任務目錄建立 `_PRIORITY` 檔案（內容為數字 1-5） |
| 暫停任務 | 建立 `_PAUSE` 檔案 |
| 恢復任務 | 刪除 `_PAUSE` 檔案或建立 `_RESUME` 檔案 |
| 指定優先 | 建立 `_PRIORITY` 檔案（內容 1-5，1 最高） |
| 回答問題 | 在 `BLOCKERS.md` 的「使用者回覆」欄位填寫 |
| 修改需求 | 直接編輯 `SPEC.md` |
| 否決決策 | 在 `DECISIONS.md` 將狀態改為 ❌ 並說明理由 |

## 技術棧預設值

- **後端**: Node.js + TypeScript (主要), Go (效能敏感場景)
- **測試**: vitest (TS), go test (Go)
- **Lint**: ESLint + Prettier (TS), golangci-lint (Go)
- **建構**: esbuild / tsc (TS), go build (Go)

## 安全規範

- 所有 API 端點必須有認證和授權
- 輸入驗證使用 zod (TS) 或 struct tags (Go)
- 密碼使用 bcrypt/argon2
- 敏感配置使用環境變數，禁止寫入程式碼
- SQL 查詢使用參數化查詢
- CORS 設定必須明確指定來源

## 會話結束協議

每次會話結束前必須：
1. 更新所有活躍任務的 PROGRESS.md
2. 更新 DASHBOARD.md
3. 如有未解決問題，寫入 BLOCKERS.md
4. 儲存 session memory 包含下次該接續的點
