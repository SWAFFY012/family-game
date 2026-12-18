const polygon = [
  [0, -16],
  [9, -5],
  [5, -5],
  [13, 4],
  [8, 4],
  [16, 12],
  [3, 12],
  [3, 16],
  [-3, 16],
  [-3, 12],
  [-16, 12],
  [-8, 4],
  [-13, 4],
  [-5, -5],
  [-9, -5],
];
function outline(shape: string) {
  const points =
    shape === "Heart"
      ? Array.from({ length: 500 }, (_, i) => {
          const a = (Math.PI * 2 * i) / 500;
          return [
            16 * Math.sin(a) ** 3,
            -13 * Math.cos(a) +
              5 * Math.cos(a * 2) +
              2 * Math.cos(a * 3) +
              Math.cos(a * 4) -
              2,
          ];
        })
      : shape === "Tree"
        ? polygon
        : Array.from({ length: 10 }, (_, i) => [
            Math.sin((i * Math.PI) / 5) * (i % 2 ? 8 : 17),
            -Math.cos((i * Math.PI) / 5) * (i % 2 ? 8 : 17),
          ]);
  const edges = points.map(([x, y], i) => {
    const [u, v] = points[(i + 1) % points.length];
    return { x, y, dx: u - x, dy: v - y, len: Math.hypot(u - x, v - y) };
  });
  const length = edges.reduce((l, e) => l + e.len, 0);
  return (p: number) => {
    let d = length * p;
    for (const e of edges) {
      if (d <= e.len)
        return [e.x + (e.dx * d) / e.len, e.y + (e.dy * d) / e.len];
      d -= e.len;
    }
    return points[0];
  };
}
// Resample by distance so the tip of a heart doesn't obscure a stack of photos.
export function layout(shape: string, n: number) {
  const at = outline(shape),
    total = Math.max(n, 26),
    rings = Math.max(1, Math.round(Math.sqrt(total / 54))),
    cols = Math.ceil(total / rings);
  const size = Math.min(5.3, 124 / cols, 13 / rings);
  return Array.from({ length: total }, (_, i) => {
    const row = i % rings,
      perRow = Math.ceil((total - row) / rings);
    const [x, y] = at((Math.floor(i / rings) + row * 0.16) / perRow);
    const scale = 1 + ((rings - 1) / 2 - row) * size * 0.05;
    return { x: x * scale, y: y * scale, size };
  });
}
