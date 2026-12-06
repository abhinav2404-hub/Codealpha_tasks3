# Product Requirements Document

## Product
SonaFlair - an AI music generator (Task 3: Music Generation with AI)

## Problem
Assignment requires a deep learning model that learns from MIDI music and generates new music.

## Target Users
Evaluators/mentors reviewing the task, and the student learning ML for music.

## Goal
Train a model on one genre of MIDI data and generate new, listenable music saved as MIDI and audio.

## MVP (must have)
1. Collect MIDI data (one genre, one instrument to start)
2. Preprocess with music21 into note/chord sequences
3. LSTM model (pitch + duration)
4. Train with checkpoints and loss curve
5. Generate new sequences with temperature sampling
6. Convert to MIDI file and play/save as WAV

## Stretch Goals (only after MVP works)
- Small Transformer model and LSTM-vs-Transformer comparison
- Top-k / top-p sampling
- Transpose training data to a common key
- Gradio demo (choose temperature, download MIDI)

## Out of Scope
- Multi-instrument / full-band generation
- GAN (hard to train on discrete notes)
- Lyrics or vocals
- Mobile app or hosting

## Success Criteria
1. Notebook runs top-to-bottom in Google Colab with no errors
2. Training loss decreases and is plotted
3. 3-5 generated MIDI files and WAV renders are produced
4. Generated music is audibly different from random notes
5. Short report explains data, model, results, limitations
