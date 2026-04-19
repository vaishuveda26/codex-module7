const SAMPLE = `Submit project update today
Email mentor
Prepare slides for Friday demo
Buy snacks for study group
Read agentic workflow chapter
Plan something for later`;

const PLACEHOLDER_THREADS = [
  ["intakeThread", "Intake Thread", "Intake Agent"],
  ["priorityThread", "Priority Thread", "Priority Agent"],
  ["scheduleThread", "Schedule Thread", "Scheduling Agent"],
  ["reviewThread", "Review Thread", "Review Agent"],
  ["coordinatorThread", "Coordinator Thread", "Coordinator Agent"]
].map(([id, title, agent]) => ({ id, title, agent, stages: [] }));

const input = document.getElementById("todo-input");
const sampleBtn = document.getElementById("sample-btn");
const runBtn = document.getElementById("run-btn");
const errorBox = document.getElementById("error");
const threadsBox = document.getElementById("threads");
const todayList = document.getElementById("today-list");
const weekList = document.getElementById("week-list");
const laterList = document.getElementById("later-list");

input.value = SAMPLE;
renderThreads(PLACEHOLDER_THREADS);
renderBoard({ today: [], thisWeek: [], later: [] });

sampleBtn.addEventListener("click", () => {
  input.value = SAMPLE;
});

runBtn.addEventListener("click", async () => {
  const text = input.value.trim();
  if (!text) {
    setError("Add a few tasks before running the workflow.");
    return;
  }

  setError("");
  runBtn.disabled = true;
  runBtn.textContent = "Running...";

  try {
    const response = await fetch("/api/multi-agent/todos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text })
    });

    const payload = await response.json();

    if (!response.ok) {
      throw new Error(payload.error || "Workflow failed.");
    }

    renderThreads(payload.threads || PLACEHOLDER_THREADS);
    renderBoard(payload.board || { today: [], thisWeek: [], later: [] });
  } catch (error) {
    setError(error.message);
  } finally {
    runBtn.disabled = false;
    runBtn.textContent = "Run Multi-Agent Workflow";
  }
});

function renderThreads(threads) {
  threadsBox.innerHTML = threads
    .map((thread) => {
      const stageHtml = (thread.stages || []).length
        ? thread.stages.map((stage) => renderStage(stage)).join("")
        : `<p class="empty">Run workflow to populate this thread.</p>`;

      return `
        <article class="thread-card">
          <div class="thread-head">
            <span>${escapeHtml(thread.agent)}</span>
            <h3>${escapeHtml(thread.title)}</h3>
          </div>
          ${stageHtml}
        </article>
      `;
    })
    .join("");
}

function renderStage(stage) {
  return `
    <article class="stage-card">
      <h4>${escapeHtml(stage.title)} <span class="badge ${escapeHtml(stage.status)}">${escapeHtml(stage.status)}</span></h4>
      <p>${escapeHtml(stage.message)}</p>
      <p class="meta"><strong>Input:</strong> ${escapeHtml(formatValue(stage.details?.input))}</p>
      <p class="meta"><strong>Decision:</strong> ${escapeHtml(formatValue(stage.details?.decision))}</p>
      <p class="meta"><strong>Handoff:</strong> ${escapeHtml(formatValue(stage.details?.handoff))}</p>
      <p class="meta"><strong>Changed:</strong> ${escapeHtml(formatValue(stage.details?.changed))}</p>
    </article>
  `;
}

function renderBoard(board) {
  fillLane(todayList, board.today || []);
  fillLane(weekList, board.thisWeek || []);
  fillLane(laterList, board.later || []);
}

function fillLane(node, tasks) {
  if (!tasks.length) {
    node.innerHTML = "<li class=\"empty\">No tasks yet.</li>";
    return;
  }

  node.innerHTML = tasks
    .map((task) => {
      const notes = task.notes?.length ? ` <em>${task.notes.join(" ")}</em>` : "";
      return `<li><strong>${escapeHtml(task.title)}</strong><span>${escapeHtml(task.category)} - P${task.priority}</span>${notes}</li>`;
    })
    .join("");
}

function formatValue(value) {
  if (Array.isArray(value)) {
    return value.length ? value.join(", ") : "None";
  }

  if (value && typeof value === "object") {
    return Object.entries(value)
      .map(([k, v]) => `${k}: ${v}`)
      .join(", ");
  }

  return value == null || value === "" ? "None" : String(value);
}

function setError(message) {
  errorBox.textContent = message;
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
