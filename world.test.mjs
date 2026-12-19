import { test } from "node:test";
import assert from "node:assert/strict";
globalThis.innerWidth = 394;
globalThis.innerHeight = 852;
let stumps = 0;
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
    if (this.fillStyle === "#955143") stumps++;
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

test("Chop follows the trunk during horizontal pan", () => {
  draw(0, 16000);
  world.point({ clientX: 52, clientY: 365 }, () => {});
  for (let t = 16050; t < 20000; t += 50)
    world.render(t, family, "map", [], "Clear");
  const spot = world.chopSpot();
  assert.ok(spot);
  world.pan(56, 0);
  assert.equal(Math.round(world.chopSpot().left - spot.left), 56);
  world.chop(spot.id);
  assert.equal(world.logs(), 3);
  assert.equal(world.startBuild("Cabin"), false);
  assert.ok(world.startBuild("Campfire"));
  world.cancel();
  world.render(20000, family, "map", [], "Clear");
  assert.equal(stumps, 0);
});

import { forest, terrain, rivers, bridge } from "./terrain.ts";
test("forest stays stable and clear of all four rivers on wider displays", () => {
  const small = forest(156),
    wide = forest(520);
  for (const key of ["trees", "bushes"]) {
    assert.deepEqual(wide[key].slice(0, small[key].length), small[key]);
    for (const p of wide[key])
      for (const y of rivers)
        assert.ok(p.y < y - 21 || p.y - (key === "trees" ? 62 : 13) > y + 18);
  }
});
test("walkers use every bridge in both directions", () => {
  const { trees, bushes } = forest(240);
  const map = terrain(240, trees, bushes, new Set(), []);
  for (const side of [-1, 1]) {
    let a = { x: 48, y: side === 1 ? 50 : 1900 };
    const goal = { x: 48, y: 1950 - a.y };
    const path = map.route(a, goal);
    assert.equal(path.at(-1).y, goal.y);
    const crossed = new Set();
    for (const b of path) {
      assert.ok(map.clear(a, b));
      for (const y of rivers)
        if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) {
          const x = a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y);
          assert.ok(Math.abs(x - bridge(y)) < 16);
          crossed.add(y);
        }
      a = b;
    }
    assert.equal(crossed.size, 4);
  }
});
test("routes detour around trunks, bushes and cabins, then reopen after cutting", () => {
  const a = { x: -60, y: 50 },
    b = { x: 38, y: 50 },
    p = { x: 0, y: 55 };
  for (const map of [
    terrain(156, [p], [], new Set(), []),
    terrain(156, [], [p], new Set(), []),
    terrain(156, [], [], new Set(), [{ ...p, type: "Cabin" }]),
  ]) {
    assert.equal(map.clear(a, b), false);
    const path = map.route(a, b);
    assert.ok(path.length > 1);
    let prev = a;
    for (const next of path) {
      assert.ok(map.clear(prev, next));
      prev = next;
    }
  }
  assert.deepEqual(terrain(156, [p], [], new Set([0]), []).route(a, b), [b]);
});

test("walkers detour around the original and additional snowmen", () => {
  const figures = [
    [-54, 91],
    [54, 266],
    [54, 2016],
    [61, 56],
    [-60, 205],
    [-55, 1986],
  ];
  const map = terrain(
    180,
    [],
    [],
    new Set(),
    [],
    figures.map(([x, y]) => ({ x, y })),
  );
  for (const [x, y] of figures) {
    const a = { x: x - 25, y: y - 12 },
      b = { x: x + 25, y: y - 12 };
    assert.equal(map.clear(a, b), false);
    let prev = a;
    for (const next of map.route(a, b)) {
      assert.ok(map.clear(prev, next));
      prev = next;
    }
    assert.deepEqual(prev, b);
  }
});

test("breaking a snowman awards three shots once and frees its footprint", () => {
  draw(0, 20000);
  const p = world.position().figures[0];
  world.point({ clientX: (99 + p.x) * 2, clientY: (188 + p.y) * 2 }, () => {});
  for (let now = 20050; now <= 25000; now += 50)
    world.render(now, family, "map", [], "Clear");
  const spot = world.snowSpot();
  assert.ok(spot);
  assert.equal(world.breakSnowman(), true);
  assert.equal(world.breakSnowman(), false);
  assert.equal(world.balls(), 3);
  assert.ok(world.startBuild("Snowman"));
  world.cancel();
  assert.equal(world.startBuild("Igloo"), false);
  assert.equal(world.aim(), true);
  world.point({ clientX: 300, clientY: 300 }, () => {});
  assert.equal(world.balls(), 2);
  assert.equal(world.startBuild("Snowman"), false);
  assert.equal(world.logs(), 0);
  world.reset(1, 0);
  assert.equal(world.balls(), 0);
  assert.equal(world.aim(), false);
});

test("map snowman returns after ten seconds, not before", () => {
  draw(0, 30000);
  const p = world.position().figures[0];
  world.point({ clientX: (99 + p.x) * 2, clientY: (188 + p.y) * 2 }, () => {});
  for (let now = 30050; now <= 35000; now += 50)
    world.render(now, family, "map", [], "Clear");
  const count = world.position().figures.length;
  assert.equal(world.breakSnowman(), true);
  world.render(44999, family, "map", [], "Clear");
  assert.equal(world.position().figures.length, count - 1);
  world.render(45001, family, "map", [], "Clear");
  assert.equal(world.position().figures.length, count);
});

test("collect from six snowmen and pay separately for an igloo and a snowman", () => {
  let now = 200000;
  draw(0, now);
  const clickAt = (x, y) => {
    const center = Math.min(1925, Math.max(0, y));
    world.seek(center / 1925);
    world.point(
      {
        clientX: (x + 99) * 2,
        clientY: (y - Math.round(center - 426 * 0.47)) * 2,
      },
      () => assert.fail("Unexpected month"),
    );
  };
  for (const { x, y } of [...world.position().figures]) {
    clickAt(x, y - 10);
    for (let i = 0; i < 2200 && !world.snowSpot(); i++)
      world.render((now += 50), family, "map", [], "Clear");
    assert.ok(world.breakSnowman(), JSON.stringify({ x, y }));
  }
  assert.equal(world.balls(), 18);
  assert.ok(world.startBuild("Igloo"));
  clickAt(0, 0);
  assert.equal(world.place(), false);
  assert.equal(world.balls(), 18);
  clickAt(60, -81);
  assert.ok(world.place());
  assert.equal(world.balls(), 8);
  assert.ok(world.startBuild("Snowman"));
  clickAt(-62, -45);
  assert.ok(world.place());
  assert.equal(world.balls(), 5);
  assert.equal(world.logs(), 0);
});

test("clicking another walker spends one snowball per selected thrower", () => {
  let now = 400000;
  const heroes = Array(5).fill(family[0]);
  world.reset(5, 0);
  const frame = () => world.render((now += 50), heroes, "map", [], "Clear");
  frame();
  const tap = (p) => {
    const s = world.position();
    world.point(
      {
        clientX: (p.x + Math.round(99 - 0.5 - s.horizontal)) * 2,
        clientY: (p.y - 12 - Math.round(s.center - 426 * 0.47)) * 2,
      },
      () => assert.fail(),
    );
  };
  tap(world.position().figures[0]);
  for (let j = 0; j < 100; j++) frame();
  assert.ok(world.breakSnowman());
  world.select([0]);
  tap(world.position().party[1]);
  assert.equal(world.balls(), 2);
  world.select([0, 1, 2]);
  tap(world.position().party[4]);
  assert.equal(world.balls(), 0);
});

test("All throws at the tapped hero, who keeps out of the volley", () => {
  let now = 500000;
  const heroes = Array(3).fill(family[0]);
  world.reset(3, 0);
  const frame = () => world.render((now += 50), heroes, "map", [], "Clear");
  frame();
  const tap = (p) => {
    const s = world.position();
    world.point(
      {
        clientX: (p.x + Math.round(98.5 - s.horizontal)) * 2,
        clientY: (p.y - 12 - Math.round(s.center - 426 * 0.47)) * 2,
      },
      () => assert.fail(),
    );
  };
  tap(world.position().figures[0]);
  for (let j = 0; j < 100; j++) frame();
  assert.ok(world.breakSnowman());
  tap(world.position().party[0]);
  assert.equal(world.balls(), 1);
  tap(world.position().party[1]);
  assert.equal(world.balls(), 0);
});

test("lamp posts block both direct travel and destinations", () => {
  const map = terrain(176, [], [], new Set(), []);
  for (let i = 0; i < 12; i++) {
    const x = i % 2 ? -49 : 49,
      y = i * 175;
    const a = { x: x - 30, y: y - 15 },
      b = { x: x + 30, y: y - 15 };
    assert.equal(map.clear(a, b), false);
    const route = map.route(a, b);
    assert.deepEqual(route.at(-1), b);
    assert.ok(route.length > 1);
    assert.notDeepEqual(map.route(a, { x, y }).at(-1), { x, y });
  }
});
test("thunder scatters the party once and restores everyone's destination", () => {
  const group = Array(5).fill(family[0]);
  world.reset(5, 0);
  let now = 500000,
    strikes = 0;
  world.render(now, group, "map", [], "Clear");
  const positions = () => world.position().party.map(({ x, y }) => [x, y]);
  const start = positions();
  const tick = () =>
    world.render(
      (now += 50),
      group,
      "map",
      [],
      "Thunderstorm",
      () => strikes++,
    );
  for (let i = 0; i < 35; i++) tick();
  assert.equal(strikes, 1);
  positions().forEach(([x, y], i) =>
    assert.ok(Math.hypot(x - start[i][0], y - start[i][1]) > 5),
  );
  for (let i = 0; i < 65; i++) tick();
  assert.deepEqual(positions(), start);
  assert.equal(strikes, 1);
});

test("every month board blocks the whole sprite and leaves the bridge exit open", async () => {
  const { sign } = await import("./terrain.ts");
  const map = terrain(180, [], [], new Set(), []);
  for (let i = 0; i < 12; i++) {
    const { x, y } = sign(i);
    const from = { x: 0, y: y + 55 };
    for (const dx of [-30, 0, 30]) {
      const target = { x: x + dx, y: y - 18 };
      assert.equal(map.clear(from, target), false);
      const stop = map.route(from, target).at(-1);
      assert.ok(
        Math.abs(stop.x - x) > 39 || stop.y < y - 31 || stop.y > y + 22,
      );
    }
    if (i % 3 === 2) {
      const river = i * 175 - 58;
      const path = map.route({ x: bridge(river), y: river }, from);
      assert.deepEqual(path.at(-1), from);
      assert.ok(path.every((p) => Math.abs(p.x) < 35));
    }
  }
});
test("visible walks ease in and repeated taps leave the viewport still", () => {
  draw(0, 600000);
  const hero = world.position().party[0];
  const y = hero.y;
  world.pan(24, -60);
  for (let i = 1; i <= 12; i++) {
    if (i === 1 || i === 9)
      world.point({ clientX: 222, clientY: 2 * (170 + y + 180) }, () => assert.fail());
    const before = hero.y;
    world.render(600000 + i * 50, family, "map", [], "Clear");
    const step = hero.y - before;
    assert.ok(step > 0 && step <= 3.29);
    if (i === 1) assert.ok(step < 1);
    if (i >= 8) assert.ok(step > 2);
    assert.equal(world.position().center, 30);
    assert.equal(world.position().horizontal, -12);
  }
});

test("heroes outside a distant viewport run there and slow on approach", () => {
  draw(0, 610000);
  world.seek(700 / 1925);
  const hero = world.position().party[0];
  world.point({ clientX: 198, clientY: 476 }, () => assert.fail());
  let fastest = 0;
  for (let i = 1; i <= 100; i++) {
    const y = hero.y;
    world.render(610000 + i * 50, family, "map", [], "Clear");
    fastest = Math.max(fastest, hero.y - y);
    if (hero.ty - y < 40) assert.ok(hero.y - y <= 3.29);
    assert.equal(world.position().center, 700);
  }
  assert.ok(fastest > 10);
  assert.equal(hero.y, 738);
});

test("a cabin requires ten logs and leaves two after four trees", () => {
  draw(0, 620000);
  const { party, plants } = world.position();
  for (let id = 0; id < 4; id++) {
    assert.equal(world.startBuild("Cabin"), false);
    const { x, y } = plants.trees[id];
    Object.assign(party[0], { x, y: y + 15 });
    assert.ok(world.chop(id));
  }
  assert.equal(world.logs(), 12);
  assert.ok(world.startBuild("Cabin"));
  world.point({ clientX: 318, clientY: 238 }, () => assert.fail());
  assert.ok(world.place());
  assert.equal(world.logs(), 2);
  assert.equal(world.startBuild("Campfire"), false);
});
