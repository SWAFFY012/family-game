import "@fontsource/press-start-2p/latin-400.css";
import { scenes } from "./scenery";
import "./style.css";
import { T, tr, setLanguage, localize } from "./language";
import { styles, tones, outfit } from "./wardrobe";
import { navigation, minimap } from "./navigation";
import { runFinale } from "./ending";
import { details, chooseCustom } from "./audio";

import * as world from "./world";
import { legacy } from "./legacy";
import {
  play,
  tracks,
  track,
  playing,
  choose,
  toggle,
  volume,
  chime,
  thunder,
} from "./audio";
const { months } = world;
type Photo = {
  only?: boolean;
  chosen?: boolean;
  id: string;
  month: number;
  day: number;
  caption: string;
};
type Gift = {
  center?: string;
  still?: string;
  heroes: world.Hero[];
  year: number;
  photos: Photo[];
  message: string;
  shape: string;
  music: string;
  bg: string;
  cover: string;
  track: string;
};
const roles = [
  "Mom",
  "Dad",
  "Me",
  "Grandma",
  "Grandpa",
  "Brother",
  "Sister",
  "Friend",
  "Best friend",
  "Girlfriend",
];
function hero(i: number) {
  return {
    name: "",
    role: roles[i],
    skin: "#ffc399",
    hair: ["#713939", "#4b2d42", "#a3522e", "#fff4d8", "#c0b9ca"][i % 5],
    coat: ["#ef494d", "#3479ce", "#1cae98", "#aa53a3", "#e18329"][i % 5],
    style: ["Long", "Beanie", "Beanie", "Glasses", "Glasses"][i % 5],
  };
}
function empty(): Gift {
  return {
    heroes: roles.slice(0, 5).map((_, i) => hero(i)),
    year: new Date().getFullYear(),
    photos: [],
    message: "Happy New Year!",
    shape: "Heart",
    music: "Jingle Bells",
    bg: "Night",
    cover: "",
    track: "",
  };
}
let gift = empty(),
  exists = false,
  link = "",
  key = new URLSearchParams(location.search).get("gift") || "",
  version = 0;
let mode = "home",
  tab = 0,
  month = 0,
  day = 1,
  selected: number[] = [],
  weather = "Seasonal",
  preview = false,
  done: number[] = [],
  seen: string[] = [],
  progress = "",
  generation = 0;
const $ = <T extends HTMLElement = HTMLElement>(s: string) =>
  document.querySelector<T>(s)!;
const root = $("main");
const esc = (v: string) =>
  v.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const btn = (a: string, t: string, cl = "", attrs = "") =>
  `<button data-a="${a}" class="${cl}" ${attrs}>${t}</button>`;
const opt = (arr: (string | number)[], v: string | number) =>
  arr
    .map(
      (a) =>
        `<option value="${esc(String(a))}" ${a === v ? "selected" : ""}>${a}</option>`,
    )
    .join("");
const days = (m: number) => new Date(gift.year, m + 1, 0).getDate();
const media = (id: string) =>
  "/api/media/" +
  encodeURIComponent(id) +
  (key ? "?key=" + encodeURIComponent(key) : "");
let timeout = 0;
function toast(s: string) {
  $("aside").textContent = T(s);
  clearTimeout(timeout);
  timeout = window.setTimeout(() => ($("aside").textContent = ""), 3500);
}
let revision = "new";
async function api(path: string, data?: unknown) {
  const res = await fetch(
    "/api/" + path,
    data === undefined
      ? {}
      : {
          method: "POST",
          headers: { "X-Game": "1", "X-Draft": revision },
          body: data instanceof Blob ? data : JSON.stringify(data),
        },
  );
  if (!res.headers.get("content-type")?.includes("application/json"))
    throw Error(
      res.status === 413
        ? "File too large"
        : "Game service unavailable. Please try again.",
    );
  const json = await res.json();
  revision = res.headers.get("x-draft") || revision;
  if (!res.ok) throw Error(json.error || "Server error");
  return json;
}
function error(e: unknown) {
  toast(e instanceof Error ? e.message : "Could not save");
}
let dirty = false,
  saving: Promise<void> | undefined,
  timer = 0,
  uploading = false;
function status(t: string) {
  if ($("#status")) $("#status").textContent = T(t);
}
function change() {
  dirty = true;
  status("Saving…");
  clearTimeout(timer);
  timer = window.setTimeout(() => save().catch(error), 450);
}
async function save(): Promise<void> {
  clearTimeout(timer);
  if (saving) {
    await saving;
    if (dirty) return save();
    return;
  }
  if (!dirty) return;
  dirty = false;
  saving = api("save", gift)
    .then(() => {
      exists = true;
      status(dirty ? "Saving…" : "Saved");
    })
    .catch((e) => {
      dirty = true;
      status("Retry save");
      throw e;
    })
    .finally(() => (saving = undefined));
  await saving;
  if (dirty) return save();
}
window.onbeforeunload = (e) => {
  if (dirty || saving || uploading) e.preventDefault();
};
function show(html: string) {
  generation++;
  root.innerHTML = html;
  localize(root);
  $("#language").hidden =
    !["home", "edit", "map", "calendar", "viewer", "list"].includes(mode) ||
    !!world.placement();
  $("#language").textContent = tr ? "EN" : "TR";
  $("#language").title = tr ? "English" : "Türkçe";
}
function panel(html: string) {
  show(
    '<div class="shade"><section class="panel">' + html + "</section></div>",
  );
}
const icon = (path: string) =>
  '<svg viewBox="0 0 24 24"><path d="' + path + '"/></svg>';
const climates = [
  ["Seasonal", "Follow the seasons along the trail"],
  ["Light drizzle", "Fine drops in the evening air"],
  ["Rain", "Steady rain under the streetlights"],
  ["Thunderstorm", "Heavy rain and distant flashes"],
  ["Snow", "Snowflakes drifting in the wind"],
  ["Autumn leaves", "Falling leaves and warmer colors"],
  ["Clear", "Open skies, no precipitation"],
];
const seasons = ["Winter", "Spring", "Summer", "Autumn"];
let season = Math.max(0, seasons.indexOf(localStorage.season));
const currentTrack = () => tracks[track] || "My MP3";
function musicChoices() {
  const list = tracks.map((name, i) => [name, details[i]]);
  if (gift.track) list.push(["My MP3", "Uploaded song"]);
  return list;
}
const cloud = icon("M2 12h3V9h3V6h8v3h3v3h3v7H2zM3 5h3v3H3z");
const note = icon("M8 5h12v13h-2v2h-5v-5h5V9h-8v10H8v2H3v-6h5z");
function controls() {
  return `<div class="tools">
${mode === "home" ? btn("season", icon("M9 2h5v3h-5zM4 6h3v3H4zm13 0h3v3h-3zM7 10h10v7H7zm-5 1h3v3H2zm17 0h3v3h-3zM10 19h4v3h-4z") + "<span>Season</span><small>" + seasons[season] + "</small>", "", 'aria-haspopup="true"') : ""}
${btn("weather", cloud + "<span>Weather</span><small>" + weather + "</small>", "", "aria-haspopup=true")}
${btn("music", note + "<span>Music</span><small>" + currentTrack() + "</small>", "", "aria-haspopup=true")}
${mode === "map" ? `<label class="mapVolume">${icon("M3 9h4l5-5v16l-5-5H3zM15 8l4 4-4 4z")}<input type="range" min="0" max="1" step=".01" aria-label="${T("Volume")}" value="${volume()}"></label>` : ""}
</div>`;
}
function chooser(kind: string) {
  const last = $(".chooser")?.dataset.kind;
  $(".chooser")?.remove();
  if (last === kind) return;
  const climate = kind === "weather",
    isSeason = kind === "season",
    values = climate
      ? climates
      : isSeason
        ? seasons.map((x) => [x, "Title scene"])
        : musicChoices();
  const picked = climate
    ? weather
    : isSeason
      ? seasons[season]
      : currentTrack();
  const anchor = $('[data-a="' + kind + '"]').getBoundingClientRect();
  const left = Math.max(
    170,
    Math.min(innerWidth - 170, anchor.x + anchor.width / 2),
  );
  root.insertAdjacentHTML(
    "beforeend",
    `<section class="chooser" data-kind="${kind}" style="left:${innerWidth < 350 ? innerWidth / 2 : left}px;bottom:${innerHeight - anchor.top + 8}px;max-height:${anchor.top - 16}px"><header>${kind}<small>${climate ? "across the whole map" : isSeason ? "Home screen" : "original soundtrack"}</small></header>
 ${values.map(([name, desc], i) => btn((climate ? "climate:" : isSeason ? "seasonpick:" : "track:") + i, `<b>${name}</b><small>${desc}</small>`, picked === name ? "picked" : "", 'aria-pressed="' + (picked === name) + '"')).join("")}
 ${climate || isSeason || mode === "map" ? "" : `<label class="volume">Volume <input type=range aria-label="Volume" min=0 max=1 step=.01 value="${volume()}"></label>`}</section>`,
  );
  localize($(".chooser"));
}
function refreshControls() {
  if (mode === "home") home();
  else hud();
}
function home() {
  mode = "home";
  playIfStarted();
  const start = btn(
    "start",
    icon("M5 3v18l16-9z") + (tr ? "Oyna" : "Play"),
    "gold",
  );
  show(`<h1 class="yearLogo" translate="no"><span>OUR YEAR</span></h1><div class="title"><div class="subtitle">${key ? "A gift from your family" : "A walk through your family memories"} · <strong>${gift.year}</strong></div>
 ${key ? "" : exists ? "<small>Draft saved</small>" : btn("recover", "Restore with a key", "link")}</div>
 <div class="homeDock">${controls()}<div class="player">
 <div class="transport">${btn("toggle", playing() ? "Ⅱ" : "▶", "gold", 'aria-label="Play or pause"')}${btn("skip", icon("M4 5v14l11-7zM16 5h3v14h-3z"), "", 'aria-label="Next track"')}<div><b>${currentTrack()}</b><small>Our Year · Original soundtrack</small></div>
 <input type="range" min="0" max="1" step=".01" aria-label="Volume" value="${volume()}"></div>
 </div></div>
 <div class="launch">${start}${key ? "" : btn("edit", '<span aria-hidden="true">🎨</span><span>Characteristics</span>') + btn("photos", '<span aria-hidden="true">📷</span><span>Monthly photos</span>')}</div>`);
}
let started = false;
function playIfStarted() {
  if (started) play();
}
const tabs = ["Family", "Calendar", "Finale", "Share"];
const input = (id: string, v: string, n = 60) =>
  `<input type="text" data-field="${id}" value="${esc(v)}" maxlength="${n}" placeholder="${n === 500 ? "Caption" : "Name"}">`;
const file = (id: string, t: string) =>
  `<label class="file">${t}<input id="${id}" type=file accept="${id === "track" ? "audio/mpeg" : "image/png,image/jpeg,image/webp"}" ${["photos", "extras"].includes(id) ? "multiple" : ""}></label>`;
function editor() {
  if (day > days(month)) day = 1;
  mode = "edit";
  playIfStarted();
  let block = "";
  if (tab === 0)
    block =
      `<div class="bar"><h3>Who's coming along? · ${gift.heroes.length}/10</h3>${gift.heroes.length < 10 ? btn("add", "+ Add character", "gold") : ""}</div>
<small>Choose a role or type your own.</small>
<datalist id="roles">${opt(roles.map(T), "")}</datalist>` +
      gift.heroes
        .map(
          (
            p,
            i,
          ) => `<div class="hero"><img class="avatar" src="${world.portrait(p)}"><div class="identity"><div class="row">
${input("name:" + i, p.name)}<input type=text data-field="role:${i}" value="${esc(roles.includes(p.role) ? T(p.role) : p.role)}" list="roles" maxlength=60 placeholder="Role">
${gift.heroes.length > 1 ? btn("remove:" + i, "×", "", 'aria-label="Remove character"') : ""}
</div><div class="wardrobe">
${Object.entries(styles)
  .map(
    ([field, options], j) =>
      `<label>${["Hair", "Hat", "Eyewear", "Extra"][j]}<select data-field="${field}:${i}">${opt(options, outfit(p.style)[field as keyof typeof styles])}</select></label>`,
  )
  .join("")}</div>
<div class="row colors">${(["coat", "hair", "skin", "accent"] as const).map((f, j) => `<label>${["Coat", "Hair", "Skin", "Accent"][j]}<input type=color data-field="${f}:${i}" value="${f === "accent" ? outfit(p.style).accent : p[f]}"></label>`).join("")}
<div class="tones">${tones.map((tone, k) => btn("tone:" + i + ":" + k, "", "", "style='background:" + tone + "' aria-label='" + T("Skin") + " " + (k + 1) + "'")).join("")}</div></div></div></div>`,
        )
        .join("");
  if (tab === 1) {
    const files = gift.photos
      .map((p, i) =>
        !p.only && p.month === month && p.day === day
          ? `<div class="photo row"><a href="${media(p.id)}" target="_blank" rel="noopener"><img src="${media(p.id)}"></a><select title="Move to day" data-field="date:${i}">${opt(
              Array.from({ length: days(month) }, (_, i) => i + 1),
              p.day,
            )}</select>${input("caption:" + i, p.caption, 500)}${btn("erase:" + i, "×")}</div>`
          : "",
      )
      .join("");
    block = `<div class="months">${months.map((m, i) => btn("month:" + i, m.slice(0, 3), i === month ? "active" : "")).join("")}</div>
    <div class="bar"><h3>${months[month]}</h3><select data-field="year">${opt(
      Array.from({ length: 201 }, (_, i) => 1900 + i),
      gift.year,
    )}</select></div>
    ${grid(true)}
    <div class="bar"><b>${new Date(gift.year, month, day).toLocaleDateString(tr ? "tr-TR" : "en", { day: "numeric", month: "long" })}</b>${file("photos", "+ Add photos")}</div>
    ${files}<p><small>Choose a day to add photos · JPG, PNG, WebP · ${location.hostname.endsWith(".vercel.app") ? 4 : 8} MB after compression · 300 MB per game · ${gift.photos.length} of 1000</small></p>`;
  }
  if (tab === 2)
    block = `<div class="bar"><h3>Finale photos</h3>${file("extras", "+ Upload for finale")}</div>
<div class="bar"><small>${gift.photos.some((p) => p.chosen) ? (tr ? "Seçilen" : "Selected") + " · " + gift.photos.filter((p) => p.chosen).length : gift.photos.some((p) => !p.only) ? T("Automatic · shuffled calendar photos") : T("No photos yet · landscape samples")}</small>${btn("autoPics", "Automatic")}</div>
<div class="finalPics">${gift.photos.map((p, i) => `<div>${btn("choosePic:" + i, '<img loading="lazy" src="' + media(p.id) + '"><small>' + (p.only ? T("Finale") : months[p.month].slice(0, 3) + " " + p.day) + "</small>", "", 'aria-pressed="' + !!p.chosen + '"')}${p.only ? btn("erase:" + i, "×") : ""}</div>`).join("")}</div>
<label>Center text ${input("center", gift.center || "", 48)}</label>
<h3>Your message</h3><textarea data-field="message" maxlength="4000">${esc(gift.message === "Happy New Year!" ? T(gift.message) : gift.message)}</textarea>
<div class="row">Shape <select data-field="shape">${opt(["Heart", "Tree", "Star"], gift.shape)}</select>
Background <select data-field="bg">${opt(["Night", "Sunset", "Aurora", ...scenes], gift.bg)}</select>
<select data-field="still">${opt(["Animated", "Still"], gift.still || "Animated")}</select> Music <select data-field="music">${opt(tracks, gift.music)}</select></div>
<div class="block row">${gift.cover ? '<img width="60" src="' + media(gift.cover) + '">' + btn("nocover", "Remove background") : file("cover", "Upload background")}${gift.track ? btn("playcustom", "Play MP3") + btn("notrack", "Remove MP3") : file("track", location.hostname.endsWith(".vercel.app") ? "Upload MP3 up to 4 MB" : "Upload MP3 up to 15 MB")}<small>Uploaded files replace the defaults.</small></div>${btn("final", "Preview finale", "gold")}`;
  if (tab === 3)
    block = `<h3>Your family gift</h3><p>Anyone with the link can see the published photos. Only you can see your draft. Local links work on this computer only.</p>
${link ? `<input id="link" readonly value="${location.origin}/?gift=${encodeURIComponent(link)}"><p>${btn("copy", "Copy link")} ${btn("revoke", "Revoke link")}</p><p>Publishing an update resets guest progress.</p>` : ""}
${btn("publish", link ? "Update gift" : "Create link", "gold")}
<div class="block"><h3>Creator access</h3><p>Keep your recovery key private. You’ll need it if you clear cookies. A new key replaces the previous one.</p><div class="row">${btn("key", "Download new key")}${btn("delete", "Delete game", "danger")}</div></div>`;
  panel(
    `<div class="bar"><h2>${tab === 1 ? "Monthly photos" : "Characteristics"}</h2>${btn("save", dirty || saving ? "Save" : "Saved", "link", 'id="status"')}${btn("preview", "▶ Preview")}${btn("home", "×")}</div>${tab === 1 ? "" : `<nav>${tabs.map((t, i) => (i === 1 ? "" : btn("tab:" + i, t, i === tab ? "active" : ""))).join("")}</nav>`}${block}`,
  );
}
async function upload(file: File, a: string) {
  let blob: Blob = file;
  if (a !== "track") {
    const pic = await createImageBitmap(file),
      c = document.createElement("canvas"),
      s = Math.min(1, 1600 / Math.max(pic.width, pic.height));
    c.width = Math.max(1, pic.width * s);
    c.height = Math.max(1, pic.height * s);
    c.getContext("2d")!.drawImage(pic, 0, 0, c.width, c.height);
    pic.close();
    blob = await new Promise<Blob>((ok, no) =>
      c.toBlob(
        (b) => (b ? ok(b) : no(Error("Could not compress photo"))),
        "image/jpeg",
        0.87,
      ),
    );
  }
  if (location.hostname.endsWith(".vercel.app") && blob.size > 4 * 1024 * 1024)
    throw Error("Maximum file size is 4 MB");
  return (await api("upload", blob)).id;
}
root.oninput = (e) => {
  const el = e.target as HTMLInputElement;
  if (el.type === "range") {
    volume(+el.value);
    root
      .querySelectorAll<HTMLInputElement>("input[type=range]")
      .forEach((v) => (v.value = el.value));
    return;
  }
  if (!el.dataset.field) return;
  const [f, n] = el.dataset.field.split(":"),
    v = el.value,
    i = +n;
  if (f === "year") {
    if (
      gift.photos.some((p) => p.month === 1 && p.day === 29) &&
      new Date(+v, 2, 0).getDate() < 29
    ) {
      toast("Move photos from February 29 first");
      editor();
      return;
    }
    gift.year = +v;
    day = 1;
    editor();
  } else if (f === "date") {
    gift.photos[i].day = day = +v;
    editor();
  } else if (f === "caption") gift.photos[i].caption = v;
  else if (n) {
    const p = gift.heroes[i];
    if (Object.hasOwn(styles, f) || f === "accent")
      p.style = Object.values({ ...outfit(p.style), [f]: v }).join("|");
    else if (f === "role") p.role = roles.find((role) => T(role) === v) || v;
    else p[f as keyof world.Hero] = v;
    el.closest(".hero")!.querySelector("img")!.src = world.portrait(
      gift.heroes[i],
    );
  } else Object.assign(gift, { [f]: v });
  change();
};
root.onchange = async (e) => {
  let el = e.target as HTMLInputElement;
  if (!el.files?.length || uploading) return;
  uploading = true;
  $(".panel").inert = true;
  try {
    await save();
    for (const file of Array.from(el.files)) {
      if (["photos", "extras"].includes(el.id) && gift.photos.length >= 1000)
        throw Error("You’ve reached the 1,000 photo limit");
      status("Uploading…");
      clearTimeout(timer);
      let id = await upload(file, el.id);
      if (el.id === "photos") gift.photos.push({ id, month, day, caption: "" });
      else if (el.id === "extras")
        gift.photos.push({
          id,
          month: 0,
          day: 1,
          caption: "",
          only: true,
          chosen: true,
        });
      else if (el.id === "cover") gift.cover = id;
      else gift.track = id;
      change();
    }
    await save();
  } catch (e) {
    error(e);
    if (dirty) change();
  } finally {
    uploading = false;
    editor();
  }
};
let previewEnd = false;
function photos() {
  return gift.photos.filter((p) => !p.only);
}
function src(id: string) {
  return media(id);
}
function begin(isPreview = false) {
  preview = isPreview;
  previewEnd = false;
  started = true;
  play();
  progress = key
    ? "gift-" + key + "-" + version
    : preview
      ? ""
      : "year-play-" + gift.year;
  let p = JSON.parse(localStorage.getItem(progress) || "{}");
  done = p.done || [];
  seen = p.seen || [];
  month =
    done.length === 12 ? 11 : months.findIndex((_, i) => !done.includes(i));
  selected = gift.heroes.map((_, i) => i);
  world.reset(selected.length, month);
  hud();
}
function persist() {
  if (progress) localStorage.setItem(progress, JSON.stringify({ done, seen }));
}
let drawMini: (() => void) | undefined;
function inventory(snow: boolean) {
  const amount = snow ? world.balls() : world.logs();
  const card = (action: string, label: string, sprite: string, cost: number) =>
    btn(
      action,
      `<img alt="" src="${world.rewardSprite(sprite)}"><span>${T(label)}</span>${snow ? `<b>❄ ${cost}</b>` : ""}`,
      "",
      amount < cost ? "disabled" : "",
    );
  root.insertAdjacentHTML(
    "beforeend",
    `<dialog class="snowMenu"><h2>${T(snow ? "Snowballs" : "Wood")} · ${amount}</h2><div>${snow ? `${card("makeSnow", "Snowman", "snow", world.costs.Snowman)}${card("igloo", "Igloo", "Igloo", world.costs.Igloo)}` : `${card("build", "Cabin · 10 wood", "Cabin", world.costs.Cabin)}${card("fire", "Campfire · 3 wood", "fire", world.costs.Campfire)}`}</div>${snow ? btn("aim", T("Throw a snowball"), "gold", amount ? "" : "disabled") : `<p>${T("Tap a tree → Chop → +3 wood")}</p>`}${btn("closeSnow", T("Cancel"))}</dialog>`,
  );
  const dialog = $<HTMLDialogElement>(".snowMenu");
  dialog.onclose = () => dialog.remove();
  dialog.showModal();
}
function reward(snow: boolean) {
  const flag = "our-year-found-" + (snow ? "snow" : "wood");
  if (sessionStorage.getItem(flag)) return;
  const sprite = (name: string) =>
    `<img alt="" src="${world.rewardSprite(name)}">`;
  const hero = (i: number) =>
    `<img alt="" src="${world.portrait(gift.heroes[i])}">`;
  const demo = snow
    ? `<div class="snowDemo">${hero(selected[0])}<i></i>${gift.heroes.length > 1 ? hero((selected[0] + 1) % gift.heroes.length) : sprite("tree")}</div>`
    : `<div class="woodDemo">${sprite("Cabin")}${sprite("fire")}</div>`;
  root.insertAdjacentHTML(
    "beforeend",
    `<dialog class="reward ${snow ? "frost" : "amber"}"><div class="rewardBody">
 <div class="findIcon">${sprite(snow ? "balls" : "logs")}</div>
 <h2>${T(snow ? "You found snowballs!" : "You found wood!")}</h2>
 <strong>+3 ${T(snow ? "Snowballs" : "Wood")}</strong>
 ${demo}
 <p>${T(snow ? "Select your throwers and tap another hero. With All, everyone else throws at them. Tap Snowballs to aim at scenery." : "Tap Wood to build a cabin for 10 wood or light a campfire for 3.")}</p>
 ${snow ? `<p>${T("Build a snowman for 3 snowballs or an igloo for 10.")}</p>` : ""}
 ${btn("closeReward", T("Got it"), "gold")}
 </div></dialog>`,
  );
  const dialog = $<HTMLDialogElement>(".reward");
  dialog.onclose = () => dialog.remove();
  dialog.showModal();
  sessionStorage.setItem(flag, "1");
}
function hud() {
  world.cancel();
  mode = "map";
  show(`${btn("exit", "‹ Exit", "corner")}<div class="hud">${btn("list", "Months " + done.length + "/12")}</div>
<canvas id="mini" width="200" height="200" aria-label="Map"></canvas><button id="chop" hidden data-a="chop">Chop</button><div class="dock gameDock">${controls()}<div class="row portraits">${btn("all", "All", selected.length === gift.heroes.length ? "active" : "")}${gift.heroes.map((p, i) => btn("pick:" + i, `<img class="mini" src="${world.portrait(p)}">` + `<span translate=no>${esc(p.name || (roles.includes(p.role) ? T(p.role) : p.role) || String(i + 1))}</span>`, selected.includes(i) ? "active" : "", 'title="' + esc(p.name || p.role) + '"')).join("")}</div>
<div class="resources"><button data-a="wood" class="woodCount"><img alt="" src="${world.rewardSprite("logs")}"><span>${T("Wood")} · <b id="wood">${world.logs()}</b></span></button><button data-a="snow" class="snowCount"><img alt="" src="${world.rewardSprite("balls")}"><span>${T("Snowballs")} · <b>${world.balls()}</b></span></button></div>
<div class="row travel">${btn("prev", "◀")}${btn("next", done.length === 12 ? "Finale" : "Open · " + months[month], "gold", 'id="next"')}${btn("forward", "▶")}</div></div>`);
  drawMini = minimap(done);
}
function visit(i: number) {
  month = i;
  hud();
  world.visit(i, () => {
    if (mode === "map") calendar();
  });
}
navigation($("canvas"), () => mode === "map", visit);
function album() {
  return photos()
    .filter((p) => p.month === month)
    .sort((a, b) => a.day - b.day);
}
function grid(edit = false) {
  const list = edit ? photos().filter((p) => p.month === month) : album();
  const blank = (new Date(gift.year, month, 1).getDay() + 6) % 7;
  return `<div class="calendar">${"Mon Tue Wed Thu Fri Sat Sun"
    .split(" ")
    .map((d) => "<b>" + d + "</b>")
    .join("")}${"<i></i>".repeat(blank)}
 ${Array.from({ length: days(month) }, (_, i) => {
   const d = i + 1,
     items = list.filter((p) => p.day === d),
     first = items[0];
   const read = !edit && first && items.every((p) => seen.includes(p.id));
   const content = `${first ? `<img alt="" src="${edit ? media(first.id) : src(first.id)}">` : ""}<span>${d}</span>${items.length > 1 ? `<em>×${items.length}</em>` : ""}${read ? "<strong>✓</strong>" : ""}`;
   if (!edit && !first) return '<div class="cell">' + content + "</div>";
   return btn(
     edit
       ? "datepick:" + d
       : "view:" +
           list.indexOf(items.find((p) => !seen.includes(p.id)) || first),
     content,
     "cell " +
       (first ? "day " : "") +
       (edit && d === day ? "chosen " : "") +
       (read ? "read" : ""),
     'aria-label="' + d + " · photos " + items.length + '"',
   );
 }).join("")}</div>`;
}

function calendar() {
  mode = "calendar";
  let list = album(),
    count = list.filter((p) => seen.includes(p.id)).length;
  panel(`<div class="album"><div class="bar"><h2>${months[month]} <small>${gift.year}</small></h2>${btn("map", "Back to map")}</div>
  ${grid()}
  <div class="bar"><small>${list.length ? "Viewed " + count + " of " + list.length : "No photos this month"}</small>
${count === list.length ? btn("finish", "Finish month", "gold") : btn("view:" + list.findIndex((p) => !seen.includes(p.id)), "View photos", "gold")}</div></div>`);
}
let slide = 0;
function viewer(i: number) {
  mode = "viewer";
  slide = i;
  let list = album(),
    p = list[i];
  panel(`<div class="viewer"><div class="bar">${btn("calendar", "Calendar")}<b>${i + 1} / ${list.length}</b></div>
   <div class="postcard"><img src="${src(p.id)}"><section><p translate=no>${esc(p.caption)}</p><small>${new Date(gift.year, month, p.day).toLocaleDateString(tr ? "tr-TR" : "en", { dateStyle: "full" })}</small></section></div>
   <div class="bar">${i ? btn("view:" + (i - 1), "← Back") : ""}${i + 1 < list.length ? btn("view:" + (i + 1), "Next →", "gold") : btn("calendar", "Done", "gold")}</div></div>`);
  const pic = $<HTMLImageElement>(".viewer img");
  pic.onload = () => {
    if (pic.isConnected && !seen.includes(p.id)) {
      seen.push(p.id);
      persist();
    }
  };
  pic.onerror = () =>
    toast("Could not load photo. Check the link and your connection.");
  let start = 0;
  pic.ontouchstart = (e) => (start = e.touches[0].clientX);
  pic.ontouchend = (e) => {
    let dx = e.changedTouches[0].clientX - start;
    if (Math.abs(dx) > 45 && list[i - Math.sign(dx)]) viewer(i - Math.sign(dx));
  };
}
function fireworks() {
  let html = "";
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 20; j++) {
      let a = (j * Math.PI) / 10;
      html += `<i class="spark" style="left:${[15, 83, 45, 20, 78][i]}%;top:${[20, 40, 12, 65, 75][i]}%;background:${["gold", "pink", "aqua"][i % 3]};--x:${Math.cos(a) * 14}vmin;--y:${Math.sin(a) * 14}vmin;animation-delay:${i * 0.47}s"></i>`;
    }

  return html;
}
function celebrate() {
  mode = "celebration";
  chime();
  show(
    `<div class="celebration" role="status">${fireworks()}<div><small>${months[month]} · ${done.length} / 12</small><h2>Month complete!</h2></div></div>`,
  );
  const gen = generation;
  const next = () => {
    if (generation !== gen) return;
    if (done.length === 12) finale();
    else {
      month = months.findIndex((_, j) => !done.includes(j));
      hud();
    }
  };
  $(".celebration").onclick = next;
  window.setTimeout(next, 2200);
}
let endShow = () => {};
function finale() {
  endShow();
  mode = "final";
  const g = gift;
  if (previewEnd) world.reset(g.heroes.length, 11);
  play(tracks.indexOf(g.music), g.track ? media(g.track) : "");
  const list = gift.photos
    .slice()
    .sort((a, b) => a.month - b.month || a.day - b.day);
  const musicUrl = g.track
    ? media(g.track)
    : "/music/" + Math.max(0, tracks.indexOf(g.music)) + ".mp3";
  show('<section id="ending"></section>');
  endShow = runFinale(
    $("#ending"),
    { ...g, musicUrl },
    list,
    src,
    media,
    previewEnd,
    fireworks,
  );
}
window.addEventListener("resize", () => $(".chooser")?.remove());
let busy = false;
root.onclick = async (e) => {
  let el = (e.target as HTMLElement).closest("button");
  if (!el || busy || uploading) return;
  let [a, n] = (el.dataset.a || "").split(":"),
    i = +n;
  if (!["music", "weather", "season"].includes(a)) $(".chooser")?.remove();
  busy = true;
  started = true;
  try {
    switch (a) {
      case "start":
        begin();
        break;
      case "photos":
      case "edit":
        tab = a === "photos" ? 1 : 0;
        if (!exists) {
          dirty = true;
          await save();
        }
        editor();
        break;
      case "recover": {
        let v = prompt(T("Paste the key from your recovery file"));
        if (v) {
          await api("recover", { key: v.trim() });
          location.reload();
        }
        break;
      }
      case "home":
        await save();
        home();
        break;
      case "save":
        await save();
        break;
      case "tab":
        tab = i;
        editor();
        break;
      case "datepick":
        day = i;
        editor();
        break;
      case "month":
        month = i;
        day = 1;
        editor();
        break;
      case "add":
        gift.heroes.push(hero(gift.heroes.length));
        change();
        editor();
        $(".panel").scrollTop = 9999;
        break;
      case "remove":
        gift.heroes.splice(i, 1);
        change();
        editor();
        break;
      case "autoPics":
      case "choosePic": {
        const scroll = $(".panel").scrollTop,
          grid = $(".finalPics").scrollTop;
        if (a === "autoPics") gift.photos.forEach((p) => (p.chosen = false));
        else gift.photos[i].chosen = !gift.photos[i].chosen;
        change();
        editor();
        $(".panel").scrollTop = scroll;
        $(".finalPics").scrollTop = grid;
        break;
      }
      case "erase":
        gift.photos.splice(i, 1);
        change();
        editor();
        break;
      case "nocover":
        gift.cover = "";
        change();
        editor();
        break;
      case "playcustom":
        chooseCustom(media(gift.track));
        break;
      case "notrack":
        if (track === tracks.length) choose(0);
        gift.track = "";
        change();
        editor();
        break;
      case "publish":
        await save();
        link = (await api("publish", {})).link;
        editor();
        break;
      case "copy":
        await navigator.clipboard.writeText($<HTMLInputElement>("#link").value);
        toast("Link copied");
        break;
      case "revoke":
        await api("revoke", {});
        link = "";
        editor();
        break;
      case "delete":
        if (confirm(T("Delete your game, photos and link permanently?"))) {
          await save();
          await api("delete", {});
          location.reload();
        }
        break;
      case "key": {
        await save();
        let a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([(await api("key", {})).key]));
        a.download = "Our Year — private recovery key.txt";
        a.click();
        break;
      }
      case "preview":
        await save();
        day = 1;
        begin(true);
        break;
      case "exit":
        endShow();
        if (!key && preview) {
          day = 1;
          editor();
        } else home();
        break;
      case "map":
        hud();
        break;
      case "next":
        if (done.length === 12) finale();
        else visit(month);
        break;
      case "prev":
        visit((month + 11) % 12);
        break;
      case "forward":
        visit((month + 1) % 12);
        break;
      case "list":
        mode = "list";
        panel(
          "<h2>Your year</h2><nav>" +
            months
              .map((m, j) =>
                btn(
                  "visit:" + j,
                  m + (done.includes(j) ? " ✓" : ""),
                  j === month ? "gold" : "",
                ),
              )
              .join("") +
            "</nav>" +
            btn("map", "Back to map") +
            " " +
            btn("restart", "Start over"),
        );
        break;
      case "restart":
        if (confirm(T("Reset game progress?"))) {
          if (progress) localStorage.removeItem(progress);
          begin(preview);
        }
        break;
      case "visit":
        visit(i);
        break;
      case "pick":
        selected =
          selected.length === gift.heroes.length
            ? [i]
            : selected.includes(i)
              ? selected.filter((j) => j !== i)
              : [...selected, i];
        if (!selected.length) selected = [i];
        world.select(selected);
        hud();
        toast(
          selected
            .map((j) => gift.heroes[j].name || gift.heroes[j].role)
            .join(", "),
        );
        break;
      case "all":
        selected = gift.heroes.map((_, j) => j);
        world.select(selected);
        hud();
        break;
      case "tone": {
        const color = tones[Number(el.dataset.a!.split(":")[2])];
        const field = $<HTMLInputElement>('[data-field="skin:' + i + '"]');
        field.value = color;
        field.dispatchEvent(new Event("input", { bubbles: true }));
        break;
      }
      case "seasonpick":
        season = i;
        world.setSeason(i);
        localStorage.season = seasons[i];
        weather = "Seasonal";
        localStorage.weather = weather;
        home();
        break;
      case "season":
      case "weather":
      case "music":
        chooser(a);
        break;
      case "climate":
        weather = climates[i][0];
        localStorage.weather = weather;
        refreshControls();
        break;
      case "track":
        if (i === tracks.length && gift.track) chooseCustom(media(gift.track));
        else choose(i);
        refreshControls();
        break;
      case "toggle":
        toggle();
        break;
      case "skip":
        choose((track + 1) % tracks.length);
        refreshControls();
        break;
      case "help":
        toast("Tap a tree and walk up to it. Choose Chop for 3 wood.");
        break;
      case "chop":
        if (el.dataset.snow === "yes") {
          if (world.breakSnowman()) reward(true);
        } else if (world.chop(Number(el.dataset.tree))) reward(false);
        break;
      case "closeReward":
      case "closeSnow":
        el.closest("dialog")?.close();
        break;
      case "wood":
      case "snow":
        inventory(a === "snow");
        break;
      case "aim":
        if (world.aim())
          show(
            `<div class="hud"><button id="hint">Tap a target</button></div><div class="dock" id="aiming">${btn("map", "Cancel")}</div>`,
          );
        break;
      case "makeSnow":
      case "igloo":
      case "build":
      case "fire": {
        const type =
          a === "igloo"
            ? "Igloo"
            : a === "makeSnow"
              ? "Snowman"
              : a === "build"
                ? "Cabin"
                : "Campfire";
        toast("");
        if (!world.startBuild(type)) {
          toast("Tap a tree to walk over and collect wood");
          break;
        }
        show(
          `<div class="hud"><button id="hint">Pick a spot</button></div><div class="dock">${btn("map", "Cancel")}${btn("place", "Place", "gold", 'id="place" disabled')}</div>`,
        );
        break;
      }
      case "place":
        if (world.place()) hud();
        break;
      case "calendar":
        calendar();
        break;
      case "view":
        viewer(i);
        break;
      case "finish":
        if (!done.includes(month)) done.push(month);
        persist();
        celebrate();
        break;
      case "final":
        preview = true;
        previewEnd = true;
        finale();
        break;
      case "again":
        finale();
        break;
    }
  } catch (e) {
    error(e);
  } finally {
    busy = false;
  }
};
window.onkeydown = (e) => {
  if (e.key === "Escape" && $(".chooser")) {
    $(".chooser").remove();
    return;
  }
  if (e.key === "Escape" && (world.placement() || world.isAiming())) hud();
  if (mode === "viewer") {
    let i =
      slide + (e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0);
    if (i !== slide && album()[i]) viewer(i);
    if (e.key === "Escape") calendar();
  }
};
async function init() {
  if (climates.some(([x]) => x === localStorage.weather))
    weather = localStorage.weather;
  try {
    let data = await api(key ? "gift/" + encodeURIComponent(key) : "me");
    if (data.draft) {
      gift = data.draft;
      // Preserve names, captions and the author's message.
      const option = (v: string) => (Object.hasOwn(legacy, v) ? legacy[v] : v);
      for (const field of ["music", "shape", "bg"] as const)
        gift[field] = option(gift[field]);
      for (const p of gift.heroes) {
        p.style = option(p.style);
        if (roles.includes(option(p.role))) p.role = option(p.role);
      }
      exists = true;
      link = data.link;
      version = data.version;
    }
    home();
  } catch (e) {
    panel(
      "<h2>Game unavailable</h2><p>Check the link and your connection.</p>",
    );
    error(e);
  }
}
function updateLocale() {
  setLanguage(tr);
  world.setLocale(tr);
  document
    .querySelector("#sound")
    ?.setAttribute(
      "aria-label",
      T(localStorage.sound === "off" ? "Unmute" : "Mute"),
    );
}
$("#language").onclick = () => {
  if (uploading) return;
  setLanguage(!tr);
  updateLocale();
  if (mode === "edit") editor();
  else if (mode === "calendar") calendar();
  else if (mode === "viewer") viewer(slide);
  else if (mode === "list") {
    hud();
    $('[data-a="list"]').click();
  } else refreshControls();
};
updateLocale();
world.setSeason(season);
let last = 0;
function frame(t: number) {
  if (t - last > 32 && (mode !== "final" || $(".flyover"))) {
    last = t;
    world.render(
      t,
      gift.heroes,
      ["home", "edit"].includes(mode) ? "home" : "map",
      done,
      weather,
      thunder,
    );
    if ($("#aiming") && !world.isAiming()) hud();
    if ($("#mini")) drawMini?.();
    const stock = $(".snowCount b");
    if (stock && stock.textContent !== String(world.balls()))
      stock.textContent = String(world.balls());
    const chop = $<HTMLButtonElement>("#chop");
    if (chop) {
      const snow = world.snowSpot();
      const spot = snow ?? world.chopSpot();
      chop.hidden = !spot;
      if (spot) {
        chop.style.left = spot.left + "px";
        chop.style.top = spot.top + "px";
        chop.dataset.snow = snow ? "yes" : "no";
        chop.textContent = T(snow ? "Break" : "Chop");
        chop.dataset.tree = "id" in spot ? String(spot.id) : "";
      }
    }
    const place = $<HTMLButtonElement>("#place"),
      state = world.placement();
    if (place && state) {
      place.disabled = !state.ready;
      $("#hint").textContent = T(
        state.blocked
          ? "You can’t build here"
          : state.ready
            ? "Spot selected"
            : "Tap a green tile",
      );
    }
    let wood = $("#wood");
    if (wood && wood.textContent !== String(world.logs()))
      wood.textContent = String(world.logs());
  }
  requestAnimationFrame(frame);
}
init();
requestAnimationFrame(frame);
