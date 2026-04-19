# Agentic-Manual Multi-Agent App

This is a separate app under `Agentic-manual/multi-agent-workflow`.
It does not modify or depend on your single-agent files.

## Run

```powershell
cd Agentic-manual/multi-agent-workflow/backend
npm.cmd install
npm.cmd run start
```

Open:

- `http://localhost:4030`

If `4030` is busy:

```powershell
$env:PORT=4031
npm.cmd run start
```

## API

- `GET /api/health`
- `POST /api/multi-agent/todos`

Request body:

```json
{
  "text": "Prepare slides tomorrow\nEmail mentor\nBuy snacks"
}
```
