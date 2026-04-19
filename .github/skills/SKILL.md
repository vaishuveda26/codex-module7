# Single-Agent To-Do Workflow Skill

Skill set name: `todo-single-agent-workflow`

## Description

One agent receives raw to-do text, turns it into a prioritized board, reviews risks, applies adjustments, and returns the final result in one continuous thread.

## Role

- `Single Agent`: owns the full workflow from input parsing to final board output.

## Thread

- `singleAgentThread`: the only thread. It carries all stages and publishes the final answer.

## Input

- `text` (string): raw to-do list from the UI or API request body.

## Instructions

1. Parse the raw `text` into cleaned task items (remove empty lines, normalize separators, strip bullet markers).
2. Enrich each task with category, urgency, importance, priority, and risk flags (`isVague`, `needsOwner`).
3. Build the first board with three lanes: `today`, `thisWeek`, `later`.
4. Review the board for overload and clarity risks (too many today tasks, vague tasks, missing owner/recipient details).
5. Adjust the board by adding review notes to risky tasks while keeping lane placement stable.
6. Return one complete single-agent result with:
   - `mode: "single-agent"`
   - `threadName: "singleAgentThread"`
   - stage history in order: `Understanding -> Planning -> Executing -> Reviewing -> Adjusting -> Completed`
   - `threads` containing exactly one thread with `id: "singleAgentThread"`
   - final `board` and `review` summary.

## Output

The workflow returns JSON compatible with the frontend single-agent view:

- `mode`
- `threadName`
- `stages`
- `threads`
- `board` (`today`, `thisWeek`, `later`)
- `review` (`warnings`, `adjustments`)

Each stage must include:

- `title`
- `agent`
- `status`
- `message`
- `details.input`
- `details.decision`
- `details.handoff`
- `details.changed`

## Success Criteria

- Exactly one role is used: `Single Agent`.
- Exactly one thread is returned: `singleAgentThread`.
- Stage sequence matches the implemented single-agent backend flow.
- The final board is grouped into `today`, `thisWeek`, and `later`.
- Review findings are visible as warnings/adjustments and reflected in task notes when needed.
- The response can be rendered by the frontend `/single-agent` route without schema changes.
