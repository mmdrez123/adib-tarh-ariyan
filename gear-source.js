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
part(() => {
  ring(1.86, 1.48, 0.88, iron, 0, -0.7);
  ring(0.97, 0.55, 0.88, silver, 0, 0.7);
  around(14, 1.225, (x, y) =>
    add(new T.SphereGeometry(0.25, 36, 24), bright, 0, x, y),
  );
  for (const side of [-1, 1])
    ring(1.36, 1.09, 0.05, gold, side * 0.26, side * 1.35);
});
part(() => {
  const plate = new T.Shape().absarc(0, 0, 1.84, 0, tau, false);
  plate.holes.push(circle(0.68));
  around(8, 1.46, (x, y) => plate.holes.push(circle(0.15, x, y)));
  extrude(plate, 0.38, iron);
  ring(1.14, 0.68, 0.14, silver, 0.26, 0.45);
  ring(0.86, 0.68, 0.65, silver, 0.65, 1);
  ring(0.89, 0.68, 0.06, gold, 1.01, 1.25);
  around(8, 1.46, (x, y) => {
    for (const [radius, height, z, mat, n] of [
      [0.125, 0.8, -0.12, silver, 32],
      [0.225, 0.17, 0.29, dark, 6],
    ]) {
      add(
        new T.CylinderGeometry(radius, radius, height, n),
        mat,
        z,
        x,
        y,
        1.55,
      ).rotation.x = Math.PI / 2;
    }
  });
});
part(() => {
  ring(1.53, 0.39, 0.7, iron, 0);
  for (const s of [-1, 1]) {
    ring(1.84, 0.39, 0.14, silver, 0.43 * s, s * 0.84);
    ring(0.67, 0.39, 0.28, gold, 0.64 * s, s * 1.35);
  }
  ring(1.78, 1.52, 0.11, silver, 0);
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
