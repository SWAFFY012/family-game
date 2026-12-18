import { test } from "node:test";
import assert from "node:assert/strict";
globalThis.innerWidth = 394;
globalThis.innerHeight = 852;
let flowers = [],
  ripples = [],
  steps = [],
  layer = [];
const ctx = {
  createRadialGradient() {
    return { addColorStop() {} };
  },
  scale() {},
  translate() {},
  save() {},
  restore() {},
  fillText() {},
  fillRect(x, y, w, h) {
    if (this.fillStyle === "#235e47") {
      flowers.push([x, y]);
      layer.push("flower");
    }
    if (this.fillStyle === "#c7fcff") ripples.push([x, y]);
    if (this.fillStyle === "#526994") steps.push([x, y]);
    if (this.fillStyle === "#246052") layer.push("tree");
  },
};
globalThis.document = {
  querySelector() {
    return {
      getContext() {
        return ctx;
      },
    };
  },
};
const world = await import("./world.ts");
const family = [
  {
    name: "Sam",
    role: "Friend",
    hair: "#806750",
    skin: "#e6ab83",
    style: "Short",
    coat: "#087299",
  },
];
function draw(month, time) {
  world.reset(1, month);
  flowers = [];
  ripples = [];
  layer = [];
  world.render(time, family, "map", [], "Clear");
  return {
    flowers: flowers.filter(([, y]) => y >= 1340 && y <= 1450),
    ripples,
  };
}
test("the same flowers stay on dry land when travelling from August to September", () => {
  const first = draw(7, 1000),
    next = draw(8, 1500);
  assert.ok(first.flowers.length);
  assert.deepEqual(first.flowers, next.flowers);
  for (const [x, y] of next.flowers)
    assert.ok(Math.abs(y - 1342 - 4 * Math.sin(x * 0.06)) > 19);
  assert.ok(next.ripples.length);
  assert.notDeepEqual(first.ripples, next.ripples);
  assert.ok(
    layer.lastIndexOf("flower") < layer.indexOf("tree"),
    "flowers must render below the trees",
  );
});
test("winter footsteps appear after moving and fade away", () => {
  draw(0, 2000);
  steps = [];
  world.visit(1, () => {});
  for (let t = 2050; t < 4050; t += 50)
    world.render(t, family, "map", [], "Clear");
  assert.ok(steps.length);
  steps = [];
  world.render(15000, family, "map", [], "Clear");
  assert.equal(steps.length, 0);
});

test("every photo has a distinct position in the finale, including large albums", async () => {
  const { layout } = await import("./layout.ts");
  for (const shape of ["Heart", "Star", "Tree"]) {
    for (const n of [1, 26, 33, 64, 200, 1000]) {
      const tiles = layout(shape, n);
      assert.equal(tiles.length, Math.max(26, n));
      assert.equal(
        new Set(tiles.map((t) => [t.x, t.y].join())).size,
        tiles.length,
      );
      for (const { x, y, size } of tiles)
        assert.ok(
          size > 0 &&
            Math.max(Math.abs(x), Math.abs(y)) * 2.15 + size * 1.6 < 50,
        );
    }
  }
});
