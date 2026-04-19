const path = require("path");
const express = require("express");
const cors = require("cors");
const { runSingleAgentWorkflow, runMultiAgentWorkflow } = require("./workflow");

const app = express();
const port = process.env.PORT || 4020;
const frontendPath = path.resolve(__dirname, "../../frontend");

app.use(cors());
app.use(express.json({ limit: "256kb" }));
app.use(express.static(frontendPath));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "agentic-manual-workflow-app" });
});

app.post("/api/single-agent/todos", (req, res) => {
  const text = typeof req.body.text === "string" ? req.body.text : "";

  if (!text.trim()) {
    res.status(400).json({ error: "Add a to-do list before running the workflow." });
    return;
  }

  res.json(runSingleAgentWorkflow(text));
});

app.post("/api/multi-agent/todos", (req, res) => {
  const text = typeof req.body.text === "string" ? req.body.text : "";

  if (!text.trim()) {
    res.status(400).json({ error: "Add a to-do list before running the workflow." });
    return;
  }

  res.json(runMultiAgentWorkflow(text));
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(frontendPath, "index.html"));
});

const server = app.listen(port, () => {
  console.log(`Agentic-manual app running at http://localhost:${port}`);
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(`Port ${port} is already in use.`);
    console.error(`Run on another port with: $env:PORT=4021; npm.cmd run start`);
    process.exit(1);
  }

  throw error;
});
