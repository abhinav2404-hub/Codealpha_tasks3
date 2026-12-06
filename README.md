# SonaFlair
### Turn a feeling into a melody.

SonaFlair is a piano sketch studio: choose a mood and a few musical settings, describe a scene if you like, then listen to and export an original short composition. The project pairs a fast, offline browser prototype with a separate Python LSTM training and generation pipeline.

![SonaFlair animated waveform](docs/sonaflair-wave.gif)

> **Current status:** The browser composer is a deterministic procedural demo. The trained LSTM is not yet connected to the web app. The sign-in screen is a UI preview only; it does not create accounts or use real Google sign-in.

## What this project is for

The aim is to make music generation approachable and easy to explore. A listener can change style, key, pace, duration, creativity, and an optional prompt, then hear how those choices affect a piano sketch. The repository also contains the early machine-learning pipeline for training an LSTM on MIDI compositions.

This is a useful prototype for a music-generation project, a student demonstration, or a starting point for connecting a trained music model to a browser interface.

## What you can do

| Area | What is included |
| --- | --- |
| Compose | Generate a short piano phrase in Classical, Cinematic, Ambient, or Lo-fi style |
| Shape the sound | Adjust creativity, tempo (50–180 BPM), duration (30 seconds to 2 minutes), major key, and an optional 240-character prompt |
| Preview | Listen to the composition with the browser's Web Audio API |
| Keep a library | Open recent pieces, save favorites, and rename tracks; up to 20 pieces stay in local browser storage |
| Export | Download the composition as MIDI or mono PCM WAV |
| Try the interface | Explore the animated sign-in/sign-up screen and local demo entry flow |
| Train a model | Use the separate Python/music21/PyTorch LSTM pipeline to train and sample MIDI |

## How the studio works

The local composer takes the selected musical settings and creates a bounded MIDI-like note sequence. The browser can preview that sequence and encode it as MIDI or WAV without contacting an API.

```mermaid
flowchart LR
    A[Choose style] --> B[Set key, tempo, length, creativity]
    B --> C[Optional mood prompt]
    C --> D[Procedural piano composer]
    D --> E[Composition]
    E --> F[Web Audio preview]
    E --> G[MIDI export]
    E --> H[WAV export]
    E --> I[Local recent and saved library]
```

### Example output size

These counts come from the procedural engine with a blank prompt, C major, creativity 68%, 96 BPM, and a one-minute track. They are an example of the current composer output, not model-accuracy or quality scores.

```mermaid
xychart-beta
    title "Generated notes in a one-minute sketch"
    x-axis ["Classical", "Cinematic", "Ambient", "Lo-fi"]
    y-axis "Notes" 0 --> 100
    bar [83, 80, 80, 78]
```

## Sign-in screen: demo only

The access page includes **Sign in**, **Create account**, a phone-number and password form, password visibility, a Google-branded option, password-recovery feedback, and sign-out. The transitions and music visualizer are animated, with reduced-motion support.

There is no authentication service behind these controls:

- Phone and password values are validated in the browser, cleared after the demo transition, and never saved or transmitted.
- Sign in and account creation open the local studio demo; no account is checked or created.
- Google OAuth and password recovery are not configured. The Google option explains that it is unavailable and opens the local demo.
- Do not enter a real password. A production login requires a secure authentication backend and a configured Google OAuth client.

## Run the web prototype locally

**Requirements:** Node.js 18 or newer. No npm install or build step is needed.

```powershell
cd path\to\Codealpha_tasks3
node preview-server.cjs
```

Then open [http://127.0.0.1:8765](http://127.0.0.1:8765). The server binds to loopback, so it is intended for use on your own machine.

To stop it, press `Ctrl+C` in the terminal running the server.

## Run the checks

```powershell
node --test tests/*.test.cjs
node --check prototype.js
node --check prototype-engine.js
node --check preview-server.cjs
```

The automated suite checks deterministic composition and parameter bounds, MIDI and WAV encoding, invalid saved-data rejection, safe text rendering, security headers and route allow-listing, generation controls, saved-library actions, exports, sign-in validation, credential clearing, Google demo behavior, and sign-out.

## Optional: Python LSTM pipeline

The model pipeline is separate from the web prototype. Python dependencies are listed in `requirements.txt`; see [docs/WEB_APP_BRIEF.md](docs/WEB_APP_BRIEF.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the project design and constraints.

```powershell
python -m pip install -r requirements.txt
python run.py train
python run.py generate --count 300 --temperature 1.0
```

The default training corpus comes from music21. To use your own MIDI files, place them in `data/raw/`. Generated model MIDI and checkpoints are local outputs and are excluded from Git by default where applicable. Training can take significant time and may benefit from a CUDA-capable GPU.

## Project map

```text
Codealpha_tasks3/
├── prototype.html           # Studio and animated demo sign-in screen
├── prototype.css            # Composer workspace styles
├── auth.css                 # Responsive sign-in visuals and motion
├── prototype.js             # Browser UI, library, audio preview, exports
├── prototype-engine.js      # Deterministic composition and MIDI/WAV encoders
├── preview-server.cjs       # Loopback-only server and asset allow-list
├── src/
│   ├── data_loader.py       # MIDI discovery and loading
│   ├── preprocess.py        # Note vocabulary and sequence preparation
│   ├── model.py             # PyTorch LSTM definition
│   ├── train.py             # Model training
│   ├── generate.py          # Model sampling and MIDI generation
│   └── audio.py             # Optional SoundFont-based rendering
├── notebooks/               # Guided Colab training notebook
├── docs/                    # Product brief, architecture, and this GIF
└── tests/                   # Node test suite
```

## Security and privacy notes

- The preview server serves a fixed list of app assets, only accepts GET and HEAD, and listens on `127.0.0.1`.
- The app sets a restrictive Content Security Policy: scripts and styles must be local, external connections and form posts are blocked, and framing is denied.
- Browser storage is local and treated as untrusted; track data is validated before use. Clearing this browser's site data removes the local library.
- The demo sign-in form does not save or send credentials. It is not a security boundary and must not be used for real authentication.
- User MIDI datasets, model weights (`*.pt`), SoundFonts (`*.sf2`), environment files, and Python cache files are excluded by `.gitignore`. Review your own data before adding files to a public repository.

## Roadmap

1. Connect the web composer to a local inference API and show which generation engine is active.
2. Evaluate model output on held-out MIDI files and document sample quality and limitations.
3. Add real account authentication only if multi-user access is needed, with secure session handling and per-user storage.
4. Add richer instruments and an editable piano-roll view.

## License

No license file is included yet. Until a license is chosen and added, GitHub does not grant others permission to reuse this code by default.


