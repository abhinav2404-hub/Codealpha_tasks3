# Development Rules

## General
- Python 3.10+, type hints on public functions, short functions.
- Reuse existing modules; do not duplicate logic.
- Do not modify unrelated files.

## Before Coding
- Read PRD.md, ARCHITECTURE.md, TASKS.md first.
- Explain the plan for the task before writing code.

## ML-specific
- Always set seeds. Always split train/validation.
- Never train on the generated output.
- Save checkpoints and log loss every epoch.
- Keep one genre + one instrument until MVP works.
- Verify with a tiny run (1 file, 2 epochs) before full training.

## Testing
- After each task: run the relevant cell/script and show output.
- Check shapes of arrays/tensors and print them.
- Fix failures before moving on.

## Git
- Small commits, descriptive messages (feat:, fix:, docs:).
- Do not commit large datasets or .env files.
