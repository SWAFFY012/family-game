import { scenes, paint, sample } from "./scenery";
import { layout } from "./layout.ts";
import { flyover, months } from "./world";
import { T, tr } from "./language";
import { canRecordVideo, recordFinaleVideo, type VideoResult } from "./video";

type Photo = { only?: boolean; chosen?: boolean; id: string; month: number };
type Options = {
  center?: string;
  still?: string;
  year: number;
  shape: string;
  cover: string;
  bg: string;
  message: string;
  musicUrl?: string;
};
async function thumbnail(url: string) {
  if (url.startsWith("data:")) return url;
  const resp = await fetch(url);
  if (!resp.ok) throw Error("photo");
  const bitmap = await createImageBitmap(await resp.blob());
  const canvas = document.createElement("canvas"),
    s = Math.min(bitmap.width, bitmap.height);
  canvas.width = canvas.height = 144;
  canvas
    .getContext("2d")!
    .drawImage(
      bitmap,
      (bitmap.width - s) / 2,
      (bitmap.height - s) / 2,
      s,
      s,
      0,
      0,
      144,
      144,
    );
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.84);
}
export function runFinale(
  el: HTMLElement,
  g: Options,
  photos: Photo[],
  src: (id: string) => string,
  media: (id: string) => string,
  preview: boolean,
  fireworks: () => string,
) {
  const last = preview ? "Editor" : "Exit";
  const bg = g.cover
    ? "linear-gradient(#130f3444,#130f34aa),url(" + media(g.cover) + ")"
    : g.bg === "Sunset"
      ? "linear-gradient(#421559,#e58158)"
      : g.bg === "Aurora"
        ? "linear-gradient(#0b214f,#289788)"
        : "radial-gradient(#222448,#08091d)";
  const days = new Date(g.year, 1, 29).getMonth() === 1 ? 366 : 365;
  const stars = Array.from(
    { length: 235 },
    (_, i) =>
      `<i style="left:${Math.random() * 100}%;top:${Math.random() * 100}%;animation-delay:-${i % 9}s"></i>`,
  ).join("");
  const selected = photos.filter((p) => p.chosen);
  const album = photos.filter((p) => !p.only);
  const keys = (selected.length ? selected : album).map((p) => p.id);
  if (!selected.length)
    for (let i = keys.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [keys[i], keys[j]] = [keys[j], keys[i]];
    }
  const samples = !keys.length;
  let landscape = 0;
  const scene = g.cover ? -1 : scenes.indexOf(g.bg);
  const images: string[] = samples ? scenes.map((_, i) => sample(i)) : [];
  let cursor = 0,
    cancelled = false,
    stage = 0,
    raf = 0,
    timer = 0,
    videoJob: AbortController | undefined,
    videoResult: VideoResult | undefined;
  const pending = Promise.all(
    Array.from({ length: 4 }, async () => {
      while (!cancelled && cursor < keys.length) {
        const j = cursor++;
        try {
          images[j] = await thumbnail(src(keys[j]));
        } catch {
          images[j] = src(keys[j]);
        }
      }
    }),
  );
  const gift = `<svg width="100" height="100" viewBox="0 0 32 32" shape-rendering="crispEdges"><path fill="#18334c" d="M3 11h26v19H3z"/><path fill="#31bb9c" d="M4 13h24v16H4z"/><path fill="#138576" d="M4 13h24v5H4z"/><path fill="#74e4c4" d="M2 10h28v5H2z"/><path fill="#ef6648" d="M6 4h8v3h4V4h8v6H6zm8 6h5v19h-5z"/><path fill="#ffb355" d="M14 7h3v22h-3z"/></svg>`;
  function screen(markup: string, sky = true) {
    el.innerHTML = `<div class="cinema ${sky ? "sky" : ""}" style="background-image:${sky ? bg : "none"}">${sky ? '<div class="stars">' + stars + "</div>" : ""}${markup}</div><div class="endBtns"><button data-a="exit">${T(last)}</button>${stage === 4 ? '<button data-a="again">' + T("Replay") + "</button>" : '<button id="skip">' + T("Skip") + "</button>"}</div>`;
    cancelAnimationFrame(landscape);
    if (sky) {
      const cinema = el.querySelector<HTMLElement>(".cinema")!;
      const still = g.still === "Still";
      if (still) cinema.querySelector(".stars")?.remove();
      if (scene >= 0) {
        const canvas = document.createElement("canvas");
        canvas.className = "landscape";
        cinema.prepend(canvas);
        let last = -100;
        function draw(now: number) {
          if (now - last > 60) {
            last = now;
            canvas.width = Math.round((360 * innerWidth) / innerHeight);
            canvas.height = 360;
            paint(canvas, scene, still ? 0 : now / 1000);
          }
          if (!still) landscape = requestAnimationFrame(draw);
        }
        draw(performance.now());
      }
    }
    const skip = el.querySelector<HTMLButtonElement>("#skip");
    if (skip) skip.onclick = () => advance(stage + 1);
  }
  function advance(n: number) {
    if (cancelled) return;
    stage = n;
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    flyover(null);
    const later = (ms: number) => {
      timer = window.setTimeout(() => advance(n + 1), ms);
    };
    if (n === 0) {
      flyover(1);
      screen(
        `<div class="flyover unwrap"><button id="unwrap">${gift}<b>${T("Open gift")}</b></button></div>`,
        false,
      );
      el.querySelector<HTMLButtonElement>("#unwrap")!.onclick = () =>
        advance(1);
      later(1700);
    } else if (n === 1) {
      const caption = tr
        ? `Tüm ${g.year} yılımız tek bir haritada`
        : `Our ${g.year} on one map`;
      screen(
        `<div class="flyover"><h2>${caption}</h2><div class="snapshot"></div></div>`,
        false,
      );
      const card = el.querySelector<HTMLElement>(".snapshot")!;
      const start = performance.now();
      let prev = -1;
      function loop(t: number) {
        const q = Math.min(1, (t - start) / 5000),
          month = Math.round(11 * q);
        flyover(q);
        if (prev !== month) {
          prev = month;
          const i = album.findIndex((p) => p.month === month);
          card.innerHTML =
            (i < 0 ? "" : `<img src="${src(album[i].id)}">`) +
            `<b>${months[month]}</b>`;
          card.style.transform = "rotate(" + (month % 2 ? 5 : -5) + "deg)";
        }
        if (q < 1) raf = requestAnimationFrame(loop);
        else later(180);
      }
      raf = requestAnimationFrame(loop);
    } else if (n === 2) {
      screen(
        `<section class="stats">${[days, photos.length, 12, 1].map((v, j) => `<div style="animation-delay:${j * 0.24}s"><b>${v}</b>${T(["days", "memories", "months", "story together"][j])}</div>`).join("")}</section>`,
      );
      later(2350);
    } else if (n === 3) {
      screen('<div class="loading">…</div>');
      pending.then(() => {
        if (stage !== 3 || cancelled) return;
        const title =
          g.center?.trim() ||
          (tr ? "İşte bizim" : "Our year") + "\n" + g.year + " ♥";
        const tiles = layout(g.shape, images.length);
        const cards = tiles
          .map(({ x, y, size }, i) => {
            const card = `<img alt="" src="${images[i % images.length]}">`;
            return `<div class="tile" style="left:${50 + x * 2.15}%;top:${50 + y * 2.15}%;width:${size * 2.15}%;--turn:${Math.sin(i * 53) * 12}deg;animation-delay:${(2.2 * i) / tiles.length}s">${card}</div>`;
          })
          .join("");
        screen(
          `<div class="mosaic">${cards}<h2></h2></div>${samples ? `<small class="example">${T("No photos yet · landscape samples")}</small>` : ""}`,
        );
        const text = el.querySelector("h2")!;
        text.textContent = title;
        text.style.fontSize =
          Math.min(3.8, 12 / Math.sqrt(title.length)) + "vmin";
        later(8200);
      });
    } else {
      const filmIcon = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="M7 4v16M17 4v16M2 9h5M2 15h5M17 9h5M17 15h5"/></svg>`;
      screen(
        `${fireworks()}<div class="finaleEnd"><article class="letter"><h3>${T("A letter for you")}</h3><p></p></article><section class="videoCard" id="videoCard"></section></div>`,
      );
      const paragraph = el.querySelector("p")!;
      const text = Array.from(
        g.message === "Happy New Year!" ? T(g.message) : g.message,
      );
      const start = performance.now();
      function type(t: number) {
        const count = Math.floor(
          (t - start) / Math.min(42, 12000 / Math.max(1, text.length)),
        );
        paragraph.textContent = text.slice(0, count).join("");
        if (count < text.length) raf = requestAnimationFrame(type);
      }
      paragraph.parentElement!.onclick = () => {
        cancelAnimationFrame(raf);
        paragraph.textContent = text.join("");
      };
      raf = requestAnimationFrame(type);

      const card = el.querySelector<HTMLElement>("#videoCard")!;
      const downloadVideo = (res: VideoResult) => {
        const a = document.createElement("a");
        a.href = res.url;
        a.download = res.filename;
        a.click();
      };
      const shareVideo = async (res: VideoResult) => {
        const file = new File([res.blob], res.filename, { type: res.mimeType });
        if (navigator.canShare?.({ files: [file] })) {
          try {
            await navigator.share({
              files: [file],
              title: `${T("Our Year")} · ${g.year}`,
            });
            return;
          } catch (e) {
            if ((e as Error)?.name === "AbortError") return;
          }
        }
        downloadVideo(res);
      };

      const renderVideoCard = (
        state: "idle" | "recording" | "ready" | "error",
        info?: { ratio?: number; stage?: string; error?: string },
      ) => {
        if (cancelled || stage !== 4) return;
        if (state === "idle") {
          card.innerHTML = `<div class="videoHead">${filmIcon}<div><b>${T("Mini-movie of your year")}</b><small>${tr ? "Müzikli hızlı yolculuk" : "Fast walkthrough with music"}</small></div></div><button type="button" class="gold" id="makeVideo">${T("Create video")}</button>`;
          card.querySelector<HTMLButtonElement>("#makeVideo")!.onclick = startRecording;
        } else if (state === "recording") {
          const pct = Math.round((info?.ratio ?? 0) * 100);
          card.innerHTML = `<div class="videoProgress"><div class="videoHead">${filmIcon}<b>${info?.stage || T("Recording journey…")}</b><span>${pct}%</span></div><div class="videoBar"><i style="width:${pct}%"></i></div></div><button type="button" id="cancelVideo">${T("Cancel")}</button>`;
          card.querySelector<HTMLButtonElement>("#cancelVideo")!.onclick = () => {
            videoJob?.abort();
            videoJob = undefined;
            renderVideoCard("idle");
          };
        } else if (state === "ready" && videoResult) {
          const res = videoResult;
          const canNativeShare =
            typeof navigator !== "undefined" &&
            typeof navigator.share === "function" &&
            typeof navigator.canShare === "function";
          card.innerHTML = `<video class="videoPreview" controls playsinline loop src="${res.url}"></video><div class="videoActions"><button type="button" class="gold" id="saveVideo">${T("Save video")}</button>${canNativeShare ? `<button type="button" id="shareVideo">${T("Share")}</button>` : ""}<button type="button" id="redoVideo">${T("Record again")}</button></div>`;
          card.querySelector<HTMLButtonElement>("#saveVideo")!.onclick = () =>
            downloadVideo(res);
          const shareBtn = card.querySelector<HTMLButtonElement>("#shareVideo");
          if (shareBtn) shareBtn.onclick = () => void shareVideo(res);
          card.querySelector<HTMLButtonElement>("#redoVideo")!.onclick =
            startRecording;
        } else {
          card.innerHTML = `<div class="videoHead">${filmIcon}<div><b>${T("Could not create video")}</b><small>${info?.error || ""}</small></div></div><button type="button" class="gold" id="makeVideo">${T("Create video")}</button>`;
          card.querySelector<HTMLButtonElement>("#makeVideo")!.onclick = startRecording;
        }
      };

      const startRecording = async () => {
        if (!canRecordVideo()) {
          renderVideoCard("error", {
            error: T("Video recording is not supported here"),
          });
          return;
        }
        videoJob?.abort();
        if (videoResult) {
          URL.revokeObjectURL(videoResult.url);
          videoResult = undefined;
        }
        const job = new AbortController();
        videoJob = job;
        renderVideoCard("recording", {
          ratio: 0.02,
          stage: T("Preparing photos…"),
        });
        try {
          await pending;
          const res = await recordFinaleVideo(
            { ...g, musicUrl: g.musicUrl || "" },
            photos,
            images,
            src,
            media,
            (p) => {
              if (!job.signal.aborted) renderVideoCard("recording", p);
            },
            job.signal,
          );
          if (job.signal.aborted || cancelled) {
            URL.revokeObjectURL(res.url);
            return;
          }
          videoResult = res;
          renderVideoCard("ready");
        } catch (err) {
          if ((err as Error)?.name === "AbortError" || cancelled) return;
          renderVideoCard("error", {
            error: (err as Error)?.message || T("Could not create video"),
          });
        } finally {
          if (videoJob === job) videoJob = undefined;
        }
      };

      if (videoResult) renderVideoCard("ready");
      else renderVideoCard("idle");
    }
  }
  advance(0);
  return () => {
    cancelled = true;
    videoJob?.abort();
    if (videoResult) URL.revokeObjectURL(videoResult.url);
    cancelAnimationFrame(landscape);
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    flyover(null);
  };
}
