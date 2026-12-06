"""Convert scores into stable pitch/duration tokens and training windows."""
from __future__ import annotations

from collections import Counter
from pathlib import Path
import random
from typing import Iterable

import numpy as np


def _duration_token(quarter_length: float) -> str:
    # Quantize uncommon durations to the nearest sixteenth note for a compact vocabulary.
    value = max(0.25, round(float(quarter_length) * 4) / 4)
    return f"{value:g}"


def score_to_tokens(score, max_events: int = 5000) -> list[str]:
    from music21 import chord, note

    tokens: list[str] = []
    for element in score.flatten().notesAndRests:
        duration = _duration_token(element.duration.quarterLength)
        if isinstance(element, note.Rest):
            pitch = "REST"
        elif isinstance(element, chord.Chord):
            pitch = ".".join(str(p.midi) for p in sorted(element.pitches, key=lambda p: p.midi))
        else:
            pitch = str(element.pitch.midi)
        tokens.append(f"{pitch}_{duration}")
        if len(tokens) >= max_events:
            break
    return tokens


def parse_sources(sources: Iterable[str | Path], max_events: int = 5000) -> list[list[str]]:
    from music21 import converter

    sequences: list[list[str]] = []
    for source in sources:
        try:
            tokens = score_to_tokens(converter.parse(str(source)), max_events)
            if len(tokens) > 1:
                sequences.append(tokens)
        except Exception as exc:  # Skip damaged or unsupported files, keep the corpus moving.
            print(f"Skipping {source}: {type(exc).__name__}: {exc}")
    return sequences


def build_vocabulary(sequences: list[list[str]]) -> tuple[dict[str, int], dict[int, str]]:
    tokens = sorted({token for seq in sequences for token in seq})
    token_to_id = {token: i for i, token in enumerate(tokens)}
    return token_to_id, {i: token for token, i in token_to_id.items()}


def make_windows(sequences: list[list[str]], token_to_id: dict[str, int], seq_len: int = 64, stride: int = 1):
    if seq_len < 1 or stride < 1:
        raise ValueError("seq_len and stride must be positive integers")
    xs: list[list[int]] = []
    ys: list[int] = []
    for sequence in sequences:
        ids = [token_to_id[t] for t in sequence if t in token_to_id]
        for start in range(0, max(0, len(ids) - seq_len), stride):
            xs.append(ids[start : start + seq_len])
            ys.append(ids[start + seq_len])
    if not xs:
        raise ValueError("No training windows found. Add MIDI files or increase the corpus size.")
    return np.asarray(xs, dtype=np.int64), np.asarray(ys, dtype=np.int64)


def split_windows(X, y, validation_fraction: float = 0.1, seed: int = 42):
    if len(X) < 2:
        raise ValueError("Need at least two windows for a train/validation split.")
    indices = list(range(len(X)))
    random.Random(seed).shuffle(indices)
    n_val = max(1, int(len(indices) * validation_fraction))
    val, train = indices[:n_val], indices[n_val:]
    return X[train], y[train], X[val], y[val]


def split_sequences(sequences: list[list[str]], seq_len: int = 64, validation_fraction: float = 0.1, seed: int = 42):
    """Split whole source files before windowing to prevent overlap leakage."""
    candidates = [sequence for sequence in sequences if len(sequence) > seq_len]
    if len(candidates) < 2:
        raise ValueError("At least two MIDI files with more than seq_len events are needed for a file-level validation split.")
    indices = list(range(len(candidates)))
    random.Random(seed).shuffle(indices)
    n_val = max(1, min(len(indices) - 1, int(len(indices) * validation_fraction)))
    val_indices = set(indices[:n_val])
    train = [sequence for i, sequence in enumerate(candidates) if i not in val_indices]
    validation = [sequence for i, sequence in enumerate(candidates) if i in val_indices]
    return train, validation


def token_stats(sequences: list[list[str]]) -> dict[str, int]:
    counts = Counter(len(s) for s in sequences)
    return {"files": len(sequences), "events": sum(counts.elements()), "vocabulary": len({t for s in sequences for t in s})}
