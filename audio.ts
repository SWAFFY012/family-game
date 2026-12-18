import { T } from "./language";
import { arrangements } from "./melodies";
export const details = arrangements.map((a) => a.subtitle);
export const tracks = arrangements.map((a) => a.name);
export let track = Math.max(0, tracks.indexOf(localStorage.track));
let ctx: AudioContext,
  master: GainNode,
  tune = track,
  url = "",
  active = localStorage.sound !== "off",
  started = false;
const player = new Audio(),
  button = document.querySelector<HTMLButtonElement>("#sound")!;
export const playing = () => active && started;
export function volume(value = Number(localStorage.volume ?? 0.72)) {
  const v = Math.max(0, Math.min(1, value));
  if (master) master.gain.value = v;
  player.volume = v;
  localStorage.volume = String(v);
  return v;
}
function label() {
  button.innerHTML =
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M3 9h4l5-5v16l-5-5H3z"/><path stroke="currentColor" stroke-width="2" fill="none" d="' +
    (active ? "M15 8q4 4 0 8M18 5q7 7 0 14" : "M15 9l6 6m0-6-6 6") +
    '"/></svg>';
  button.title = T(active ? "Mute" : "Unmute");
  button.setAttribute("aria-label", button.title);
  const toggle = document.querySelector<HTMLButtonElement>('[data-a="toggle"]');
  if (toggle) {
    toggle.textContent = playing() ? "Ⅱ" : "▶";
    toggle.title = T(playing() ? "Pause" : "Play");
  }
}
label();
button.onclick = () => {
  active = !active;
  localStorage.sound = active ? "on" : "off";
  play(tune, url);
};
player.loop = true;
let custom = "";
let loading: AbortController | undefined;
let source: AudioBufferSourceNode | undefined;
function stopScore() {
  loading?.abort();
  loading = undefined;
  source?.stop();
  source = undefined;
}
async function score(index: number) {
  const job = new AbortController();
  loading = job;
  try {
    const response = await fetch("/music/" + index + ".mp3", {
      signal: job.signal,
    });
    if (!response.ok) throw Error("No soundtrack");
    const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
    if (job.signal.aborted) return;
    source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(master);
    source.start();
  } catch (e) {
    if (!job.signal.aborted) {
      console.warn("Soundtrack unavailable", e);
      active = false;
      label();
    }
  } finally {
    if (loading === job) loading = undefined;
  }
}
function fallback() {
  if (!url) return;
  url = "";
  if (tune === tracks.length) {
    track = tune = Math.max(0, tracks.indexOf(localStorage.track));
    custom = "";
  }
  play(tune, "");
}
player.onerror = fallback;
export function play(n = track, src = n === tracks.length ? custom : "") {
  started = true;
  label();
  if (n < 0 || (!src && n >= tracks.length)) n = 0;
  if (n !== tune || url !== src) {
    stopScore();
    player.pause();
    if (src && url !== src) player.src = src;
    url = src;
    tune = n;
  }
  if (!active) {
    player.pause();
    ctx?.suspend();
    return;
  }
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.connect(ctx.destination);
    volume();
  }
  ctx.resume();
  if (src)
    player.play().catch(() => {
      if (url === src && active) fallback();
    });
  else if (!loading && !source) void score(tune);
}
export function chooseCustom(src: string) {
  track = tracks.length;
  custom = src;
  active = true;
  localStorage.sound = "on";
  play();
}
export function choose(n: number) {
  custom = "";
  track = n;

  localStorage.track = tracks[n];
  localStorage.sound = "on";
  active = true;
  play();
}
export function toggle() {
  if (!started) choose(track);
  else button.click();
}
function tone(note: number, amp: number, length: number, delay = 0) {
  const o = ctx.createOscillator(),
    g = ctx.createGain(),
    now = ctx.currentTime + delay;
  o.frequency.value = 261.63 * 2 ** (note / 12);
  o.connect(g);
  g.connect(master);
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(amp, now + 0.025);
  g.gain.exponentialRampToValueAtTime(0.0001, now + length);
  o.start(now);
  o.stop(now + length);
}
export function chime() {
  if (!active) return;
  if (!ctx) play();
  [0, 4, 7, 12, 16, 19, 24].forEach((v, i) => tone(v, 0.115, 1, i * 0.095));
  for (const v of [-12, 0, 4, 7]) tone(v, 0.056, 1.8, 0.57);
}
