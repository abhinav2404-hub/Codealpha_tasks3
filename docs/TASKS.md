# Tasks

## Phase 1: Setup
- [x] TASK-001 Create repo, folders, requirements.txt, Colab notebook
- [ ] TASK-002 Install music21, torch, fluidsynth in Colab; verify imports

## Phase 2: Data
- [x] TASK-003 Load MIDI dataset (music21 Bach corpus or local MIDI files)
- [x] TASK-004 Parse files into notes/chords with durations
- [x] TASK-005 Print dataset stats (num files, num events, vocab size)

## Phase 3: Preprocessing
- [x] TASK-006 Build vocabulary and encode events as integers
- [x] TASK-007 Create sequences (length 64-100) + next-event labels
- [x] TASK-008 File-level train/validation split and DataLoader

## Phase 4: Model
- [x] TASK-009 Implement LSTM (Embedding -> 2x LSTM(256) -> Dropout -> Linear)
- [x] TASK-010 Training loop, checkpoints, early stopping, loss curve
- [ ] TASK-011 Tiny overfit test (confirms model can learn)

## Phase 5: Generation
- [x] TASK-012 Temperature sampling function
- [x] TASK-013 Convert generated tokens to music21 Stream
- [x] TASK-014 Save .mid; optional WAV render with FluidSynth

## Phase 6: Improve (stretch)
- [ ] TASK-015 Transpose training data to C major / A minor
- [ ] TASK-016 Top-k / top-p sampling
- [ ] TASK-017 Small Transformer + comparison with LSTM
- [ ] TASK-018 Gradio demo

## Phase 7: Deliver
- [ ] TASK-019 Generate 3-5 final samples
- [x] TASK-020 Write README and project brief
