import {
  get,
  put,
  del,
  head,
  BlobNotFoundError,
  BlobPreconditionFailedError,
} from "@vercel/blob";
import sharp from "sharp";
import {
  token,
  hash,
  check,
  jpeg,
  mp3,
  MB,
  files,
  validate,
  audio,
} from "../gift.mjs";

const privateBlob = { access: "private", addRandomSuffix: false };
const load = (path) => get(path, { access: "private", useCache: false });
const valid = (s) => typeof s === "string" && /^[a-zA-Z0-9_-]{43}$/.test(s);
const missing = (v) => check(v, 404, "Gift or file unavailable");
const auth = (v) => check(v, 403, "Editor access required");
const refs = (d) => files(JSON.stringify(d));
const revision = (g) => (g ? hash(g.id + JSON.stringify(g.draft)) : "new");
const conflict = "Your draft changed. Reload the page.";
const mediaPath = (g, id) => "photos/" + g.id + "/" + id;

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const send = (v = { ok: true }) => res.end(JSON.stringify(v));
  res.setHeader("Content-Type", "application/json");
  try {
    const url = new URL(req.url, "https://localhost");
    const path = url.searchParams.get("route") || url.pathname.slice(5);
    const post = req.method === "POST";
    check(post || req.method === "GET", 405);
    if (post) auth(req.headers["x-game"] === "1");
    const cookie = req.headers.cookie?.match(/(?:^|; *)editor=([\w-]+)/)?.[1];
    const guest =
      !post &&
      (path.startsWith("gift/") ? path.slice(5) : url.searchParams.get("key"));
    const raw = post
      ? Buffer.from(await new Response(req).arrayBuffer())
      : null;
    let body;
    if (post && path !== "upload") {
      check(raw.length <= 3 * MB, 413);
      try {
        body = JSON.parse(raw.toString() || "{}");
      } catch {
        check(false);
      }
    }
    const recovering = post && path === "recover";
    const secret = recovering ? body?.key : guest || cookie;
    // The first 16 characters locate the record. The full capability authorizes access.
    const id = valid(secret) ? secret.slice(0, 16) : token().slice(0, 16);
    const issue = () => id + token().slice(0, 27);
    const record = "games/" + id + ".json";
    // Use the canonical storage ETag before reading for an update. HTTP
    // representations can have different validators after compression.
    const expected =
      post && valid(secret)
        ? await head(record).catch((e) => {
            if (e instanceof BlobNotFoundError) return null;
            throw e;
          })
        : null;
    const result = valid(secret) ? await load(record) : null;
    if (post && !!expected !== !!result) check(false, 409, conflict);
    let g = result ? await new Response(result.stream).json() : null;
    if (guest) missing(g && guest === g.link);
    else if (recovering) auth(g && g.recovery === hash(secret));
    else if (g && g.editor !== hash(secret)) g = null;
    const commit = async () => {
      await put(record, JSON.stringify(g), {
        ...privateBlob,
        contentType: "application/octet-stream",
        ...(result ? { ifMatch: expected.etag } : {}),
      });
      res.setHeader("X-Draft", revision(g));
    };
    const login = (value) =>
      res.setHeader(
        "Set-Cookie",
        "editor=" +
          value +
          "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=" +
          (value ? 31536000 : 0),
      );
    if (!post) {
      if (path === "me" && !guest) {
        res.setHeader("X-Draft", revision(g));
        return send({ draft: g?.draft ?? null, link: g?.link ?? null });
      }
      if (path.startsWith("gift/")) {
        missing(guest && g?.published);
        return send({ draft: g.published, version: g.version });
      }
      const file = path.slice(6);
      missing(
        path.startsWith("media/") &&
          valid(file) &&
          g?.media[file] &&
          (!guest || refs(g.published).includes(file)),
      );
      const blob = await load(mediaPath(g, file));
      missing(blob);
      res.setHeader("Content-Type", g.media[file].type);
      return res.end(
        Buffer.from(await new Response(blob.stream).arrayBuffer()),
      );
    }
    if (recovering) {
      const value = issue();
      g.editor = hash(value);
      await commit();
      login(value);
      return send();
    }
    if (path !== "save") auth(g);
    check(req.headers["x-draft"] === revision(g), 409, conflict);
    if (path === "upload") {
      const type = req.headers["content-type"];
      check([jpeg, mp3].includes(type));
      check(raw.length <= 4 * MB, 413, "Maximum file size is 4 MB");
      let data = raw;
      if (type === jpeg) {
        try {
          const pic = sharp(raw, { limitInputPixels: 50000000 });
          check((await pic.metadata()).format === "jpeg");
          data = await pic
            .rotate()
            .resize(2048, 2048, { fit: "inside", withoutEnlargement: true })
            .jpeg({ quality: 86 })
            .toBuffer();
        } catch {
          check(false, 400, "Invalid JPEG");
        }
      } else check(audio(raw), 400, "Could not read MP3");
      check(
        Object.values(g.media).reduce((n, m) => n + m.size, data.length) <=
          300 * MB,
        413,
        "Gift storage limit is 300 MB",
      );
      const file = token(),
        key = mediaPath(g, file);
      await put(key, data, { ...privateBlob, contentType: type });
      g.media[file] = { type, size: data.length, created: Date.now() };
      try {
        await commit();
      } catch (e) {
        if (e instanceof BlobPreconditionFailedError) await del(key);
        throw e;
      }
      return send({ id: file });
    }
    const before = new Set([...refs(g?.draft), ...refs(g?.published)]);
    let response, editor;
    switch (path) {
      case "save":
        validate(body, id, (_, file) => g?.media[file]?.type);
        if (!g) {
          if (result || valid(secret)) {
            login("");
            check(false, 409, conflict);
          }
          editor = issue();
          g = { id, editor: hash(editor), media: {}, version: 0 };
        }
        g.draft = body;
        break;
      case "publish":
        g.published = {
          ...g.draft,
          photos: g.draft.photos.filter((p) => !p.only || p.chosen),
        };
        check(g.published.photos.length, 400, "Add at least one photo");
        g.link ||= issue();
        g.version++;
        response = { link: g.link };
        break;
      case "key":
        response = { key: issue() };
        g.recovery = hash(response.key);
        break;
      case "revoke":
        delete g.link;
        delete g.published;
        break;
      case "delete":
        await del(record, { ifMatch: expected.etag });
        login("");
        if (Object.keys(g.media).length)
          await del(Object.keys(g.media).map((f) => mediaPath(g, f)));
        return send();
      default:
        missing(false);
    }
    const keep = new Set([...refs(g.draft), ...refs(g.published)]);
    const unused = Object.keys(g.media).filter(
      (f) =>
        !keep.has(f) &&
        (before.has(f) || g.media[f].created < Date.now() - 86400000),
    );
    for (const f of unused) delete g.media[f];
    await commit();
    if (editor) login(editor);
    if (unused.length) await del(unused.map((f) => mediaPath(g, f)));
    return send(response);
  } catch (e) {
    if (e instanceof BlobPreconditionFailedError) {
      res.statusCode = 409;
      return send({ error: conflict });
    }
    if (!e.status) console.error("Storage failure", e.name, e.code);
    res.statusCode = e.status || 500;
    return send({ error: e.status ? e.message : "Storage unavailable" });
  }
}
