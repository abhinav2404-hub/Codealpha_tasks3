# SonaFlair Web App Brief

## Product and status

SonaFlair is a private browser studio for creating, previewing, and exporting short piano compositions. This delivery is a working local web prototype with an animated sign-in/sign-up screen and a procedural composer. Authentication is only a UI demo: phone/password input is validated and immediately cleared, while Google OAuth and password recovery are not connected. No credentials are sent or stored. It is not a trained AI model, and the Python LSTM in `src/` is not yet connected to the UI. A trained checkpoint and a model API are required for real model-backed web generation.

## Users and main job

- **Primary users:** a student or evaluator exploring the music-generation project.
- **Main goal:** make a short piano idea, preview it, keep it in a local library, and export MIDI or WAV.
- **Design principle:** show clearly what the composer does, which settings it uses, and whether the trained model is connected.

## Main flow

1. Choose Classical, Cinematic, Ambient, or Lo-fi.
2. Set creativity, duration (30 seconds, 1 minute, or 2 minutes), tempo (50–180 BPM), and a major key.
3. Optionally describe a mood or scene in up to 240 characters.
4. Generate a melody; its style, key, tempo, and duration appear with the result.
5. Preview it, rename or save it, reopen recent compositions, and export MIDI or WAV.

## UX and visual design

- The access screen uses a midnight-indigo music illustration with animated pastel waveforms; the studio uses a warm canvas, violet actions, and rounded, legible controls.
- The form follows a clear sequence: style, sound controls, optional prompt, create.
- A single result player exposes preview and downloads; recent creations make saved work easy to return to.
- Prompt starter chips reduce blank-page friction; Recent/Saved filters make the local library easier to scan.
- Desktop uses a sidebar and two-column workspace. Mobile uses a compact navigation header and single-column layout.
- Authentication is presented as a demo flow only. Phone and password values are validated in memory, cleared on entry, and never stored or transmitted; Google OAuth and recovery report that a backend is not connected.
- Access options, mode changes, focus states, and the waveform have motion. Reduced-motion preferences disable nonessential animations.
- Accessibility includes semantic headings and labels, keyboard focus rings, selected/pressed states, live status, and reduced-motion support.

## Implemented behavior

- Same settings and prompt produce the same composition; changes to style, key, creativity, tempo, duration, or prompt change the generated phrase.
- MIDI output is a valid single-track file with tempo metadata.
- Browser preview and WAV export use Web Audio synthesis. WAV is mono PCM16 at 22.05 kHz, with a two-minute size cap.
- Up to 20 recent tracks persist in local storage; the library shows four until expanded.
- The animated phone/password sign-in and sign-up demo validates input, clears the credential fields on transition, and returns to the sign-in view on sign-out.
- Track titles and library labels are written as text. File names are normalized and capped in length.
- The static Node server allows GET/HEAD for a fixed list of app assets, listens only on `127.0.0.1`, and adds security headers.

## Architecture

- `prototype.html`: semantic application structure and CSP meta policy.
- `prototype.css`: responsive layout, focus states, reduced-motion styling.
- `auth.css`: responsive access screen, animated waveform, and interaction states.
- `prototype-engine.js`: pure composition, MIDI, and WAV utilities with no third-party dependencies.
- `prototype.js`: UI event handling, local persistence validation, preview scheduling, and exports.
- `preview-server.cjs`: loopback-only local static server with an asset allow-list.
- `src/`: separate Python music21/PyTorch data, LSTM training, and generation pipeline.

## Security and privacy

- No third-party scripts, fonts, analytics, API calls, cookies, or real account authentication.
- The demo form accepts phone/password input only in page memory. It clears both fields on transition and sends or persists neither value. Users should not enter a real password.
- Prompts and tracks stay in this browser. The app sends no prompt or history to a server.
- CSP blocks external connections, embedding, and form submission. The optional local server repeats CSP in a response header, disables camera/microphone/location permissions, blocks MIME sniffing, and denies framing.
- The server exposes only the prototype assets; datasets, model checkpoints, and Python source are not web routes.
- Browser storage is treated as untrusted. Track count, title length, timing, note count, pitch, duration, and velocity are checked before use.
- This local demo has no authentication or multi-user boundary. Keep the server on loopback; do not expose it publicly.

## Performance

- Zero runtime packages and no network requests.
- Composition and exports are bounded to two minutes and at most 1,000 MIDI notes.
- Recent history is capped at 20 tracks to limit local storage and rendering work.
- WAV is mono at 22.05 kHz to control memory use.
- Server routes map fixed URL paths to fixed filenames, never arbitrary user paths.

## Quality checks

Run `node --test tests/*.test.cjs` from this folder. The test suite covers deterministic generation, setting changes, note bounds, MIDI structure and malformed input rejection, WAV structure and size limits, safe text handling assumptions, the restrictive policy/no remote dependencies, the server allow-list and headers, composition form state, local library persistence, rename/save, playback controls, navigation, and MIDI/WAV exports.

The browser automation environment in this session could not open local files or reach a loopback server, so visual browser QA was blocked by the environment. Interactive UI behavior was tested with a controlled DOM/Web Audio harness instead. Python is not installed in the session, so the separate LSTM pipeline was not executed.

## Not included yet

- Live LSTM model inference in the web page.
- User accounts, cloud sync, sharing, payments, or hosted deployment.
- Server-side job queue, public API, or hosted abuse controls.
- Multi-instrument arrangements, editable piano roll, or production-grade sampled piano sound.

## Next release path

1. Train and evaluate the LSTM with a file-level train/validation split.
2. Connect the best checkpoint through a local Python inference API.
3. Keep the browser composer as an offline fallback and show the active engine clearly.
4. Add real-browser tests in an environment that can access the app.
5. Before hosting for multiple users, add authentication, per-user storage isolation, request limits, and a deployment security review.
