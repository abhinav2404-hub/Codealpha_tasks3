"""Training loop with deterministic split, early stopping, and best checkpoint."""
from pathlib import Path
import random

import matplotlib.pyplot as plt
import numpy as np
import torch
from torch.utils.data import DataLoader, TensorDataset

from config import CONFIG
from src.model import LSTMModel
from src.preprocess import split_windows


def train_model(X, y, token_to_id, output_dir="models", config=CONFIG, validation_data=None):
    random.seed(config.seed)
    np.random.seed(config.seed)
    torch.manual_seed(config.seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(config.seed)
    device = torch.device("cuda" if config.device == "auto" and torch.cuda.is_available() else ("cpu" if config.device == "auto" else config.device))
    if validation_data is None:
        X_train, y_train, X_val, y_val = split_windows(X, y, seed=config.seed)
    else:
        X_train, y_train = X, y
        X_val, y_val = validation_data
        if len(X_train) == 0 or len(X_val) == 0:
            raise ValueError("Training and validation windows must both be non-empty.")
    train_loader = DataLoader(TensorDataset(torch.from_numpy(X_train), torch.from_numpy(y_train)), batch_size=config.batch_size, shuffle=True)
    val_loader = DataLoader(TensorDataset(torch.from_numpy(X_val), torch.from_numpy(y_val)), batch_size=config.batch_size)
    model = LSTMModel(len(token_to_id), config.embedding_dim, config.hidden_size, config.num_layers, config.dropout).to(device)
    optimizer = torch.optim.Adam(model.parameters(), lr=config.learning_rate)
    loss_fn = torch.nn.CrossEntropyLoss()
    out = Path(output_dir); out.mkdir(parents=True, exist_ok=True)
    best, stale, history = float("inf"), 0, {"train": [], "validation": []}
    for epoch in range(config.epochs):
        model.train(); train_loss = 0.0
        for xb, yb in train_loader:
            xb, yb = xb.to(device), yb.to(device)
            optimizer.zero_grad(set_to_none=True); loss = loss_fn(model(xb), yb); loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0); optimizer.step()
            train_loss += loss.item() * len(xb)
        model.eval(); val_loss = 0.0
        with torch.no_grad():
            for xb, yb in val_loader:
                xb, yb = xb.to(device), yb.to(device); val_loss += loss_fn(model(xb), yb).item() * len(xb)
        train_loss /= len(X_train); val_loss /= len(X_val)
        history["train"].append(train_loss); history["validation"].append(val_loss)
        print(f"Epoch {epoch+1:02d}/{config.epochs} | train {train_loss:.4f} | val {val_loss:.4f}")
        if val_loss < best:
            best, stale = val_loss, 0
            torch.save({"model_state": model.state_dict(), "vocab": token_to_id, "config": vars(config)}, out / "melodyai.pt")
        else:
            stale += 1
            if stale >= config.patience:
                print("Early stopping."); break
    plt.figure(figsize=(8, 4)); plt.plot(history["train"], label="Train"); plt.plot(history["validation"], label="Validation")
    plt.xlabel("Epoch"); plt.ylabel("Cross entropy"); plt.legend(); plt.tight_layout(); plt.savefig(out / "loss.png", dpi=150); plt.close()
    return model, history, device
