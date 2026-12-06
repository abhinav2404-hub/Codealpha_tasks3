# Architecture

## Pipeline
MIDI files -> music21 parse -> events (pitch + duration) -> vocab/int encoding
-> file-level train/validation split -> sliding-window sequences -> LSTM (PyTorch) -> train -> sample (temperature)
-> music21 Stream -> .mid -> FluidSynth -> .wav

## Stack
- Python 3.10+, Google Colab (GPU)
- music21 (parsing + MIDI writing), pretty_midi (optional helper)
- PyTorch (LSTM baseline, later Transformer)
- NumPy, matplotlib
- FluidSynth + SoundFont (.sf2) for audio

## Folder structure
src/
  data_loader.py   # download/collect MIDI, list files
  preprocess.py    # MIDI -> events, vocab, sequences
  model.py         # LSTMModel (later TransformerModel)
  train.py         # training loop, checkpoints, loss plot
  generate.py      # sampling + events -> MIDI
  audio.py         # MIDI -> WAV
notebooks/         # Colab notebook that calls src modules
data/raw/          # MIDI files (not committed if large)
models/            # saved checkpoints
outputs/           # generated .mid and .wav

## Encoding
Each event is a token: "pitch_duration" (e.g. "C4_0.5", chord "4.7.11_1.0", "REST_0.5").
Vocabulary = sorted unique tokens -> integer ids.
- Split source files before window creation to keep overlapping windows out of both datasets.
- Load saved checkpoints with PyTorch's restricted weights-only loader.

## Rules
- Preprocessing, model, training, generation live in separate modules.
- Set random seeds for reproducibility.
- Hyperparameters live in one config dict/file, not scattered.
