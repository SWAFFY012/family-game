import { createServer } from "node:http";
import { mkdirSync, readFileSync } from "node:fs";
import { extname } from "node:path";
import { randomBytes, createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import sharp from "sharp";

const publicHost = process.env.PUBLIC_HOST?.toLowerCase();
const dir = process.env.DATA_DIR || ".data";
mkdirSync(dir, { recursive: true, mode: 0o700 });
const db = new DatabaseSync(dir + "/game.sqlite");
db.exec(`
CREATE TABLE IF NOT EXISTS gifts(
 id INTEGER PRIMARY KEY AUTOINCREMENT, editor TEXT UNIQUE, recovery TEXT UNIQUE,
 draft TEXT, published TEXT, link TEXT UNIQUE, version INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS media(
 id TEXT PRIMARY KEY, owner INTEGER REFERENCES gifts ON DELETE CASCADE,
 type TEXT, bytes BLOB, created INTEGER DEFAULT (unixepoch()));
CREATE INDEX IF NOT EXISTS owners ON media(owner);`);
const get = (sql, ...args) => db.prepare(sql).get(...args);
const run = (sql, ...args) => db.prepare(sql).run(...args);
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
function validate(g, owner) {
  const str = (s, n) => check(typeof s === "string" && s.length <= n);
  const int = (v, a, b) => check(Number.isInteger(v) && v >= a && v <= b);
  const file = (id, type) => {
    str(id, 43);
    check(
      id &&
        get("SELECT type FROM media WHERE owner=? AND id=?", owner, id)
          ?.type === type,
    );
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
async function read(req, limit) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    check(size <= limit, 413, "File too large");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
const rates = new Map();
setInterval(() => rates.clear(), 60000).unref();
const server = createServer(async (req, res) => {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob: data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
  );
  res.setHeader("X-Content-Type-Options", "nosniff");
  function send(data, type) {
    res.setHeader("Content-Type", type || "application/json");
    res.end(type ? data : JSON.stringify(data ?? { ok: true }));
  }
  function login(secret) {
    res.setHeader(
      "Set-Cookie",
      "editor=" + secret + "; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000" +
        (publicHost ? "; Secure" : ""),
    );
    return hash(secret);
  }
  try {
    check(
      publicHost
        ? req.headers.host?.toLowerCase() === publicHost
        : /^((localhost|127\.0\.0\.1)(:\d+)?)$/i.test(req.headers.host),
      403,
      "Address unavailable",
    );
    const url = new URL(req.url, "http://localhost");
    const path = url.pathname;
    if (!path.startsWith("/api/")) {
      const types = {
        ".html": "text/html; charset=utf-8",
        ".js": "text/javascript",
        ".css": "text/css",
        ".png": "image/png",
        ".svg": "image/svg+xml",
        ".woff2": "font/woff2",
        ".mp3": mp3,
        ".ico": "image/x-icon",
        ".webp": "image/webp",
      };
      try {
        const file = extname(path) ? path : "/index.html";
        return send(
          readFileSync("dist" + file),
          types[extname(file)] || "application/octet-stream",
        );
      } catch {
        res.writeHead(404);
        return res.end();
      }
    }
    const post = req.method === "POST",
      ip = req.socket.remoteAddress + post;
    rates.set(ip, (rates.get(ip) || 0) + 1);
    check(rates.get(ip) <= (post ? 240 : 4000), 429, "Try again in a minute");
    const editor = hash(
      req.headers.cookie?.match(/(?:^|; *)editor=([\w-]+)/)?.[1],
    );
    const revision = (g) => (g ? hash(g.id + ":" + g.draft) : "new");
    const fresh = (g) =>
      check(
        req.headers["x-draft"] === revision(g),
        409,
        "Another tab changed this draft. Copy your edits before reloading.",
      );
    const current = () => get("SELECT * FROM gifts WHERE editor=?", editor);
    const missing = (ok) => check(ok, 404, "Gift or file unavailable");
    const auth = (g) => check(g, 403, "Editor access required");
    if (!post) {
      const g = current();
      if (path === "/api/me") res.setHeader("X-Draft", revision(g));
      if (path === "/api/me")
        return send({
          draft: JSON.parse(g?.draft || "null"),
          link: g?.link ?? null,
        });
      if (path.startsWith("/api/gift/")) {
        const pub = get("SELECT * FROM gifts WHERE link=?", path.slice(10));
        missing(pub);
        return send({ draft: JSON.parse(pub.published), version: pub.version });
      }
      missing(path.startsWith("/api/media/"));
      const id = path.slice(11);
      const row = get("SELECT owner FROM media WHERE id=?", id);
      missing(row);
      if (row.owner !== g?.id)
        missing(
          files(
            get(
              "SELECT published FROM gifts WHERE id=? AND link=?",
              row.owner,
              url.searchParams.get("key"),
            )?.published,
          ).includes(id),
        );
      const m = get("SELECT bytes,type FROM media WHERE id=?", id);
      return send(m.bytes, m.type);
    }
    auth(req.headers["x-game"] === "1");
    if (path === "/api/upload") {
      auth(current());
      fresh(current());
      const type = req.headers["content-type"];
      check(type === jpeg || type === mp3);
      let data = await read(req, (type === jpeg ? 8 : 15) * MB);
      if (type === jpeg) {
        try {
          const pic = sharp(data, { limitInputPixels: 50000000 });
          check((await pic.metadata()).format === "jpeg");
          data = await pic
            .rotate()
            .resize(2048, 2048, { fit: "inside", withoutEnlargement: true })
            .jpeg({ quality: 86 })
            .toBuffer();
        } catch {
          check(false, 400, "Use a JPEG up to 50 megapixels");
        }
      } else check(audio(data), 400, "Could not read MP3");
      const g = current();
      auth(g);
      fresh(g);
      const keep = new Set([...files(g.draft), ...files(g.published)]);
      for (const row of db
        .prepare(
          "SELECT id FROM media WHERE owner=? AND created<unixepoch()-86400",
        )
        .all(g.id))
        if (!keep.has(row.id)) run("DELETE FROM media WHERE id=?", row.id);
      check(
        get("SELECT total(length(bytes)) n FROM media WHERE owner=?", g.id).n +
          data.length <=
          300 * MB,
        413,
        "Gift storage limit is 300 MB",
      );
      const id = token();
      run(
        "INSERT INTO media(id,owner,type,bytes) VALUES(?,?,?,?)",
        id,
        g.id,
        type,
        data,
      );
      return send({ id });
    }
    let body;
    const raw = await read(req, 3 * MB);
    try {
      body = JSON.parse(raw.toString() || "{}");
    } catch {
      check(false);
    }
    const g = current();
    if (path === "/api/save") {
      fresh(g);
      validate(body, g?.id ?? 0);
      if (g)
        run("UPDATE gifts SET draft=? WHERE id=?", JSON.stringify(body), g.id);
      else {
        const { lastInsertRowid } = run(
          "INSERT INTO gifts(editor,draft) VALUES(?,?)",
          login(token()),
          JSON.stringify(body),
        );
        res.setHeader(
          "X-Draft",
          revision({ id: lastInsertRowid, draft: JSON.stringify(body) }),
        );
      }
      if (g) {
        const updated = JSON.stringify(body);
        res.setHeader("X-Draft", revision({ ...g, draft: updated }));
        const kept = new Set([...files(updated), ...files(g.published)]);
        for (const id of files(g.draft))
          if (!kept.has(id))
            run("DELETE FROM media WHERE owner=? AND id=?", g.id, id);
      }
      return send();
    }
    if (path === "/api/recover") {
      const row = get(
        "SELECT id,draft FROM gifts WHERE recovery=?",
        hash(body?.key),
      );
      auth(row);
      run("UPDATE gifts SET editor=? WHERE id=?", login(token()), row.id);
      res.setHeader("X-Draft", revision(row));
      return send();
    }
    auth(g);
    fresh(g);
    function purgePublished() {
      const kept = new Set(files(g.draft));
      for (const id of files(g.published))
        if (!kept.has(id))
          run("DELETE FROM media WHERE owner=? AND id=?", g.id, id);
    }
    switch (path) {
      case "/api/key": {
        const key = token();
        run("UPDATE gifts SET recovery=? WHERE id=?", hash(key), g.id);
        return send({ key });
      }
      case "/api/publish": {
        const snapshot = JSON.parse(g.draft);
        snapshot.photos = snapshot.photos.filter((p) => !p.only || p.chosen);
        check(snapshot.photos.length, 400, "Add at least one photo");
        const link = g.link || token();
        run(
          "UPDATE gifts SET published=?,version=version+1,link=? WHERE id=?",
          JSON.stringify(snapshot),
          link,
          g.id,
        );
        purgePublished();
        return send({ link });
      }
      case "/api/revoke":
        run("UPDATE gifts SET published=NULL,link=NULL WHERE id=?", g.id);
        purgePublished();
        return send();
      case "/api/delete":
        run("DELETE FROM gifts WHERE id=?", g.id);
        login("");
        return send();
      default:
        missing(false);
    }
  } catch (e) {
    res.statusCode = e.status || 500;
    send({ error: e.status ? e.message : "Server error" });
  }
});
server.listen(Number(process.env.PORT ?? 4173), "127.0.0.1", () =>
  console.log("http://127.0.0.1:" + server.address().port),
);
