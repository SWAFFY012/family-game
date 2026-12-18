// Run with Node 24 on macOS. Instruments are General MIDI program numbers, zero-based.
import { arrangements } from "../melodies.ts";
import { execFileSync as run } from "node:child_process";
import { mkdtempSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
const dir = mkdtempSync(tmpdir() + "/our-year-score-");
mkdirSync("public/music", { recursive: true });
run("swiftc", ["soundtrack/render.swift", "-o", dir + "/render"]);
// Solo, answering voice, accompaniment and bass for each piece.
const ensembles = [
  [0, 65, 4, 32],
  [0, 40, 46, 42],
  [10, 73, 0, 42],
  [72, 56, 0, 45],
  [40, 68, 46, 42],
  [71, 73, 0, 45],
  [56, 71, 0, 32],
  [73, 40, 46, 42],
  [60, 56, 0, 42],
  [68, 71, 24, 42],
  [71, 40, 25, 32],
  [73, 71, 25, 45],
  [40, 73, 46, 42],
];
for (const [index, { pattern, bpm, name }] of arrangements.entries()) {
  const [first, second, keys, bass] = ensembles[index];
  const step = 30 / bpm,
    events = [];
  const length = 2 * pattern.length * step;
  function add(program, at, note, dur, velocity, pan) {
    const time = at * step;
    const e = { program, note, pan };
    events.push(
      { ...e, time, velocity },
      { ...e, time: time + dur * step, velocity: 0 },
    );
  }
  for (let pass = 0; pass < 2; pass++) {
    const lead = pass ? second : first;
    for (const [j, { chord, i, meter, note, duration }] of pattern.entries()) {
      const t = pass * pattern.length + j,
        accent = i === 0;
      const lift = Math.round(5 * Math.sin((Math.PI * j) / pattern.length));
      if (note !== undefined) {
        const base = lead === 10 || lead === 65 || lead === 60 ? 60 : 72;
        add(
          lead,
          t,
          note + base,
          duration * (lead === 0 ? 0.93 : 0.89),
          (lead === 0 ? 91 : 77) + lift + (accent ? 5 : 0),
          -0.08,
        );
        if (pass && (accent || duration >= 3))
          add(
            first,
            t + 0.035,
            note + (first === 10 ? 72 : 60),
            duration * 0.78,
            54,
            0.22,
          );
        if (index === 3 && i % 2 === 0) add(9, t, note + 84, 0.6, 44, 0.36);
      }
      if (accent) {
        add(bass, t, chord[0] + 48, meter * 0.64, 65, -0.05);
        for (const n of chord)
          add(48, t + 0.04, n + 60, meter * 0.94, pass ? 44 : 36, 0.32);
        if (pass) add(49, t + 0.07, chord[0] + 60, meter * 0.9, 42, -0.45);
      }
      if (i === Math.ceil(meter / 2) && meter >= 8)
        add(bass, t, chord[2] + 48, 2.1, 54, -0.05);
      const sequence = [0, 2, 1, 2, 0, 1, 2, 1, 2];
      const offset = i === 4 || i === 6 ? 12 : 0;
      if (i % 2 === 0 || pass || keys === 46)
        add(
          keys,
          t + (i % 2 ? 0.035 : 0),
          60 + chord[sequence[i % 9]] + offset,
          1.55,
          (accent ? 68 : 53) + lift,
          -0.4,
        );
      if (meter === 6 && (i === 2 || i === 4))
        add(keys, t + 0.03, 72 + chord[1], 1.3, 46, -0.25);
      if (pass && i % 2 && bpm > 95) add(45, t, 60 + chord[2], 0.54, 48, 0.46);
    }
  }
  events.push({
    time: length + 3,
    note: 60,
    program: first,
    velocity: 0,
    pan: 0,
  });
  events.sort((a, b) => a.time - b.time);
  const wav = dir + "/track.wav";
  run(dir + "/render", [wav], { input: JSON.stringify(events) });
  // Wrap ambience from the last bar underneath the first bar.
  const count = Math.round(44100 * length);
  const mix =
    "[0]asplit[a][b];[a]atrim=end_sample=" +
    count +
    "[body];[b]atrim=start_sample=" +
    count +
    ",asetpts=PTS-STARTPTS,afade=t=out:st=2:d=1[tail];[body][tail]amix=duration=first:normalize=0,highpass=f=42,loudnorm=I=-17:TP=-2:LRA=9,aresample=44100";
  run("ffmpeg", [
    "-loglevel",
    "error",
    "-y",
    "-i",
    wav,
    "-filter_complex",
    mix,
    "-b:a",
    "160k",
    "-metadata",
    "title=" + name,
    "public/music/" + index + ".mp3",
  ]);
  console.log(name, length.toFixed(1));
}
