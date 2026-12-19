export type XY = { x: number; y: number };
export const lamps = Array.from({ length: 12 }, (_, i) => ({
  x: i % 2 ? -49 : 49,
  y: i * 175,
}));
// Leave a walkable strip between the bridge exit and the board.
export const sign = (i: number) => ({
  x: i % 2 ? 34 : -34,
  y: i * 175 + (i % 3 === 2 ? 12 : 0),
});
export const rivers = [1, 4, 7, 10].map((i) => i * 175 + 117);
export const bridge = (y: number) => 19 * Math.sin(y * 0.018);
// Pick a new winter layout on reset, never on a camera or viewport change.
export function winterFigures(
  plants: ReturnType<typeof forest>,
  random = Math.random,
) {
  const result: XY[] = [];
  function pick(
    side: number,
    near: number,
    far: number,
    low: number,
    high: number,
  ) {
    const pool: XY[] = [];
    for (let y = low; y <= high; y += 3)
      for (let d = near; d <= far; d += 3) {
        const x = side * d;
        const overlaps = (p: XY, dx: number, above: number, below: number) =>
          Math.abs(p.x - x) < dx && y >= p.y - above && y <= p.y + below;
        if (
          lamps.some((p) => overlaps(p, 24, 51, 32)) ||
          plants.trees.some((p) => overlaps(p, 28, 58, 30)) ||
          plants.bushes.some((p) => overlaps(p, 23, 23, 30)) ||
          cabins.some((p) => overlaps(p, 39, 55, 33)) ||
          result.some((p) => overlaps(p, 42, 45, 45))
        )
          continue;
        if (Math.abs(x) < 101 && Math.abs(y - Math.round(y / 175) * 175) < 36)
          continue;
        pool.push({ x, y });
      }
    if (pool.length) result.push(pool[Math.floor(random() * pool.length)]);
  }
  pick(-1, 60, 78, 87, 119);
  pick(1, 98, 137, 42, 255);
  pick(-1, 100, 137, 174, 255);
  pick(1, 58, 94, 42, 255);
  pick(-1, 60, 134, 1936, 2010);
  pick(1, 80, 134, 1936, 2010);
  return result;
}
export const cabins = [0, 3, 6, 9].map((i) => ({
  x: i % 2 ? -70 : 70,
  y: i * 175 + 118,
}));
export function forest(limit: number) {
  const trees: XY[] = [],
    bushes: XY[] = [];
  // Independent seeds keep existing plants in place when the viewport grows.
  for (let col = 0; 76 + col * 44 <= limit + 22; col++) {
    let seed = 873 + col * 12345;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const side of [-1, 1]) {
      for (let y = -72; y < 2020; y += 45 + Math.floor(random() * 40)) {
        const x = side * (76 + col * 44 + Math.floor(random() * 27));
        const bush = random() < 0.36;
        if (col === 0 && y > -65 && y < 55) continue;
        if (rivers.some((v) => y >= v - 24 && y <= v + (bush ? 37 : 86)))
          continue;
        if (
          cabins.some(
            (p) => Math.abs(p.x - x) < 46 && y > p.y - 64 && y < p.y + 65,
          )
        )
          continue;
        if (Math.abs(x) < 86 && Math.abs(y - Math.round(y / 175) * 175) < 35)
          continue;
        (bush ? bushes : trees).push({ x, y });
      }
    }
    if (!col) trees.push({ x: -73, y: 5 }, { x: 76, y: 8 });
  }
  return { trees, bushes };
}

// Four world pixels per cell. Inflate footprints for the walker's feet.
export function terrain(
  limit: number,
  trees: XY[],
  bushes: XY[],
  cut: Set<number>,
  builds: (XY & { type: string })[],
  figures: XY[] = [],
) {
  const half = Math.ceil(limit / 4),
    width = half * 2 + 1;
  const grid = new Uint8Array(width * 540);
  const index = (x: number, y: number) =>
    Math.round(x / 4) + half + (Math.round(y / 4) + 24) * width;
  const point = (i: number) => ({
    x: ((i % width) - half) * 4,
    y: (Math.floor(i / width) - 24) * 4,
  });
  function block(
    x: number,
    y: number,
    rx: number,
    above: number,
    below: number,
  ) {
    for (
      let row = Math.ceil((y - above) / 4);
      row <= Math.floor((y + below) / 4);
      row++
    ) {
      const start = (row + 24) * width + half;
      for (
        let col = Math.max(-half, Math.ceil((x - rx) / 4));
        col <= Math.min(half, Math.floor((x + rx) / 4));
        col++
      )
        grid[start + col] = 1;
    }
  }
  for (const y of rivers) {
    for (let x = -half * 4; x <= half * 4; x += 4)
      if (Math.abs(x - bridge(y)) > 13) block(x, y, 0, 24, 24);
  }
  for (let i = 0; i < 12; i++) {
    const { x, y } = sign(i);
    block(x, y, 42, 34, 25);
    block(x, y, 14, 0, 34);
  }
  for (const p of lamps) block(p.x, p.y, 14, 49, 8);
  for (const p of figures) block(p.x, p.y, 18, 30, 15);
  for (const p of cabins) block(p.x, p.y, 29, 39, 6);
  for (const p of builds)
    if (p.type === "Cabin") block(p.x, p.y, 27, 36, 6);
    else if (p.type === "Igloo") block(p.x, p.y, 29, 25, 7);
    else block(p.x, p.y, 13, 13, 6);
  trees.forEach(({ x, y }, i) => {
    if (!cut.has(i)) block(x, y, 17, 29, 6);
  });
  for (const p of bushes) block(p.x, p.y, 17, 16, 7);
  function clear(a: XY, b: XY) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y));
    for (let k = 1; k <= n; k++)
      if (grid[index(a.x + ((b.x - a.x) * k) / n, a.y + ((b.y - a.y) * k) / n)])
        return false;
    return true;
  }
  function route(a: XY, b: XY) {
    const start = index(a.x, a.y),
      end = index(b.x, b.y);
    if (clear(a, b)) return [b];
    const prev = new Int32Array(grid.length).fill(-1),
      queue = new Int32Array(grid.length);
    let count = 1,
      best = start,
      d = Infinity;
    queue[0] = start;
    prev[start] = start;
    for (let j = 0; j < count; j++) {
      const i = queue[j],
        p = point(i);
      const dist = (b.x - p.x) ** 2 + (b.y - p.y) ** 2;
      if (dist < d) {
        best = i;
        d = dist;
      }
      if (i === end) {
        best = end;
        break;
      }
      for (const next of [i - width, i + width, i - 1, i + 1]) {
        if (
          prev[next] !== -1 ||
          grid[next] ||
          Math.abs((next % width) - (i % width)) > 1
        )
          continue;
        prev[next] = i;
        queue[count++] = next;
      }
    }
    const path: XY[] = [];
    for (let i = best; i !== start; i = prev[i]) path.push(point(i));
    path.reverse();
    const result: XY[] = [];
    let last = a;
    for (let j = 1; j < path.length; j++) {
      if (!clear(last, path[j])) {
        last = path[j - 1];
        result.push(last);
      }
    }
    if (best === end && clear(last, b)) result.push(b);
    else result.push(point(best));
    return result;
  }
  return { route, clear };
}
