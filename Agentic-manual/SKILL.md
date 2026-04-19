# Skill: Single-Agent To-Do Workflow

Skill set name: `todo-single-agent-workflow`

## Description

One agent handles the complete to-do planning lifecycle in one continuous thread, from raw input to final prioritized board.

## Role

- `Single Agent`

## Thread

- `singleAgentThread`: the only workflow thread and final publishing path.

## Inputs

- `text` (string): raw to-do list text.

## Instructions

1. Read and clean the raw input text.
2. Parse non-empty task items.
3. Enrich tasks with priority-related signals (category, urgency, importance).
4. Build an initial board with lanes: `today`, `thisWeek`, `later`.
5. Review for ambiguity and execution risk.
6. Add adjustment notes for tasks needing clarification.
7. Return the completed single-agent workflow result.

## Outputs

Return one response containing:

- `mode: "single-agent"`
- `threadName: "singleAgentThread"`
- `stages`
- `threads` (exactly one thread)
- `board` (`today`, `thisWeek`, `later`)
- `review` (`warnings`, `adjustments`)

## Success Criteria

- Exactly one role is used.
- Exactly one thread is used.
- Stage order remains:
  `Understanding -> Planning -> Executing -> Reviewing -> Adjusting -> Completed`
- Final board and review are both included.
- The returned structure is directly usable by a single-agent frontend workflow view.
