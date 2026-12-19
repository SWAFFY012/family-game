import { bridge, rivers, cabins } from "./terrain";
import * as world from "./world";
export function navigation(
  canvas: HTMLElement,
  canMove: () => boolean,
  visit: (i: number) => void,
) {
  let drag: { id: number; x: number; y: number; moved: boolean } | undefined;
  canvas.onpointerleave = world.unhover;
  canvas.onpointerdown = (e) => {
    world.unhover();
    if (document.querySelector(".chooser")) {
      document.querySelector(".chooser")?.remove();
      return;
    }
    if (!canMove() || !e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
  };
  canvas.onpointermove = (e) => {
    if (!canMove()) return;
    if (!drag || drag.id !== e.pointerId) {
      world.hover(e);
      return;
    }
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    drag.moved = true;
    if (!world.placement()) world.pan(dx, dy);
    drag.x = e.clientX;
    drag.y = e.clientY;
  };
  canvas.onpointerup = (e) => {
    if (drag?.id !== e.pointerId) return;
    if (canMove() && (!drag.moved || world.placement())) world.point(e, visit);
    drag = undefined;
  };
  canvas.onpointercancel = () => (drag = undefined);
  canvas.onwheel = (e) => {
    if (canMove() && !world.placement() && !e.ctrlKey) {
      e.preventDefault();
      world.pan(-e.deltaX, -e.deltaY);
    }
  };
}
export function minimap(done: number[]) {
  const mini = document.querySelector<HTMLCanvasElement>("#mini")!;
  function go(e: PointerEvent) {
    const box = mini.getBoundingClientRect();
    world.seek(((e.clientY - box.top) / box.height - 0.09) / 0.82);
  }
  mini.onpointerdown = (e) => {
    mini.setPointerCapture(e.pointerId);
    go(e);
  };
  mini.onpointermove = (e) => {
    if (mini.hasPointerCapture(e.pointerId)) go(e);
  };
  const c = mini.getContext("2d")!;
  c.scale(2, 2);
  const { end } = world.position();
  // Compress the long trail vertically while keeping the landmarks distinct.
  const X = (x: number) => 50 + x * 0.21,
    Y = (y: number) => 9 + (82 * y) / end;
  const base = document.createElement("canvas");
  base.width = base.height = 200;
  const g = base.getContext("2d")!;
  g.scale(2, 2);
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    g.fillStyle = color;
    g.fillRect(Math.round(x), Math.round(y), w, h);
  };
  function drawLand({
    plants,
    cut,
    figures,
    builds,
  }: ReturnType<typeof world.position>) {
    for (let j = 0; j < 100; j++) {
      const y = ((j - 9) * end) / 82;
      const season = Math.max(0, Math.floor((y + 175) / 525)) % 4;
      rect(0, j, 100, 1, ["#a4bdd4", "#84b574", "#51946f", "#d29859"][season]);
      rect(X(bridge(y)) - 2, j, 5, 1, "#f4d296");
    }
    plants.trees.forEach((p, i) => {
      if (cut.has(i) || Math.abs(p.x) > 240) return;
      const x = X(p.x),
        y = Y(p.y);
      rect(x - 2, y - 1, 5, 2, "#235444");
      rect(
        x - 1,
        y - 3,
        3,
        2,
        p.y < 350 || p.y >= 1925
          ? "#f3fcff"
          : p.y >= 1400
            ? "#ae4625"
            : "#337349",
      );
    });
    for (const v of rivers) {
      for (let x = 0; x < 100; x++) {
        const y = Y(v) + Math.sin((x - 50) * 0.16);
        rect(x, y - 2, 1, 4, "#23669c");
        rect(x, y - 1, 1, 2, "#77d9fa");
      }
      const x = X(bridge(v)),
        y = Y(v);
      rect(x - 3, y - 3, 7, 7, "#633947");
      rect(x - 2, y - 3, 5, 7, "#eca765");
      rect(x - 2, y, 5, 1, "#995a36");
    }
    function house(x: number, y: number) {
      rect(x - 3, y - 2, 7, 5, "#643d36");
      rect(x - 3, y - 3, 7, 2, "#dc6546");
      rect(x - 2, y - 4, 5, 1, "#ff9461");
      rect(x - 1, y, 2, 3, "#ffe5a0");
    }
    for (const p of cabins) house(X(p.x), Y(p.y));
    for (const p of figures) {
      const x = X(p.x),
        y = Y(p.y);
      rect(x - 1, y - 2, 3, 5, "#fff");
      rect(x - 1, y, 3, 1, "#e44a43");
    }
    for (const p of builds) {
      const x = X(p.x),
        y = Y(p.y);
      if (p.type === "Igloo") {
        rect(x - 3, y - 2, 7, 5, "#ecfbff");
        rect(x - 1, y, 3, 3, "#324675");
      } else if (p.type === "Cabin") house(x, y);
      else {
        rect(x - 2, y - 2, 5, 5, "#cd4024");
        rect(x - 1, y - 3, 3, 4, "#ffdf67");
      }
    }
    for (let i = 0; i < 12; i++) {
      const x = X(bridge(i * 175)),
        y = Y(i * 175);
      rect(x - 2, y - 2, 5, 5, "#31243c");
      rect(x - 1, y - 1, 3, 3, done.includes(i) ? "#72ffb6" : "#fff7dd");
    }
  }
  let previous = "",
    background = "";
  return () => {
    const state = world.position();
    const { camera, party, center, horizontal, width, height } = state;
    const key = [
      state.plants.trees.length,
      state.cut.size,
      state.builds.length,
      state.figures.length,
      ...done,
    ].join();
    if (key !== background) {
      drawLand(state);
      background = key;
    }
    const frame = [
      key,
      width,
      height,
      Math.round(center),
      horizontal,
      ...party.flatMap((p) => [Math.round(X(p.x)), Math.round(Y(p.y))]),
    ].join();
    if (previous === frame) return;
    previous = frame;
    mini.dataset.camera = String(camera);
    c.drawImage(base, 0, 0, 100, 100);
    const span = Math.min(94, width * 0.21);
    c.strokeStyle = "#ffffffdf";
    c.lineWidth = 1.5;
    c.strokeRect(
      X(horizontal) - span / 2,
      Y(center - height * 0.47),
      span,
      (height * 82) / end,
    );
    for (const p of party) {
      c.beginPath();
      c.arc(X(p.x), Y(p.y), 2.5, 0, Math.PI * 2);
      c.fillStyle = "#e83536";
      c.fill();
      c.stroke();
    }
  };
}
