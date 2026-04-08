---
description: "審核 AI 做出的設計決策。Use when: 審核決策、review decisions、確認方案、決策審核"
agent: "agent"
argument-hint: "任務 ID（例如 T001）或留空查看全部"
---

你正在使用 AI Workflow Engine。使用者要審核 AI 的設計決策。

## 執行

1. 掃描所有任務的 `DECISIONS.md`，找出 ⏳ 待審核 的決策
2. 對每個待審核決策，用以下格式呈現：
   - 決策內容
   - 考慮過的替代方案
   - 選擇理由
   - 影響範圍
3. 詢問使用者是否確認（✅）、否決（❌）、或需要修改
4. 根據使用者回覆更新 DECISIONS.md
5. 如果決策被否決，記錄使用者的理由並重新規劃受影響的部分
