"""Optional MIDI to WAV rendering through FluidSynth."""
from pathlib import Path


def render_wav(midi_path, wav_path, soundfont=None):
    import pretty_midi

    midi = pretty_midi.PrettyMIDI(str(midi_path))
    audio = midi.fluidsynth(fs=44100, sf2_path=str(soundfont) if soundfont else None)
    import soundfile as sf
    path = Path(wav_path); path.parent.mkdir(parents=True, exist_ok=True); sf.write(path, audio, 44100)
    return path
