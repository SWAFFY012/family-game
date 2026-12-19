import {
  lamps,
  sign,
  forest,
  terrain,
  bridge,
  rivers,
  winterFigures,
  cabins,
  type XY,
} from "./terrain.ts";
import { accessories, outfit } from "./wardrobe.ts";
export type Hero = {
  name: string;
  role: string;
  hair: string;
  skin: string;
  coat: string;
  style: string;
};
export const months =
  "January February March April May June July August September October November December".split(
    " ",
  );
const english = months.slice();
const turkish =
  "Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık".split(
    " ",
  );
let locale = "en",
  homeSeason = 0;
export function setLocale(tr: boolean) {
  locale = tr ? "tr" : "en";
  months.splice(0, 12, ...(tr ? turkish : english));
}
export function setSeason(index: number) {
  homeSeason = index;
}

// Columns, least significant bit at the top. Accents extend outside the seven rows.
const letters: Record<string, number[]> = {
  A: [126, 9, 9, 9, 126],
  B: [127, 73, 73, 73, 54],
  C: [62, 65, 65, 65, 34],
  D: [127, 65, 65, 34, 28],
  E: [127, 73, 73, 73, 65],
  F: [127, 9, 9, 9, 1],
  G: [62, 65, 73, 73, 122],
  H: [127, 8, 8, 8, 127],
  I: [65, 65, 127, 65, 65],
  J: [32, 64, 65, 63, 1],
  K: [127, 8, 20, 34, 65],
  L: [127, 64, 64, 64, 64],
  M: [127, 2, 12, 2, 127],
  N: [127, 4, 8, 16, 127],
  O: [62, 65, 65, 65, 62],
  P: [127, 9, 9, 9, 6],
  R: [127, 9, 25, 41, 70],
  S: [38, 73, 73, 73, 50],
  T: [1, 1, 127, 1, 1],
  U: [63, 64, 64, 64, 63],
  V: [31, 32, 64, 32, 31],
  Y: [7, 8, 112, 8, 7],
  Z: [97, 81, 73, 69, 67],
};
function label(i: number, x: number, y: number) {
  const word = months[i].toLocaleUpperCase(locale);
  let left = x - word.length * 3 + 1;
  for (const ch of word) {
    const letter = ch.normalize("NFD")[0];
    letters[letter].forEach((bits, j) => {
      for (let k = 0; k < 7; k++)
        if (bits & (1 << k)) r(left + j, y + k, 1, 1, ink);
    });
    if (ch === "İ") r(left + 2, y - 2, 1, 1, ink);
    if (ch === "Ü" || ch === "Ğ") {
      for (const j of [1, 3]) r(left + j, y - 2, 1, 1, ink);
      if (ch === "Ğ") r(left + 2, y - 1, 1, 1, ink);
    }
    if (ch === "Ş") {
      r(left + 2, y + 7, 1, 1, ink);
      r(left + 1, y + 8, 2, 1, ink);
    }
    left += 6;
  }
}
const canvas = document.querySelector("canvas")!;
let c = canvas.getContext("2d")!;
let w = 0,
  h = 0,
  t = 0,
  seed = 1;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function r(x: number, y: number, a: number, b: number, color: string) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b));
}
function glow(x: number, y: number, size: number, color = "#ffad51") {
  let g = c.createRadialGradient(x, y, 0, x, y, size);
  g.addColorStop(0, color + "99");
  g.addColorStop(1, color + "00");
  c.fillStyle = g;
  c.fillRect(x - size, y - size, size * 2, size * 2);
}
const ink = "#201c41",
  white = "#fffee7",
  gold = "#ffd15a";
function star(x: number, y: number, n: number, color = white) {
  r(x - n, y, n * 2 + 1, 1, color);
  r(x, y - n, 1, n * 2 + 1, color);
}
function tree(
  x: number,
  y: number,
  s: number,
  snow = true,
  lights = false,
  fall = false,
) {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(s, s);
  r(-4, -13, 8, 13, "#523556");
  for (let k = 0; k < 4; k++) {
    let base = -6 - k * 14,
      a = 23 - k * 4;
    for (let i = 0; i < a; i++) {
      let j = Math.floor(i * 0.86),
        b = base - a + i;
      r(-j, b, 2 * j + 1, 4, ink);
      r(
        -j,
        b - 1,
        j * 2 + 1,
        3,
        fall ? "#9b462e" : snow ? "#20355a" : "#246052",
      );
      r(-j, b - 1, j + 1, 2, fall ? "#ea853d" : snow ? "#285074" : "#48a45a");
      if (snow) {
        r(-j, b - 3, 3, 5, "#c4e3ff");
        r(j - 2, b - 3, 3, 4, "#779ada");
      }
    }
    for (let j = -a + 3; j < a - 2; j++) {
      let q = base - Math.abs(j) * 0.42 + Math.sin(j * 0.5) * 1.6;
      r(j, q, 1, 4, snow ? "#7993cd" : fall ? "#c45331" : "#174e46");
      r(j, q - 2, 1, 3, snow ? "#e7f6ff" : fall ? "#ffad38" : "#72c45e");
    }
    if (lights)
      for (let j = -a + 5; j < a - 3; j += 6) {
        let q = base - 5 - Math.abs(j) * 0.45;
        glow(j, q, 5);
        r(j, q, 2, 2, [gold, "#ff6860", "#6affde"][Math.abs(j) % 3] || gold);
      }
  }
  if (lights) {
    glow(0, -62, 14);
    star(0, -62, 5, gold);
    star(0, -62, 2);
  }
  c.restore();
}
function cabin(x: number, y: number, s: number, snow = true) {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(s, s);
  r(-35, -34, 70, 34, ink);
  for (let i = 0; i < 8; i++) {
    r(-33, -32 + i * 4, 66, 3, "#904558");
    r(-33, -32 + i * 4, 45, 2, "#bc6456");
  }
  r(18, -60, 9, 24, ink);
  r(19, -59, 6, 20, "#a95451");
  r(16, -62, 13, 4, white);
  for (let j = 0; j < 10; j++) {
    let v = (t * 8 + j * 4) % 40;
    r(
      20 + v * 0.48 + Math.sin(v * 0.3) * 2,
      -65 - v,
      5 + v * 0.23,
      5,
      "#fffaff44",
    );
  }
  for (let i = 0; i < 34; i++) {
    let a = Math.floor(i * 0.81);
    r(-12 - a, -66 + i, 49 + a, 1, ink);
    r(-12 - a, -63 + i, 2 * a, 1, "#763c52");
    r(-10 + a, -65 + i, 23, 2, snow ? "#96afea" : "#c55d44");
    r(-13 - a, -67 + i, 5, 4, snow ? white : "#ffb45c");
    r(-12 + a, -67 + i, 5, 4, snow ? "#e5edff" : "#ffb45c");
  }
  r(-16, -49, 9, 10, ink);
  r(-14, -47, 5, 6, gold);
  r(-16, -24, 11, 24, ink);
  r(-14, -22, 7, 22, "#543753");
  r(-9, -12, 2, 2, gold);
  for (let j of [-30, 1, 20]) {
    r(j, -23, 12, 15, ink);
    r(j + 1, -22, 10, 12, gold);
    r(j + 2, -21, 8, 6, white);
    r(j + 5, -22, 1, 13, "#a95544");
    r(j, -17, 12, 1, "#a95544");
    r(j - 1, -9, 14, 2, white);
    glow(j + 6, -16, 16);
  }
  for (let j = -36; j < 36; j += 4) {
    r(j, -31, 2, 2, j % 8 ? gold : "#ff6050");
    glow(j, -31, 4);
  }
  r(-20, -2, 18, 3, "#d7e4ff");
  r(-23, 1, 24, 2, "#798bc6");
  c.restore();
}
export function portrait(p: Hero) {
  const b = document.createElement("canvas");
  b.width = 18;
  b.height = 32;
  const old = c;
  c = b.getContext("2d")!;
  person(9, 31, p);
  c = old;
  return b.toDataURL();
}
let wet = 0,
  powder = 0,
  fright = 0,
  stormTime = 0;
const returning = new Map<Point, XY>();
function react(dt: number, weather: string, walking: boolean) {
  const raining = ["Light drizzle", "Rain", "Thunderstorm"].includes(weather);
  wet = clamp(
    wet + dt * (raining ? (weather === "Light drizzle" ? 0.18 : 0.45) : -0.25),
  );
  powder = clamp(powder + dt * (weather === "Snow" ? 0.25 : -0.4));
  const previous = stormTime;
  stormTime = weather === "Thunderstorm" ? stormTime + dt : 0;
  const strike = previous < 1 && stormTime >= 1;
  if (stormTime >= 8) stormTime -= 8;
  fright = strike ? 1.15 : Math.max(0, fright - dt);
  if (walking && strike) {
    const cx = party.reduce((sum, a) => sum + a.x, 0) / party.length;
    const cy = party.reduce((sum, a) => sum + a.y, 0) / party.length;
    party.forEach((a, i) => {
      const angle =
        Math.hypot(a.x - cx, a.y - cy) > 4
          ? Math.atan2(a.y - cy, a.x - cx)
          : (2 * Math.PI * i) / party.length - Math.PI / 2;
      const dest = { x: a.tx, y: a.ty };
      plan(a, a.x + Math.cos(angle) * 36, a.y + Math.sin(angle) * 32);
      returning.set(a, dest);
    });
  }
  if (walking && !fright)
    for (const [a, dest] of returning) plan(a, dest.x, dest.y);
  return strike;
}
function person(
  x: number,
  y: number,
  p: Hero,
  walk = false,
  chosen = false,
  s = 1,
  back = false,
  actor = -1,
) {
  const scared = actor >= 0 && fright > 0;
  if (scared) back = false;
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(s, s);
  const f = walk ? Math.floor(t * (scared ? 7 : 9.6)) % 2 : 0;
  const shade = "#30276044";
  r(-5, 0, 3, 2, shade);
  r(2, 0, 3, 2, shade);
  r(-6, 2, 12, 2, shade);
  r(-4, 4, 8, 2, shade);
  r(-3, 6, 6, 1, shade);
  for (let i of [-5, 1]) {
    r(i, -6, 4, 6 - (i < 0 ? f : -f), ink);
    r(i + 1, -6, 2, 3, "#42517d");
  }
  c.translate(
    0,
    -f - (scared ? Math.round(4 * Math.abs(Math.sin(fright * 9))) : 0),
  );
  r(-6, -13, 12, 9, ink);
  r(-5, -12, 10, 7, p.coat);
  if (!back) {
    r(0, -10, 1, 1, white);
    r(0, -7, 1, 1, gold);
  }
  r(2, -11, 2, 6, "#25163644");
  for (let i of [-8, 5]) {
    r(i, -12, 3, 7, ink);
    r(i, -11, 2, 4, p.coat);
    r(i, -7, 2, 2, p.skin);
  }
  r(-6, -14, 12, 3, gold);
  r(-4, -12, 2, 4, "#ff8b38");
  r(-7, -23, 14, 10, ink);
  r(-6, -25, 12, 12, ink);
  r(-6, -23, 12, 9, p.hair);
  r(-5, -24, 10, 4, p.hair);
  r(-4, -23, 4, 1, "#ffffff44");
  if (!back) {
    r(-5, -20, 10, 6, p.skin);
    r(-4, -21, 4, 2, p.hair);
    r(3, -21, 2, 2, p.hair);
    for (let i of [-3, 2]) {
      r(i, -18, 1, 2, ink);
      r(i - 1, -16, 2, 1, "#f77c79");
    }
    r(-1, -15, 2, 1, "#a54a54");
  }
  accessories(r, p, back);
  if (actor >= 0) {
    const { hat, cut } = outfit(p.style);
    const top =
      hat === "Beanie" || hat === "Santa"
        ? -27
        : hat === "Crown" || cut === "Bun"
          ? -28
          : hat === "None"
            ? -25
            : -26;
    if (wet > 0) {
      c.save();
      c.globalAlpha = wet;
      r(-5, top, 10, 5, "#102d5799");
      r(-5, -12, 10, 7, "#102d5788");
      for (const side of [-1, 1]) {
        const fall = Math.floor((t * 18 + actor * 5 + side * 7) % 23);
        r(side * 7, -12, 2, 6, "#12356899");
        r(side * 6, -21 + fall, 1, 3, "#87cfff");
        r(side * 6, -19 + fall, 1, 1, "#e1faff");
      }
      c.restore();
    }
    const depth = Math.round(powder * 5);
    if (depth) {
      r(-depth, top - 1, depth * 2, 2, "#b2d8ff");
      r(-depth, top - 1, depth + 1, 1, "#ffffff");
      if (depth >= 3) {
        r(-3, top - 2, 4, 1, "#ffffff");
        for (const x of [-8, 5]) r(x, -13, 3, 1, "#edfcff");
      }
    }
    if (scared) {
      r(-2, -16, 4, 3, "#371731");
      r(-1, -13, 2, 1, "#ff8282");
      for (const side of [-1, 1]) {
        r(side * 3 - 1, -21, 3, 1, ink);
        r(side * 10, -27, 1, 4, gold);
        r(side * 10, -22, 1, 1, white);
      }
    }
  }
  if (chosen) {
    for (let i = 0; i < 4; i++)
      r(i - 3, -37 + i + Math.sin(t * 5), 7 - i * 2, 1, gold);
  }
  c.restore();
}
function town(y: number) {
  // Два ряда домов за рекой.
  for (let k = 0; k < 2; k++) {
    for (let x = -5; x < w;) {
      let a = 10 + Math.floor(rand() * 16),
        b = Math.round(y - 9 - rand() * 22 + k * 11),
        col = k ? "#302948" : "#4c3b63";
      r(x, b, a, y - b, col);
      r(x, b - 3, a * 0.7, 4, col);
      r(x + 4, b - 6, 2, 6, col);
      for (let j = x + 2; j < x + a - 2; j += 4)
        for (let v = b + 3; v < y - 1; v += 5)
          if (rand() < 0.53)
            r(j, v, 2, 2, rand() < 0.5 ? "#ffbf77" : "#f39274");
      x += a + 1;
    }
  }
  const tower = w * 0.69;
  r(tower - 6, y - 49, 13, 49, "#272441");
  for (let j = 0; j < 20; j++)
    r(tower - j * 0.38, y - 69 + j, 1 + j * 0.76, 1, "#272441");
  r(tower, y - 74, 1, 7, gold);
  star(tower, y - 74, 2);
  glow(tower, y - 74, 8);
  r(tower - 7, y - 50, 15, 2, "#947394");
  r(tower - 7, y - 36, 15, 2, "#947394");
  for (let j = -4; j <= 4; j++) {
    let l = Math.round(Math.sqrt(17 - j * j));
    r(tower - l, y - 42 + j, 2 * l + 1, 1, "#ffe195");
  }
  r(tower, y - 45, 1, 4, ink);
  r(tower, y - 42, 3, 1, ink);
  for (let j = -4; j <= 4; j += 4) r(tower + j, y - 31, 1, 8, "#ffc586");
  r(0, y, w, h, "#353456");
  for (let j = 0; j < w * 1.6; j++) {
    const x = rand() * w,
      q = rand() * h * 0.12;
    r(x, y + q, rand() * 6, 1, rand() < 0.23 ? "#ffa87880" : "#8977b45c");
  }
}
function landscape(heroes: Hero[]) {
  seed = 77;
  const y = Math.round(h * 0.58);
  const sky = c.createLinearGradient(0, 0, 0, y);
  const [skyColors, grass, shade, deep] = [
    ["100f25 1c1c40 383364 86567b f69b80", "#c4c5ea", "#868bc0", "#686d9f"],
    ["462956 784775 b57595 fab6ae ffeaaf", "#cfef94", "#84b872", "#568668"],
    ["092d5c 0d567b 318ead 73d4ca ffe18a", "#ffe37f", "#9cb746", "#478352"],
    ["371b42 702646 aa4440 f28a41 ffd580", "#ffc471", "#c9723f", "#864244"],
  ][homeSeason];
  const snow = homeSeason === 0,
    fall = homeSeason === 3;
  skyColors
    .split(" ")
    .map((s) => "#" + s)
    .forEach((a, i) => sky.addColorStop(i / 4, a));
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < w * 0.57; i++) {
    let x = rand() * w,
      b = rand() * y;
    star(
      x,
      b,
      rand() > 0.976 ? 1 : 0,
      Math.sin(t * 2 + i) > 0.1 ? white : "#ffffff66",
    );
  }
  const mx = w * 0.808,
    my = h * (w < h ? 0.096 : 0.193),
    m = Math.floor(Math.min(w, h) * 0.041);
  glow(mx, my, m * 3, "#ffb471");
  for (let j = -m; j <= m; j++) {
    let l = Math.round(Math.sqrt(m * m - j * j));
    r(mx - l, my + j, 2 * l + 1, 1, "#ffe9b0");
  }
  for (let i = 0; i < 42; i++) {
    const x = rand() * w,
      b = y * (0.44 + rand() * 0.45);
    for (let j = 0; j < 5; j++)
      r(
        x + j * 4,
        b + Math.sin(j) * 1.5,
        rand() * 32,
        1 + rand() * 2,
        "#edabe422",
      );
  }
  for (let k = 0; k < 2; k++)
    for (let x = 0; x < w; x++) {
      let v =
        y -
        32 +
        k * 13 -
        11 * Math.sin(x * 0.038 + k * 3) -
        6 * Math.sin(x * 0.102) -
        rand() * 3;
      r(x, v, 1, h, k ? "#51446c" : "#765885");
    }
  town(y);
  const ground = h * 0.682;
  for (let x = 0; x < w; x++) {
    let v = ground + 3 * Math.sin(x * 0.032);
    r(x, v, 1, h, grass);
    r(x, v + 2, 1, h, shade);
    r(x, v + 8 + 5 * Math.sin(x * 0.035), 1, h, deep);
  }
  for (let i = 0; i < w; i++)
    r(
      rand() * w,
      ground + rand() * (h - ground),
      rand() * 6,
      1,
      rand() < 0.55 ? "#c2cef477" : "#39396755",
    );
  let s = Math.min(w / 336, h / 210, 1.8);
  for (let x = 0; x < w; x += 11 + rand() * 7)
    if (x < w * 0.22 || x > w * 0.78)
      tree(x, ground + 3, s * (0.42 + 0.47 * rand()), snow, false, fall);
  cabin(w * 0.842, ground + 5, s * 1.09, snow);
  tree(w * 0.15, ground + 12, s * 1.48, snow, true, fall);
  if (!snow)
    for (let i = 0; i < w / 3; i++) {
      const x = rand() * w,
        y = ground + rand() * (h - ground);
      r(x, y, 1, 4, deep);
      star(x, y, 1, fall ? "#ff8b38" : homeSeason === 1 ? "#ffabcc" : gold);
    }
  for (let x of [0, w]) tree(x, ground + 37, s * 1.62, snow, false, fall);
  r(0, 0, w, h, "#22214628");
  for (let x = 0; x < w; x += 13) {
    if (Math.abs(x - w * 0.5) < w * 0.19) continue;
    let b = h * 0.81;
    r(x, b - 4, 14, 2, "#352945");
    r(x, b + 2, 14, 2, "#352945");
    r(x, b - 9, 3, 17, "#27243f");
    r(x - 1, b - 10, 5, 2, "#ede7ff");
    r(x + 5, b - 3, 2, 2, gold);
    glow(x + 6, b - 3, 6);
  }
  for (let side of [-1, 1]) {
    let x = w * (0.5 + side * 0.204),
      b = h * 0.795;
    r(x - 1, b - 37, 3, 37, ink);
    r(x - 3, b - 3, 7, 4, ink);
    r(x - 5, b - 46, 11, 12, ink);
    r(x - 3, b - 44, 7, 8, white);
    r(x - 6, b - 47, 13, 2, ink);
    r(x - 3, b - 50, 7, 4, ink);
    glow(x, b - 40, 25);
    glow(x, b, 12);
  }
  const scale = Math.max(0.86, Math.min(1.35, h / 205, w / 285));
  const poses = [
    [0, 1],
    [-22, -5],
    [19, 6],
    [-42, 4],
    [40, -4],
    [-14, 20],
    [9, 24],
    [31, 19],
    [-35, 24],
    [52, 17],
  ];
  heroes
    .map((p, i) => ({ p, i }))
    .sort((a, b) => poses[a.i][1] - poses[b.i][1])
    .forEach(({ p, i }) => {
      let [x, v] = poses[i];
      const flee = fright ? Math.sin((Math.PI * fright) / 1.15) : 0;
      person(
        w / 2 + x * scale + Math.sign(x || 1) * flee * 9,
        h * 0.803 + v * scale + Math.sign(v || -1) * flee * 6,
        p,
        !!flee,
        false,
        1,
        false,
        i,
      );
    });
  for (let j = 0; j < 22; j++) {
    const x = rand() * w;
    tree(x, h + 16 + rand() * 19, 0.62 + rand() * 0.45, snow, false, fall);
  }
}
type Point = {
  path: XY[];
  tracks: { x: number; y: number; time: number }[];
  stride: number;
  walkingTime: number;
  remote: boolean;
  foot: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
};
let party: Point[] = [],
  cam = 0,
  goal = 0,
  wood = 0;
let builds: { x: number; y: number; type: string }[] = [],
  cut = new Set<number>();

let selected: number[] = [],
  arrive: (() => void) | null = null;
const offsets = [
  [0, 0],
  [-21, -9],
  [19, -15],
  [9, 17],
  [-14, 20],
  [35, 7],
  [-38, 8],
  [-4, -27],
  [31, 28],
  [-32, -29],
];
function target(x: number, y: number, j: number, n: number) {
  const spread = Math.min(43, n * 10),
    limit = Math.max(0, extent() - spread - 10);
  const base = Math.max(-limit, Math.min(limit, x));
  const [dx, dy] = offsets[j];
  return { tx: base + dx, ty: y + dy };
}
const end = 11 * 175,
  margin = 56;
const extent = () => Math.ceil(w / 2) + margin;
const clamp = (f: number) => Math.max(0, Math.min(1, f));
let horizontal = 0,
  flight: number | null = null,
  flightWalk = false,
  ping = -Infinity;
export function pan(dx: number, dy: number) {
  horizontal = Math.max(
    -margin,
    Math.min(margin, horizontal - (dx * w) / innerWidth),
  );
  goal = cam = Math.max(-85, Math.min(2010, cam - (dy * h) / innerHeight));
}
export function seek(fraction: number) {
  horizontal = 0;
  goal = cam = end * clamp(fraction);
}
export function position() {
  return {
    camera: flight ?? clamp(cam / end),
    party,
    figures,
    builds,
    plants,
    cut,
    end,
    width: w,
    height: h,
    horizontal,
    center: flight === null ? cam : flight * end,
  };
}
export function flyover(fraction: number | null, walk = false) {
  flight = fraction === null ? null : clamp(fraction);
  flightWalk = fraction !== null && walk;
}
let focusTree = -1;
let snowmen: XY[] = [],
  figures: XY[] = [],
  focusSnow: XY | undefined,
  snow = 0,
  aiming = false;
type Shot = {
  start: number;
  from: XY;
  to: XY;
  victim?: Point;
  smash?: boolean;
};
let shots: Shot[] = [];
const rebuilding = new Map<XY, number>();
function restoreSnowmen() {
  for (const [p, ready] of rebuilding) {
    if (t < ready) continue;
    const overlaps = (a: XY, dx: number, dy: number) =>
      Math.abs(p.x - a.x) < dx && Math.abs(p.y - a.y) < dy;
    if (
      party.some((a) => overlaps(a, 21, 34)) ||
      figures.some((a) => overlaps(a, 24, 38)) ||
      builds.some((a) => overlaps(a, widthFor(a.type) + 13, 38))
    )
      continue;
    figures.push(p);
    rebuilding.delete(p);
    refresh();
    for (const a of party) if (a.path.length) plan(a, a.tx, a.ty, true);
  }
}
export const balls = () => snow;
export function aim() {
  aiming = snow > 0;
  if (aiming) {
    focusSnow = undefined;
    focusTree = -1;
    arrive = null;
  }
  return aiming;
}
export const isAiming = () => aiming;
function nearby(p: XY) {
  return selected.some(
    (i) => Math.hypot(party[i].x - p.x, party[i].y - p.y) < 32,
  );
}
export function snowSpot() {
  if (placing || aiming || focusTree >= 0) return;
  const p = focusSnow ?? figures.find(nearby);
  if (!p || !nearby(p)) return;
  return {
    left: ((p.x + Math.round(w / 2 - horizontal)) * innerWidth) / w,
    top: ((p.y - 31 - Math.round(cam - h * 0.47)) * innerHeight) / h,
  };
}
export function breakSnowman() {
  const p = focusSnow ?? figures.find(nearby);
  if (!p || !snowSpot() || !figures.includes(p)) return false;
  if (snowmen.includes(p)) rebuilding.set(p, t + 10);
  figures = figures.filter((other) => other !== p);
  focusSnow = undefined;
  shots.push({ start: t, from: p, to: { x: p.x, y: p.y - 9 }, smash: true });
  snow += 3;
  refresh();
  return true;
}
let pointer: MouseEvent | undefined;
export function unhover() {
  pointer = undefined;
  canvas.style.cursor = "";
}
function targetAt(x: number, y: number) {
  if (!snow || placing || party.length < 2) return;
  let best: Point | undefined;
  for (const p of party) {
    if (
      Math.abs(p.x - x) <= 10 &&
      y >= p.y - 29 &&
      y <= p.y + 3 &&
      (!best || p.y >= best.y)
    )
      best = p;
  }
  if (
    best &&
    selected.length !== party.length &&
    selected.includes(party.indexOf(best))
  )
    return;
  return best;
}
function toss(x: number, y: number, victim?: Point) {
  const throwers = victim
    ? selected.filter((i) => party[i] !== victim)
    : [selected[0]];
  for (let j = 0; j < throwers.length && snow; j++) {
    if (snow < throwers.length - j) {
      const pick = j + Math.floor(Math.random() * (throwers.length - j));
      [throwers[j], throwers[pick]] = [throwers[pick], throwers[j]];
    }
    const a = party[throwers[j]];
    shots.push({
      start: t + j * 0.07,
      from: { x: a.x, y: a.y - 14 },
      to: { x, y },
      victim,
    });
    snow--;
  }
  aiming = false;
}
function hitTime(p: Point) {
  for (let i = shots.length - 1; i >= 0; i--) {
    const hit = shots[i];
    if (hit.victim === p && t >= hit.start + 0.54)
      return Math.max(0, 1 - (t - hit.start - 0.54) * 3);
  }
  return 0;
}
function snowEffects() {
  shots = shots.filter((s) => t - s.start < 1.4);
  for (const shot of shots) {
    const { start, from, to, victim, smash } = shot;
    const age = t - start;
    if (age < 0) continue;
    const x = victim ? victim.x : to.x,
      y = victim ? victim.y - 14 : to.y;
    if (!smash && age < 0.54) {
      for (let j = 4; j >= 0; j--) {
        const q = Math.max(0, (age - j * 0.021) / 0.54);
        const u = from.x + (x - from.x) * q,
          v =
            from.y + (y - from.y) * q - 4 * q * (1 - q) * Math.min(50, h * 0.2);
        if (j) r(u, v, 2, 2, "#e1faffaf");
        else {
          snowball(u, v, 3);
        }
      }
      continue;
    }
    const q = (age - (smash ? 0 : 0.54)) / 0.78;
    if (q > 1) continue;
    c.save();
    c.globalAlpha = 1 - q * q;
    for (let j = 0; j < (smash ? 36 : 18); j++) {
      const dx = Math.cos(j * 2.4) * (smash ? 35 : 18),
        dy = 10 + ((j * 19) % 26);
      const size = (j % 3) + 1;
      r(
        x + dx * q,
        y - dy * q * (smash ? 3 : 2) + 70 * q * q,
        size,
        size,
        j % 4 ? "#ffffff" : "#99c9ff",
      );
    }
    if (smash) {
      r(x + 27 * q, y - 12 - 52 * q + 83 * q * q, 9, 5, ink);
      r(x - 24 * q, y - 45 * q + 65 * q * q, 6, 2, "#ff8624");
      for (const offset of [-1, 0, 1]) {
        const u = x + offset * 16 * q,
          v = y - 78 * q + 74 * q * q + Math.abs(offset) * 6;
        snowball(u, v, 4);
      }
    }
    c.restore();
  }
}

function visible(a: Point) {
  const top = cam - h * 0.47;
  return Math.abs(a.x - horizontal) <= w / 2 && a.y >= top && a.y - 29 <= top + h;
}
export function select(ids: number[]) {
  selected = ids;
  if (visible(party[ids[0]])) {
    goal = cam;
    return;
  }
  horizontal = Math.max(-margin, Math.min(margin, party[ids[0]].x));
  goal = party[ids[0]].y;
}
export function reset(n: number, m: number) {
  returning.clear();
  fright = 0;
  party = Array.from({ length: n }, (_, j) => {
    const p = target(0, m * 175 + 38, j, n);
    return { ...p, x: p.tx, y: p.ty, path: [], tracks: [], stride: 0, foot: 1, walkingTime: 0, remote: false };
  });
  select(party.map((_, i) => i));
  horizontal = 0;
  flight = null;
  ping = -Infinity;
  cam = goal = m * 175;
  rebuilding.clear();
  snow = 0;
  snowmen = winterFigures(forest(176));
  figures = [...snowmen];
  pointer = undefined;
  shots = [];
  focusSnow = undefined;
  wood = 0;
  builds = [];
  cut.clear();
  refresh();
  for (const a of party) {
    const spawn = land.route({ x: 0, y: m * 175 + 55 }, a).at(-1)!;
    a.tx = a.x = spawn.x;
    a.ty = a.y = spawn.y;
  }
  arrive = null;
  focusTree = -1;
  cancel();
}
function plan(a: Point, x: number, y: number, reroute = false) {
  if (!reroute) returning.delete(a);
  a.path = land.route(a, { x, y });
  const dest = a.path.at(-1)!;
  a.tx = dest.x;
  a.ty = dest.y;
}
function move(x: number, y: number, trunk?: XY) {
  selected.forEach((id, j) => {
    const hero = party[id];
    if (!hero.path.length) hero.walkingTime = 0;
    hero.remote = !visible(hero);
    const { tx, ty } = target(x, y, j, selected.length);
    const [dx, dy] = offsets[j];
    if (trunk)
      plan(
        party[id],
        trunk.x - Math.sign(trunk.x) * (j ? 20 + Math.abs(dx) : 0),
        trunk.y + 12 + Math.max(0, dy),
      );
    else plan(party[id], tx, ty);
  });
  focusSnow = undefined;
  ping = t;
  goal = cam;
  arrive = null;
  focusTree = -1;
}
export function visit(i: number, cb: () => void) {
  horizontal = 0;
  move(0, sign(i).y + 34);
  goal = sign(i).y + 34;
  arrive = cb;
}
function coords(e: MouseEvent) {
  return {
    x: Math.round(
      (e.clientX / innerWidth) * w - Math.round(w / 2 - horizontal),
    ),
    y: Math.round((e.clientY / innerHeight) * h + Math.round(cam - h * 0.47)),
  };
}
let radius = 0,
  plants = forest(0),
  ids: number[] = [],
  land: ReturnType<typeof terrain>;
function refresh() {
  radius = Math.max(radius, extent() + 20, 176);
  plants = forest(radius);
  ids = plants.trees.map((_, i) => i);
  land = terrain(radius, plants.trees, plants.bushes, cut, builds, figures);
}
const trees = (i: number) => plants.trees[i];
const treeHeight = (i: number) => Math.round(62 * (0.65 + (i % 4) * 0.1));
export function point(e: MouseEvent, open: (i: number) => void) {
  let { x, y } = coords(e);
  const victim = targetAt(x, y);
  if (
    aiming &&
    !victim &&
    party.some((p) => Math.abs(p.x - x) <= 10 && y >= p.y - 29 && y <= p.y + 3)
  )
    return;
  if (aiming || victim) {
    toss(x, y, victim);
    return;
  }
  if (placing) {
    candidate = { x, y };
    locked = true;
    return;
  }
  for (let i = 0; i < 12; i++) {
    if (Math.abs(x - sign(i).x) < 31 && Math.abs(y - sign(i).y + 18) < 15) {
      open(i);
      return;
    }
  }
  const figure = figures.find(
    (p) => Math.abs(x - p.x) <= 13 && y >= p.y - 28 && y <= p.y + 11,
  );
  if (figure) {
    move(figure.x, figure.y, figure);
    plan(party[selected[0]], figure.x + (figure.x > 0 ? -23 : 23), figure.y);
    focusSnow = figure;
    return;
  }
  const id = [...ids].reverse().find((i) => {
    let b = trees(i);
    return (
      !cut.has(i) &&
      Math.abs(b.x - x) < 17 &&
      y <= b.y + 3 &&
      y >= b.y - treeHeight(i)
    );
  });
  if (id !== undefined) {
    const p = trees(id);
    move(p.x, p.y, p);
    focusTree = id;
    return;
  }
  move(x, Math.max(-55, Math.min(1990, y)));
}
function near(id: number) {
  const p = trees(id);
  return (
    !cut.has(id) &&
    selected.some((i) => Math.hypot(party[i].x - p.x, party[i].y - p.y) < 23)
  );
}
export function chopSpot() {
  if (placing || aiming || focusSnow) return;
  const id = focusTree >= 0 ? focusTree : ids.find(near);
  if (id === undefined || !near(id)) return;
  const p = trees(id);
  return {
    id,
    left: ((p.x + Math.round(w / 2 - horizontal)) * innerWidth) / w,
    top:
      ((p.y - treeHeight(id) - 4 - Math.round(cam - h * 0.47)) * innerHeight) /
      h,
  };
}
export function chop(id: number) {
  if (!trees(id) || !near(id) || placing) return;
  cut.add(id);
  wood += 3;
  refresh();
  focusTree = -1;
  return true;
}
export const costs = { Cabin: 10, Campfire: 3, Snowman: 3, Igloo: 10 } as const;
type Building = keyof typeof costs;
let placing: Building | "" = "",
  locked = false,
  candidate: { x: number; y: number } | undefined;
export function cancel() {
  aiming = false;
  placing = "";
  candidate = undefined;
  locked = false;
}
export function startBuild(type: Building) {
  const available = type === "Snowman" || type === "Igloo" ? snow : wood;
  if (available < costs[type]) return false;
  cancel();
  placing = type;
  arrive = null;
  goal = cam;
  return true;
}
export function hover(e: MouseEvent) {
  if ((e as PointerEvent).pointerType !== "touch") pointer = e;
  if (placing && !locked && (e as PointerEvent).pointerType !== "touch")
    candidate = coords(e);
}
const widthFor = (kind: string) =>
  kind === "Cabin" || kind === "Igloo" ? 21 : kind === "Snowman" ? 11 : 8;
function valid(x: number, y: number) {
  const a = widthFor(placing),
    b = placing === "Campfire" ? 6 : 13;
  if (Math.abs(x) + a >= extent() || y < -85 || y > 2010) return false;
  for (let v = y - b; v <= y + b; v++)
    if (Math.abs(x - 19 * Math.sin(v * 0.018)) <= 22 + a) return false;
  const overlaps = (u: number, v: number, rx: number, ry: number) =>
    Math.abs(x - u) < a + rx && Math.abs(y - v) < b + ry;
  if (
    lamps.some((p) => overlaps(p.x, p.y - 22, 9, 26)) ||
    figures.some((p) => overlaps(p.x, p.y, 12, 15)) ||
    builds.some((p) =>
      overlaps(p.x, p.y, widthFor(p.type) + 2, p.type === "Campfire" ? 7 : 15),
    )
  )
    return false;
  if (
    ids.some((i) => !cut.has(i) && overlaps(trees(i).x, trees(i).y, 14, 10)) ||
    plants.bushes.some((p) => overlaps(p.x, p.y - 5, 11, 8))
  )
    return false;
  if (
    party.some(
      (p) =>
        Math.abs(p.x - x) < a + 10 &&
        p.y >= y - (placing === "Campfire" ? 16 : 39) &&
        p.y <= y + (placing === "Snowman" ? 18 : 9),
    )
  )
    return false;
  for (
    let i = Math.max(0, Math.floor(y / 175) - 1);
    i <= Math.min(11, Math.ceil(y / 175));
    i++
  ) {
    let v = i * 175,
      side = i % 2 ? -1 : 1;
    if (
      overlaps(sign(i).x, sign(i).y - 10, 32, 14) ||
      overlaps(side * 49, v - 3, 6, 7)
    )
      return false;

    if (i % 3 === 1) {
      if (Math.abs(y - v - 117) < b + 23) return false;
    } else if (i % 3 === 0 && overlaps(side * 70, v + 118, 25, 15))
      return false;
  }
  return true;
}
export function placement() {
  if (!placing) return;
  return {
    ready: locked && !!candidate && valid(candidate.x, candidate.y),
    blocked: !!candidate && !valid(candidate.x, candidate.y),
  };
}
export function place() {
  if (!placing || !candidate || !placement()?.ready) return false;
  if (placing === "Snowman") figures.push({ ...candidate });
  else builds.push({ ...candidate, type: placing });
  refresh();
  for (const a of party) if (a.path.length) plan(a, a.tx, a.ty, true);
  if (placing === "Snowman" || placing === "Igloo")
    snow -= costs[placing];
  else wood -= costs[placing];
  cancel();
  return true;
}
function overlay(top: number) {
  if (!placing) return;
  for (let x = -Math.floor(extent() / 8) * 8; x < extent(); x += 8)
    for (let y = Math.ceil(top / 8) * 8; y < top + h; y += 8)
      r(x - 3, y - 3, 7, 7, valid(x, y) ? "#28dc7380" : "#b5243938");
  if (!candidate) return;
  const { x, y } = candidate,
    a = widthFor(placing),
    b = placing === "Campfire" ? 6 : 13,
    ok = valid(x, y);
  c.save();
  c.globalAlpha = 0.72;
  if (placing === "Snowman") snowmanSprite(x, y);
  else if (placing === "Igloo") igloo(x, y);
  else if (placing === "Cabin") cabin(x, y, 0.56);
  else {
    glow(x, y, 18);
    r(x - 6, y, 13, 3, "#643931");
    r(x - 4, y - 8, 8, 8, "#ff6422");
    r(x - 2, y - 13, 4, 12, gold);
  }
  c.restore();
  const color = ok ? "#00ff84" : "#ff203c";
  r(x - a, y - b, a * 2, b * 2, color + "77");
  for (let j of [-1, 1]) {
    r(x - a, y + j * b, a * 2, 2, color);
    r(x + j * a, y - b, 2, b * 2, color);
  }
}
export const logs = () => wood;
function meadow(top: number) {
  for (let i = 2; i <= 10; i++) {
    const y = i * 175;
    if (y < top - 185 || y > top + h + 65) continue;
    seed = 919 + i * 32003;
    for (let j = 0; j < 52; j++) {
      let a = (j % 2 ? 1 : -1) * (42 + (rand() * w) / 2),
        b = y - 60 + rand() * 170;
      const section = Math.round((b - 117) / 175);
      if (
        section % 3 === 1 &&
        Math.abs(b - section * 175 - 117 - 4 * Math.sin(a * 0.06)) <= 21
      )
        continue;
      r(a, b, 1, 4, "#235e47");
      r(a - 2, b + 2, 2, 1, "#288348");
      r(
        a - 1,
        b - 1,
        3,
        3,
        i > 7 ? "#d44e24" : j % 3 === 0 ? "#f55483" : white,
      );
      r(a, b, 1, 1, gold);
    }
  }
}
function igloo(x: number, y: number) {
  for (let row = 0; row < 5; row++) {
    const half = Math.round(Math.sqrt(400 - (row * 4 + 1) ** 2));
    r(x - half, y - row * 4 - 4, half * 2, 5, "#769bc8");
    r(x - half + 1, y - row * 4 - 4, half * 2 - 3, 4, "#e8faff");
    for (let j = -half + 4 + (row % 2) * 4; j < half - 2; j += 9)
      r(x + j, y - row * 4 - 4, 1, 4, "#aacde8");
  }
  r(x - 7, y - 9, 15, 11, "#aacde8");
  r(x - 5, y - 11, 11, 13, "#fff");
  r(x - 4, y - 7, 9, 9, ink);
  r(x - 2, y - 9, 5, 2, ink);
  r(x - 3, y - 2, 7, 3, "#faad53");
  glow(x, y - 2, 11);
}
function snowmanSprite(a: number, b: number) {
  for (let j of [0, 1]) {
    let rad = 10 - j * 3;
    for (let q = -rad; q <= rad; q++) {
      let l = Math.round(Math.sqrt(rad * rad - q * q));
      r(a - l, b + q - j * 14, l * 2 + 1, 1, "#789ad1");
      r(a - l, b + q - j * 14, l * 2 - 1, 1, "#fffefe");
    }
  }
  r(a - 6, b - 21, 13, 2, ink);
  r(a - 4, b - 27, 9, 6, ink);
  r(a - 3, b - 16, 2, 2, ink);
  r(a + 2, b - 16, 2, 2, ink);
  r(a, b - 13, 6, 2, "#ee7938");
  r(a - 7, b - 9, 15, 3, "#e74b4d");
  r(a + 4, b - 9, 3, 10, "#e74b4d");
  for (let j = -4; j < 6; j += 4) r(a - 1, b + j, 2, 2, ink);
}

function scenery(top: number) {
  for (const p of figures)
    if (p.y >= top - 12 && p.y <= top + h + 28) snowmanSprite(p.x, p.y);

  for (let i = 0; i < 12; i++) {
    let y = i * 175;
    if (y < top - 185 || y > top + h + 65) continue;
    const { x } = lamps[i];
    {
      r(x - 2, y - 31, 4, 34, ink);
      r(x - 5, y - 1, 10, 3, ink);
      r(x - 6, y - 41, 12, 13, ink);
      r(x - 4, y - 39, 8, 9, gold);
      r(x - 3, y - 38, 6, 6, white);
      r(x - 8, y - 42, 16, 2, ink);
      r(x - 4, y - 45, 8, 3, ink);
      r(x - 1, y - 47, 2, 2, ink);
      glow(x, y - 35, 37);
      glow(x, y - 35, 12);
    }
    if (rivers.includes(y + 117)) {
      let a = y + 104;
      for (let j = -extent(); j <= extent(); j++) {
        let b = a + Math.sin(j * 0.06) * 4;
        r(j, b - 3, 1, 31, "#695877");
        r(j, b, 1, 27, "#4596ca");
        r(j, b + 3, 1, 22, "#60c2e6");
      }
      for (let lane = 0; lane < 5; lane++) {
        const speed = 13 + 4 * (2 - Math.abs(2 - lane));
        for (
          let x = ((t * speed + lane * 17) % 33) - extent() - 10;
          x < extent();
          x += 33
        ) {
          const y = a + 4 * Math.sin((x + 3) * 0.06) + 4 + lane * 4;
          r(x, y, 7, 1, "#4596ca");
          r(x + 2, y - 1, 4, 1, "#c7fcff");
        }
      }
      let bx = bridge(a + 13);
      r(bx - 25, a - 8, 50, 45, "#633947");
      for (let j = 0; j < 9; j++) {
        r(bx - 24, a - 8 + j * 5, 48, 4, "#bc7346");
        r(bx - 24, a - 8 + j * 5, 46, 2, "#ecad68");
      }
      for (let j of [-24, 21]) {
        r(bx + j, a - 15, 4, 45, ink);
        for (let k = 0; k < 4; k++)
          r(bx + j - 1, a - 15 + k * 14, 6, 6, "#7f4550");
      }
    } else if (i % 3 === 0) {
      const p = cabins[i / 3];
      cabin(p.x, p.y, 0.62, i === 0);
    }
  }
}

const season = (y: number) =>
  Math.max(0, Math.min(4, Math.floor((y + 175) / 525)));
const palettes = [
  [0xb9c9e6, 0x8797c1, 0x96abd1],
  [0xa1c492, 0xa57862, 0xd6b084],
  [0x73ae85, 0xa57862, 0xd6b084],
  [0xdca471, 0xa57862, 0xd6b084],
];
const groundRows = Array.from({ length: 2101 }, (_, y) => {
  const first = season(y - 70),
    last = season(y + 70);
  const u = clamp(((y + 245) % 525) / 140);
  const blend = u * u * (3 - 2 * u);
  return palettes[first % 4].map((a, j) => {
    const b = palettes[last % 4][j];
    const channel = (shift: number) =>
      Math.round(
        ((a >> shift) & 255) * (1 - blend) + ((b >> shift) & 255) * blend,
      );
    return (
      "#" +
      (0x1000000 + channel(16) * 65536 + channel(8) * 256 + channel(0))
        .toString(16)
        .slice(1)
    );
  });
});
function trail(top: number) {
  if (flight !== null) {
    for (let y = 0; y <= end; y += 7) {
      if (y < top - 10 || y > top + h + 10) continue;
      const x = 19 * Math.sin(y * 0.018);
      glow(x, y, 10, gold);
      r(x - 1, y - 1, 3, 3, gold);
      r(x, y, 1, 1, white);
    }
    return;
  }
  const a = party[selected[0]];
  if (!a || placing || !Number.isFinite(ping)) return;
  const dx = a.x - a.tx,
    dy = a.y - a.ty,
    d = Math.hypot(dx, dy);
  if (d < 1 && t - ping > 0.85) return;
  let from: XY = a;
  for (const to of a.path) {
    const len = Math.hypot(to.x - from.x, to.y - from.y);
    for (let step = 8; step < len; step += 9) {
      const x = from.x + ((to.x - from.x) * step) / len,
        y = from.y + ((to.y - from.y) * step) / len;
      if (y < top - 10 || y > top + h + 10) continue;
      glow(x, y, 7, gold);
      r(x - 1, y - 1, 2, 2, white);
    }
    from = to;
  }
  const radius = 4 + (((t - ping) * 11) % 8);
  glow(a.tx, a.ty, 18, gold);
  for (let j = 0; j < 20; j++) {
    const angle = (Math.PI * j) / 10;
    r(
      a.tx + radius * Math.cos(angle),
      a.ty + radius * 0.65 * Math.sin(angle),
      2,
      1,
      white,
    );
  }
  star(a.tx, a.ty, 3, gold);
  star(a.tx, a.ty, 1);
}
// Blend from a local walk to the original pace over one month of travel.
function tapSpeed(distance: number) {
  const progress = clamp((distance / 175 - 0.25) / 0.75);
  const blend = progress * progress * (3 - 2 * progress);
  return 57.6 + (distance * 3.9 - 57.6) * blend;
}

function map(heroes: Hero[], done: number[], dt: number) {
  if (rebuilding.size) restoreSnowmen();
  let max = 0;
  for (let [i, a] of party.entries()) {
    const next = a.path[0];
    if (!next) continue;
    a.walkingTime += dt;
    const ramp = clamp(a.walkingTime / 0.35);
    let dx = next.x - a.x,
      dy = next.y - a.y,
      d = Math.hypot(dx, dy),
      remaining = Math.hypot(a.tx - a.x, a.ty - a.y),
      k = Math.min(
        1,
        (dt *
          (returning.has(a)
            ? 78
            : arrive
              ? Math.max(41, remaining * 1.9)
              : (a.remote ? tapSpeed(remaining) : 57.6) * ramp * (2 - ramp)) *
          (1 + 0.14 * Math.sin(i * 9 + t * 2))) /
          (d || 1),
      );
    if (d > 0) {
      const distance = d * k;
      for (let step = 8 - a.stride; step <= distance; step += 8) {
        const x = a.x + (dx * step - dy * a.foot * 2) / d;
        const y = a.y + (dy * step + dx * a.foot * 2) / d;
        a.foot *= -1;
        if (season(y) % 4 === 0) {
          a.tracks.push({ x, y, time: t });
          if (a.tracks.length > 48) a.tracks.shift();
        }
      }
      a.stride = (a.stride + distance) % 8;
    }
    a.x += dx * k;
    a.y += dy * k;
    if (k === 1) a.path.shift();
    if (a.path.length) max = 1;
  }
  cam += (goal - cam) * Math.min(1, dt * 6);
  if (flight === null && max < 1 && !returning.size && arrive) {
    let f = arrive;
    arrive = null;
    f();
  }
  let top = Math.round((flight === null ? cam : flight * end) - h * 0.47);
  c.save();
  c.translate(Math.round(w / 2 - (flight === null ? horizontal : 0)), -top);
  seed = 123;
  for (let y = top; y < top + h; y++) {
    seed = (y + 5000) * 173;
    rand();
    rand();
    const [ground, edge, path] = groundRows[Math.max(0, Math.min(2100, y))];
    const x = 19 * Math.sin(y * 0.018);
    r(-w, y, 2 * w, 1, ground);
    r(x - 22, y, 44, 1, edge);
    r(x - 20, y, 40, 1, path);
    for (let j = 0; j < extent() / 18; j++)
      r(
        (rand() * 2 - 1) * extent(),
        y,
        2,
        1,
        rand() < 0.5 ? "#ffffff66" : "#58345c22",
      );
  }
  meadow(top);
  for (const hero of party) {
    while (hero.tracks.length && t - hero.tracks[0].time > 9)
      hero.tracks.shift();
    for (const { x, y, time } of hero.tracks) {
      c.globalAlpha = Math.min(0.8, (9 - t + time) / 4);
      r(x - 1, y, 3, 2, "#526994");
      r(x - 1, y + 2, 2, 1, "#e1efff");
    }
  }
  c.globalAlpha = 1;
  for (const i of ids) {
    let { x, y } = trees(i);
    if (y < top - 5 || y > top + h + 65) continue;
    let k = season(y);
    if (cut.has(i)) continue;
    tree(x, y, 0.65 + (i % 4) * 0.1, k === 0 || k === 4, i % 8 === 0, k === 3);
  }
  for (const { x, y } of plants.bushes) {
    if (y < top - 5 || y > top + h + 18) continue;
    const k = season(y);
    for (let d = -10; d <= 10; d++) {
      let m = Math.round(Math.sqrt(100 - d * d));
      r(x + d, y - m, 1, m + 3, k % 4 === 0 ? "#687b9c" : "#32694d");
      r(
        x + d,
        y - m - 2,
        1,
        m * 0.7 + 2,
        k % 4 === 0 ? "#dde6f8" : k === 3 ? "#da8241" : "#699757",
      );
    }
  }
  scenery(top);
  trail(top);
  for (let b of builds)
    if (b.type === "Igloo") igloo(b.x, b.y);
    else if (b.type === "Cabin") cabin(b.x, b.y, 0.56, season(b.y) % 4 === 0);
    else {
      glow(b.x, b.y, 24);
      r(b.x - 6, b.y, 13, 3, "#643931");
      for (let i = -5; i <= 5; i++) {
        let n = 12 - Math.abs(i) * 2 + 2 * Math.sin(t * 13 + i * 3) + 2;
        r(b.x + i, b.y - n, 1, n, "#ff6523");
        r(b.x + i, b.y - n * 0.55, 1, n * 0.55, gold);
      }
    }
  for (let i = 0; i < 12; i++) {
    let { x, y } = sign(i);
    r(x - 3, y - 20, 6, 21, ink);
    r(x - 1, y - 20, 3, 20, "#965041");
    r(x - 31, y - 29, 62, 20, ink);
    r(x - 29, y - 27, 58, 16, done.includes(i) ? "#7ee5b5" : "#ffd584");
    r(x - 28, y - 27, 56, 2, white);
    label(i, x, y - 22);
    const near =
      flight !== null
        ? Math.abs(flight * end - y) < 85
        : party.some((a) => Math.hypot(a.x - x, a.y - y) < 65);
    for (let j = -24; j <= 24; j += 8) {
      if (near) glow(x + j, y - 29, 9, gold);
      r(x + j - 1, y - 30, 3, 3, near ? gold : ink);
      r(x + j, y - 30, 1, 2, near ? white : "#b59b79");
    }
    if (!done.includes(i)) star(x, y - 36 + 2 * Math.sin(t * 4), 3, "#ff9229");
  }
  const mouse = pointer && flight === null ? coords(pointer) : undefined;
  const highlight = mouse ? targetAt(mouse.x, mouse.y) : undefined;
  if (mouse) canvas.style.cursor = highlight || aiming ? "crosshair" : "";
  if (highlight) {
    const { x, y } = highlight;
    glow(x, y - 14, 24, "#72f4ff");
    const bob = Math.round(2 * Math.sin(t * 7));
    for (const side of [-1, 1]) {
      const u = x + side * 12;
      r(u, y - 30 + bob, 2, 7, "#afffff");
      r(u, y - 30 + bob, -side * 6, 2, "#fff");
      r(u, y - 4 - bob, 2, 7, "#afffff");
      r(u, y + 2 - bob, -side * 6, 2, "#fff");
    }
    snowball(x, y - 38 + bob, 5);
  }
  if (flight === null)
    party
      .map((a, i) => ({ a, i }))
      .sort((l, r) => l.a.y - r.a.y)
      .forEach(({ a, i }) =>
        person(
          a.x,
          a.y - 6 * Math.sin(hitTime(a) * Math.PI),
          heroes[i],
          Math.hypot(a.tx - a.x, a.ty - a.y) > 1,
          a !== highlight && selected.includes(i),
          1,
          a.ty < a.y - 1,
          i,
        ),
      );
  else if (flightWalk) {
    const baseY = flight * end;
    heroes
      .map((h, i) => {
        const [dx, dy] = offsets[i] || [0, 0];
        const py = baseY + dy;
        const px = 19 * Math.sin(py * 0.018) + dx;
        return { h, i, px, py };
      })
      .sort((l, r) => l.py - r.py)
      .forEach(({ h, i, px, py }) =>
        person(px, py, h, true, false, 1, false, i),
      );
  }
  snowEffects();
  overlay(top);
  c.restore();
}
export function render(
  now: number,
  heroes: Hero[],
  mode: string,
  done: number[],
  weather: string,
  onThunder?: () => void,
) {
  let dt = Math.min(0.05, now * 0.001 - t);
  t = now * 0.001;
  let scale = Math.max(
    2,
    Math.round(Math.min(innerWidth / 200, innerHeight / 250)),
  );
  w = Math.max(195, Math.ceil(innerWidth / scale));
  h = Math.ceil((innerHeight * w) / innerWidth);
  if (extent() + 20 > radius) refresh();
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  c.imageSmoothingEnabled = false;
  if (weather === "Seasonal")
    weather =
      mode === "map" || flight !== null
        ? ["Snow", "Light drizzle", "Clear", "Autumn leaves", "Snow"][
            season(flight === null ? cam : flight * end)
          ]
        : ["Snow", "Light drizzle", "Clear", "Autumn leaves"][homeSeason];
  const strike = react(
    Math.max(0, dt),
    weather,
    mode === "map" && flight === null,
  );
  if (strike) onThunder?.();
  if (mode === "map" || flight !== null)
    map(heroes, done, flight === null ? dt : 0);
  else landscape(heroes);
  if (weather === "Clear") return;
  const storm = weather === "Thunderstorm",
    light = weather === "Light drizzle",
    leaves = weather === "Autumn leaves",
    snow = weather === "Snow";
  if (storm) {
    r(0, 0, w, h, "#17194355");
    c.globalAlpha = 0.22 * Math.max(0, 1 - Math.abs(stormTime - 1) * 4);
    r(0, 0, w, h, white);
    if (stormTime >= 1 && stormTime < 1.23) {
      c.globalAlpha = 0.95;
      for (let j = 0; j < h * 0.32; j++) {
        const x = w * 0.72 - j * 0.4 + Math.floor(j / 16) * 8;
        r(x - 1, j, 5, 1, "#abcaff");
        r(x, j, 2, 1, white);
        if (j % 16 === 0 && j) r(x - 8, j, 10, 1, white);
      }
    }
    c.globalAlpha = 1;
  }
  seed = 991;
  const count =
    ((w * h) / 250) * (leaves ? 0.24 : light ? 0.45 : storm ? 1.6 : 1);
  for (let i = 0; i < count; i++) {
    const v = rand(),
      speed =
        leaves || snow
          ? 9 + v * 13
          : (light ? 78 : storm ? 190 : 135) * (1 + v * 0.45);
    const x =
      (rand() * w +
        t * (leaves ? 14 : storm ? 42 : snow ? 3 : 7) +
        Math.sin(t + i) * (leaves ? 12 : 4) +
        w) %
      w;
    const y = ((rand() * h + t * speed) % (h + 10)) - 10;
    if (leaves) {
      r(x, y, 3, 1, ["#bd442a", "#f78229", gold][i % 3]);
      r(x + 1, y + Math.sin(t * 4 + i), 2, 1, "#ffbe48");
    } else if (snow) r(x, y, 1 + v * 0.7, 1 + v * 0.7, "#ffffffaa");
    else {
      r(x, y, 1, light ? 2 : 5, light ? "#deefff77" : "#deefffaa");
      if (storm) r(x + 1, y + 5, 1, 4, "#deefff88");
    }
  }
}

function disk(x: number, y: number, radius: number, color: string) {
  for (let dy = -radius; dy <= radius; dy++) {
    const dx = Math.round(Math.sqrt(radius * radius - dy * dy));
    r(x - dx, y + dy, dx * 2 + 1, 1, color);
  }
}
function snowball(x: number, y: number, size: number) {
  disk(x, y, size, "#4375b2");
  disk(x, y, size - 1, "#86bef5");
  disk(x - 1, y - 1, size - 2, "#c8ebff");
  if (size < 6) return;
  disk(x - 2, y - 3, size - 4, "#f1fbff");
  disk(x - 4, y - 5, 6, "#fff");
  r(x + 4, y - 6, 2, 2, "#d1ebfa");
  r(x + 7, y - 3, 1, 1, "#a3cef3");
  r(x - 6, y + 5, 2, 1, "#b6dafe");
  r(x + 5, y + 7, 2, 2, "#e8fbff");
}
function logSprite(x: number, y: number) {
  for (let j = 25; j >= 0; j--)
    disk(x + j, y - Math.round(j * 0.52), 11, "#422236");
  for (let j = 23; j >= 0; j--) {
    const u = x + j,
      v = y - Math.round(j * 0.52);
    disk(u, v, 10, "#6b2e26");
    disk(u, v - 2, 8, "#a64526");
    disk(u, v - 4, 6, "#cb652d");
    disk(u, v - 6, 3, "#f39945");
  }
  for (let j = 0; j < 22; j++) {
    const u = x + 8 + j,
      v = y - Math.round(j * 0.52);
    if (j < 15) r(u, v - 10, 1, 1, "#ffd171");
    if (j > 4 && j < 18) r(u, v - 6, 1, 1, "#913820");
    if (j > 9) r(u, v - 2, 1, 2, "#713024");
    if (j < 12) r(u, v + 1, 1, 1, "#e17d36");
  }
}
function logEnd(x: number, y: number) {
  disk(x, y, 11, "#422236");
  disk(x, y, 9, "#f59b4e");
  disk(x, y - 1, 8, "#ffda82");
  disk(x, y, 6, "#c76732");
  disk(x, y, 5, "#ffbe63");
  disk(x + 1, y, 3, "#d17438");
  disk(x + 1, y, 1, "#ffe096");
  r(x - 8, y - 4, 4, 1, "#a74c2d");
  r(x + 5, y + 5, 2, 2, "#a74c2d");
}

export function rewardSprite(kind: string) {
  const b = document.createElement("canvas");
  b.width = 80;
  b.height = 72;
  const old = c;
  try {
    c = b.getContext("2d")!;
    if (kind === "logs") {
      logSprite(39, 51);
      logSprite(15, 51);
      logSprite(27, 30);
      logEnd(39, 51);
      logEnd(15, 51);
      logEnd(27, 30);
    }
    if (kind === "balls") {
      snowball(24, 49, 15);
      snowball(56, 49, 15);
      snowball(40, 22, 15);
    }
    if (kind === "tree") tree(40, 66, 0.98, true, true);
    if (kind === "snow") snowmanSprite(40, 49);
    if (kind === "Cabin") cabin(40, 63, 0.85, true);
    if (kind === "Igloo") igloo(40, 46);
    if (kind === "fire") {
      glow(40, 37, 30);
      r(27, 48, 26, 5, "#915138");
      for (let j = -10; j <= 10; j++) {
        const n = 28 - Math.abs(j) * 2 + Math.sin(j) * 4;
        r(40 + j, 48 - n, 1, n, "#ff6e37");
        r(40 + j, 48 - n * 0.55, 1, n * 0.55, gold);
      }
    }
    return b.toDataURL();
  } finally {
    c = old;
  }
}
