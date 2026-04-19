# Single-Agent Workflow

This workflow uses one agent and one thread to transform raw to-do text into a prioritized plan.

## Workflow Name

`todo-single-agent-workflow`

## Role

- `Single Agent`: owns the full process from input to final response.

## Thread

- `singleAgentThread`

## End-to-End Steps

1. Receive raw to-do text input.
2. Parse and clean task items.
3. Score each task for urgency and importance.
4. Assign tasks to `today`, `thisWeek`, or `later`.
5. Review for risks (too many today tasks, vague tasks, missing owner details).
6. Add clarification notes when needed.
7. Publish the final board and stage history.

## Final Output

- One thread: `singleAgentThread`
- Stage flow: `Understanding -> Planning -> Executing -> Reviewing -> Adjusting -> Completed`
- Final board lanes: `today`, `thisWeek`, `later`
- Review summary: warnings and adjustments
