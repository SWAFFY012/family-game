import { randomBytes, createHash } from "node:crypto";
const token = () => randomBytes(32).toString("base64url");
const hash = (s) => createHash("sha256").update(String(s)).digest("hex");
const check = (ok, status = 400, message = "Check the gift details") => {
  if (!ok) throw Object.assign(new Error(message), { status });
};
const jpeg = "image/jpeg",
  mp3 = "audio/mpeg",
  MB = 1024 ** 2;
function files(json) {
  if (!json) return [];
  const g = JSON.parse(json);
  return [g.cover, g.track, ...g.photos.map((p) => p.id)].filter(Boolean);
}
function validate(g, owner, lookup) {
  const str = (s, n) => check(typeof s === "string" && s.length <= n);
  const int = (v, a, b) => check(Number.isInteger(v) && v >= a && v <= b);
  const file = (id, type) => {
    str(id, 43);
    check(id && lookup(owner, id) === type);
  };
  int(g?.year, 1900, 2100);
  check(Array.isArray(g.heroes) && Array.isArray(g.photos));
  int(g.heroes.length, 1, 10);
  int(g.photos.length, 0, 1000);
  for (const h of g.heroes) {
    str(h?.name, 60);
    str(h.role, 60);
    str(h.style, 64);
    for (const c of [h.hair, h.skin, h.coat])
      check(typeof c === "string" && /^#[a-f0-9]{6}$/i.test(c));
  }
  for (const p of g.photos) {
    file(p?.id, jpeg);
    int(p.month, 0, 11);
    int(p.day, 1, new Date(Date.UTC(g.year, p.month + 1, 0)).getUTCDate());
    str(p.caption, 500);
  }
  if (g.center !== undefined) str(g.center, 48);
  str(g.message, 4000);
  for (const s of [g.shape, g.bg, g.music]) str(s, 64);
  if (g.cover !== "") file(g.cover, jpeg);
  if (g.track !== "") file(g.track, mp3);
}

// Skip ID3 and verify consecutive MPEG Layer III frames.
function audio(b) {
  let i =
    b.toString("ascii", 0, 3) === "ID3"
      ? 10 + b.subarray(6, 10).reduce((a, v) => 128 * a + v, 0)
      : 0;
  let count = 0;
  while (i + 4 <= b.length) {
    const v = (b[i + 1] >> 3) & 3,
      f = (b[i + 2] >> 2) & 3,
      rate = b[i + 2] >> 4;
    if (
      b[i] !== 255 ||
      (b[i + 1] & 230) !== 226 ||
      v === 1 ||
      f === 3 ||
      !rate ||
      rate === 15
    )
      break;
    const k = (
      v === 3
        ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
        : [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]
    )[rate];
    i +=
      Math.floor(((v === 0 ? 288000 : 144000) * k) / [44100, 48000, 32000][f]) +
      ((b[i + 2] >> 1) & 1);
    count++;
  }
  return (
    count >= 2 &&
    (i === b.length ||
      (i + 128 === b.length && b.toString("ascii", i, i + 3) === "TAG"))
  );
}
export { token, hash, check, jpeg, mp3, MB, files, validate, audio };
