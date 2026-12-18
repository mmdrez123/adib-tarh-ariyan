// Build with three@0.160.1 and esbuild: esbuild gear-source.js --bundle --minify --outfile=assets/model.js
import * as T from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
const $ = (id) => document.getElementById(id),
  cvs = $("gear"),
  view = $("viewport");
const gl = new T.WebGLRenderer({ canvas: cvs, alpha: true, antialias: true });
gl.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(33, 1, 0.1, 80);
const pm = new T.PMREMGenerator(gl),
  room = new RoomEnvironment();
scene.environment = pm.fromScene(room, 0.03).texture;
room.dispose();
pm.dispose();
gl.toneMapping = T.ACESFilmicToneMapping;
gl.toneMappingExposure = 1.28;
const rig = new T.Group(),
  hub = new T.Group();
scene.add(rig);
rig.add(hub);
const tau = 2 * Math.PI;
function light(col, pow, x, y, z) {
  const l = new T.DirectionalLight(col, pow);
  l.position.set(x, y, z);
  scene.add(l);
}
light(0xe4f6ff, 3, 3, 6, 5);
light(0x87b9ff, 4, -4, -1, -4);
light(0xff9f54, 3, 5, -2, -2);
function metal(color, roughness = 0.29, metalness = 0.75) {
  return new T.MeshStandardMaterial({ color, roughness, metalness });
}
const silver = metal(0xc3d1df),
  iron = metal(0x7488a1, 0.35, 0.68),
  gold = metal(0xff6909, 0.26, 0.61),
  dark = metal(0x202c3b, 0.3, 0.76),
  bright = metal(0xffffff, 0.16);
const circle = (r, x = 0, y = 0) => new T.Path().absarc(x, y, r, 0, tau, true);
function add(geo, mat, z = 0, x = 0, y = 0, spread = 0) {
  const m = new T.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.userData = { z, spread, mat };
  hub.add(m);
  return m;
}
function extrude(shape, d, mat, z = 0, b = 0.018, spread = 0) {
  const geo = new T.ExtrudeGeometry(shape, {
    depth: d,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 36,
  });
  geo.translate(0, 0, -d / 2);
  return add(geo, mat, z, 0, 0, spread);
}
function ring(r, inside, d, mat, z, spread = 0, b = 0.012) {
  const s = new T.Shape();
  s.absarc(0, 0, r, 0, tau, false);
  s.holes.push(circle(inside));
  return extrude(s, d, mat, z, b, spread);
}
light(0xdce9ff, 1.35, -5, -3, 6);
const wheel = new T.Shape(),
  n = 28;
for (let i = 0; i < n; i++)
  for (let [t, r] of [
    [-0.5, 1.84],
    [-0.32, 1.84],
    [-0.26, 1.88],
    [-0.205, 2],
    [-0.13, 2.13],
    [0.13, 2.13],
    [0.205, 2],
    [0.26, 1.88],
    [0.32, 1.84],
  ]) {
    const a = (tau * (i + t)) / n;
    wheel[i === 0 && t === -0.5 ? "moveTo" : "lineTo"](
      Math.cos(a) * r,
      Math.sin(a) * r,
    );
  }
wheel.closePath();
wheel.holes.push(circle(1.59));
extrude(wheel, 0.49, silver, 0, 0.022);
const plate = new T.Shape();
plate.absarc(0, 0, 1.6, 0, tau, false);
plate.holes.push(circle(0.72));
for (let i = 0; i < 8; i++) {
  const a = (tau * i) / 8;
  plate.holes.push(circle(0.301, 1.15 * Math.cos(a), 1.15 * Math.sin(a)));
}
extrude(plate, 0.237, iron, 0, 0.032);
ring(0.74, 0.49, 0.59, silver, 0);
for (let s of [-1, 1]) {
  ring(1.74, 1.715, 0.01, iron, 0.268 * s, 0, 0.003);
  ring(1.589, 1.548, 0.04, gold, 0.18 * s, 0, 0.008);
  ring(0.725, 0.51, 0.092, gold, 0.36 * s, s * 0.64);
  ring(0.59, 0.411, 0.2, dark, 0.522 * s, s * 1.12);
  ring(0.555, 0.419, 0.03, bright, 0.635 * s, s * 1.12);
  ring(0.418, 0.26, 0.24, silver, 0.716 * s, s * 1.53);
  ring(0.408, 0.274, 0.035, iron, 0.863 * s, s * 1.53);
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8 + tau / 16,
      x = 0.627 * Math.cos(a),
      y = 0.627 * Math.sin(a);
    const bolt = add(
      new T.CylinderGeometry(0.055, 0.055, 0.058, 6),
      dark,
      0.42 * s,
      x,
      y,
      s * 0.64,
    );
    bolt.rotation.x = Math.PI / 2;
  }
}
ring(0.401, 0.251, 1.48, iron, 0);
const models = [hub.children.slice()];
function part(build) {
  const start = hub.children.length;
  build();
  const group = hub.children.slice(start);
  group.forEach((m) => (m.visible = false));
  models.push(group);
}
function around(count, r, fn) {
  for (let i = 0; i < count; i++) {
    const a = (tau * i) / count;
    fn(r * Math.cos(a), r * Math.sin(a), a);
  }
}
const chrome = metal(0xe4efff, 0.12, 0.95),
  brass = metal(0xe69736, 0.31, 0.78),
  satin = metal(0x9caec3, 0.23, 0.87);
function turned(profile, mat, spread = 0) {
  const points = [...profile, profile[0]].map(([r, z]) => new T.Vector2(r, z));
  const geo = new T.LatheGeometry(points, 128);
  geo.rotateX(Math.PI / 2);
  return add(geo, mat, 0, 0, 0, spread);
}
function drilled(r, bore, count, pitch, hole, d, mat, z, b, spread) {
  const shape = new T.Shape().absarc(0, 0, r, 0, tau, false);
  shape.holes.push(circle(bore));
  around(count, pitch, (x, y) => shape.holes.push(circle(hole, x, y)));
  return extrude(shape, d, mat, z, b, spread);
}
part(() => {
  // Machine both raceways around the same pitch circle.
  const pitch = 1.21,
    count = 11;
  const groove = Array.from({ length: 17 }, (_, i) => {
    const z = (i - 8) * 0.025;
    return [Math.sqrt(0.311 ** 2 - z * z), z];
  });
  turned(
    [
      [1.87, -0.41],
      [1.87, 0.41],
      [1.82, 0.46],
      [1.49, 0.46],
      [1.45, 0.42],
      ...groove.map(([r, z]) => [pitch + r, -z]),
      [1.45, -0.42],
      [1.49, -0.46],
      [1.82, -0.46],
    ],
    satin,
    -0.72,
  );
  turned(
    [
      ...groove.map(([r, z]) => [pitch - r, z]),
      [0.97, 0.42],
      [0.93, 0.46],
      [0.595, 0.46],
      [0.54, 0.405],
      [0.54, -0.405],
      [0.595, -0.46],
      [0.93, -0.46],
      [0.97, -0.42],
    ],
    silver,
    0.72,
  );
  const ball = new T.SphereGeometry(0.303, 48, 32);
  around(count, pitch, (x, y) => add(ball, chrome, 0, x, y));
  const rivet = new T.SphereGeometry(0.043, 16, 10);
  for (const s of [-1, 1]) {
    for (const [r, inner, spread] of [
      [1.805, 1.52, -0.72],
      [0.903, 0.62, 0.72],
    ]) {
      ring(r, inner, 0.005, bright, s * 0.462, spread, 0.001);
      ring(r - 0.037, r - 0.05, 0.003, iron, s * 0.466, spread, 0.001);
      ring(
        inner + 0.034,
        inner + 0.023,
        0.003,
        satin,
        s * 0.466,
        spread,
        0.001,
      );
    }
    drilled(
      1.425,
      0.995,
      count,
      pitch,
      0.192,
      0.019,
      brass,
      s * 0.259,
      0.004,
      s * 1.52,
    );
    around(count, pitch, (_, __, a) => {
      const t = a + Math.PI / count;
      add(
        rivet,
        bright,
        s * 0.272,
        pitch * Math.cos(t),
        pitch * Math.sin(t),
        s * 1.52,
      ).scale.z = 0.54;
    });
  }
});
part(() => {
  drilled(1.84, 0.68, 8, 1.46, 0.154, 0.42, satin, 0, 0.022, 0);
  ring(1.17, 0.68, 0.095, silver, 0.28, 0.36);
  turned(
    [
      [1.04, 0.34],
      [1.04, 0.4],
      [0.86, 0.68],
      [0.86, 0.92],
      [0.82, 0.96],
      [0.68, 0.96],
      [0.68, 0.34],
    ],
    silver,
    0.78,
  );
  ring(0.844, 0.69, 0.038, brass, 0.983, 1.18);
  for (const s of [-1, 1])
    ring(1.795, 1.765, 0.005, bright, s * 0.234, 0, 0.001);
  around(8, 1.46, (x, y) => {
    for (const [r, h, z, mat, n, spread] of [
      [0.12, 0.91, -0.14, iron, 32, 1.39],
      [0.226, 0.06, 0.265, bright, 48, 1.39],
      [0.205, 0.152, 0.368, dark, 6, 1.39],
      [0.154, 0.009, 0.446, satin, 6, 1.39],
      [0.215, 0.185, -0.33, iron, 6, -0.85],
    ]) {
      add(new T.CylinderGeometry(r, r, h, n), mat, z, x, y, spread).rotation.x =
        Math.PI / 2;
    }
  });
});
part(() => {
  // Two V grooves and a bored web with a removable centre bushing.
  turned(
    [
      [1.84, -0.51],
      [1.84, -0.42],
      [1.53, -0.3],
      [1.53, -0.19],
      [1.84, -0.065],
      [1.84, 0.065],
      [1.53, 0.19],
      [1.53, 0.3],
      [1.84, 0.42],
      [1.84, 0.51],
      [1.8, 0.55],
      [1.46, 0.55],
      [1.4, 0.49],
      [1.4, -0.49],
      [1.46, -0.55],
      [1.8, -0.55],
    ],
    satin,
  );
  drilled(1.4, 0.64, 6, 1.03, 0.256, 0.32, iron, 0, 0.022, 0.67);
  ring(0.635, 0.39, 1.09, silver, 0, 1.24);
  for (const s of [-1, 1]) {
    ring(1.77, 1.51, 0.01, bright, s * 0.552, 0, 0.003);
    ring(1.69, 1.62, 0.01, dark, s * 0.565, 0, 0.002);
    drilled(
      0.726,
      0.391,
      6,
      0.56,
      0.052,
      0.09,
      brass,
      s * 0.612,
      0.009,
      1.24 + s * 0.48,
    );
  }
});
$("part").onchange = (e) => {
  const index = e.target.selectedIndex;
  models.forEach((list, i) => list.forEach((m) => (m.visible = i === index)));
  document.querySelector(".topline b").textContent = "ATA / 0" + (index + 1);
  $("reset").click();
};
$("part").hidden = false;
const wire = new T.MeshBasicMaterial({
  color: 0x9fe5ff,
  wireframe: true,
  transparent: true,
  opacity: 0.32,
});
let angle = 0,
  rx = 0.39,
  ry = -0.6,
  explode = 0,
  desired = 0,
  zoom = 1,
  spin = !matchMedia("(prefers-reduced-motion: reduce)").matches,
  visible = true,
  last = 0,
  frame = 0;
function size() {
  const w = view.clientWidth,
    h = view.clientHeight;
  if (!w || !h) return;
  gl.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  request();
}
function draw(time) {
  frame = 0;
  if (!visible) return;
  const dt = Math.min(0.09, (time - last) / 1000);
  last = time;
  if (spin) angle += dt * 0.24;
  explode += (desired - explode) * (1 - Math.exp(-dt * 6));
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) explode = desired;
  if (Math.abs(desired - explode) < 0.002) explode = desired;
  hub.rotation.z = angle;
  rig.rotation.set(rx, ry - explode * 0.36, 0);
  for (let m of hub.children)
    m.position.z = m.userData.z + explode * m.userData.spread;
  camera.position.z =
    (8.25 + explode * 1.52) / Math.min(1, camera.aspect) / zoom;
  gl.render(scene, camera);
  if (spin || explode !== desired) request();
}
function request() {
  if (!frame && visible) frame = requestAnimationFrame(draw);
}
function motion(v) {
  spin = v;
  $("spin").textContent = v ? "توقف" : "چرخش";
  $("spin").setAttribute("aria-pressed", v);
  request();
}
function mode(id) {
  desired = +(id === "apart");
  for (let m of hub.children)
    m.material = id === "mesh" ? wire : m.userData.mat;
  document
    .querySelectorAll("[data-scene]")
    .forEach((b) => b.setAttribute("aria-pressed", b.dataset.scene === id));
  request();
}
let drag;
cvs.onpointerdown = (e) => {
  drag = [e.clientX, e.clientY];
  cvs.setPointerCapture(e.pointerId);
  motion(false);
};
cvs.onpointermove = (e) => {
  if (!drag) return;
  ry += (e.clientX - drag[0]) * 0.012;
  rx += (e.clientY - drag[1]) * 0.012;
  drag = [e.clientX, e.clientY];
  request();
};
cvs.onlostpointercapture = () => (drag = null);
cvs.onkeydown = (e) => {
  if (e.key.startsWith("Arrow")) {
    e.preventDefault();
    motion(false);
    rx += 0.15 * ((e.key === "ArrowDown") - (e.key === "ArrowUp"));
    ry += 0.15 * ((e.key === "ArrowRight") - (e.key === "ArrowLeft"));
    request();
  }
};
$("spin").onclick = () => motion(!spin);
$("reset").onclick = () => {
  rx = 0.39;
  ry = -0.6;
  zoom = 1;
  angle = 0;
  mode("solid");
  request();
};
$("near").onclick = () => {
  zoom = Math.min(1.65, zoom + 0.15);
  request();
};
$("far").onclick = () => {
  zoom = Math.max(0.65, zoom - 0.15);
  request();
};
document
  .querySelectorAll("[data-scene]")
  .forEach((b) => (b.onclick = () => mode(b.dataset.scene)));
new ResizeObserver(size).observe(view);
new IntersectionObserver(([e]) => {
  visible = e.isIntersecting;
  request();
}).observe(view);
size();
motion(spin);
cancelAnimationFrame(frame);
draw(performance.now());
view.classList.add("ready");
