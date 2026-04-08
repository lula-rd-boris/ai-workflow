# AI Workflow Engine

一套檔案驅動的 AI 自動化工作流系統，讓 Copilot 全自動運行你的開發任務。

## 核心概念

```
你下指令 → AI 提問釐清需求 → AI 自主執行 → 你隨時觀察/介入 → AI 交付成果
```

- **AI 自主決策**：AI 做出設計選擇並記錄理由，你事後審核
- **多任務並行**：支援同時追蹤 5+ 獨立任務
- **可中斷不中止**：你可以隨時觀察、介入、引導，不影響流程
- **持久化狀態**：所有進度寫入檔案，AI 每次啟動自動接續

## 快速開始

### 1. 建立新任務

在 Copilot Chat 輸入：
```
/new-task 我的 API 伺服器
```

或在終端機執行：
```powershell
.\scripts\new-task.ps1 -Name "我的 API 伺服器" -Stack node
```

### 2. AI 自動進入提問階段

AI 會問你 3-5 輪問題，涵蓋：
- 功能範圍與核心需求
- 技術約束與效能需求
- 安全需求與邊界條件
- 錯誤處理與部署環境

### 3. 確認規格後 AI 自動執行

AI 填好 SPEC.md 後標記 `⏳ 待審核`，你確認後 AI 就開始實作。

### 4. 隨時觀察進度

**三種方式：**

| 方式 | 說明 |
|------|------|
| **Web Dashboard** | `node scripts/dashboard/server.js` → 開啟 http://localhost:3099 |
| **Markdown 檔案** | 直接在 VS Code 開啟 `DASHBOARD.md` 或各任務的 `PROGRESS.md` |
| **終端機腳本** | `.\scripts\status.ps1` 或 `.\scripts\status.ps1 -TaskId T001 -Detailed` |
| **Copilot Chat** | 輸入 `/status` |

## 任務生命週期

```
INTAKE → SPEC → PLAN → EXECUTE → REVIEW → DELIVER
  ↑                                         ↓
  └── 使用者可在任何階段介入修改 ──────────────┘
```

| 階段 | 說明 | AI 行為 |
|------|------|---------|
| **INTAKE** | 需求收集 | AI 結構化提問，直到釐清所有邊界條件 |
| **SPEC** | 規格確認 | AI 產出完整技術規格，等你確認 |
| **PLAN** | 任務拆解 | AI 將規格拆解為可執行的子任務清單 |
| **EXECUTE** | 實作 | AI 逐步寫程式，每步更新進度 |
| **REVIEW** | 審查 | AI 自動跑 lint、測試、安全檢查 |
| **DELIVER** | 交付 | AI 產出交付報告和部署指引 |

## 介入方式

**不需要開 Chat 就能介入：**

| 你想要... | 操作方式 |
|-----------|----------|
| 提供反饋 | 在任務目錄建立 `FEEDBACK.md` 寫你的想法 |
| 調整優先順序 | 在任務目錄建立 `_PRIORITY` 檔案（內容 1-5，1 最高） |
| 暫停任務 | 在任務目錄建立空的 `_PAUSE` 檔案 |
| 恢復任務 | 刪除 `_PAUSE` 或建立 `_RESUME` 檔案 |
| 回答 AI 的問題 | 在 `BLOCKERS.md` 的「使用者回覆」欄位填寫 |
| 修改需求 | 直接編輯 `SPEC.md` |
| 否決 AI 決策 | 在 `DECISIONS.md` 將狀態改為 ❌ 並寫理由 |

## Copilot 指令速查

| 指令 | 說明 |
|------|------|
| `/new-task` | 建立新任務，進入 INTAKE 提問階段 |
| `/resume` | 接續未完成的任務 |
| `/status` | 查看所有任務狀態 |
| `/review-decisions` | 審核 AI 的設計決策 |

## 目錄結構

```
ai-workflow/
├── DASHBOARD.md              ← 主控台（所有任務概覽）
├── config.json               ← 工作流配置
├── .github/
│   ├── copilot-instructions.md  ← AI 行為協議
│   ├── prompts/              ← Copilot 指令
│   │   ├── new-task.prompt.md
│   │   ├── resume.prompt.md
│   │   ├── status.prompt.md
│   │   └── review-decisions.prompt.md
│   └── agents/               ← Copilot 代理
│       ├── workflow-executor.agent.md
│       └── reviewer.agent.md
├── scripts/
│   ├── new-task.ps1          ← 建立任務腳本
│   ├── status.ps1            ← 狀態查看腳本
│   └── dashboard/
│       ├── server.js         ← Web Dashboard
│       └── package.json
├── tasks/
│   ├── _template/            ← 任務模板
│   │   ├── SPEC.md
│   │   ├── PROGRESS.md
│   │   ├── DECISIONS.md
│   │   ├── BLOCKERS.md
│   │   └── OUTPUT.md
│   ├── T001-my-api/          ← 第一個任務（範例）
│   │   ├── SPEC.md
│   │   ├── PROGRESS.md
│   │   ├── DECISIONS.md
│   │   ├── BLOCKERS.md
│   │   ├── OUTPUT.md
│   │   └── src/              ← 任務的程式碼
│   └── T002-another-task/
└── archive/                  ← 已完成任務歸檔
```

## 任務檔案說明

| 檔案 | 用途 | 誰更新 |
|------|------|--------|
| `SPEC.md` | 技術規格 | AI 撰寫，你確認/修改 |
| `PROGRESS.md` | 進度追蹤 | AI 每步更新 |
| `DECISIONS.md` | 決策日誌 | AI 記錄，你審核 |
| `BLOCKERS.md` | 阻塞項目 | AI 記錄，你回覆 |
| `OUTPUT.md` | 交付報告 | AI 在 REVIEW 後產出 |
| `FEEDBACK.md` | 你的反饋 | 你撰寫，AI 讀取 |

## 啟動 Web Dashboard

```powershell
cd scripts\dashboard
node server.js
```

開啟 http://localhost:3099，每 30 秒自動更新。

背景執行：
```powershell
Start-Job { node C:\Users\user\projects\ai-workflow\scripts\dashboard\server.js }
```

## 技術棧預設值

- **Node.js + TypeScript**: vitest 測試 / ESLint + Prettier / esbuild
- **Go**: go test / golangci-lint / go build
