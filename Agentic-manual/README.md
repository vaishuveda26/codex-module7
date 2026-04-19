# Agentic-Manual Single-Agent To-Do App

This app implements the manual contract defined by:

- `SKILL.md`
- `single-agent-workflow.md`
- `singleAgentThread`

## What It Runs

- One backend endpoint: `POST /api/single-agent/todos`
- One backend endpoint: `POST /api/multi-agent/todos`
- One frontend UI served by backend static hosting with mode switch
- Single mode thread: `singleAgentThread`
- Multi mode threads: intake, priority, schedule, review, coordinator

## Run

```powershell
cd Agentic-manual/backend
npm.cmd install
npm.cmd run start
```

Open:

- `http://localhost:4020`

## Health Check

- `GET http://localhost:4020/api/health`

## Request Example

```json
{
  "text": "Submit project update today\nEmail mentor\nPrepare slides for Friday demo"
}
```

## Contract Match

Response includes:

- `mode: "single-agent"`
- `threadName: "singleAgentThread"`
- stage flow `Understanding -> Planning -> Executing -> Reviewing -> Adjusting -> Completed`
- `threads` with exactly one thread
- final `board` (`today`, `thisWeek`, `later`)
- `review` (`warnings`, `adjustments`)

For multi-agent mode, response includes:

- `mode: "multi-agent"`
- `threadName: "coordinatorThread"`
- visible specialist threads and coordinator handoff
