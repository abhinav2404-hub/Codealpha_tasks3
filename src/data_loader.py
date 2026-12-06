"""Collect MIDI paths from a local folder or the bundled music21 Bach corpus."""
from pathlib import Path
from typing import Iterable


def midi_files(folder: str | Path) -> list[Path]:
    root = Path(folder)
    return sorted(p for p in root.rglob("*") if p.is_file() and p.suffix.lower() in {".mid", ".midi"})


def bach_files(limit: int = 200) -> list[str]:
    """Return corpus MIDI/XML paths. music21 ships these scores with the package."""
    from music21 import corpus

    paths: Iterable[str] = corpus.getComposer("bach")
    supported = [str(p) for p in paths if str(p).lower().endswith((".mid", ".midi", ".xml", ".musicxml", ".krn"))]
    return supported[:limit]
