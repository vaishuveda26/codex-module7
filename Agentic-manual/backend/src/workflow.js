const CATEGORY_KEYWORDS = [
  { category: "learning", words: ["study", "learn", "read", "practice", "course"] },
  { category: "communication", words: ["email", "call", "message", "reply", "meet"] },
  { category: "delivery", words: ["submit", "send", "publish", "deploy", "share"] },
  { category: "home", words: ["buy", "clean", "cook", "laundry", "snacks"] },
  { category: "planning", words: ["plan", "schedule", "prepare", "outline", "slides"] }
];

const URGENT_WORDS = ["today", "urgent", "asap", "now", "tonight", "deadline"];
const SOON_WORDS = ["tomorrow", "soon", "week", "friday", "monday", "next"];
const VAGUE_WORDS = ["stuff", "things", "misc", "something", "later"];

function runSingleAgentWorkflow(rawText) {
  const parsed = parseTodos(rawText);
  const enriched = enrichTodos(parsed);
  const board = buildBoard(enriched);
  const review = reviewPlan(enriched, board);
  const adjustedBoard = adjustBoard(board, review);

  const stages = [
    makeStage("Understanding", "Single Agent", "Read raw input and cleaned it into task candidates.", {
      input: rawText.trim(),
      decision: `Found ${parsed.length} task candidates.`,
      handoff: "Pass cleaned tasks to planning.",
      changed: "Removed empty lines and normalized separators."
    }),
    makeStage("Planning", "Single Agent", "Scored each task for urgency, importance, and category.", {
      input: `${parsed.length} cleaned tasks`,
      decision: "Use keyword signals to estimate priority and risk.",
      handoff: "Pass scored tasks to execution.",
      changed: "Added category, urgency, importance, and priority fields."
    }),
    makeStage("Executing", "Single Agent", "Built the first task board.", {
      input: "Scored tasks",
      decision: "Place high-priority items in today, medium in this week, low in later.",
      handoff: "Send board to review.",
      changed: summarizeBoard(board)
    }),
    makeStage("Reviewing", "Single Agent", "Checked overload, vague tasks, and missing owner details.", {
      input: "Draft board",
      decision: review.warnings.length ? "Board needs clarifications." : "Board is ready.",
      handoff: "Send warnings to adjustment step.",
      changed: review.warnings
    }, review.warnings.length ? "warning" : "done"),
    makeStage("Adjusting", "Single Agent", "Added clarification notes to risky tasks.", {
      input: "Review warnings",
      decision: review.warnings.length ? "Annotate risky tasks, keep board structure stable." : "No changes needed.",
      handoff: "Return final board.",
      changed: review.adjustments
    }, review.warnings.length ? "done" : "skipped"),
    makeStage("Completed", "Single Agent", "Published final output for singleAgentThread.", {
      input: "Adjusted board",
      decision: "Return one thread with full stage history and final board.",
      handoff: "singleAgentThread",
      changed: summarizeBoard(adjustedBoard)
    })
  ];

  return {
    mode: "single-agent",
    threadName: "singleAgentThread",
    stages,
    threads: [
      {
        id: "singleAgentThread",
        title: "Single Agent Thread",
        agent: "Single Agent",
        stages
      }
    ],
    board: adjustedBoard,
    review
  };
}

function runMultiAgentWorkflow(rawText) {
  const parsed = parseTodos(rawText);
  const enriched = enrichTodos(parsed);
  const board = buildBoard(enriched);
  const review = reviewPlan(enriched, board);
  const adjustedBoard = adjustBoard(board, review);

  const threads = [
    makeThread("intakeThread", "Intake Thread", "Intake Agent", [
      makeStage("Understanding", "Intake Agent", "Cleaned the input into explicit tasks.", {
        input: rawText.trim(),
        decision: `Accepted ${parsed.length} non-empty tasks.`,
        handoff: "Cleaned tasks to Priority Agent.",
        changed: parsed.map((task) => task.title)
      })
    ]),
    makeThread("priorityThread", "Priority Thread", "Priority Agent", [
      makeStage("Planning", "Priority Agent", "Assigned urgency, importance, and categories.", {
        input: "Cleaned tasks",
        decision: "Use keyword signals to estimate priority.",
        handoff: "Scored tasks to Scheduling Agent.",
        changed: enriched.map((task) => `${task.title}: P${task.priority}`)
      })
    ]),
    makeThread("scheduleThread", "Schedule Thread", "Scheduling Agent", [
      makeStage("Executing", "Scheduling Agent", "Placed tasks into board lanes.", {
        input: "Scored tasks",
        decision: "Use priority and urgency to assign lanes.",
        handoff: "Draft board to Review Agent.",
        changed: summarizeBoard(board)
      })
    ]),
    makeThread("reviewThread", "Review Thread", "Review Agent", [
      makeStage("Reviewing", "Review Agent", "Checked overload and task clarity issues.", {
        input: "Draft board",
        decision: review.warnings.length ? "Send warnings to Coordinator Agent." : "Approve draft board.",
        handoff: "Warnings to Coordinator Agent.",
        changed: review.warnings
      }, review.warnings.length ? "warning" : "done")
    ]),
    makeThread("coordinatorThread", "Coordinator Thread", "Coordinator Agent", [
      makeStage("Adjusting", "Coordinator Agent", "Applied review notes and finalized the board.", {
        input: "Draft board + warnings",
        decision: review.warnings.length ? "Annotate risky tasks before publish." : "Publish reviewed board.",
        handoff: "Final learner output.",
        changed: review.adjustments
      }, review.warnings.length ? "done" : "skipped"),
      makeStage("Completed", "Coordinator Agent", "Published all thread handoffs and final result.", {
        input: "All agent handoffs",
        decision: "Return thread-wise stages and final coordinated board.",
        handoff: "coordinatorThread",
        changed: summarizeBoard(adjustedBoard)
      })
    ])
  ];

  return {
    mode: "multi-agent",
    threadName: "coordinatorThread",
    stages: threads.flatMap((thread) => thread.stages),
    threads,
    board: adjustedBoard,
    review
  };
}

function parseTodos(rawText) {
  return rawText
    .split(/\r?\n|;|,/)
    .map((line) => line.trim().replace(/^[-*]\s*/, ""))
    .filter(Boolean)
    .map((title, index) => ({ id: `task-${index + 1}`, title }));
}

function enrichTodos(tasks) {
  return tasks.map((task) => {
    const lowerTitle = task.title.toLowerCase();
    const urgency = getSignalScore(lowerTitle, URGENT_WORDS, 3) + getSignalScore(lowerTitle, SOON_WORDS, 1);
    const importance = /submit|send|deliver|deadline|exam|project|client|manager/.test(lowerTitle) ? 3 : 1;
    const priority = Math.min(5, Math.max(1, urgency + importance));
    const category = getCategory(lowerTitle);
    const isVague = VAGUE_WORDS.some((word) => lowerTitle.includes(word)) || task.title.length < 8;
    const needsOwner = /call|email|meet|message|send/.test(lowerTitle) && !/to |with |for /.test(lowerTitle);

    return { ...task, category, urgency, importance, priority, isVague, needsOwner, notes: [] };
  });
}

function getSignalScore(value, words, score) {
  return words.some((word) => value.includes(word)) ? score : 0;
}

function getCategory(value) {
  const match = CATEGORY_KEYWORDS.find((entry) => entry.words.some((word) => value.includes(word)));
  return match ? match.category : "general";
}

function buildBoard(tasks) {
  return tasks.reduce(
    (board, task) => {
      if (task.priority >= 4 || task.urgency >= 3) {
        board.today.push(task);
      } else if (task.priority >= 2 || task.urgency > 0) {
        board.thisWeek.push(task);
      } else {
        board.later.push(task);
      }

      return board;
    },
    { today: [], thisWeek: [], later: [] }
  );
}

function reviewPlan(tasks, board) {
  const warnings = [];
  const vagueTasks = tasks.filter((task) => task.isVague);
  const missingOwnerTasks = tasks.filter((task) => task.needsOwner);

  if (board.today.length > 4) {
    warnings.push("Today has more than four tasks; consider moving lower priority work.");
  }

  if (vagueTasks.length) {
    warnings.push(`Clarify vague tasks: ${vagueTasks.map((task) => task.title).join(", ")}.`);
  }

  if (missingOwnerTasks.length) {
    warnings.push(`Add recipient or owner details for: ${missingOwnerTasks.map((task) => task.title).join(", ")}.`);
  }

  return {
    warnings,
    adjustments: warnings.length
      ? ["Added review notes to tasks that need clarification before execution."]
      : ["No adjustments needed."]
  };
}

function adjustBoard(board, review) {
  if (!review.warnings.length) {
    return board;
  }

  return Object.fromEntries(
    Object.entries(board).map(([lane, tasks]) => [
      lane,
      tasks.map((task) => ({
        ...task,
        notes: [
          ...task.notes,
          ...(task.isVague ? ["Clarify the exact action."] : []),
          ...(task.needsOwner ? ["Add recipient or owner."] : [])
        ]
      }))
    ])
  );
}

function makeStage(title, agent, message, details, status = "done") {
  return {
    id: `${agent}-${title}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    title,
    agent,
    status,
    message,
    details
  };
}

function makeThread(id, title, agent, stages) {
  return { id, title, agent, stages };
}

function summarizeBoard(board) {
  return {
    today: board.today.length,
    thisWeek: board.thisWeek.length,
    later: board.later.length
  };
}

module.exports = {
  runSingleAgentWorkflow,
  runMultiAgentWorkflow
};
