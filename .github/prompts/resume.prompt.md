---
description: "接續 AI 工作流任務。Use when: 繼續任務、接續進度、resume task、繼續工作"
agent: "agent"
argument-hint: "任務 ID（例如 T001）或留空自動偵測"
---

你正在使用 AI Workflow Engine。執行會話啟動協議：

## 啟動步驟

1. 讀取 [DASHBOARD.md](../../DASHBOARD.md) 了解所有任務現況
2. 列出 `tasks/` 下所有 `T*` 目錄
3. 對每個任務讀取：`PROGRESS.md`（階段、進度）、是否有控制檔案（`_PAUSE`、`_RESUME`、`_PRIORITY`、`_LAST_ACTIVE`）
4. 掃描所有 `tasks/*/FEEDBACK.md` 檢查使用者是否留下新反饋
5. 掃描所有 `tasks/*/BLOCKERS.md` 檢查「使用者回覆」欄位是否有新內容
6. 掃描所有 `tasks/*/DECISIONS.md` 檢查是否有 ❌ 被否決的決策
7. 向使用者報告摘要（表格形式），然後宣告要接續哪個任務

## 自動選擇邏輯（未指定任務 ID 時）

按以下優先順序選擇唯一一個任務：

1. **排除**：有 `_PAUSE` 檔案的任務、Phase=DELIVER 且 Progress=100% 的任務
2. **最優先**：有 `_PRIORITY` 檔案的任務，數字越小越優先（1 最高）
3. **次優先**：有 `_RESUME` 控制檔案的任務（處理後刪除此檔案）
4. **第三**：`FEEDBACK.md` 存在且內容非空的任務（使用者有新反饋）
5. **第四**：`BLOCKERS.md` 中有「使用者回覆」已填寫但狀態仍為 🔴 的任務（阻塞已被回覆）
6. **第五**：`DECISIONS.md` 中有 ❌ 被否決決策的任務（需要重做決策）
7. **第六**：`_LAST_ACTIVE` 時間戳最近的任務（最近推進過的）
8. **最後**：進度百分比最高的任務（先完成接近完成的）

如果仍然無法決定，列出候選任務讓使用者選。

## 接續後的每一步都必須

- 更新該任務的 `_LAST_ACTIVE`（寫入當前 ISO 時間戳）
- 更新該任務的 `PROGRESS.md`
- 如有新決策，記錄到 `DECISIONS.md`
- 如遇阻塞，記錄到 `BLOCKERS.md`
- 更新 `DASHBOARD.md`
- 如果讀取到 `FEEDBACK.md`，處理後在檔案末尾追加 `---\n> ✅ 已讀取 {timestamp}` 標記
