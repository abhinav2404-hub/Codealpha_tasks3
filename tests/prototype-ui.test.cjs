const test = require("node:test");
const assert = require("node:assert/strict");

class FakeElement {
  constructor() {
    this.listeners = {};
    this.attributes = {};
    this.children = [];
    this.dataset = {};
    this.value = "";
    this.textContent = "";
    this.hidden = false;
    this.disabled = false;
    this.className = "";
    this.classList = {
      values: new Set(),
      add: (name) => this.classList.values.add(name),
      remove: (name) => this.classList.values.delete(name),
      contains: (name) => this.classList.values.has(name),
      toggle: (name, force) => {
        const add = force === undefined ? !this.classList.values.has(name) : Boolean(force);
        add ? this.classList.values.add(name) : this.classList.values.delete(name);
        return add;
      },
    };
  }
  addEventListener(type, listener) { (this.listeners[type] ||= []).push(listener); }
  dispatch(type, event = {}) { for (const listener of this.listeners[type] || []) listener({ target: this, preventDefault() {}, ...event }); }
  click() { this.dispatch("click"); }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  getAttribute(name) { return this.attributes[name] ?? null; }
  removeAttribute(name) { delete this.attributes[name]; }
  replaceChildren(...children) { this.children = children; }
  querySelector(selector) { this.childrenBySelector ||= {}; return this.childrenBySelector[selector] ||= new FakeElement(); }
  append(...children) { this.children.push(...children); }
  remove() { this.removed = true; }
  focus() { this.focused = true; }
  scrollIntoView() { this.scrolledIntoView = true; }
}

const selectors = ["#toast", "#emptyLibrary", "#recent", "#allCreations", "#savedCount", "#savedFilter", "#recentFilter", "#library-title", ".cover", "#songName", "#songMeta", "#durationLabel", "#save", "#result", "#wave", "#play", "#generate", "#downloadMidi", "#downloadWav", "#rename", "#prompt", "#promptCount", "#creativity", "#creativityValue", "#tempo", "#tempoValue", "#length", "#lengthValue", "#key", "#reset", "#crumb", "#library", "#authScreen", "#appShell", "#authHeading", "#authSubtitle", "#authSubmit", "#authPassword", "#authPhone", "#forgotPassword", "#togglePassword", "#authMessage", "#authForm", "#authGoogle", "#signOut"];
const elements = Object.fromEntries(selectors.map((selector) => [selector, new FakeElement()]));
elements["#creativity"].value = "68";
elements["#tempo"].value = "96";
elements["#length"].value = "30";
elements["#key"].value = "C";
elements["#result"].hidden = true;
elements["#appShell"].hidden = true;
const styles = ["Classical", "Cinematic", "Ambient", "Lo-fi"].map((style) => { const button = new FakeElement(); button.dataset.style = style; return button; });
const navButtons = ["Create", "Library"].map((page) => { const button = new FakeElement(); button.dataset.page = page; return button; });
const libraryButtons = ["recent", "saved"].map((filter) => { const button = new FakeElement(); button.dataset.filter = filter; return button; });
const promptButtons = ["Rain tapping on a quiet window", "A warm walk at golden hour", "A calm space for deep focus"].map((prompt) => { const button = new FakeElement(); button.dataset.prompt = prompt; return button; });
const authModes = [{ mode: "signin" }, { mode: "signup" }].map(({ mode }) => { const button = new FakeElement(); button.dataset.mode = mode; return button; });
global.document = {
  querySelector: (selector) => elements[selector],
  querySelectorAll: (selector) => selector === ".style" ? styles : selector === ".nav-button" ? navButtons : selector === ".library-filter" ? libraryButtons : selector === "[data-prompt]" ? promptButtons : selector === ".auth-mode" ? authModes : [],
  createElement: () => new FakeElement(),
  createTextNode: (text) => ({ textContent: text }),
  body: new FakeElement(),
};
const storage = new Map();
storage.set("melodyai.prototype.v1", JSON.stringify([{ id: "bad", title: "<img src=x onerror=alert(1)>", style: "fake", seconds: 60, composition: { bpm: 90, seconds: 60, totalBeats: 90, notes: [{ beat: 0, duration: 1, pitch: 999, velocity: 80 }] } }]));
global.localStorage = { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) };
global.downloads = [];
global.URL = { createObjectURL: (blob) => { downloads.push(blob); return `blob:demo-${downloads.length}`; }, revokeObjectURL() {} };
global.window = {
  AudioContext: class FakeAudioContext {
    constructor() { this.destination = {}; this.started = Date.now(); }
    get currentTime() { return (Date.now() - this.started) / 1000; }
    async resume() {}
    createOscillator() { return { frequency: {}, connect() {}, start() {}, stop() {} }; }
    createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} }, connect() {} }; }
    createBiquadFilter() { return { frequency: {}, connect() {}, set type(_v) {} }; }
  },
  OfflineAudioContext: class FakeOfflineAudioContext {
    constructor(_channels, length, rate) { this.length = length; this.rate = rate; this.destination = {}; }
    createOscillator() { return { frequency: {}, connect() {}, start() {}, stop() {} }; }
    createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} }, connect() {} }; }
    createBiquadFilter() { return { frequency: {}, connect() {}, set type(_v) {} }; }
    async startRendering() { return { getChannelData: () => new Float32Array(this.length) }; }
  },
  setTimeout,
  addEventListener() {},
  scrollTo() {},
  prompt: (_message, current) => `${current} (edited)`,
};
global.MelodyEngine = require("../prototype-engine.js");
require("../prototype.js");

const pause = (ms = 140) => new Promise((resolve) => setTimeout(resolve, ms));

test("studio flow generates a track from controls and keeps prompt content as text", async () => {
  assert.equal(elements["#recent"].children.length, 0, "invalid stored note data should be rejected on load");
  const prompt = "<img src=x onerror=alert(1)> gentle rain";
  elements["#prompt"].value = prompt;
  elements["#prompt"].dispatch("input", { target: elements["#prompt"] });
  assert.equal(elements["#promptCount"].textContent, `${prompt.length} / 240 characters`);
  styles[1].click();
  elements["#tempo"].value = "110";
  elements["#tempo"].dispatch("input", { target: elements["#tempo"] });
  elements["#generate"].click();
  assert.equal(elements["#generate"].disabled, true);
  await pause();
  assert.equal(elements["#result"].hidden, false);
  assert.equal(elements["#songName"].textContent, prompt.split(/\s+/).slice(0, 5).join(" "));
  assert.equal(elements["#songMeta"].textContent, "Cinematic · C major · 110 BPM");
  assert.equal(elements["#recent"].children.length, 1);
  assert.equal(elements["#generate"].disabled, false);
  assert.equal(elements["#generate"].children[0].textContent, "✦");
  assert.ok(JSON.parse(storage.get("melodyai.prototype.v1")).length === 1);
});

test("library tracks can be opened, renamed, saved, previewed and exported", async () => {
  const trackButton = elements["#recent"].children[0];
  trackButton.click();
  assert.equal(elements["#crumb"].textContent, "My library");
  elements["#save"].click();
  assert.equal(elements["#save"].getAttribute("aria-pressed"), "true");
  elements["#rename"].click();
  assert.match(elements["#songName"].textContent, /edited/);
  elements["#play"].click();
  await pause(10);
  assert.equal(elements["#play"].getAttribute("aria-label"), "Stop preview");
  elements["#play"].click();
  assert.equal(elements["#play"].getAttribute("aria-label"), "Play preview");

  elements["#downloadMidi"].click();
  assert.equal(downloads.at(-1).type, "audio/midi");
  assert.equal(Buffer.from(new Uint8Array(await downloads.at(-1).arrayBuffer()).slice(0, 4)).toString(), "MThd");
  elements["#downloadWav"].click();
  await pause(50);
  assert.equal(downloads.at(-1).type, "audio/wav");
  assert.equal(elements["#downloadWav"].getAttribute("aria-busy"), "false");
  assert.ok(JSON.parse(storage.get("melodyai.prototype.v1"))[0].saved);
});

test("new creation and responsive navigation actions remain available", () => {
  promptButtons[0].click();
  assert.equal(elements["#prompt"].value, promptButtons[0].dataset.prompt);
  elements["#reset"].click();
  assert.equal(elements["#result"].hidden, true);
  assert.equal(elements["#prompt"].value, "");
  navButtons[1].click();
  assert.equal(elements["#crumb"].textContent, "My library");
  assert.equal(libraryButtons[1].getAttribute("aria-pressed"), "true");
  navButtons[0].click();
  assert.equal(elements["#crumb"].textContent, "Create music");
  assert.equal(elements["#prompt"].focused, true);
});

test("demo sign-in validates input, clears credentials and signs out", async () => {
  assert.equal(elements["#authScreen"].hidden, false);
  assert.equal(elements["#appShell"].hidden, true);
  authModes[1].click();
  assert.equal(elements["#authHeading"].textContent, "Create your account");
  assert.equal(elements["#authPassword"].autocomplete, "new-password");
  elements["#authForm"].dispatch("submit");
  assert.match(elements["#authMessage"].textContent, /phone number/);
  elements["#authPhone"].value = "+1 555 123 4567";
  elements["#authPassword"].value = "demo-passphrase";
  elements["#authForm"].dispatch("submit");
  assert.equal(elements["#authSubmit"].disabled, true);
  await pause(550);
  assert.equal(elements["#authScreen"].hidden, true);
  assert.equal(elements["#appShell"].hidden, false);
  assert.equal(elements["#authPhone"].value, "");
  assert.equal(elements["#authPassword"].value, "");
  assert.match(elements["#toast"].textContent, /No account was created/);
  elements["#signOut"].click();
  assert.equal(elements["#authScreen"].hidden, false);
  assert.equal(elements["#appShell"].hidden, true);
  elements["#authGoogle"].click();
  assert.equal(elements["#authGoogle"].disabled, true);
  await pause(550);
  assert.equal(elements["#authScreen"].hidden, true);
  assert.equal(elements["#appShell"].hidden, false);
  assert.match(elements["#toast"].textContent, /not connected/);
});
