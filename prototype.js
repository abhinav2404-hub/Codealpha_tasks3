(function () {
  "use strict";
  const $ = (selector) => document.querySelector(selector);
  const STORAGE_KEY = "melodyai.prototype.v1";
  const MAX_TRACKS = 20;
  const STYLE_TITLES = {
    Classical: "Piano sketch",
    Cinematic: "A wider horizon",
    Ambient: "Quiet spaces",
    "Lo-fi": "Late afternoon",
  };
  let tracks = readTracks();
  let currentTrack = null;
  let timer = null;
  let playbackTimer = null;
  let playbackStartedAt = 0;
  let activeOscillators = [];
  let audioContext = null;
  let showAllTracks = false;
  let libraryFilter = "recent";
  let selectedStyle = "Classical";

  function toast(message) {
    const node = $("#toast");
    node.textContent = message;
    node.classList.add("show");
    clearTimeout(timer);
    timer = setTimeout(() => node.classList.remove("show"), 2400);
  }

  function readTracks() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((track) => {
        const composition = track && track.composition;
        if (!track || typeof track.id !== "string" || track.id.length > 80 || typeof track.title !== "string" || track.title.length > 48 || typeof track.saved !== "boolean" || !composition || !Array.isArray(composition.notes) || composition.notes.length > 1000 || typeof composition.prompt !== "string" || composition.prompt.length > 240) return false;
        if (!["Classical", "Cinematic", "Ambient", "Lo-fi"].includes(composition.style) || !["C", "D", "E", "F", "G", "A", "B"].includes(composition.key)) return false;
        if (track.style !== composition.style || track.key !== composition.key || track.seconds !== composition.seconds || track.bpm !== composition.bpm) return false;
        if (!Number.isInteger(composition.seconds) || ![30, 60, 120].includes(composition.seconds) || !Number.isInteger(composition.totalBeats) || !Number.isInteger(composition.bpm) || composition.totalBeats !== Math.round(composition.seconds * composition.bpm / 60) || composition.bpm < 50 || composition.bpm > 180) return false;
        return composition.notes.every((note) => note && Number.isFinite(note.beat) && note.beat >= 0 && note.beat < composition.totalBeats && Number.isFinite(note.duration) && note.duration > 0 && note.duration <= 2 && note.beat + note.duration <= composition.totalBeats + 0.001 && Number.isInteger(note.pitch) && note.pitch >= 0 && note.pitch <= 127 && Number.isInteger(note.velocity) && note.velocity >= 1 && note.velocity <= 127);
      }).slice(0, MAX_TRACKS);
    } catch {
      return [];
    }
  }

  function persistTracks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tracks.slice(0, MAX_TRACKS)));
    } catch {
      toast("Browser storage is full. Download your composition to keep it.");
    }
  }

  function slug(value) {
    return String(value || "sonaflair-track").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "sonaflair-track";
  }

  function durationText(seconds) {
    const min = Math.floor(seconds / 60);
    const sec = Math.round(seconds % 60).toString().padStart(2, "0");
    return `${min}:${sec}`;
  }

  function safeTitle(style, prompt) {
    const text = String(prompt || "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().split(/\s+/).slice(0, 5).join(" ");
    return (text || STYLE_TITLES[style] || "Piano sketch").slice(0, 48);
  }

  function drawWave(composition) {
    const wave = $("#wave");
    wave.replaceChildren();
    const count = 86;
    for (let index = 0; index < count; index++) {
      const bar = document.createElement("i");
      const note = composition.notes[Math.floor((index / count) * composition.notes.length)];
      const pitchFactor = note ? 0.35 + ((note.pitch % 12) / 16) : 0.2;
      const height = 5 + Math.abs(Math.sin(index * 0.51) * Math.cos(index * 0.19)) * 24 * pitchFactor + (note ? 4 : 0);
      bar.dataset.level = String(Math.min(8, Math.max(1, Math.round(height / 4))));
      wave.append(bar);
    }
  }

  function renderTrackList() {
    const container = $("#recent");
    container.replaceChildren();
    const filteredTracks = libraryFilter === "saved" ? tracks.filter((track) => track.saved) : tracks;
    const savedCount = tracks.filter((track) => track.saved).length;
    $("#savedCount").textContent = String(savedCount);
    $("#library-title").textContent = libraryFilter === "saved" ? "Saved tracks" : "Recent creations";
    $("#emptyLibrary").hidden = filteredTracks.length > 0;
    $("#emptyLibrary").textContent = libraryFilter === "saved" ? "Save a composition and it will stay here." : "Your tracks will appear here after you create one.";
    const visible = showAllTracks ? filteredTracks : filteredTracks.slice(0, 4);
    for (const track of visible) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "song song-button";
      button.setAttribute("aria-label", `Open ${track.title}, ${track.style}, ${durationText(track.seconds)}`);
      const thumb = document.createElement("span");
      thumb.className = "thumb";
      thumb.setAttribute("aria-hidden", "true");
      thumb.textContent = "♫";
      const copy = document.createElement("span");
      copy.className = "song-copy";
      const title = document.createElement("b");
      title.textContent = track.title;
      const meta = document.createElement("small");
      meta.textContent = `${track.style}${track.saved ? " · saved" : " · recent"}`;
      copy.append(title, meta);
      const duration = document.createElement("span");
      duration.className = "duration";
      duration.textContent = durationText(track.seconds);
      button.append(thumb, copy, duration);
      button.addEventListener("click", () => openTrack(track.id));
      container.append(button);
    }
    $("#allCreations").textContent = showAllTracks ? "Show recent" : "View all";
    $("#allCreations").disabled = filteredTracks.length <= 4 && !showAllTracks;
    document.querySelectorAll(".library-filter").forEach((button) => {
      const selected = button.dataset.filter === libraryFilter;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  function currentIsSaved() {
    return Boolean(currentTrack && tracks.some((track) => track.id === currentTrack.id && track.saved));
  }

  function displayTrack(track) {
    currentTrack = track;
    $("#songName").textContent = track.title;
    $("#songMeta").textContent = `${track.style} · ${track.key} major · ${track.bpm} BPM`;
    $("#durationLabel").textContent = `0:00 / ${durationText(track.seconds)}`;
    $("#save").setAttribute("aria-pressed", String(currentIsSaved()));
    $("#save").textContent = currentIsSaved() ? "♥" : "♡";
    $("#result").hidden = false;
    $("#result").classList.add("show");
    $(".cover").dataset.style = track.style;
    drawWave(track.composition);
    stopPlayback(false);
  }

  function openTrack(id) {
    const track = tracks.find((candidate) => candidate.id === id);
    if (!track) return;
    displayTrack(track);
    document.querySelectorAll(".nav-button").forEach((button) => button.classList.toggle("active", button.dataset.page === "Library"));
    $("#crumb").textContent = "My library";
    toast("Composition opened");
  }

  function saveNewTrack(composition, title) {
    const id = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const track = { id, title, style: composition.style, key: composition.key, bpm: composition.bpm, seconds: composition.seconds, composition, saved: false, createdAt: new Date().toISOString() };
    tracks = [track, ...tracks].slice(0, MAX_TRACKS);
    persistTracks();
    renderTrackList();
    return track;
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.rel = "noopener";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function exportMidi() {
    if (!currentTrack) return toast("Create or open a composition first.");
    try {
      const bytes = MelodyEngine.encodeMidi(currentTrack.composition);
      downloadBlob(new Blob([bytes], { type: "audio/midi" }), `${slug(currentTrack.title)}.mid`);
      toast("MIDI downloaded");
    } catch {
      toast("Could not export this MIDI. Create the track again and retry.");
    }
  }

  function scheduleSound(context, composition, startAt, offline = false) {
    const stopAt = startAt + composition.totalBeats * 60 / composition.bpm;
    for (const item of composition.notes) {
      const start = startAt + item.beat * 60 / composition.bpm;
      const end = start + item.duration * 60 / composition.bpm * 0.94;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const filter = context.createBiquadFilter();
      oscillator.type = "triangle";
      oscillator.frequency.value = 440 * Math.pow(2, (item.pitch - 69) / 12);
      filter.type = "lowpass";
      filter.frequency.value = 2800;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.025, item.velocity / 1500), start + Math.min(0.025, (end - start) / 5));
      gain.gain.setTargetAtTime(0.0001, Math.max(start + 0.03, end - 0.08), 0.06);
      oscillator.connect(filter);
      filter.connect(gain);
      gain.connect(context.destination);
      oscillator.start(start);
      oscillator.stop(end + 0.02);
      if (!offline) activeOscillators.push(oscillator);
    }
    return stopAt;
  }

  function stopPlayback(showToast = true) {
    if (playbackTimer) clearInterval(playbackTimer);
    playbackTimer = null;
    for (const oscillator of activeOscillators) {
      try { oscillator.stop(); } catch { /* The note may already have ended. */ }
    }
    activeOscillators = [];
    $("#play").textContent = "▶";
    $("#play").setAttribute("aria-label", "Play preview");
    if (currentTrack) $("#durationLabel").textContent = `0:00 / ${durationText(currentTrack.seconds)}`;
    if (showToast) toast("Playback stopped");
  }

  async function togglePlayback() {
    if (!currentTrack) return toast("Create or open a composition first.");
    if (playbackTimer) return stopPlayback(true);
    try {
      const AudioContextType = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextType) throw new Error("Web Audio is not available in this browser.");
      audioContext = audioContext || new AudioContextType();
      await audioContext.resume();
      const startAt = audioContext.currentTime + 0.08;
      const endAt = scheduleSound(audioContext, currentTrack.composition, startAt);
      playbackStartedAt = performance.now();
      $("#play").textContent = "Ⅱ";
      $("#play").setAttribute("aria-label", "Stop preview");
      playbackTimer = setInterval(() => {
        const elapsed = Math.min(currentTrack.seconds, (performance.now() - playbackStartedAt) / 1000);
        $("#durationLabel").textContent = `${durationText(elapsed)} / ${durationText(currentTrack.seconds)}`;
        if (audioContext.currentTime >= endAt) stopPlayback(false);
      }, 180);
    } catch (error) {
      stopPlayback(false);
      toast(error.message || "Audio preview is unavailable in this browser.");
    }
  }

  async function exportWav() {
    if (!currentTrack) return toast("Create or open a composition first.");
    const SampleRate = 22050;
    const FrameCount = Math.ceil(currentTrack.seconds * SampleRate);
    if (FrameCount > 120 * SampleRate) return toast("WAV export is limited to two minutes.");
    const OfflineContext = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OfflineContext) return toast("WAV export is not supported in this browser. MIDI export is available.");
    const button = $("#downloadWav");
    button.setAttribute("aria-busy", "true");
    button.textContent = "Rendering WAV…";
    try {
      const context = new OfflineContext(1, FrameCount, SampleRate);
      scheduleSound(context, currentTrack.composition, 0, true);
      const audio = await context.startRendering();
      const blob = MelodyEngine.wavBlob(audio.getChannelData(0), SampleRate);
      downloadBlob(blob, `${slug(currentTrack.title)}.wav`);
      toast("WAV downloaded");
    } catch {
      toast("WAV rendering failed. Try MIDI export instead.");
    } finally {
      button.setAttribute("aria-busy", "false");
      button.textContent = "↓  WAV";
    }
  }

  function generate() {
    const button = $("#generate");
    if (button.disabled) return;
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    button.textContent = "Composing…";
    window.setTimeout(() => {
      try {
        const composition = MelodyEngine.generateComposition({
          style: selectedStyle,
          creativity: Number($("#creativity").value),
          seconds: Number($("#length").value),
          bpm: Number($("#tempo").value),
          key: $("#key").value,
          prompt: $("#prompt").value.trim(),
        });
        const track = saveNewTrack(composition, safeTitle(selectedStyle, composition.prompt));
        displayTrack(track);
        $("#result").scrollIntoView({ behavior: "smooth", block: "nearest" });
        toast("Your composition is ready. Preview or export it below.");
      } catch {
        toast("Could not create that composition. Adjust the settings and retry.");
      } finally {
        button.disabled = false;
        button.removeAttribute("aria-busy");
        const icon = document.createElement("span");
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = "✦";
        button.replaceChildren(icon, document.createTextNode(" Generate music"));
      }
    }, 90);
  }

  function bindEvents() {
    document.querySelectorAll(".style").forEach((button) => button.addEventListener("click", () => {
      selectedStyle = button.dataset.style;
      document.querySelectorAll(".style").forEach((item) => {
        const selected = item === button;
        item.classList.toggle("selected", selected);
        item.setAttribute("aria-pressed", String(selected));
      });
    }));
    $("#creativity").addEventListener("input", (event) => { $("#creativityValue").textContent = `${event.target.value}%`; });
    $("#tempo").addEventListener("input", (event) => { $("#tempoValue").textContent = `${event.target.value} BPM`; });
    $("#length").addEventListener("change", (event) => {
      const seconds = Number(event.target.value);
      $("#lengthValue").textContent = seconds < 60 ? `~ ${seconds} sec` : `~ ${seconds / 60} min`;
    });
    $("#prompt").addEventListener("input", (event) => { $("#promptCount").textContent = `${event.target.value.length} / 240 characters`; });
    document.querySelectorAll("[data-prompt]").forEach((button) => button.addEventListener("click", () => {
      $("#prompt").value = button.dataset.prompt;
      $("#promptCount").textContent = `${button.dataset.prompt.length} / 240 characters`;
      $("#prompt").focus();
    }));
    $("#generate").addEventListener("click", generate);
    $("#play").addEventListener("click", togglePlayback);
    $("#downloadMidi").addEventListener("click", (event) => { event.preventDefault(); exportMidi(); });
    $("#downloadWav").addEventListener("click", (event) => { event.preventDefault(); exportWav(); });
    $("#rename").addEventListener("click", () => {
      if (!currentTrack) return;
      const nextName = window.prompt("Name this composition", currentTrack.title);
      if (nextName === null) return;
      const title = nextName.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 48);
      if (!title) return toast("Track name cannot be empty.");
      currentTrack.title = title;
      const saved = tracks.find((track) => track.id === currentTrack.id);
      if (saved) saved.title = title;
      persistTracks(); renderTrackList(); displayTrack(currentTrack);
      toast("Composition renamed");
    });
    $("#save").addEventListener("click", () => {
      if (!currentTrack) return;
      const track = tracks.find((item) => item.id === currentTrack.id);
      if (!track) return;
      track.saved = !track.saved;
      currentTrack.saved = track.saved;
      persistTracks(); renderTrackList(); displayTrack(currentTrack);
      toast(track.saved ? "Saved to your library" : "Removed from saved tracks");
    });
    $("#reset").addEventListener("click", () => {
      stopPlayback(false);
      currentTrack = null;
      $("#prompt").value = "";
      $("#promptCount").textContent = "0 / 240 characters";
      $("#result").hidden = true;
      window.scrollTo({ top: 0, behavior: "smooth" });
      $("#prompt").focus({ preventScroll: true });
      toast("Ready for a new creation");
    });
    $("#allCreations").addEventListener("click", () => {
      showAllTracks = !showAllTracks;
      renderTrackList();
    });
    document.querySelectorAll(".library-filter").forEach((button) => button.addEventListener("click", () => {
      libraryFilter = button.dataset.filter;
      showAllTracks = false;
      renderTrackList();
    }));
    document.querySelectorAll(".nav-button").forEach((button) => button.addEventListener("click", () => {
      document.querySelectorAll(".nav-button").forEach((item) => item.classList.toggle("active", item === button));
      const library = button.dataset.page === "Library";
      $("#crumb").textContent = library ? "My library" : "Create music";
      if (library) {
        libraryFilter = "saved"; showAllTracks = true; renderTrackList();
        $("#library").scrollIntoView({ behavior: "smooth", block: "center" });
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
        $("#prompt").focus({ preventScroll: true });
      }
    }));
    window.addEventListener("pagehide", () => stopPlayback(false));
  }

  function setupAuth() {
    const authScreen = $("#authScreen");
    const appShell = $("#appShell");
    let mode = "signin";
    const setMode = (nextMode) => {
      mode = nextMode;
      const signingUp = mode === "signup";
      $("#authHeading").textContent = signingUp ? "Create your account" : "Welcome back";
      $("#authSubtitle").textContent = signingUp ? "Your next favorite melody starts here." : "Pick up where your next melody begins.";
      $("#authSubmit").querySelector(".auth-submit-label").textContent = signingUp ? "Create demo account" : "Sign in to studio";
      $("#authPassword").autocomplete = signingUp ? "new-password" : "current-password";
      $("#forgotPassword").hidden = signingUp;
      for (const button of document.querySelectorAll(".auth-mode")) {
        const selected = button.dataset.mode === mode;
        button.classList.toggle("active", selected);
        button.setAttribute("aria-selected", String(selected));
      }
      $("#authMessage").textContent = "";
    };
    const enterDemo = (message) => {
      authScreen.hidden = true;
      appShell.hidden = false;
      $("#authPhone").value = "";
      $("#authPassword").value = "";
      $("#toast").textContent = message;
      $("#toast").classList.add("show");
      window.setTimeout(() => $("#toast").classList.remove("show"), 3200);
    };

    document.querySelectorAll(".auth-mode").forEach((button) => button.addEventListener("click", () => setMode(button.dataset.mode)));
    $("#togglePassword").addEventListener("click", () => {
      const password = $("#authPassword");
      const reveal = password.type === "password";
      password.type = reveal ? "text" : "password";
      $("#togglePassword").setAttribute("aria-label", reveal ? "Hide password" : "Show password");
      $("#togglePassword").setAttribute("aria-pressed", String(reveal));
      $("#togglePassword").classList.toggle("revealed", reveal);
    });
    $("#forgotPassword").addEventListener("click", () => {
      $("#authMessage").textContent = "Password recovery needs a connected account service. No reset message was sent.";
    });
    $("#authForm").addEventListener("submit", (event) => {
      event.preventDefault();
      const phone = $("#authPhone").value.trim();
      const digits = phone.replace(/[^\d]/g, "");
      const password = $("#authPassword").value;
      if (digits.length < 8 || digits.length > 15) {
        $("#authMessage").textContent = "Enter a phone number with 8 to 15 digits.";
        $("#authPhone").focus();
        return;
      }
      if (password.length < 8) {
        $("#authMessage").textContent = "Use at least 8 characters for the demo password.";
        $("#authPassword").focus();
        return;
      }
      const button = $("#authSubmit");
      button.disabled = true;
      button.classList.add("is-loading");
      $("#authMessage").textContent = "Opening your local demo…";
      window.setTimeout(() => {
        button.disabled = false;
        button.classList.remove("is-loading");
        enterDemo(mode === "signup" ? "Demo account preview opened. No account was created." : "Studio demo opened. No credentials were checked or saved.");
      }, 520);
    });
    $("#authGoogle").addEventListener("click", () => {
      $("#authMessage").textContent = "Google OAuth is not connected. Opening the local studio demo instead.";
      const button = $("#authGoogle");
      button.disabled = true;
      button.classList.add("is-loading");
      window.setTimeout(() => {
        button.disabled = false;
        button.classList.remove("is-loading");
        enterDemo("Google sign-in is not connected. Studio demo opened without an account.");
      }, 520);
    });
    $("#signOut").addEventListener("click", () => {
      stopPlayback(false);
      appShell.hidden = true;
      authScreen.hidden = false;
      setMode("signin");
      $("#authMessage").textContent = "You are back at the local demo sign-in screen.";
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  setupAuth();
  bindEvents();
  renderTrackList();
})();
