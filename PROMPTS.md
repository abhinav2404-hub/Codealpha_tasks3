# Prompts (use in order, one task at a time)

## Kickoff (use first, in Cursor / Claude Code / any AI)
Read these files before making any changes:
docs/PRD.md, docs/ARCHITECTURE.md, docs/RULES.md, docs/TASKS.md, docs/DECISIONS.md
Do not modify anything yet.
1. Understand the product and architecture.
2. Review the rules and tasks.
3. Identify missing information.
4. Explain your implementation plan for TASK-001.
Do not write code yet.

## Structured task prompt template
CONTEXT: We are building SonaFlair, an LSTM music generator. Read docs/PRD.md, ARCHITECTURE.md, RULES.md.
TASK: <one task, e.g. TASK-004 Parse MIDI into notes/chords with durations>
FILES: src/preprocess.py
CONSTRAINTS: Follow ARCHITECTURE.md. Do not modify unrelated files. Use music21.
ACCEPTANCE CRITERIA: <e.g. returns list of "pitch_duration" tokens; handles chords and rests; skips corrupt files>
TESTING: Run on 3 files, print token count and first 20 tokens.
Report: files changed, what was implemented, output shown, remaining issues.

## Debug template
ERROR: <paste traceback>
EXPECTED: <what should happen>
ACTUAL: <what happened>
STEPS: <cell/command run>
Do not modify code yet. Find the root cause, name the file/cell, propose the smallest fix and how to test it.
Then implement the smallest fix only.

## Review prompt
Review the implementation against PRD.md, ARCHITECTURE.md, RULES.md, TEST_PLAN.md.
Check correctness, shapes, data leakage, reproducibility (seeds), duplicate code.
Do not modify anything yet. Report issues first.

## Ready-made task prompts
TASK-003/004: Load the music21 Bach corpus (or MIDI files in data/raw), parse each with music21, extract notes, chords (as dot-joined pitch classes) and rests with durations into "pitch_duration" tokens. Skip corrupt files. Print stats.
TASK-006/007: Build vocab, encode tokens to ints, create sliding windows of length 64 with next-token labels, return NumPy arrays.
TASK-009/010: PyTorch LSTM (Embedding 128, 2x LSTM 256, Dropout 0.3, Linear to vocab). Training loop with Adam, CrossEntropy, validation loss, checkpoint best model, early stopping, loss curve plot.
TASK-012/013/014: Temperature sampling, generate 300 tokens from a seed, convert to music21 Stream with durations, save outputs/sample_1.mid, render WAV with FluidSynth + SoundFont, play with IPython.display.Audio.
TASK-017: Add a small GPT-style Transformer decoder in src/model.py with the same interface as the LSTM and compare validation loss and listening results.
