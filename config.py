"""Central configuration for MelodyAI."""
from dataclasses import dataclass


@dataclass
class Config:
    seed: int = 42
    sequence_length: int = 64
    window_stride: int = 2
    batch_size: int = 64
    embedding_dim: int = 128
    hidden_size: int = 256
    num_layers: int = 2
    dropout: float = 0.3
    learning_rate: float = 1e-3
    epochs: int = 30
    patience: int = 5
    max_files: int = 200
    max_events_per_file: int = 5000
    device: str = "auto"


CONFIG = Config()
