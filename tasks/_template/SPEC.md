# Task {TASK_ID}: {TASK_NAME}

> 建立時間：{CREATED_AT}
> 階段：INTAKE

## 1. 概述
{簡要描述任務目標}

## 2. 功能需求
### 2.1 核心功能
- [ ] {功能 1}
- [ ] {功能 2}

### 2.2 邊界條件
- {條件 1}
- {條件 2}

## 3. 技術規格
### 3.1 技術棧
- 語言：{Node.js + TypeScript / Go}
- 框架：{framework}
- 資料庫：{database}

### 3.2 架構

```mermaid
graph TD
    A[Client] --> B[API Gateway]
    B --> C[Service]
    C --> D[Database]
```

### 3.3 API 定義
| Method | Path | 描述 |
|--------|------|------|
| GET | /api/v1/... | ... |

### 3.4 資料模型
```typescript
interface Example {
  id: string;
  // ...
}
```

## 4. 非功能需求
- **效能**: {latency, throughput}
- **安全**: {auth, encryption}
- **可用性**: {uptime, failover}
- **擴展性**: {scaling strategy}

## 5. 部署環境
- 目標環境：{production / staging / local}
- 容器化：{Docker / none}
- CI/CD：{pipeline}

## 6. 驗收標準
- [ ] {criterion 1}
- [ ] {criterion 2}
- [ ] 所有測試通過
- [ ] 無安全漏洞
- [ ] 文件完整

---
> **狀態**: ⏳ 草稿 | ✅ 已確認 | 🔄 修改中
>
> ✅ 已確認後 AI 方可進入 PLAN 階段
