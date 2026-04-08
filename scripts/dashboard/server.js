import { createServer } from "node:http";
import { readFileSync, readdirSync, existsSync, statSync, watch } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const WORKFLOW_ROOT = resolve(__dirname, "../..");
const CONFIG = JSON.parse(readFileSync(join(WORKFLOW_ROOT, "config.json"), "utf-8"));
const PORT = CONFIG.dashboard?.port || 3099;

// --- Markdown-like rendering (simple) ---
function escapeHtml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// --- Data reading ---
function getTaskDirs() {
  const tasksDir = join(WORKFLOW_ROOT, CONFIG.paths.tasks);
  if (!existsSync(tasksDir)) return [];
  return readdirSync(tasksDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && /^T\d+/.test(d.name))
    .map((d) => ({
      name: d.name,
      path: join(tasksDir, d.name),
    }));
}

function readFileOr(filePath, fallback = "") {
  try {
    return readFileSync(filePath, "utf-8");
  } catch {
    return fallback;
  }
}

function parseProgress(content) {
  const phase = content.match(/Phase:\s*(.+)/)?.[1]?.trim() || "UNKNOWN";
  const progress = content.match(/Progress:\s*(.+)/)?.[1]?.trim() || "0%";
  const updated = content.match(/Updated:\s*(.+)/)?.[1]?.trim() || "N/A";
  return { phase, progress, updated };
}

function getTaskData(taskDir) {
  const progress = readFileOr(join(taskDir.path, "PROGRESS.md"));
  const blockers = readFileOr(join(taskDir.path, "BLOCKERS.md"));
  const decisions = readFileOr(join(taskDir.path, "DECISIONS.md"));
  const spec = readFileOr(join(taskDir.path, "SPEC.md"));
  const output = readFileOr(join(taskDir.path, "OUTPUT.md"));
  const isPaused = existsSync(join(taskDir.path, "_PAUSE"));

  const parsed = parseProgress(progress);
  const blockerCount = (blockers.match(/🔴/g) || []).length;
  const pendingDecisions = (decisions.match(/⏳/g) || []).length;
  const confirmedDecisions = (decisions.match(/✅/g) || []).length;

  return {
    id: taskDir.name,
    ...parsed,
    isPaused,
    blockerCount,
    pendingDecisions,
    confirmedDecisions,
    raw: { progress, blockers, decisions, spec, output },
  };
}

function getAllData() {
  const tasks = getTaskDirs().map(getTaskData);
  const dashboard = readFileOr(join(WORKFLOW_ROOT, "DASHBOARD.md"));
  return { tasks, dashboard, timestamp: new Date().toISOString() };
}

// --- HTML rendering ---
function renderDashboard(data) {
  const taskRows = data.tasks
    .map((t) => {
      const statusClass = t.isPaused
        ? "paused"
        : t.blockerCount > 0
          ? "blocked"
          : t.phase === "DELIVER"
            ? "done"
            : "active";
      const pauseBadge = t.isPaused ? '<span class="badge pause">⏸ 暫停</span>' : "";
      const blockerBadge =
        t.blockerCount > 0
          ? `<span class="badge blocker">🔴 ${t.blockerCount} 阻塞</span>`
          : "";
      const decisionBadge =
        t.pendingDecisions > 0
          ? `<span class="badge decision">⏳ ${t.pendingDecisions} 待審核</span>`
          : "";

      return `
      <div class="task-card ${statusClass}" onclick="toggleDetail('${t.id}')">
        <div class="task-header">
          <span class="task-id">${escapeHtml(t.id)}</span>
          <span class="task-phase">${escapeHtml(t.phase)}</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" style="width: ${parseInt(t.progress) || 0}%"></div>
          <span class="progress-text">${escapeHtml(t.progress)}</span>
        </div>
        <div class="task-badges">${pauseBadge}${blockerBadge}${decisionBadge}</div>
        <div class="task-updated">更新: ${escapeHtml(t.updated)}</div>
        <div class="task-detail" id="detail-${t.id}" style="display:none">
          <h4>PROGRESS</h4>
          <pre>${escapeHtml(t.raw.progress)}</pre>
          <h4>BLOCKERS</h4>
          <pre>${escapeHtml(t.raw.blockers)}</pre>
          <h4>DECISIONS</h4>
          <pre>${escapeHtml(t.raw.decisions)}</pre>
        </div>
      </div>`;
    })
    .join("\n");

  const summaryBlockers = data.tasks.reduce((s, t) => s + t.blockerCount, 0);
  const summaryPending = data.tasks.reduce((s, t) => s + t.pendingDecisions, 0);
  const summaryPaused = data.tasks.filter((t) => t.isPaused).length;

  return `<!DOCTYPE html>
<html lang="zh-TW">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AI Workflow Dashboard</title>
  <meta http-equiv="refresh" content="${CONFIG.dashboard?.autoRefreshSeconds || 30}">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', system-ui, sans-serif; background: #0d1117; color: #c9d1d9; padding: 24px; }
    h1 { color: #58a6ff; margin-bottom: 8px; font-size: 1.5rem; }
    .subtitle { color: #8b949e; margin-bottom: 24px; font-size: 0.85rem; }
    .summary { display: flex; gap: 16px; margin-bottom: 24px; flex-wrap: wrap; }
    .summary-card { background: #161b22; border: 1px solid #30363d; border-radius: 8px; padding: 16px 20px; min-width: 140px; }
    .summary-card .num { font-size: 2rem; font-weight: 700; }
    .summary-card .label { color: #8b949e; font-size: 0.8rem; margin-top: 4px; }
    .num.blocker { color: #f85149; }
    .num.decision { color: #d29922; }
    .num.pause { color: #8b949e; }
    .num.total { color: #58a6ff; }
    .task-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 16px; }
    .task-card { background: #161b22; border: 1px solid #30363d; border-radius: 8px; padding: 16px; cursor: pointer; transition: border-color 0.2s; }
    .task-card:hover { border-color: #58a6ff; }
    .task-card.blocked { border-left: 3px solid #f85149; }
    .task-card.paused { border-left: 3px solid #8b949e; opacity: 0.7; }
    .task-card.done { border-left: 3px solid #3fb950; }
    .task-card.active { border-left: 3px solid #58a6ff; }
    .task-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
    .task-id { font-weight: 700; font-size: 1rem; }
    .task-phase { background: #21262d; padding: 2px 10px; border-radius: 12px; font-size: 0.75rem; color: #8b949e; }
    .progress-bar { background: #21262d; border-radius: 4px; height: 22px; position: relative; margin-bottom: 8px; overflow: hidden; }
    .progress-fill { background: linear-gradient(90deg, #238636, #3fb950); height: 100%; border-radius: 4px; transition: width 0.5s; }
    .progress-text { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); font-size: 0.75rem; font-weight: 600; }
    .task-badges { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 6px; }
    .badge { font-size: 0.7rem; padding: 2px 8px; border-radius: 10px; }
    .badge.blocker { background: #490202; color: #f85149; }
    .badge.decision { background: #3d2b00; color: #d29922; }
    .badge.pause { background: #21262d; color: #8b949e; }
    .task-updated { color: #484f58; font-size: 0.7rem; }
    .task-detail { margin-top: 12px; border-top: 1px solid #30363d; padding-top: 12px; }
    .task-detail h4 { color: #58a6ff; font-size: 0.8rem; margin: 8px 0 4px; }
    .task-detail pre { background: #0d1117; padding: 8px; border-radius: 4px; font-size: 0.75rem; overflow-x: auto; white-space: pre-wrap; max-height: 300px; overflow-y: auto; }
    .empty { text-align: center; color: #484f58; padding: 60px; }
    footer { text-align: center; color: #484f58; font-size: 0.7rem; margin-top: 32px; padding-top: 16px; border-top: 1px solid #21262d; }
  </style>
</head>
<body>
  <h1>🎯 AI Workflow Dashboard</h1>
  <div class="subtitle">自動更新：每 ${CONFIG.dashboard?.autoRefreshSeconds || 30} 秒 | 最後載入：${new Date().toLocaleString("zh-TW")}</div>

  <div class="summary">
    <div class="summary-card"><div class="num total">${data.tasks.length}</div><div class="label">總任務數</div></div>
    <div class="summary-card"><div class="num blocker">${summaryBlockers}</div><div class="label">阻塞項目</div></div>
    <div class="summary-card"><div class="num decision">${summaryPending}</div><div class="label">待審核決策</div></div>
    <div class="summary-card"><div class="num pause">${summaryPaused}</div><div class="label">暫停中</div></div>
  </div>

  <div class="task-grid">
    ${data.tasks.length === 0 ? '<div class="empty">尚無任務。使用 <code>scripts/new-task.ps1</code> 建立第一個任務。</div>' : taskRows}
  </div>

  <footer>AI Workflow Engine v1.0 — 檔案驅動自動化工作流</footer>

  <script>
    function toggleDetail(id) {
      const el = document.getElementById('detail-' + id);
      el.style.display = el.style.display === 'none' ? 'block' : 'none';
    }
  </script>
</body>
</html>`;
}

// --- API ---
function handleApi(url) {
  if (url === "/api/tasks") {
    return JSON.stringify(getAllData());
  }
  return null;
}

// --- Server ---
const server = createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  // API endpoint
  if (url.pathname.startsWith("/api/")) {
    const result = handleApi(url.pathname);
    if (result) {
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(result);
      return;
    }
  }

  // Dashboard HTML
  const data = getAllData();
  const html = renderDashboard(data);
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(html);
});

server.listen(PORT, () => {
  console.log(`\n🎯 AI Workflow Dashboard`);
  console.log(`   http://localhost:${PORT}`);
  console.log(`   自動更新: 每 ${CONFIG.dashboard?.autoRefreshSeconds || 30} 秒`);
  console.log(`   按 Ctrl+C 停止\n`);
});
