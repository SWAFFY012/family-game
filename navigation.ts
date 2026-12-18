import * as world from "./world";
export function navigation(
  canvas: HTMLElement,
  canMove: () => boolean,
  visit: (i: number) => void,
) {
  let drag: { id: number; x: number; y: number; moved: boolean } | undefined;
  canvas.onpointerdown = (e) => {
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
const curve = (q: number) => 50 + 12 * Math.sin(q * 5 * Math.PI);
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
  let prev = "";
  return () => {
    const { camera, party } = world.position();
    const state = [camera, ...party].map((q) => Math.round(q * 500)).join();
    if (state === prev) return;
    prev = state;
    mini.dataset.camera = String(camera);
    const dot = (x: number, y: number, s: number, color: string) => {
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, y, s, 0, Math.PI * 2);
      c.fill();
    };
    c.fillStyle = "#14162c";
    c.fillRect(0, 0, 100, 100);
    for (let j = 0; j < 100; j++) {
      let q = (j - 9) / 82;
      c.fillStyle =
        q < 0.16 || q > 0.94
          ? "#718ab2"
          : q < 0.42
            ? "#619170"
            : q < 0.7
              ? "#347b61"
              : "#ad6140";
      c.fillRect(0, j, 100, 1);
      c.fillStyle = "#efd398";
      c.fillRect(curve(q) - 2, j, 5, 1);
    }
    for (let i = 0; i < 12; i++) {
      let q = i / 11,
        x = curve(q),
        y = 9 + q * 82;
      dot(x, y, 3, "#211d37");
      dot(x, y, 2, done.includes(i) ? "#8affb4" : "#fff4c1");
    }
    c.strokeStyle = "white";
    c.lineWidth = 1.5;
    c.strokeRect(19, 2 + camera * 82, 62, 14);
    for (let q of party) {
      dot(curve(q), 9 + 82 * q, 4, "#fff");
      dot(curve(q), 9 + 82 * q, 2.8, "#e8413c");
    }
  };
}
