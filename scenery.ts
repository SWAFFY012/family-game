export const scenes = [
  "Winter lake",
  "Summer dusk",
  "Spring hills",
  "Autumn woods",
  "Moonlit peaks",
  "Golden coast",
];
const colors = [
  ["#172a61", "#eaacbf", "#819dd7", "#516798", "#dbeaff", "#1b315e"],
  ["#2f2469", "#ff926e", "#974c79", "#503477", "#ef9969", "#211e4c"],
  ["#4287af", "#ffe5bb", "#8dbcac", "#468778", "#79b68b", "#214e58"],
  ["#733954", "#ffc371", "#cc6b49", "#803751", "#dc893c", "#44223b"],
  ["#090e31", "#527ec3", "#384e95", "#232d69", "#274180", "#111840"],
  ["#d3555d", "#ffdf85", "#c27b68", "#704464", "#ec9965", "#422843"],
];
export function paint(canvas: HTMLCanvasElement, index: number, t: number) {
  const c = canvas.getContext("2d")!,
    w = canvas.width,
    h = canvas.height;
  const [sky, haze, far, near, land, ink] = colors[index];
  const gradient = c.createLinearGradient(0, 0, 0, h * 0.68);
  gradient.addColorStop(0, sky);
  gradient.addColorStop(1, haze);
  c.fillStyle = gradient;
  c.fillRect(0, 0, w, h);
  const sun = w * 0.76;
  c.fillStyle = "#fff4cc";
  c.shadowColor = "#ffdc99";
  c.shadowBlur = 22;
  c.beginPath();
  c.arc(sun, h * 0.26, h * 0.067, 0, 7);
  c.fill();
  c.shadowBlur = 0;
  const rand = (n: number) => Math.abs(Math.sin(n * 78.23 + index) * 3892) % 1;
  for (let j = 0; j < 2; j++) {
    c.fillStyle = j ? near : far;
    for (let x = 0; x < w; x++) {
      const a = (x / h) * 10 + j * 4 + index;
      const y =
        h *
        (0.47 +
          j * 0.1 +
          0.075 * Math.sin(a) +
          0.045 * Math.sin(a * 2.7) +
          0.012 * Math.cos(a * 7));
      c.fillRect(x, Math.floor(y), 1, h);
    }
  }
  c.fillStyle = land;
  c.fillRect(0, h * 0.68, w, h);
  for (let i = 0; i < 140; i++) {
    const y = rand(i) * 0.31;
    const x = rand(i + 411) * w + Math.sin(t + i) * 4;
    c.fillStyle =
      Math.abs(x - sun) < h * (y * 0.32 + 0.03) ? "#fff1c98a" : "#ffffff30";
    c.fillRect(
      Math.floor(x),
      Math.floor(h * (0.68 + y)),
      h * (0.01 + 0.045 * rand(i + 11)),
      1,
    );
  }
  for (let i = 0; i < 80; i++) {
    const x = rand(i + 28) * w,
      base = h * (0.82 + rand(i + 4) * 0.23),
      s =
        h *
        (0.07 + 0.32 * Math.pow(Math.abs(x / w - 0.5) * 2, 3)) *
        rand(i + 1);
    c.fillStyle = ink;
    c.fillRect(x, base, s * 0.5, h);
    for (let k = 0; k < 10; k++)
      c.fillRect(
        Math.floor(x + s * (0.25 - k * 0.027)),
        Math.floor(base - s + (k * s) / 10),
        Math.ceil(s * (k + 1) * 0.054),
        Math.ceil(s * 0.13),
      );
  }
  for (let i = 0; i < 100; i++) {
    const y = (rand(i + 8) + t * (0.018 + rand(i) * 0.044)) % 1;
    c.fillStyle = [
      "#ffffffbe",
      "#ffe775",
      "#ffbbde",
      "#ffac46",
      "#daeaff",
      "#fff3ab",
    ][index];
    c.fillRect(
      Math.floor(rand(i + 20) * w + 8 * Math.sin(i + t)),
      Math.floor(y * h),
      i % 3 ? 1 : 2,
      2,
    );
  }
}
export function sample(index: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 144;
  paint(canvas, index, 0);
  return canvas.toDataURL();
}
