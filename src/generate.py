"""Temperature sampling and MIDI export."""
from pathlib import Path
import random
import math

import torch

from src.model import LSTMModel


def sample_tokens(model, seed_ids, id_to_token, count=300, temperature=1.0, device="cpu"):
    if not isinstance(count, int) or not 1 <= count <= 5000:
        raise ValueError("count must be an integer between 1 and 5000")
    if not math.isfinite(float(temperature)) or not 0 < temperature <= 5:
        raise ValueError("temperature must be finite and between 0 and 5")
    if not seed_ids or any(not isinstance(token_id, int) or token_id not in id_to_token for token_id in seed_ids):
        raise ValueError("seed_ids must contain valid token ids")
    generated = list(seed_ids)
    model.eval()
    with torch.no_grad():
        for _ in range(count):
            context = torch.tensor([generated[-64:]], dtype=torch.long, device=device)
            logits = model(context)[0] / temperature
            next_id = torch.multinomial(torch.softmax(logits, dim=-1), 1).item()
            generated.append(next_id)
    return [id_to_token[i] for i in generated[len(seed_ids):]]


def tokens_to_midi(tokens, output_path):
    from music21 import chord, instrument, note, stream

    result = stream.Stream()
    result.insert(0, instrument.Piano())
    offset = 0.0
    for token in tokens:
        pitch, duration = token.rsplit("_", 1)
        length = float(duration)
        if pitch == "REST":
            event = note.Rest(quarterLength=length)
        elif "." in pitch:
            event = chord.Chord([int(p) for p in pitch.split(".")], quarterLength=length)
        else:
            event = note.Note(int(pitch), quarterLength=length)
        result.insert(offset, event); offset += length
    path = Path(output_path); path.parent.mkdir(parents=True, exist_ok=True)
    result.write("midi", fp=str(path))
    return path


def load_checkpoint(checkpoint_path, device="cpu"):
    checkpoint = torch.load(checkpoint_path, map_location=device, weights_only=True)
    cfg = checkpoint["config"]; vocab = checkpoint["vocab"]
    model = LSTMModel(len(vocab), cfg["embedding_dim"], cfg["hidden_size"], cfg["num_layers"], cfg["dropout"]).to(device)
    model.load_state_dict(checkpoint["model_state"])
    return model.eval(), vocab, device


def generate_from_checkpoint(checkpoint_path, output_path, count=300, temperature=1.0, seed_text=None, device="cpu"):
    model, vocab, device = load_checkpoint(checkpoint_path, device)
    inverse = {i: t for t, i in vocab.items()}
    start = seed_text if seed_text in vocab else random.choice(list(vocab))
    ids = [vocab[start]]
    tokens = [start] + sample_tokens(model, ids, inverse, count, temperature, device)
    tokens_to_midi(tokens, output_path)
    return tokens
