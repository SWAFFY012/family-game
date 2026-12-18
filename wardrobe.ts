export const styles = {
  cut: ["Short", "Long", "Curly", "Bun", "Braids", "Bald"],
  hat: [
    "None",
    "Beanie",
    "Cap",
    "Headphones",
    "Headscarf",
    "Santa",
    "Crown",
    "Bow",
  ],
  eyes: ["None", "Round", "Square", "Sunglasses", "Heart"],
  extra: ["None", "Scarf", "Beard", "Mustache", "Freckles", "Earrings"],
};
export const tones = [
  "#ffe2cb",
  "#ffd2ac",
  "#eeb283",
  "#d29467",
  "#bb7852",
  "#9c5e40",
  "#81452f",
  "#66392d",
  "#452920",
];
export function outfit(s: string) {
  const [cut, hat, eyes, extra, accent] = s.split("|");
  return {
    cut: styles.cut.includes(cut) ? cut : "Short",
    hat: styles.hat.includes(hat) ? hat : s === "Beanie" ? "Beanie" : "None",
    eyes: styles.eyes.includes(eyes)
      ? eyes
      : s === "Glasses"
        ? "Square"
        : "None",
    extra: styles.extra.includes(extra) ? extra : "None",
    accent: /^#[0-9a-f]{6}$/i.test(accent) ? accent : "#e05256",
  };
}
export function accessories(
  r: (x: number, y: number, w: number, h: number, color: string) => void,
  p: { style: string; hair: string; skin: string; coat: string },
  back: boolean,
) {
  const { cut, hat, eyes, extra, accent } = outfit(p.style);
  const ink = "#201c41",
    ivory = "#fff9ea",
    a = p.style === "Beanie" ? p.coat : accent;
  if (cut === "Bald") {
    r(-5, -24, 10, 5, p.skin);
    r(-6, -22, 12, 3, p.skin);
    if (back) r(-6, -20, 12, 6, p.skin);
  }
  if (cut === "Bun") {
    r(-4, -28, 8, 6, ink);
    r(-3, -27, 6, 5, p.hair);
    r(-4, -24, 8, 1, a);
  }
  if (cut === "Curly")
    for (let j = -6; j <= 4; j += 3) {
      r(j, -26 + (j % 2), 4, 5, p.hair);
      r(j, -25 + (j % 2), 2, 1, "#ffffff44");
    }
  for (let side of [-1, 1]) {
    const x = side * 6;
    if (cut === "Long" || cut === "Braids") {
      for (let j = 0; j < 5; j++)
        r(x - 1 + (cut === "Braids" ? j % 2 : 0), -21 + 2 * j, 3, 3, p.hair);
      if (cut === "Braids") r(x - 1, -12, 3, 2, a);
    }
    if (extra === "Earrings" && !back) r(x, -15, 2, 2, "#ffde72");
    if (extra === "Freckles" && !back) {
      r(side * 4, -16, 1, 1, "#995334");
      r(side * 2, -15, 1, 1, "#995334");
    }
  }
  if (!back) {
    if (extra === "Beard") {
      r(-5, -15, 10, 3, p.hair);
      r(-3, -12, 6, 2, p.hair);
      r(-1, -15, 2, 1, p.skin);
    }
    if (extra === "Mustache") r(-3, -15, 6, 1, p.hair);
    if (eyes !== "None") {
      const frame = eyes === "Heart" ? "#f74563" : ink;
      r(-1, -18, 3, 1, frame);
      for (let x of [-5, 1]) {
        if (eyes === "Round") {
          r(x + 1, -20, 3, 5, frame);
          r(x, -19, 5, 3, frame);
        } else if (eyes === "Heart") {
          r(x, -19, 5, 2, frame);
          r(x + 1, -17, 3, 1, frame);
          r(x + 2, -16, 1, 1, frame);
          r(x + 2, -19, 1, 1, p.skin);
        } else r(x, -19, 5, 4, frame);
        if (eyes === "Square" || eyes === "Round") {
          r(x + 1, -19 + (eyes === "Square" ? 1 : 0), 3, 3, "#c3ddef");
          r(x + 2, -18, 1, 2, ink);
        } else r(x + 1, -18, 1, 1, ivory);
      }
    }
  }
  if (extra === "Scarf") {
    r(-6, -14, 12, 3, a);
    r(-4, -12, 3, 6, a);
    r(-4, -8, 3, 1, ivory);
  }
  switch (hat) {
    case "Cap":
      r(-6, -26, 12, 5, a);
      r(-7, -23, 16, 2, a);
      r(-3, -25, 2, 2, ivory);
      break;
    case "Headphones":
      r(-6, -26, 12, 2, a);
      for (let x of [-7, 6]) {
        r(x, -24, 2, 7, a);
        r(x - 1, -20, 4, 6, ink);
        r(x, -19, 2, 4, a);
      }
      break;
    case "Headscarf":
      r(-6, -26, 12, 4, a);
      for (let x of [-7, 5]) r(x, -24, 3, 13, a);
      r(-5, -14, 10, 2, a);
      if (back) r(-6, -22, 12, 10, a);
      break;
    case "Beanie":
    case "Santa":
      r(-7, -25, 14, 4, ink);
      r(-5, -27, 10, 4, a);
      r(-6, -24, 12, 3, a);
      r(-7, -22, 14, 2, ivory);
      if (hat === "Santa") {
        r(1, -28, 6, 3, a);
        r(5, -27, 4, 4, ivory);
      } else r(-2, -30, 4, 4, ivory);
      break;
    case "Crown":
      r(-6, -25, 12, 4, "#ffc844");
      for (let x of [-6, -1, 4]) {
        r(x, -28, 2, 4, "#ffc844");
        r(x, -24, 2, 2, a);
      }
      break;
    case "Bow":
      r(0, -26, 3, 5, a);
      r(5, -26, 3, 5, a);
      r(3, -25, 2, 3, ivory);
      break;
  }
}
