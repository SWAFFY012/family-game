import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import sharp from "sharp";

test("private drafts, publication, restart and recovery", async (t) => {
  const DATA_DIR = mkdtempSync(tmpdir() + "/family-");
  let child, url;
  async function start() {
    child = spawn(process.execPath, ["server.mjs"], {
      env: { ...process.env, PORT: "0", DATA_DIR },
      stdio: ["ignore", "pipe", "inherit"],
    });
    const [line] = await Promise.race([
      once(child.stdout, "data"),
      once(child, "exit").then(() => {
        throw Error("Server failed to start");
      }),
    ]);
    url = String(line).trim() + "/api/";
  }
  t.after(() => child.kill());
  await start();
  function client() {
    let cookie = "",
      rev = "new";
    return async (
      path,
      data,
      status = 200,
      type = "application/json",
      revision = rev,
    ) => {
      const r = await fetch(url + path, {
        method: data ? "POST" : "GET",
        headers: {
          cookie,
          "X-Draft": revision,
          "X-Game": "1",
          "Content-Type": type,
        },
        body: Buffer.isBuffer(data) ? data : JSON.stringify(data),
      });
      cookie = r.headers.get("set-cookie")?.split(";")[0] ?? cookie;
      assert.equal(r.status, status, path);
      rev = r.headers.get("x-draft") || rev;
      return type.startsWith("application") && path.startsWith("media/") && r.ok
        ? Buffer.from(await r.arrayBuffer())
        : r.json();
    };
  }
  const a = client(),
    b = client(),
    c = client();
  const draft = {
    year: 2024,
    heroes: [
      {
        name: "Я",
        role: "",
        hair: "#222222",
        skin: "#ababab",
        coat: "#777777",
        style: "hat",
      },
    ],
    photos: [],
    message: "",
    bg: "",
    music: "",
    shape: "",
    cover: "",
    track: "",
  };
  assert.equal((await a("me")).draft, null);
  await a("save", draft);
  await a("save", draft, 409, "application/json", "stale");
  await a("publish", {}, 400);
  await a("upload", Buffer.from("ID3junk"), 400, "audio/mpeg");
  const jpg = await sharp({
    create: { width: 10, height: 20, channels: 3, background: "red" },
  })
    .jpeg()
    .withExif({ IFD0: { Artist: "secret" } })
    .toBuffer();
  const { id } = await a("upload", jpg, 200, "image/jpeg");
  const path = "media/" + id;
  assert.equal((await sharp(await a(path)).metadata()).exif, undefined);
  await b(path, undefined, 404);
  await b("publish", {}, 403);
  await b("save", draft);
  draft.photos.push({ id, month: 1, day: 29, caption: "дом" });
  await b("save", draft, 400);
  await a("save", { ...draft, year: 2025 }, 400);
  await a("save", draft);
  draft.photos.push({ ...draft.photos[0], only: true, chosen: false });
  await a("save", draft);
  const { link } = await a("publish", {});
  assert.equal((await b("gift/" + link)).draft.photos.length, 1);
  draft.message = "секрет";
  await a("save", draft);
  child.kill();
  await once(child, "exit");
  await start();
  assert.deepEqual((await a("me")).draft, draft);
  assert.equal((await b("me")).draft.photos.length, 0);
  assert.equal((await b("gift/" + link)).draft.message, "");
  await b(path + "?key=" + link);
  assert.equal((await a("publish", {})).link, link);
  assert.equal((await b("gift/" + link)).version, 2);
  await c("recover", await a("key", {}));
  await a("revoke", {}, 403);
  await c("revoke", {});
  await b(path + "?key=" + link, undefined, 404);
  await b("gift/" + link, undefined, 404);
  assert.notEqual((await c("publish", {})).link, link);
  await c("delete", {});
  await c(path, undefined, 404);
});
