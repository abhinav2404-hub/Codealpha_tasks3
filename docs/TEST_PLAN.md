# Test Plan

## Data
- At least 100 MIDI files parsed without crashing
- Vocab size printed and reasonable (hundreds, not tens of thousands)

## Preprocessing
- X shape = (N, seq_len), y shape = (N,)
- All ids within [0, vocab_size)
- Decoding ids returns original tokens

## Model
- Forward pass output shape = (batch, vocab_size)
- Overfit test: 1 small batch, loss goes near 0

## Training
- Train and validation loss both decrease early on
- Checkpoint file is saved and reloadable

## Generation
- Output has requested number of events
- .mid opens in a player and has audible notes
- Different seeds/temperatures give different outputs
- Temperature 0.8 / 1.0 / 1.2 compared by ear

## Audio
- .wav is created and plays in the notebook
