# Project Memory

## Current Status
MVP modules and a local browser prototype are implemented. JavaScript prototype tests pass. The LSTM training workflow has not been executed in this environment.

## Completed
- PRD, ARCHITECTURE, RULES, TASKS, DECISIONS
- MIDI parsing, vocabulary/windows, LSTM, trainer, sampler, MIDI/WAV utilities
- Local studio UI, procedural composition/export, local library, restricted preview server
- Node tests for the web composer, exports, UI interactions, and server policy

## Current Task
Connect and evaluate the trained LSTM model after Python, PyTorch, music21, and a MIDI corpus are available.

## Known Issues
- Browser UI uses the procedural composer; the PyTorch model is not connected.
- Python is unavailable in the current workspace, so the LSTM training pipeline was not run.
- Browser automation could not access local files or the loopback preview server.

## Next Step
Run the Python training smoke test in Colab or Python 3.10+, inspect its checkpoint and loss curve, then connect local model inference to the browser.
