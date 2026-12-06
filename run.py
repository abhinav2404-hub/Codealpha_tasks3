"""Command line entry point: python run.py [train|generate]."""
import argparse
from pathlib import Path

from config import CONFIG
from src.data_loader import bach_files, midi_files
from src.preprocess import build_vocabulary, make_windows, parse_sources, split_sequences, token_stats
from src.train import train_model
from src.generate import generate_from_checkpoint
from src.audio import render_wav


def main():
    parser = argparse.ArgumentParser(description="Train and sample MelodyAI")
    parser.add_argument("action", choices=("train", "generate"))
    parser.add_argument("--data", default="data/raw", help="Folder of classical MIDI files; falls back to music21 Bach corpus")
    parser.add_argument("--count", type=int, default=300)
    parser.add_argument("--temperature", type=float, default=1.0)
    parser.add_argument("--soundfont", help="Path to a General MIDI .sf2 file; also enables WAV rendering")
    args = parser.parse_args()
    if args.action == "train":
        sources = midi_files(args.data) or bach_files(CONFIG.max_files)
        sources = sources[:CONFIG.max_files]
        print(f"Parsing {len(sources)} source scores")
        sequences = parse_sources(sources, CONFIG.max_events_per_file)
        print("Dataset:", token_stats(sequences))
        train_sequences, validation_sequences = split_sequences(sequences, CONFIG.sequence_length, seed=CONFIG.seed)
        vocab, _ = build_vocabulary(sequences)
        X_train, y_train = make_windows(train_sequences, vocab, CONFIG.sequence_length, CONFIG.window_stride)
        X_val, y_val = make_windows(validation_sequences, vocab, CONFIG.sequence_length, CONFIG.window_stride)
        print(f"train X={X_train.shape}, y={y_train.shape} | validation X={X_val.shape}, y={y_val.shape} | vocab={len(vocab)}")
        train_model(X_train, y_train, vocab, validation_data=(X_val, y_val))
    else:
        midi_path = generate_from_checkpoint("models/melodyai.pt", "outputs/sample.mid", args.count, args.temperature)
        print("Saved outputs/sample.mid")
        if args.soundfont:
            render_wav(midi_path, "outputs/sample.wav", args.soundfont)
            print("Saved outputs/sample.wav")


if __name__ == "__main__":
    main()
