const SAMPLE = `Submit project update today
Email mentor
Prepare slides for Friday demo
Buy snacks for study group
Read agentic workflow chapter
Plan something for later`;

const MODES = {
  single: {
    endpoint: "/api/single-agent/todos",
    caption: "Mode: singleAgentThread end-to-end ownership",
    placeholderThreads: [
      { id: "singleAgentThread", title: "Single Agent Thread", agent: "Single Agent", stages: [] }
    ]
  },
  multi: {
    endpoint: "/api/multi-agent/todos",
    caption: "Mode: specialist handoffs + coordinator final publish",
    placeholderThreads: [
      { id: "intakeThread", title: "Intake Thread", agent: "Intake Agent", stages: [] },
      { id: "priorityThread", title: "Priority Thread", agent: "Priority Agent", stages: [] },
      { id: "scheduleThread", title: "Schedule Thread", agent: "Scheduling Agent", stages: [] },
      { id: "reviewThread", title: "Review Thread", agent: "Review Agent", stages: [] },
      { id: "coordinatorThread", title: "Coordinator Thread", agent: "Coordinator Agent", stages: [] }
    ]
  }
};

let activeMode = "single";

const input = document.getElementById("todo-input");
const runBtn = document.getElementById("run-btn");
const sampleBtn = document.getElementById("sample-btn");
const singleTab = document.getElementById("single-tab");
const multiTab = document.getElementById("multi-tab");
const modeCaption = document.getElementById("mode-caption");
const errorBox = document.getElementById("error");
const threadGrid = document.getElementById("thread-grid");
const todayList = document.getElementById("today-list");
const weekList = document.getElementById("week-list");
const laterList = document.getElementById("later-list");

input.value = SAMPLE;
renderThreads(MODES.single.placeholderThreads);

sampleBtn.addEventListener("click", () => {
  input.value = SAMPLE;
});

singleTab.addEventListener("click", () => setMode("single"));
multiTab.addEventListener("click", () => setMode("multi"));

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
    const response = await fetch(MODES[activeMode].endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text })
    });

    const payload = await response.json();

    if (!response.ok) {
      throw new Error(payload.error || "Workflow failed.");
    }

    renderThreads(payload.threads || MODES[activeMode].placeholderThreads);
    renderBoard(payload.board || { today: [], thisWeek: [], later: [] });
  } catch (error) {
    setError(error.message);
  } finally {
    runBtn.disabled = false;
    runBtn.textContent = "Run workflow";
  }
});

function setMode(mode) {
  if (mode === activeMode) {
    return;
  }

  activeMode = mode;
  singleTab.classList.toggle("active", mode === "single");
  multiTab.classList.toggle("active", mode === "multi");
  modeCaption.textContent = MODES[mode].caption;
  setError("");
  renderThreads(MODES[mode].placeholderThreads);
  renderBoard({ today: [], thisWeek: [], later: [] });
}

function renderThreads(threads) {
  threadGrid.innerHTML = threads
    .map((thread) => {
      const stages = thread.stages || [];
      const stageHtml = stages.length
        ? stages.map((stage) => renderStage(stage)).join("")
        : `<p class="empty">Run the workflow to populate this thread.</p>`;

      return `
        <article class="thread-card">
          <div class="thread-head">
            <span>${escapeHtml(thread.agent)}</span>
            <h3>${escapeHtml(thread.title)}</h3>
          </div>
          <div class="stages">${stageHtml}</div>
        </article>
      `;
    })
    .join("");
}

function renderStage(stage) {
  return `
    <article class="stage">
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
    node.innerHTML = "<li class=\"empty\">No tasks</li>";
    return;
  }

  node.innerHTML = tasks
    .map((task) => {
      const notes = task.notes?.length ? ` <em>${task.notes.join(" ")}</em>` : "";
      return `<li><strong>${escapeHtml(task.title)}</strong> (${escapeHtml(task.category)} - P${task.priority})${notes}</li>`;
    })
    .join("");
}

function setError(message) {
  errorBox.textContent = message;
}

function formatValue(value) {
  if (Array.isArray(value)) {
    return value.length ? value.join(", ") : "None";
  }

  if (value && typeof value === "object") {
    return Object.entries(value)
      .map(([key, v]) => `${key}: ${v}`)
      .join(", ");
  }

  return value == null || value === "" ? "None" : String(value);
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
