import { layout } from "./layout.ts";
import { scenes, paint } from "./scenery";
import { flyover, months } from "./world";
import { T, tr } from "./language";

export type VideoPhoto = {
  only?: boolean;
  chosen?: boolean;
  id: string;
  month: number;
};

export type VideoOptions = {
  center?: string;
  still?: string;
  year: number;
  shape: string;
  cover: string;
  bg: string;
  message: string;
  musicUrl: string;
};

export type VideoResult = {
  blob: Blob;
  url: string;
  filename: string;
  mimeType: string;
};

export type VideoProgress = {
  ratio: number;
  stage: string;
};

export function canRecordVideo(): boolean {
  return (
    typeof MediaRecorder !== "undefined" &&
    typeof HTMLCanvasElement !== "undefined" &&
    typeof HTMLCanvasElement.prototype.captureStream === "function"
  );
}

function pickMimeType(): string {
  const candidates = [
    "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
    "video/mp4;codecs=avc1,mp4a.40.2",
    "video/mp4",
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return "";
}

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  sw: number,
  sh: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  pixelated = false,
) {
  if (!sw || !sh) return;
  const scale = Math.max(dw / sw, dh / sh);
  const w = dw / scale;
  const h = dh / scale;
  const sx = (sw - w) / 2;
  const sy = (sh - h) / 2;
  ctx.save();
  ctx.imageSmoothingEnabled = !pixelated;
  ctx.drawImage(source, sx, sy, w, h, dx, dy, dw, dh);
  ctx.restore();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    const words = para.split(/\s+/).filter(Boolean);
    if (!words.length) {
      out.push("");
      continue;
    }
    let line = words[0];
    for (let i = 1; i < words.length; i++) {
      const next = line + " " + words[i];
      if (ctx.measureText(next).width <= maxWidth) line = next;
      else {
        out.push(line);
        line = words[i];
        if (out.length >= maxLines) return out;
      }
    }
    out.push(line);
    if (out.length >= maxLines) break;
  }
  return out.slice(0, maxLines);
}

function easeOutBack(x: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const t = Math.max(0, Math.min(1, x));
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
}

function easeOutCubic(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return 1 - (1 - t) ** 3;
}

export async function recordFinaleVideo(
  g: VideoOptions,
  photos: VideoPhoto[],
  mosaicUrls: string[],
  src: (id: string) => string,
  media: (id: string) => string,
  onProgress: (p: VideoProgress) => void,
  signal: AbortSignal,
): Promise<VideoResult> {
  if (!canRecordVideo()) throw Error("Video recording is not supported here");

  const W = 720;
  const H = 1280;
  const TOTAL = 20.5;
  const T_TITLE = 1.8;
  const T_WALK = 12.2;
  const T_STATS = 14.2;
  const T_MOSAIC = 17.6;

  onProgress({ ratio: 0.02, stage: T("Preparing photos…") });

  const album = photos.filter((p) => !p.only);
  const monthPhotos = new Map<number, HTMLImageElement>();
  const monthJobs: Promise<void>[] = [];
  for (let m = 0; m < 12; m++) {
    const found = album.find((p) => p.month === m);
    if (found) {
      monthJobs.push(
        loadImage(src(found.id)).then((img) => {
          if (img) monthPhotos.set(m, img);
        }),
      );
    }
  }

  const mosaicImgs = (
    await Promise.all([
      ...mosaicUrls.slice(0, 48).map((u) => loadImage(u)),
      ...monthJobs.map(() => Promise.resolve(null)),
    ])
  )
    .slice(0, Math.min(mosaicUrls.length, 48))
    .filter((img): img is HTMLImageElement => Boolean(img));

  const coverImg = g.cover ? await loadImage(media(g.cover)) : null;
  if (signal.aborted) throw new DOMException("Aborted", "AbortError");

  // Prepare audio stream (isolated from speakers so it never echoes).
  let audioCtx: AudioContext | undefined;
  let audioSource: AudioBufferSourceNode | undefined;
  let audioTracks: MediaStreamTrack[] = [];
  if (g.musicUrl) {
    onProgress({ ratio: 0.06, stage: T("Loading music…") });
    try {
      const resp = await fetch(g.musicUrl, { signal });
      if (resp.ok) {
        const raw = await resp.arrayBuffer();
        audioCtx = new AudioContext();
        const buf = await audioCtx.decodeAudioData(raw);
        const dest = audioCtx.createMediaStreamDestination();
        const gain = audioCtx.createGain();
        const now = audioCtx.currentTime;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.85, now + 0.6);
        gain.gain.setValueAtTime(0.85, now + TOTAL - 1.3);
        gain.gain.linearRampToValueAtTime(0.001, now + TOTAL);
        audioSource = audioCtx.createBufferSource();
        audioSource.buffer = buf;
        audioSource.loop = true;
        audioSource.connect(gain);
        gain.connect(dest);
        audioTracks = dest.stream.getAudioTracks();
      }
    } catch {
      // Proceed silently if audio fails to decode or fetch.
    }
  }
  if (signal.aborted) {
    audioCtx?.close();
    throw new DOMException("Aborted", "AbortError");
  }

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  const bgCanvas = document.createElement("canvas");
  bgCanvas.width = 202;
  bgCanvas.height = 360;
  const sceneIdx = g.cover ? -1 : scenes.indexOf(g.bg);
  const still = g.still === "Still";

  const worldCanvas = document.querySelector<HTMLCanvasElement>("body > canvas");
  const tiles = layout(g.shape, Math.max(1, mosaicImgs.length));
  const days = new Date(g.year, 1, 29).getMonth() === 1 ? 366 : 365;
  const stars = Array.from({ length: 110 }, (_, i) => ({
    x: ((i * 73.13) % 1) * W,
    y: ((i * 41.79) % 1) * H,
    r: i % 3 === 0 ? 2.2 : 1.3,
    phase: i * 0.7,
  }));
  const bursts = Array.from({ length: 10 }, (_, i) => ({
    x: 110 + ((i * 197) % (W - 220)),
    y: 120 + ((i * 113) % 340),
    t0: T_MOSAIC + (i % 5) * 0.52,
    color: ["#ffdf6b", "#ff7b89", "#72f4ff", "#a7ff9e", "#ffb86c"][i % 5],
  }));

  function drawSky(t: number) {
    if (coverImg) {
      drawCover(ctx, coverImg, coverImg.width, coverImg.height, 0, 0, W, H);
      ctx.fillStyle = "rgba(14, 12, 42, 0.45)";
      ctx.fillRect(0, 0, W, H);
    } else if (sceneIdx >= 0) {
      paint(bgCanvas, sceneIdx, still ? 0 : t);
      drawCover(ctx, bgCanvas, bgCanvas.width, bgCanvas.height, 0, 0, W, H, true);
      ctx.fillStyle = "rgba(10, 12, 34, 0.25)";
      ctx.fillRect(0, 0, W, H);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      if (g.bg === "Sunset") {
        grad.addColorStop(0, "#421559");
        grad.addColorStop(1, "#e58158");
      } else if (g.bg === "Aurora") {
        grad.addColorStop(0, "#0b214f");
        grad.addColorStop(1, "#289788");
      } else {
        grad.addColorStop(0, "#222448");
        grad.addColorStop(1, "#08091d");
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    }
    if (!still) {
      for (const s of stars) {
        const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.4 + s.phase));
        ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
        ctx.fillRect(s.x, (s.y + t * 8) % H, s.r, s.r);
      }
    }
  }

  function drawFrame(t: number) {
    ctx.clearRect(0, 0, W, H);

    if (t < T_WALK) {
      const q = t < T_TITLE ? 0 : (t - T_TITLE) / (T_WALK - T_TITLE);
      flyover(q, true);
      if (worldCanvas && worldCanvas.width && worldCanvas.height) {
        drawCover(
          ctx,
          worldCanvas,
          worldCanvas.width,
          worldCanvas.height,
          0,
          0,
          W,
          H,
          true,
        );
      } else {
        drawSky(t);
      }

      // Soft cinematic top/bottom vignette
      const vig = ctx.createLinearGradient(0, 0, 0, H);
      vig.addColorStop(0, "rgba(14,16,40,0.68)");
      vig.addColorStop(0.24, "rgba(14,16,40,0)");
      vig.addColorStop(0.76, "rgba(14,16,40,0)");
      vig.addColorStop(1, "rgba(14,16,40,0.72)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);

      if (t < T_TITLE) {
        const fade = Math.min(1, t / 0.45) * (t > T_TITLE - 0.35 ? (T_TITLE - t) / 0.35 : 1);
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, fade));
        ctx.fillStyle = "rgba(12, 14, 34, 0.48)";
        ctx.fillRect(0, 0, W, H);

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#ffde79";
        ctx.shadowColor = "#bd5b39";
        ctx.shadowBlur = 18;
        ctx.font = '700 54px "Press Start 2P", monospace';
        ctx.fillText("OUR YEAR", W / 2, H * 0.44);

        ctx.shadowBlur = 0;
        ctx.fillStyle = "#ffffff";
        ctx.font = '700 32px system-ui, sans-serif';
        ctx.fillText(String(g.year), W / 2, H * 0.52);

        ctx.fillStyle = "#ffe9c4";
        ctx.font = '500 22px system-ui, sans-serif';
        const caption = tr
          ? `Tüm ${g.year} yılımız tek bir haritada`
          : `Our ${g.year} on one map`;
        ctx.fillText(caption, W / 2, H * 0.58);
        ctx.restore();
      } else {
        const month = Math.min(11, Math.floor(q * 12));
        const local = (q * 12) % 1;

        // Top timeline bar + month pill
        ctx.save();
        const barW = W - 120;
        const barX = 60;
        const barY = 72;
        ctx.fillStyle = "rgba(18, 21, 48, 0.72)";
        ctx.beginPath();
        ctx.roundRect(barX, barY, barW, 10, 5);
        ctx.fill();
        ctx.fillStyle = "#ffde79";
        ctx.beginPath();
        ctx.roundRect(barX, barY, Math.max(10, barW * q), 10, 5);
        ctx.fill();

        ctx.fillStyle = "rgba(18, 21, 48, 0.82)";
        ctx.beginPath();
        ctx.roundRect(W / 2 - 140, 102, 280, 52, 26);
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 222, 121, 0.65)";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = "#fff8df";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = '700 22px system-ui, sans-serif';
        ctx.fillText(`${months[month]} · ${g.year}`, W / 2, 128);
        ctx.restore();

        // Polaroid snapshot card for months with photos
        const pic = monthPhotos.get(month);
        if (pic) {
          const pop = easeOutBack(Math.min(1, local / 0.25));
          const fadeOut = local > 0.82 ? Math.max(0, (1 - local) / 0.18) : 1;
          const cardW = 240;
          const cardH = 286;
          ctx.save();
          ctx.globalAlpha = fadeOut;
          ctx.translate(W / 2, H - 235);
          ctx.rotate(((month % 2 ? 1 : -1) * 4.5 * Math.PI) / 180);
          ctx.scale(0.65 + 0.35 * pop, 0.65 + 0.35 * pop);

          ctx.shadowColor = "rgba(8, 7, 24, 0.55)";
          ctx.shadowBlur = 22;
          ctx.shadowOffsetY = 10;
          ctx.fillStyle = "#fff6e3";
          ctx.fillRect(-cardW / 2, -cardH / 2, cardW, cardH);

          ctx.shadowColor = "transparent";
          drawCover(
            ctx,
            pic,
            pic.width,
            pic.height,
            -cardW / 2 + 14,
            -cardH / 2 + 14,
            cardW - 28,
            cardW - 28,
          );

          ctx.fillStyle = "#412c35";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = '600 19px system-ui, sans-serif';
          ctx.fillText(months[month], 0, cardH / 2 - 24);
          ctx.restore();
        }
      }
    } else if (t < T_STATS) {
      flyover(null);
      drawSky(t);
      const local = t - T_WALK;
      const items = [
        [String(days), T("days")],
        [String(photos.length), T("memories")],
        ["12", T("months")],
        ["1", T("story together")],
      ];
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      items.forEach(([num, label], idx) => {
        const p = easeOutBack((local - idx * 0.22) / 0.45);
        if (p <= 0) return;
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = W * (col === 0 ? 0.3 : 0.7);
        const cy = H * (row === 0 ? 0.4 : 0.58);
        ctx.save();
        ctx.globalAlpha = Math.min(1, p);
        ctx.translate(cx, cy);
        ctx.scale(p, p);
        ctx.fillStyle = "#ffde79";
        ctx.shadowColor = "rgba(246, 154, 41, 0.65)";
        ctx.shadowBlur = 18;
        ctx.font = '700 68px system-ui, sans-serif';
        ctx.fillText(num, 0, -18);
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#ffffff";
        ctx.font = '600 22px system-ui, sans-serif';
        ctx.fillText(label, 0, 36);
        ctx.restore();
      });
      ctx.restore();
    } else if (t < T_MOSAIC) {
      drawSky(t);
      const local = t - T_STATS;
      const dur = T_MOSAIC - T_STATS;
      const side = W * 0.92;
      const ox = W / 2;
      const oy = H * 0.48;

      tiles.forEach((tile, i) => {
        const delay = (1.6 * i) / tiles.length;
        const p = easeOutCubic((local - delay) / 0.55);
        if (p <= 0) return;
        const tx = ox + (tile.x * 2.15 * side) / 100;
        const ty = oy + (tile.y * 2.15 * side) / 100 + (1 - p) * 140;
        const size = (tile.size * 2.15 * side) / 100;
        const turn = (Math.sin(i * 53) * 12 * Math.PI) / 180;
        ctx.save();
        ctx.globalAlpha = p;
        ctx.translate(tx, ty);
        ctx.rotate(turn);
        ctx.scale(0.6 + 0.4 * p, 0.6 + 0.4 * p);
        ctx.fillStyle = "#fff9e9";
        ctx.shadowColor = "rgba(8, 7, 24, 0.45)";
        ctx.shadowBlur = 8;
        const pad = Math.max(2, size * 0.06);
        ctx.fillRect(-size / 2, -size / 2, size, size + pad * 1.4);
        ctx.shadowColor = "transparent";
        const img = mosaicImgs.length ? mosaicImgs[i % mosaicImgs.length] : null;
        if (img) {
          drawCover(
            ctx,
            img,
            img.width,
            img.height,
            -size / 2 + pad,
            -size / 2 + pad,
            size - pad * 2,
            size - pad * 2,
          );
        } else {
          ctx.fillStyle = "#3a4d7a";
          ctx.fillRect(
            -size / 2 + pad,
            -size / 2 + pad,
            size - pad * 2,
            size - pad * 2,
          );
        }
        ctx.restore();
      });

      const titleAlpha = easeOutCubic((local - 1.5) / 0.5);
      if (titleAlpha > 0) {
        const title =
          g.center?.trim() ||
          (tr ? "İşte bizim" : "Our year") + "\n" + g.year + " ♥";
        const lines = title.split("\n");
        ctx.save();
        ctx.globalAlpha = Math.min(1, titleAlpha * (dur - local < 0.35 ? (dur - local) / 0.35 : 1));
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#ffffff";
        ctx.shadowColor = "#ffa768";
        ctx.shadowBlur = 18;
        ctx.font = '700 34px system-ui, sans-serif';
        lines.forEach((line, idx) => {
          ctx.fillText(line, ox, oy + (idx - (lines.length - 1) / 2) * 44);
        });
        ctx.restore();
      }
    } else {
      drawSky(t);
      const local = t - T_MOSAIC;

      // Pixel fireworks
      for (const b of bursts) {
        const age = local - (b.t0 - T_MOSAIC);
        if (age < 0 || age > 1.3) continue;
        const p = age / 1.3;
        for (let k = 0; k < 14; k++) {
          const ang = (Math.PI * 2 * k) / 14;
          const dist = 20 + 95 * easeOutCubic(p);
          const fx = b.x + Math.cos(ang) * dist;
          const fy = b.y + Math.sin(ang) * dist + p * p * 38;
          ctx.fillStyle = b.color;
          ctx.globalAlpha = Math.max(0, 1 - p);
          ctx.fillRect(fx - 3, fy - 3, 6, 6);
        }
      }
      ctx.globalAlpha = 1;

      // Lined letter card
      const pop = easeOutCubic(local / 0.55);
      const cardW = W - 110;
      const cardH = 540;
      ctx.save();
      ctx.globalAlpha = pop;
      ctx.translate(W / 2, H * 0.54 + (1 - pop) * 40);
      ctx.rotate((-1.6 * Math.PI) / 180);

      ctx.shadowColor = "rgba(0,0,0,0.45)";
      ctx.shadowBlur = 30;
      ctx.shadowOffsetY = 12;
      ctx.fillStyle = "#fff4d9";
      ctx.fillRect(-cardW / 2, -cardH / 2, cardW, cardH);
      ctx.shadowColor = "transparent";

      // Notebook lines + red margin
      ctx.strokeStyle = "#eadcc3";
      ctx.lineWidth = 1.5;
      for (let y = -cardH / 2 + 44; y < cardH / 2 - 20; y += 36) {
        ctx.beginPath();
        ctx.moveTo(-cardW / 2, y);
        ctx.lineTo(cardW / 2, y);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(202, 134, 124, 0.45)";
      ctx.beginPath();
      ctx.moveTo(-cardW / 2 + 44, -cardH / 2);
      ctx.lineTo(-cardW / 2 + 44, cardH / 2);
      ctx.stroke();

      ctx.fillStyle = "#ae4840";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = '700 26px system-ui, sans-serif';
      ctx.fillText(T("A letter for you"), 0, -cardH / 2 + 54);

      const rawText =
        g.message === "Happy New Year!" ? T(g.message) : g.message;
      ctx.fillStyle = "#322733";
      ctx.textAlign = "left";
      ctx.font = '500 22px system-ui, sans-serif';
      const lines = wrapLines(ctx, rawText, cardW - 112, 11);
      const revealChars = Math.floor(
        rawText.length * Math.min(1, local / 1.8),
      );
      let remaining = revealChars;
      lines.forEach((line, idx) => {
        if (remaining <= 0) return;
        const shown = line.slice(0, remaining);
        remaining -= line.length + 1;
        ctx.fillText(shown, -cardW / 2 + 64, -cardH / 2 + 114 + idx * 36);
      });
      ctx.restore();

      // Gentle end fade
      if (t > TOTAL - 0.45) {
        ctx.fillStyle = `rgba(8, 9, 29, ${Math.min(1, (t - (TOTAL - 0.45)) / 0.45)})`;
        ctx.fillRect(0, 0, W, H);
      }
    }
  }

  const videoStream = canvas.captureStream(30);
  const combined = new MediaStream([
    ...videoStream.getVideoTracks(),
    ...audioTracks,
  ]);
  const mimeType = pickMimeType();
  const recorder = new MediaRecorder(
    combined,
    mimeType
      ? { mimeType, videoBitsPerSecond: 3_200_000 }
      : { videoBitsPerSecond: 3_200_000 },
  );
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  let raf = 0;
  let stopped = false;
  const cleanup = () => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(raf);
    flyover(null);
    try {
      audioSource?.stop();
    } catch {
      // ignore
    }
    audioCtx?.close().catch(() => {});
    combined.getTracks().forEach((tr) => tr.stop());
  };

  return await new Promise<VideoResult>((resolve, reject) => {
    const onAbort = () => {
      cleanup();
      if (recorder.state !== "inactive") {
        try {
          recorder.stop();
        } catch {
          // ignore
        }
      }
      reject(new DOMException("Aborted", "AbortError"));
    };
    signal.addEventListener("abort", onAbort, { once: true });

    recorder.onerror = () => {
      signal.removeEventListener("abort", onAbort);
      cleanup();
      reject(Error("Could not record video"));
    };

    recorder.onstop = () => {
      signal.removeEventListener("abort", onAbort);
      cleanup();
      if (signal.aborted) return;
      const finalType = recorder.mimeType || mimeType || "video/webm";
      const blob = new Blob(chunks, { type: finalType });
      const ext = finalType.includes("mp4") ? "mp4" : "webm";
      resolve({
        blob,
        url: URL.createObjectURL(blob),
        filename: `our-year-${g.year}.${ext}`,
        mimeType: finalType,
      });
    };

    drawFrame(0);
    recorder.start(250);
    try {
      audioSource?.start();
    } catch {
      // ignore
    }

    const start = performance.now();
    function tick(now: number) {
      if (signal.aborted) return;
      const elapsed = (now - start) / 1000;
      drawFrame(Math.min(elapsed, TOTAL));
      const stage =
        elapsed < T_WALK
          ? T("Recording journey…")
          : elapsed < T_MOSAIC
            ? T("Recording mosaic…")
            : T("Recording letter…");
      onProgress({
        ratio: Math.min(0.99, 0.08 + (elapsed / TOTAL) * 0.91),
        stage,
      });
      if (elapsed < TOTAL) {
        raf = requestAnimationFrame(tick);
      } else {
        onProgress({ ratio: 1, stage: T("Finishing video…") });
        if (recorder.state !== "inactive") recorder.stop();
      }
    }
    raf = requestAnimationFrame(tick);
  });
}
