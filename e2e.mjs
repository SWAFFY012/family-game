import { chromium } from "playwright-core";
import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
const dir = mkdtempSync(tmpdir() + "/year-");
const s = spawn(process.execPath, ["server.mjs"], {
  env: { ...process.env, PORT: "4378", DATA_DIR: dir },
  stdio: "inherit",
});
let b;
try {
  b = await chromium.launch({ channel: "chrome" });
  const errors = [];
  async function open(url, width, height) {
    const p = await b.newPage({
      hasTouch: width < 500,
      viewport: { width, height },
    });
    p.on("pageerror", (e) => {
      errors.push(e);
      console.log(e);
    });
    p.setDefaultTimeout(20000);
    await p.addInitScript(() => {
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        window.scoreLength = this.buffer.duration;
        window.scoreChannels = this.buffer.numberOfChannels;
        return start.apply(this, args);
      };
    });
    await p.goto(url);
    return p;
  }
  const a = await open("http://127.0.0.1:4378", 1360, 820);
  const shot = async (p, id) => {
    await p.waitForTimeout(500);
    await p.screenshot({ path: dir + "/" + id + ".png" });
    console.log(dir, id);
  };
  const click = (p, t) => p.getByText(t, { exact: true }).first().click();
  await shot(a, "home");
  await click(a, "TR");
  await click(a, "Aylık fotoğraflar");
  await a.getByText("Ocak", { exact: true }).waitFor();
  await click(a, "EN");
  await a.locator('[data-a="home"]').click();
  await click(a, "Characteristics");
  await click(a, "Family");
  await a.locator('[data-field="hat:0"]').selectOption("Headphones");
  await a.locator('[data-field="eyes:0"]').selectOption("Round");
  await a.getByText("Saved", { exact: true }).waitFor();
  await shot(a, "editor");
  await click(a, "Finale");
  execFileSync("ffmpeg", [
    "-loglevel",
    "error",
    "-f",
    "lavfi",
    "-i",
    "sine=frequency=440:duration=1",
    dir + "/tone.mp3",
  ]);
  await a.locator("#track").setInputFiles(dir + "/tone.mp3");
  await a.getByText("Remove MP3").waitFor();
  await a.locator('[data-a="home"]').click();
  await click(a, "Monthly photos");
  await a.locator('[data-a="month:1"]').click();
  await a.locator('[data-a="datepick:14"]').click();
  await a
    .locator("#photos")
    .setInputFiles([dir + "/home.png", dir + "/editor.png"]);
  await a.locator(".photo img").first().waitFor();
  await a.getByText("Saved", { exact: true }).waitFor();
  await a.reload();
  await click(a, "Monthly photos");
  await a.locator('[data-a="month:1"]').click();
  await a.locator(".calendar img").waitFor();
  await shot(a, "calendar-edit");
  await a.locator('[data-a="home"]').click();
  await click(a, "Characteristics");
  await click(a, "Share");
  await click(a, "Create link");
  const link = await a.locator("#link").inputValue();
  if (!process.env.FINALE_ONLY) {
    const g = await open(link, 393, 852);
    await shot(g, "guest");
    await g.locator('[data-a="season"]').click();
    await click(g, "Spring");
    await shot(g, "spring");
    await click(g, "Play");
    for (const [width, height] of [
      [1360, 820],
      [844, 390],
      [320, 680],
      [393, 852],
    ]) {
      await g.setViewportSize({ width, height });
      const dock = await g.locator(".gameDock").boundingBox();
      assert.ok(dock.height <= (width >= 1120 ? 100 : width <= 610 ? 165 : 138));
      const box = await g.locator("#mini").boundingBox();
      assert.ok(box.x <= 12 && height - box.y - box.height <= 12);
      if (width <= 610 && height > 530) {
        assert.ok(box.width >= 90);
        for (const row of await g
          .locator(".gameDock > .row:not(.portraits)")
          .all()) {
          const bounds = await row.boundingBox();
          assert.ok(bounds.x >= box.x + box.width);
        }
      }
      const overlaps = await g.locator(".gameDock button").evaluateAll(
        (buttons, r) =>
          buttons
            .map((button) => {
              const b = button.getBoundingClientRect();
              return b.left >= r.x + r.width || b.bottom <= r.y
                ? null
                : { text: button.textContent?.trim(), b, r };
            })
            .filter(Boolean),
        box,
      );
      assert.deepEqual(overlaps, [], `${width}x${height} overlap`);
    }
    await shot(g, "map");
    // Find the orange nose in the snowy field rather than assuming a fixed spawn.
    const nose = await g.locator("body > canvas").evaluate((canvas) => {
      const { width: w, height: h } = canvas;
      const data = canvas.getContext("2d").getImageData(0, 0, w, h).data;
      for (let y = Math.floor(h * 0.6); y < h * 0.76; y++)
        for (let x = 0; x < w * 0.25; x++) {
          const i = (y * w + x) * 4;
          if (data[i] === 238 && data[i + 1] === 121 && data[i + 2] === 56)
            return [(x * innerWidth) / w, (y * innerHeight) / h];
        }
    });
    assert.ok(nose);
    await g.touchscreen.tap(...nose);
    await click(g, "Break");
    await g.locator(".reward.frost").waitFor();
    await g.waitForTimeout(1700);
    await shot(g, "snowballs");
    await click(g, "Got it");
    await g.locator(".snowCount").click();
    await click(g, "Throw a snowball");
    await g.touchscreen.tap(130, 320);
    await g.locator(".snowCount").filter({ hasText: "2" }).waitFor();
    await g.locator('[data-a="exit"]').click();
    await click(g, "Play");
    const slider = g.locator(".mapVolume input");
    await slider.press("Home");
    await slider.press("ArrowRight");
    assert.equal(await g.evaluate(() => localStorage.volume), "0.01");
    await g.waitForFunction(
      () => window.scoreLength > 70 && window.scoreChannels === 2,
    );
    await g.mouse.move(186, 540);
    await g.mouse.down();
    await g.mouse.move(200, 265, { steps: 10 });
    await g.mouse.up();
    assert.ok(
      Number(await g.locator("#mini").getAttribute("data-camera")) > 0.01,
    );
    await g.locator("#mini").click({ position: { x: 40, y: 6 } });
    await g.waitForTimeout(500);
    const touch = await g.context().newCDPSession(g);
    for (const [type, y] of [
      ["touchStart", 520],
      ["touchMove", 290],
      ["touchEnd", 0],
    ]) {
      await touch.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: y ? [{ x: 180, y }] : [],
      });
    }
    await g.waitForFunction(
      () => Number(document.querySelector("#mini").dataset.camera) > 0.01,
    );
    await g.touchscreen.tap(
      ...(await g.locator("#mini").evaluate((el) => {
        const r = el.getBoundingClientRect();
        return [r.x + r.width / 2, r.y + 4];
      })),
    );
    await g.waitForTimeout(500);
    await g.getByTitle("Mom", { exact: true }).click();
    assert.equal(await g.locator("#chop:visible").count(), 0);
    await g.mouse.click(52, 365);
    await g.locator("#chop:visible").waitFor();
    await shot(g, "chop");
    await click(g, "Chop");
    await click(g, "Got it");
    await g.locator(".woodCount").filter({ hasText: "Wood · 3" }).waitFor();
    await g.locator(".woodCount").click();
    assert.ok(await g.getByRole("button", { name: "Cabin · 10 wood" }).isDisabled());
    await click(g, "Campfire · 3 wood");
    await g.mouse.click(196, 400);
    await g.locator("#place:disabled").waitFor();
    await shot(g, "blocked");
    for (let x = 55; x <= 350; x += 20) {
      await g.mouse.click(x, 515);
      await g.waitForTimeout(100);
      if (await g.locator("#place").isEnabled()) break;
    }
    await shot(g, "allowed");
    await click(g, "Place");
    await g.locator(".woodCount").filter({ hasText: "Wood · 0" }).waitFor();
    await g.mouse.click(350, 375);
    await g.locator("#chop:visible").waitFor();
    await click(g, "Chop");
    await g.locator(".woodCount").filter({ hasText: "Wood · 3" }).waitFor();
    await g.locator(".woodCount").click();
    await click(g, "Campfire · 3 wood");
    await click(g, "Cancel");
    await g.locator(".woodCount").filter({ hasText: "Wood · 3" }).waitFor();
    await g.locator(".woodCount").click();
    await click(g, "Campfire · 3 wood");
    await g.mouse.click(196, 400);
    await g.locator("#place:disabled").waitFor();
    await g.mouse.click(308, 295);
    await g.locator("#place:disabled").waitFor();
    await g.mouse.click(308, 242);
    await click(g, "Place");
    await g.locator(".woodCount").filter({ hasText: "Wood · 0" }).waitFor();
    await click(g, "All");
    await g.locator('[data-a="weather"]').click();
    await shot(g, "weather");
    assert.equal(await g.locator(".chooser button").count(), 7);
    await click(g, "Snow");
    await g.locator('[data-a="music"]').click();
    assert.ok((await g.locator(".chooser button").count()) >= 14);
    await click(g, "Jingle Bells");
    await g.waitForFunction(
      () => window.scoreLength > 60 && window.scoreLength < 64,
    );
    await g.locator('[data-a="music"]').click();
    await click(g, "Midnight Waltz");
    await g.locator('[data-a="music"]').getByText("Midnight Waltz").waitFor();
    await g.locator('[data-a="weather"]').click();
    await click(g, "Clear");
    for (let i = 0; i < 12; i++) {
      if (i === 8) await shot(g, "summer");
      await g.locator("#next").click();
      if (i === 1) {
        await g.locator(".calendar").waitFor();
        await shot(g, "february");
        assert.equal(
          await g.locator(".calendar .cell").count(),
          new Date(new Date().getFullYear(), 2, 0).getDate(),
        );
        await g.locator(".day img").first().click();
        await shot(g, "viewer");
        await click(g, "Next →");
        await g.locator(".viewer img").evaluate((img) => img.decode());
        await click(g, "Calendar");
      }
      await click(g, "Finish month");
      await g.getByText("Month complete!").waitFor();
      if (i === 8) await shot(g, "celebrate");
      await g.locator(".celebration").click();
    }
    await g.locator(".flyover").waitFor();
    await shot(g, "flyover");
    await g.waitForTimeout(3600);
    await shot(g, "flight");
    await g.locator(".mosaic").waitFor({ timeout: 18000 });
    await g.waitForTimeout(3000);
    assert.equal(
      new Set(
        await g
          .locator(".mosaic img")
          .evaluateAll((els) => els.map((e) => e.src)),
      ).size,
      2,
    );
    await shot(g, "heart");
    await g.locator(".letter").waitFor({ timeout: 14000 });
    await g.waitForTimeout(1200);
    await shot(g, "end");
    await g.getByText("Happy New Year!", { exact: true }).waitFor();
  }
  await click(a, "Finale");
  await a.locator("#extras").setInputFiles(dir + "/calendar-edit.png");
  await a.locator(".finalPics img").nth(2).waitFor();
  await a.locator('[data-a="choosePic:0"]').click();
  await a.locator('[data-field="center"]').fill("Family <3");
  await a.locator('[data-field="bg"]').selectOption("Winter lake");
  await a.getByText("Saved", { exact: true }).waitFor();
  await shot(a, "selection");
  await click(a, "Preview finale");
  await a.locator("#skip").click();
  await a.locator("#skip").click();
  await a.locator("#skip").click();
  await a.locator(".mosaic img").first().waitFor();
  await a.waitForTimeout(3000);
  assert.equal(await a.locator(".mosaic h2").textContent(), "Family <3");
  assert.equal(await a.locator(".landscape").count(), 1);
  assert.equal(
    await a
      .locator(".mosaic img")
      .evaluateAll((els) => new Set(els.map((e) => e.src)).size),
    2,
  );
  await shot(a, "winter");
  await a.locator("#skip").click();
  await a.locator("#makeVideo").waitFor();
  await shot(a, "finale-video");
  await click(a, "Editor");
  await a.setViewportSize({ width: 393, height: 852 });
  await click(a, "Family");
  await shot(a, "mobile-editor");

  await a.locator('[data-a="home"]').click();
  await shot(a, "mobile-home");
  await click(a, "Play");
  await a.locator("#next").click();
  assert.equal(await a.locator(".day img").count(), 0);
  await click(a, "Finish month");
  await a.reload();
  await click(a, "Play");
  await a.getByText("Months 1/12").waitFor();
  await a.locator("#next").click();
  await a.locator(".day img").first().waitFor();
  assert.deepEqual(errors, []);
} finally {
  await b?.close();
  s.kill();
}
