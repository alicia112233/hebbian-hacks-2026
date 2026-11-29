// Workshop Sorter — 30 s simulation film.
// Everything on screen is a pure function of time t, so the same page plays live and renders frame-exact video.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { loadSO101 } from "./robot.js";
import * as P from "./props.js";

const W = 1920, H = 1080, DUR = 30;
const RENDER = new URLSearchParams(location.search).has("render");
if (RENDER) document.body.classList.add("render");

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => {
  x = clamp01(x);
  return x * x * x * (x * (x * 6 - 15) + 10);
};
const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
const easeIn = (x) => clamp01(x) * clamp01(x);
const sine = (x) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(x));
const lerp = (a, b, u) => a + (b - a) * u;
const win = (t, a, b, fi = 0.3, fo = 0.3) => (t <= a || t >= b ? 0 : Math.min(1, (t - a) / fi, (b - t) / fo));
const $ = (id) => document.getElementById(id);

await Promise.all([document.fonts.load('40px "Archivo Black"'), document.fonts.load('700 20px "Courier Prime"')]);

// ---------------------------------------------------------------- renderer + scene
const renderer = new THREE.WebGLRenderer({ canvas: $("gl"), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;

const scene = new THREE.Scene();
const BG = 0xe6e5e1;
scene.background = new THREE.Color(BG);
scene.fog = new THREE.Fog(BG, 2.2, 6.5);
const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = envTex;

scene.add(new THREE.HemisphereLight(0xffffff, 0x8c7a68, 0.55));
const key = new THREE.DirectionalLight(0xfff6ea, 2.4);
key.position.set(-0.7, 1.7, 1.0);
key.target.position.set(0.02, 0, 0.08);
key.castShadow = true;
key.shadow.mapSize.set(4096, 4096);
Object.assign(key.shadow.camera, { left: -0.75, right: 0.75, top: 0.75, bottom: -0.75, near: 0.5, far: 4 });
key.shadow.bias = -0.0003;
key.shadow.normalBias = 0.012;
key.shadow.radius = 4;
scene.add(key, key.target);
const rim = new THREE.DirectionalLight(0xe8f0ff, 1.1);
rim.position.set(0.9, 1.1, -0.8);
scene.add(rim);

// floor + table
const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ color: 0xf1f1ee, roughness: 0.18, metalness: 0 }));
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.75;
floor.receiveShadow = true;
scene.add(floor);
const woodMap = P.tex(P.woodCanvas(), { repeat: [1.4, 1] });
const table = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.03, 0.82), new THREE.MeshStandardMaterial({ map: woodMap, roughness: 0.48, metalness: 0 }));
table.position.set(0.02, -0.015, 0.14);
table.receiveShadow = table.castShadow = true;
scene.add(table);
const legM = new THREE.MeshStandardMaterial({ color: 0x2b2c2e, roughness: 0.4, metalness: 0.6 });
for (const [x, z] of [[-0.68, -0.22], [0.72, -0.22], [-0.68, 0.5], [0.72, 0.5]]) {
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 16), legM);
  leg.position.set(x, -0.39, z);
  leg.castShadow = true;
  scene.add(leg);
}

// ---------------------------------------------------------------- layout (metres; table top y = 0; arm base at origin facing +z)
const TRAY = { x: 0.03, z: 0.215, w: 0.34, d: 0.24, h: 0.055, floor: 0.007 };
const BIN = { x: -0.215, z: 0.1, w: 0.13, d: 0.18, h: 0.04, floor: 0.007 };
const MAT = { x: -0.22, z: -0.05, size: 0.11 };
// tool direction: azimuth from +z towards +x, pitch from straight down (0) to horizontal (90)
const dirPitch = (az, pitchDeg) => {
  const p = THREE.MathUtils.degToRad(pitchDeg);
  return V3(Math.sin(az) * Math.sin(p), -Math.cos(p), Math.cos(az) * Math.sin(p)).normalize();
};
const azOf = (v) => Math.atan2(v.x, v.z);

const tray = P.makeTub(TRAY.w, TRAY.d, TRAY.h, 0x1b4fc4);
tray.position.set(TRAY.x, 0, TRAY.z);
scene.add(tray);
// clear hinged lid lying open in front of the tray
const lid = new THREE.Mesh(
  new THREE.BoxGeometry(TRAY.w + 0.006, 0.003, TRAY.d),
  new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, roughness: 0.04, clearcoat: 1, depthWrite: false }),
);
lid.position.set(TRAY.x, 0.012, TRAY.z + TRAY.d + 0.004);
lid.rotation.x = 0.05;
scene.add(lid);
for (const dx of [-0.11, 0, 0.11]) {
  const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.01, 0.012), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, roughness: 0.1 }));
  hinge.position.set(TRAY.x + dx, 0.012, TRAY.z + TRAY.d / 2 + 0.002);
  scene.add(hinge);
}

const bin = P.makeTub(BIN.w, BIN.d, BIN.h, 0x2a2c30, 0.006, { rough: 0.55, clear: 0.2 });
bin.position.set(BIN.x, 0, BIN.z);
scene.add(bin);
const binLabel = P.labelPlane("COUNTED", 0.085, 0.022, { bg: "#ffffff", ink: "#1d7a45" });
binLabel.position.set(BIN.x, BIN.h * 0.55, BIN.z + BIN.d / 2 + 0.0012);
scene.add(binLabel);

const mat = P.makeReviewMat(MAT.size);
mat.position.set(MAT.x, 0, MAT.z);
mat.rotation.y = 0;
scene.add(mat);

// desk clutter, placed like the real photo
const tapeRoll = P.makeTape();
tapeRoll.position.set(0.3, 0, 0.42);
scene.add(tapeRoll);
const mouse = P.makeMouse();
mouse.position.set(0.47, 0.012, 0.36);
mouse.rotation.y = 0.3;
scene.add(mouse);
const phone = P.makePhone();
phone.group.position.set(0.6, 0, 0.42);
phone.group.rotation.y = -0.25;
scene.add(phone.group);
const phoneAlertTex = P.tex(P.phoneLockCanvas("WORKSHOP · NOW", "Unknown object"));
const feedRT = new THREE.WebGLRenderTarget(512, 288, { samples: 4 });
const laptop = P.makeLaptop(P.stationUICanvas(), feedRT.texture);
laptop.group.position.set(-0.5, 0, 0.3);
laptop.group.rotation.y = 0.55;
scene.add(laptop.group);

// ---------------------------------------------------------------- SO-101
const arm = await loadSO101("so101/");
arm.root.rotation.y = -Math.PI / 2;
scene.add(arm.root);
// the arm lives on layer 1: the wrist camera leaves it out so its view stays readable
arm.root.traverse((o) => {
  if (o.isMesh) o.layers.set(1);
});

// station camera on its gooseneck: placed in the plane the wrist roll sweeps, so the pack can face it squarely
const PRES_AZ = THREE.MathUtils.degToRad(64);
const PRES_TCP = V3(Math.sin(PRES_AZ) * 0.25, 0.24, Math.cos(PRES_AZ) * 0.25);
// the arm's plane is offset from the base axis, so take the tool direction the arm actually reaches
const PRES_DIR = (() => {
  const r = arm.solveRobust(PRES_TCP, dirPitch(PRES_AZ, 70), 0, [[1.1, -0.9, 0.9, 1.1], [0, -1.2, 1.2, 0.6]], { dirWeight: 0.2 }, 30);
  arm.setQ([...r.q, 0]);
  return arm.tool().dir.clone();
})();
const PRES_CENTER = PRES_TCP.clone().addScaledVector(PRES_DIR, 0.054);
const sideways = V3(Math.cos(PRES_AZ), 0, -Math.sin(PRES_AZ)); // horizontal, back-right
const upPerp = V3(0, 1, 0).addScaledVector(PRES_DIR, -PRES_DIR.y).normalize();
const toCamDir = sideways.clone().multiplyScalar(0.82).addScaledVector(upPerp, 0.57).normalize();
const CAM_POS = PRES_CENTER.clone().addScaledVector(toCamDir, 0.2);
const goose = P.makeGooseneck(V3(CAM_POS.x + 0.1, 0, CAM_POS.z - 0.1), CAM_POS, PRES_CENTER);
scene.add(goose.group);
const stationCam = goose.cam;
stationCam.fov = 40;
stationCam.layers.enable(1);

const wristCam = new THREE.PerspectiveCamera(72, 16 / 9, 0.004, 3);
const mainCam = new THREE.PerspectiveCamera(34, W / H, 0.01, 20);
mainCam.layers.enable(1);

// ---------------------------------------------------------------- items
// Packs stand like books with their spines towards the arm, so the jaws can pinch the top seal
// from a 45° approach. Faces point left (towards the operator's side), jittered a little.
const tangentYaw = (x, z, jitterDeg) => Math.atan2(x, z) - Math.PI / 2 + THREE.MathUtils.degToRad(jitterDeg);
const ITEM_DEFS = {
  A: { key: "corn", x: -0.05, z: 0.19, jitter: 12, lean: 0.06, conf: 0.97 },
  B: { key: "corn", x: 0.055, z: 0.185, jitter: -9, lean: -0.05, conf: 0.96 },
  C: { key: "cocoa", x: 0.125, z: 0.215, jitter: 7, lean: 0.05, conf: 0.94 },
  E: { key: "tea", x: 0.0, z: 0.255, jitter: -5, lean: 0, conf: 0.9 },
  D: { key: "gummy", x: -0.085, z: 0.29, flat: true, yaw: Math.PI / 2, conf: 0.92 },
};
for (const d of Object.values(ITEM_DEFS)) if (!d.flat) d.yaw = tangentYaw(d.x, d.z, d.jitter);
const items = {};
for (const [id, d] of Object.entries(ITEM_DEFS)) {
  const it = P.makeItem(d.key);
  const pr = it.product;
  const o = {
    id,
    ...it,
    def: d,
    h: pr.h,
    w: pr.w,
    t: pr.t,
    grip: pr.kind === "box" ? 0.022 : 0.013,
    closed: pr.kind === "box" ? 0.34 : 0.06,
    trayPos: V3(d.x, TRAY.floor + (d.flat ? pr.t * 0.4 : pr.h / 2), d.z),
    trayQuat: new THREE.Quaternion().setFromEuler(d.flat ? new THREE.Euler(-Math.PI / 2, d.yaw, 0, "YXZ") : new THREE.Euler(d.lean, d.yaw, 0, "YXZ")),
  };
  o.top = d.flat ? o.trayPos.clone().add(V3(0, 0.012, 0)) : V3(0, pr.h / 2 - o.grip, 0).applyQuaternion(o.trayQuat).add(o.trayPos);
  o.faceN = V3(0, 0, 1).applyQuaternion(o.trayQuat).setY(0).normalize();
  o.mesh.position.copy(o.trayPos);
  o.mesh.quaternion.copy(o.trayQuat);
  scene.add(o.mesh);
  items[id] = o;
}

// ---------------------------------------------------------------- arm keyframes (IK solved once, interpolated in joint space)
const DOWN = V3(0, -1, 0);
const OPEN = 0.72;
const KF = [];
let lastQ = [0, -1.2, 1.2, 0.6, 0, 0.2];
const SEEDS = [[0, -1.2, 1.2, 0.6], [0.6, -0.9, 0.9, 1.1], [-0.6, -0.9, 1.0, 1.0], [0, -0.4, 0.6, 1.3], [1.2, -1.0, 1.3, 0.4], [-1.4, -0.8, 1.2, 0.8]];
const keyframe = (t, q) => {
  KF.push({ t, q: q.slice() });
  lastQ = q.slice();
};
const IKLOG = [];
function ikPose(tcp, dir, roll, grip, opts) {
  let best = arm.solve(tcp, dir, roll, lastQ, opts);
  if (best.err > 0.003) {
    const r = arm.solveRobust(tcp, dir, roll, SEEDS, opts, 20);
    if (r.err < best.err - 1e-4) best = r;
  }
  IKLOG.push(`${tcp.toArray().map((v) => v.toFixed(3)).join(",")} -> ${(best.err * 1000).toFixed(0)}mm ${THREE.MathUtils.radToDeg(2 * Math.asin(Math.min(1, best.dirErr / 2))).toFixed(0)}deg`);
  if (best.err > 0.004) console.warn(`IK miss ${(best.err * 1000).toFixed(1)} mm at`, tcp.toArray().map((v) => v.toFixed(3)).join(","));
  return [...best.q, roll, grip];
}
const withGrip = (q, g) => [...q.slice(0, 5), g];

function bestRoll(tcp, dir, scoreFn, opts) {
  const q0 = arm.solve(tcp, dir, lastQ[4] ?? 0, lastQ, opts).q;
  const J = arm.joints.wrist_roll;
  let best = null;
  for (let r = J.lower + 0.05; r <= J.upper - 0.05; r += 0.01) {
    arm.setQ([...q0, r]);
    const s = scoreFn(arm.tool(), r);
    if (!best || s > best.s) best = { roll: r, s };
  }
  return best.roll;
}

const HOME = () => ikPose(V3(0.03, 0.22, 0.2), dirPitch(0.1, 70), 0, 0.2, { dirWeight: 0.2 });
const OBS_TCP = V3(0.03, 0.14, 0.17);
const OBS_DIR = dirPitch(0.12, 28);
const OBSERVE = () => {
  // roll so the wrist image comes out upright (far side of the tray at the top)
  const up = V3(0, 1, 0).addScaledVector(OBS_DIR, -OBS_DIR.y).normalize();
  const r = bestRoll(OBS_TCP, OBS_DIR, (tl) => V3().crossVectors(tl.dir, tl.close).dot(up));
  return ikPose(OBS_TCP, OBS_DIR, r, 0.35, { dirWeight: 0.2 });
};

const GW = { dirWeight: 0.15 };
function cycle(it, t, D, dest) {
  const ev = {};
  const gDir = dirPitch(azOf(it.top), 45);
  const pre = it.top.clone().add(V3(0, 0.05, 0));
  const gRoll = bestRoll(pre, gDir, (tl, r) => Math.abs(tl.close.dot(it.faceN)) - 0.03 * Math.abs(r), GW);
  {
    const q = arm.solve(pre, gDir, gRoll, lastQ, GW).q;
    arm.setQ([...q, gRoll]);
    it.sign = Math.sign(arm.tool().close.dot(it.faceN)) || 1;
    it.gripRoll = gRoll;
  }
  t += D.pre;
  keyframe(t, ikPose(pre, gDir, gRoll, OPEN, GW));
  ev.pre = t;
  t += D.down;
  keyframe(t, ikPose(it.top, gDir, gRoll, OPEN, GW));
  ev.grasp = t;
  t += D.close;
  keyframe(t, withGrip(lastQ, it.closed));
  ev.closed = t;
  t += D.lift;
  keyframe(t, ikPose(pre.clone().add(V3(0, 0.03, 0)), dirPitch(azOf(it.top), 55), gRoll, it.closed, GW));
  ev.lifted = t;
  // present: front to the station camera first, then roll until the barcode faces it
  const center = PRES_TCP.clone().addScaledVector(PRES_DIR, it.h / 2 - it.grip);
  const toCam = CAM_POS.clone().sub(center).normalize();
  const rollFront = bestRoll(PRES_TCP, PRES_DIR, (tl) => it.sign * tl.close.dot(toCam), { dirWeight: 0.2 });
  const rollBack = bestRoll(PRES_TCP, PRES_DIR, (tl, r) => -it.sign * tl.close.dot(toCam) - 0.02 * Math.abs(r - rollFront - Math.PI), { dirWeight: 0.2 });
  it.toCam = toCam;
  t += D.toShow;
  keyframe(t, ikPose(PRES_TCP, PRES_DIR, rollFront, it.closed, { dirWeight: 0.2 }));
  ev.shown = t;
  t += D.roll;
  keyframe(t, ikPose(PRES_TCP, PRES_DIR, rollBack, it.closed, { dirWeight: 0.2 }));
  ev.rolled = t;
  t += D.hold;
  keyframe(t, lastQ);
  ev.held = t;
  t += D.toDrop;
  keyframe(t, ikPose(dest.tcp, dest.dir, dest.roll ?? 0, it.closed, { dirWeight: 0.15 }));
  ev.atDrop = t;
  ev.release = t + D.open * 0.35;
  t += D.open;
  keyframe(t, withGrip(lastQ, OPEN));
  it.ev = ev;
  it.dest = dest;
  return t;
}

const outward = (x, z) => V3(x, 0, z).normalize();
const binDrop = { tcp: V3(BIN.x + 0.01, 0.16, BIN.z), dir: dirPitch(azOf(V3(BIN.x, 0, BIN.z)), 30), roll: 0 };
const matDrop = { tcp: V3(MAT.x + 0.015, 0.14, MAT.z), dir: dirPitch(azOf(V3(MAT.x, 0, MAT.z)), 35), roll: 0 };

// rest poses (lying flat, front up, lengthwise in the bin)
const flat = (yaw) => new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, yaw, 0, "YXZ"));
items.A.rest = { pos: V3(BIN.x - 0.006, BIN.floor + 0.013, BIN.z + 0.008), quat: flat(0.06) };
items.B.rest = { pos: V3(BIN.x + 0.008, BIN.floor + 0.034, BIN.z - 0.006), quat: flat(-0.12) };
items.C.rest = { pos: V3(BIN.x - 0.002, BIN.floor + 0.054, BIN.z + 0.018), quat: flat(0.2) };
items.E.rest = { pos: V3(MAT.x, 0.0162, MAT.z), quat: flat(0.1) };

const FAST = { pre: 0.46, down: 0.22, close: 0.12, lift: 0.22, toShow: 0.42, roll: 0.42, hold: 0.18, toDrop: 0.44, open: 0.14 };
{
  keyframe(0, HOME());
  keyframe(2.6, lastQ);
  keyframe(3.3, OBSERVE());
  keyframe(5.4, lastQ);
  let t = cycle(items.A, 5.4, { pre: 0.8, down: 0.5, close: 0.3, lift: 0.55, toShow: 1.1, roll: 1.4, hold: 1.1, toDrop: 1.2, open: 0.25 }, binDrop);
  keyframe(13.5, OBSERVE());
  keyframe(14.6, lastQ);
  t = cycle(items.B, 14.6, FAST, binDrop);
  t = cycle(items.C, 17.3, FAST, binDrop);
  t = cycle(items.E, 20.0, { pre: 0.6, down: 0.4, close: 0.25, lift: 0.45, toShow: 0.9, roll: 1.1, hold: 1.2, toDrop: 1.1, open: 0.25 }, matDrop);
  keyframe(27.3, OBSERVE());
  const preD = items.D.top.clone().add(V3(0, 0.06, 0));
  keyframe(28.6, ikPose(preD, dirPitch(azOf(preD), 45), 0, OPEN, GW));
  keyframe(30.5, lastQ);
}

function armAt(t) {
  let i = 0;
  while (i < KF.length - 2 && KF[i + 1].t <= t) i++;
  const a = KF[i], b = KF[i + 1];
  const u = smooth((t - a.t) / (b.t - a.t));
  arm.setQ(a.q.map((v, k) => lerp(v, b.q[k], u)));
}

// ---------------------------------------------------------------- item motion
const _p = V3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
function attached(it, pos, quat) {
  const { tip, dir, close } = arm.tool();
  const y = dir.clone().negate();
  const z = close.clone().multiplyScalar(it.sign);
  z.addScaledVector(y, -z.dot(y)).normalize();
  const x = V3().crossVectors(y, z);
  quat.setFromRotationMatrix(_m.makeBasis(x, y, z));
  pos.copy(tip).addScaledVector(dir, it.h / 2 - it.grip);
}
// release poses, cached once the keyframes exist
for (const it of Object.values(items)) {
  if (!it.ev) continue;
  armAt(it.ev.release);
  it.relPos = V3();
  it.relQuat = new THREE.Quaternion();
  attached(it, it.relPos, it.relQuat);
}
const FALL = 0.36;
function placeItem(it, t) {
  const e = it.ev;
  const m = it.mesh;
  if (!e || t < e.closed) {
    m.position.copy(it.trayPos);
    m.quaternion.copy(it.trayQuat);
    return "tray";
  }
  if (t < e.release) {
    attached(it, _p, _q);
    if (t < e.lifted) {
      const u = smooth((t - e.closed) / (e.lifted - e.closed));
      m.position.lerpVectors(it.trayPos, _p, u);
      m.quaternion.slerpQuaternions(it.trayQuat, _q, u);
    } else {
      m.position.copy(_p);
      m.quaternion.copy(_q);
    }
    return "held";
  }
  const u = clamp01((t - e.release) / FALL);
  m.position.set(lerp(it.relPos.x, it.rest.pos.x, easeOut(u)), lerp(it.relPos.y, it.rest.pos.y, easeIn(u)), lerp(it.relPos.z, it.rest.pos.z, easeOut(u)));
  m.quaternion.slerpQuaternions(it.relQuat, it.rest.quat, smooth(u * 1.15));
  return u < 1 ? "falling" : "rest";
}

function applyTime(t) {
  armAt(t);
  for (const it of Object.values(items)) it.state = placeItem(it, t);
  phone.screenMat.map = t >= T.phoneIn ? phoneAlertTex : null;
  phone.screenMat.color.set(t >= T.phoneIn ? 0xffffff : 0x050506);
  phone.screenMat.needsUpdate = true;
  scene.updateMatrixWorld(true);
  // wrist camera rides on the gripper
  const tl = arm.tool();
  // palm view: the target sits between the jaw tips
  wristCam.position.copy(tl.tip).addScaledVector(tl.dir, -0.13);
  wristCam.up.copy(V3().crossVectors(tl.dir, tl.close)).normalize();
  wristCam.lookAt(tl.tip.clone().addScaledVector(tl.dir, 0.2));
  wristCam.updateMatrixWorld(true);
}

// barcode-found moments, measured from the motion itself
function foundTime(it) {
  const e = it.ev;
  for (let t = e.shown; t <= e.held; t += 1 / 120) {
    armAt(t);
    const tl = arm.tool();
    if (-it.sign * tl.close.dot(it.toCam) > 0.93) return t;
  }
  return e.rolled;
}
const T = {};
for (const id of ["A", "B", "C", "E"]) {
  const e = items[id].ev;
  e.found = foundTime(items[id]);
  e.result = e.found + 0.35;
}
T.phoneIn = items.E.ev.result + 0.5;

// ---------------------------------------------------------------- main camera shots
const SHOTS = [
  { t: [0, 2.6], p: [[-0.34, 0.1, 0.5], [-0.25, 0.12, 0.46]], g: [[0.06, 0.1, 0.2], [0.05, 0.13, 0.17]], fov: 30 },
  { t: [2.6, 5.4], p: [[-0.42, 0.56, 0.86], [-0.36, 0.53, 0.8]], g: [[0.08, 0.15, 0.03], [0.07, 0.15, 0.04]], fov: 36 },
  { t: [5.4, 7.6], p: [[-0.42, 0.34, 0.5], [-0.38, 0.31, 0.46]], g: [[-0.02, 0.12, 0.16], [-0.02, 0.13, 0.16]], fov: 32 },
  { t: [7.6, 11.5], p: [[-0.1, 0.41, 0.64], [-0.07, 0.4, 0.61]], g: [[0.482, 0.271, -0.161], [0.49, 0.27, -0.15]], fov: 32 },
  { t: [11.5, 14.6], p: [[0.05, 0.5, 0.7], [-0.02, 0.5, 0.68]], g: [[-0.13, 0.05, 0.08], [-0.13, 0.05, 0.08]], fov: 34 },
  { t: [14.6, 20.0], p: [[0.62, 0.62, 0.62], [0.5, 0.6, 0.7]], g: [[0.0, 0.06, 0.07], [0.0, 0.06, 0.07]], fov: 36 },
  { t: [20.0, 22.2], p: [[-0.3, 0.32, 0.62], [-0.26, 0.3, 0.58]], g: [[0.02, 0.1, 0.2], [0.02, 0.11, 0.2]], fov: 32 },
  { t: [22.2, 26.4], p: [[-0.38, 0.55, 0.72], [-0.34, 0.52, 0.68]], g: [[-0.06, 0.1, 0.0], [-0.06, 0.1, 0.0]], fov: 36 },
  { t: [26.4, 30.01], p: [[-0.3, 0.5, 0.8], [-0.5, 0.78, 1.18]], g: [[-0.02, 0.08, 0.05], [-0.28, 0.06, 0.08]], fov: 34 },
];
function cameraAt(t) {
  const s = SHOTS.find((s) => t >= s.t[0] && t < s.t[1]) ?? SHOTS[SHOTS.length - 1];
  const u = sine((t - s.t[0]) / (s.t[1] - s.t[0]));
  const p = s.p[0].map((v, i) => lerp(v, s.p[1][i], u));
  const g = s.g[0].map((v, i) => lerp(v, s.g[1][i], u));
  const drift = 0.0025;
  mainCam.position.set(p[0] + Math.sin(t * 1.3) * drift, p[1] + Math.sin(t * 1.7 + 1) * drift, p[2]);
  mainCam.fov = s.fov;
  mainCam.aspect = W / H;
  mainCam.updateProjectionMatrix();
  mainCam.lookAt(g[0], g[1], g[2]);
  mainCam.updateMatrixWorld(true);
}

// ---------------------------------------------------------------- snapshots (catalog photos and captures)
function grab(sc, cam, w, h) {
  renderer.setScissorTest(true);
  renderer.setViewport(0, 0, w, h);
  renderer.setScissor(0, 0, w, h);
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
  renderer.shadowMap.needsUpdate = true;
  renderer.render(sc, cam);
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, W, H);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  c.getContext("2d").drawImage(renderer.domElement, 0, H - h, w, h, 0, 0, w, h);
  return c.toDataURL("image/jpeg", 0.9);
}

const studio = new THREE.Scene();
studio.background = new THREE.Color(0xd4d6d9);
studio.environment = envTex;
studio.add(new THREE.HemisphereLight(0xffffff, 0x777777, 0.7));
const sKey = new THREE.DirectionalLight(0xffffff, 2.2);
sKey.position.set(-0.4, 0.8, 0.7);
sKey.castShadow = true;
Object.assign(sKey.shadow.camera, { left: -0.2, right: 0.2, top: 0.2, bottom: -0.2 });
studio.add(sKey);
const sFloor = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshStandardMaterial({ color: 0xc9cbce, roughness: 0.9 }));
sFloor.rotation.x = -Math.PI / 2;
sFloor.receiveShadow = true;
studio.add(sFloor);
const refPhotos = {};
for (const key of ["corn", "cocoa", "gummy", "tea"]) {
  const it = P.makeItem(key);
  it.mesh.position.set(0, it.product.h / 2, 0);
  it.mesh.rotation.y = 0.25;
  studio.add(it.mesh);
  const cam = new THREE.PerspectiveCamera(30, 4 / 3, 0.01, 5);
  const dist = it.product.h * 2.6;
  cam.position.set(0.05, it.product.h * 0.75, dist);
  cam.lookAt(0, it.product.h * 0.48, 0);
  refPhotos[key] = grab(studio, cam, 400, 300);
  studio.remove(it.mesh);
}
const captures = {};
for (const id of ["A", "B", "C", "E"]) {
  applyTime(items[id].ev.found + 0.12);
  captures[id] = grab(scene, stationCam, 640, 360);
}

// ---------------------------------------------------------------- UI state
const CATALOG = [
  { key: "corn", name: "Corn Curls BBQ", category: "Consumables", count: 6, checked: "3 d", changes: [] },
  { key: "cocoa", name: "Cocoa Bear Biscuits", category: "Consumables", count: 2, checked: "5 d", changes: [] },
  { key: "gummy", name: "Gummy Crabs", category: "Consumables", count: 4, checked: "8 d", due: true, changes: [] },
];
const catByKey = Object.fromEntries(CATALOG.map((c) => [c.key, c]));
const SCANS = ["A", "B", "C", "E"].map((id) => {
  const it = items[id];
  const known = id !== "E";
  const c = catByKey[it.key];
  const ev = { id, it, known, at: it.ev.result, found: it.ev.found };
  if (known) {
    ev.from = c.count + c.changes.length;
    ev.to = ev.from + 1;
    c.changes.push(it.ev.result);
  }
  return ev;
});

const BASE_CLOCK = 15 * 3600 + 43 * 60 + 52;
function clockAt(t) {
  let s = t + (Math.min(Math.max(t, 14.6), 20) - 14.6) * 3;
  const sec = Math.floor(BASE_CLOCK + s);
  const h = Math.floor(sec / 3600) % 12 || 12, m = Math.floor(sec / 60) % 60, ss = sec % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(ss).padStart(2, "0")} PM`;
}

// log rows
const logRows = SCANS.map((s) => {
  const row = document.createElement("div");
  row.className = "row";
  const pr = s.it.product;
  row.innerHTML = s.known
    ? `<span class="time">${clockAt(s.at)}</span><span class="log-type" data-type="scan">▣ Scanned +1</span><img src="${captures[s.id]}" alt=""><span class="name">${pr.name}<span class="sub">EAN ${pr.code}</span></span><span class="det">Count <b>${s.from}</b> → <b>${s.to}</b> · barcode match</span>`
    : `<span class="time">${clockAt(s.at)}</span><span class="log-type" data-type="unknown">▲ Unknown</span><img src="${captures[s.id]}" alt=""><span class="name alert">Unknown object<span class="sub">green tea wafers box</span></span><span class="det">EAN ${pr.code} · not in catalog · Manager notified</span>`;
  row.style.display = "none";
  $("log-rows").appendChild(row);
  return { s, row };
});

// catalog prints (strip + window)
function printEl(c) {
  const el = document.createElement("article");
  el.className = "print";
  if (c.due) el.dataset.due = "";
  el.innerHTML = `<img src="${refPhotos[c.key]}" alt=""><span class="print-cat">${c.category}</span><span class="print-name">${c.name}</span><span class="print-meta"><span class="print-count">${c.count}</span><span class="print-date">checked ${c.checked} ago</span></span>`;
  return el;
}
const stripPrints = CATALOG.map((c) => {
  const el = printEl(c);
  $("cat-grid").appendChild(el);
  return { c, el, count: el.querySelector(".print-count"), date: el.querySelector(".print-date") };
});
const winCat = [...CATALOG, { key: "tea", name: "Green tea wafers box", category: "Not registered", count: "?", checked: "", unknown: true, changes: [] }];
const winPrints = winCat.map((c) => {
  const el = printEl(c);
  if (c.unknown) {
    el.style.opacity = "0.92";
    el.querySelector(".print-meta").innerHTML = `<span class="log-type" data-type="unknown">▲ For review</span>`;
  }
  $("catwin-grid").appendChild(el);
  return { c, el, count: el.querySelector(".print-count"), date: el.querySelector(".print-date") };
});
$("catwin-sub").textContent = "4 events · 3 scanned in · 1 for review";

// result card (first scan)
{
  const s = SCANS[0];
  $("card-shot").src = captures.A;
  $("card-title").textContent = s.it.product.name;
  $("card-line").innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12.5l4.5 4.5L19.5 6.5"/></svg>Scanned in · EAN ${s.it.product.code}`;
  $("card-count").innerHTML = `<s>${s.from}</s>${s.to}`;
  $("card-checked").innerHTML = `Now<small>was 3 d ago</small>`;
}
$("msg-img").src = captures.E;
$("msg-detail").textContent = `EAN ${items.E.product.code} · not in catalog. Set aside at Station 1.`;
await Promise.all([...document.querySelectorAll("img")].map((im) => im.decode().catch(() => {})));

// chapters
const CHAPTERS = [
  { t: [2.6, 5.4], n: "01", title: "Look", cap: "Wrist camera maps the tray and picks the best grip." },
  { t: [5.4, 7.6], n: "02", title: "Grab", cap: "Wrist turns to the grip angle, then lifts." },
  { t: [7.6, 11.5], n: "03", title: "Show", cap: "Turns the pack until the station camera reads the barcode." },
  { t: [11.5, 14.6], n: "04", title: "Count", cap: "One scan, one unit. It leaves the tray, so it is never counted twice." },
  { t: [14.6, 20.0], n: "05", title: "Repeat", cap: "Every scan lands in the log. The catalog keeps count." },
  { t: [20.0, 26.4], n: "06", title: "Unknown", cap: "Barcode not registered: the manager gets the photo, the item is set aside." },
];

// callouts (establishing shot)
const CALLOUTS = [
  { text: "SO-101 + wrist cam", anchor: () => arm.links.wrist_camera_link.getWorldPosition(V3()), dx: -60, dy: -150 },
  { text: "Station camera", anchor: () => CAM_POS.clone(), dx: -230, dy: 40 },
  { text: "Intake tray", anchor: () => V3(TRAY.x + 0.05, TRAY.h, TRAY.z + TRAY.d / 2), dx: -60, dy: 110 },
  { text: "Counted", anchor: () => V3(BIN.x, BIN.h, BIN.z + BIN.d / 2), dx: -200, dy: -30, cls: "" },
  { text: "Set aside", anchor: () => V3(MAT.x, 0.002, MAT.z), dx: -190, dy: -40, cls: "red" },
];
for (const c of CALLOUTS) {
  c.el = document.createElement("span");
  c.el.className = "callout" + (c.cls ? " " + c.cls : "");
  c.el.textContent = c.text;
  $("callouts").appendChild(c.el);
}

const SHORT = { corn: "corn curls", cocoa: "cocoa bear", tea: "tea wafers", gummy: "gummy crabs" };
const PIP_WRIST = { x: 1296, y: 56, w: 560, h: 315 };
const PIP_STATION = { x: 1136, y: 56, w: 720, h: 405 };

function project(v, cam, r = { x: 0, y: 0, w: W, h: H }) {
  const p = v.clone().project(cam);
  return { x: r.x + ((p.x + 1) / 2) * r.w, y: r.y + ((1 - p.y) / 2) * r.h, ok: p.z < 1 && p.z > -1 };
}
function boxOf(it, cam, r) {
  const hw = it.w / 2, hh = it.h / 2, ht = it.t / 2;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, ok = true;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const p = project(V3(sx * hw, sy * hh, sz * ht).applyMatrix4(it.mesh.matrixWorld), cam, r);
    ok = ok && p.ok;
    x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
  }
  return { x0: Math.max(r.x, x0), y0: Math.max(r.y, y0), x1: Math.min(r.x + r.w, x1), y1: Math.min(r.y + r.h, y1), ok: ok && x1 > r.x && x0 < r.x + r.w && y1 > r.y && y0 < r.y + r.h };
}

function setOv(el, v, { dx = 0, dy = 18, scale = 1 } = {}) {
  el.style.visibility = v > 0.002 ? "visible" : "hidden";
  el.style.opacity = String(clamp01(v));
  const e = easeOut(v);
  el.style.transform = `translate(${(1 - e) * dx}px, ${(1 - e) * dy}px) scale(${lerp(scale, 1, e)})`;
}

let lastChapter = null;
function updateUI(t) {
  let svg = "";
  // title
  setOv($("title"), win(t, 0.12, 2.45, 0.35, 0.25), { dx: -80, dy: 0 });
  // chapter
  const ch = CHAPTERS.find((c) => t >= c.t[0] && t < c.t[1]);
  const chEl = $("chapter");
  if (ch) {
    if (ch !== lastChapter) {
      chEl.querySelector(".num").textContent = ch.n;
      chEl.querySelector(".t").textContent = ch.title;
      chEl.querySelector(".cap").textContent = ch.cap;
      lastChapter = ch;
    }
    setOv(chEl, Math.min(1, (t - ch.t[0]) / 0.28, ch.t[1] === 26.4 ? (ch.t[1] - t) / 0.3 : 1), { dx: -50, dy: 0 });
  } else {
    setOv(chEl, 0);
    lastChapter = null;
  }
  setOv($("speed"), win(t, 14.75, 19.95, 0.25, 0.2), { dx: -40, dy: 0 });

  // callouts
  for (const [i, c] of CALLOUTS.entries()) {
    const v = win(t, 2.75 + i * 0.1, 4.3, 0.25, 0.25);
    if (v <= 0) {
      c.el.style.visibility = "hidden";
      continue;
    }
    const a = project(c.anchor(), mainCam);
    const lx = a.x + c.dx, ly = a.y + c.dy;
    c.el.style.visibility = "visible";
    c.el.style.opacity = String(v);
    c.el.style.transform = `translate(${lx}px, ${ly}px) translate(-50%, -50%)`;
    const k = easeOut(v);
    svg += `<line x1="${a.x}" y1="${a.y}" x2="${lerp(a.x, lx, k)}" y2="${lerp(a.y, ly, k)}" stroke="${c.cls === "red" ? "#a3162b" : "#111"}" stroke-width="2.5" opacity="${v}"/><circle cx="${a.x}" cy="${a.y}" r="6" fill="${c.cls === "red" ? "#a3162b" : "#111"}" stroke="#fff" stroke-width="2" opacity="${v}"/>`;
  }
  setOv($("real"), win(t, 2.75, 4.3, 0.3, 0.25), { dx: 60, dy: 30 });

  // wrist PiP
  const vw = win(t, 4.05, 7.2, 0.35, 0.3);
  const pw = $("pip-wrist");
  if (vw > 0) {
    pw.style.visibility = "visible";
    pw.style.height = `${PIP_WRIST.h * easeOut(vw)}px`;
    pw.style.opacity = "1";
    const r = { ...PIP_WRIST, h: PIP_WRIST.h * easeOut(vw) };
    pipRects.push({ cam: wristCam, rect: r, full: PIP_WRIST });
    if (vw >= 1) {
      const target = items.A;
      const list = ["A", "B", "C", "E", "D"];
      list.forEach((id, i) => {
        const it = items[id];
        if (it.state !== "tray" && !(id === "A" && t < 7.2)) return;
        const appear = clamp01((t - 4.35 - i * 0.1) / 0.2);
        if (appear <= 0) return;
        const isT = id === "A" && t >= 4.9;
        if (t >= 5.4 && !isT) return;
        const b = boxOf(it, wristCam, PIP_WRIST);
        if (!b.ok) return;
        const col = isT ? "#ff3b4e" : "#ffe14d";
        svg += `<rect x="${b.x0}" y="${b.y0}" width="${b.x1 - b.x0}" height="${b.y1 - b.y0}" fill="none" stroke="${col}" stroke-width="${isT ? 4 : 2.5}" opacity="${appear}"/>`;
        const label = `${SHORT[it.key]} ${it.def.conf.toFixed(2)}`;
        const lw = label.length * 10.5 + 14;
        const below = (i % 2 === 1 || b.y0 - 24 < PIP_WRIST.y + 44) && b.y1 + 24 < PIP_WRIST.y + PIP_WRIST.h;
        const ly = below ? b.y1 + 2 : Math.max(PIP_WRIST.y + 2, b.y0 - 24);
        svg += `<rect x="${b.x0}" y="${ly}" width="${lw}" height="22" fill="${col}" opacity="${appear}"/><text x="${b.x0 + 7}" y="${ly + 16}" font-family="Courier Prime, monospace" font-weight="700" font-size="16" fill="#111" opacity="${appear}">${label}</text>`;
        if (isT) {
          const g = project(it.top, wristCam, PIP_WRIST);
          const a1 = project(it.top.clone().addScaledVector(it.faceN, 0.035), wristCam, PIP_WRIST);
          const a2 = project(it.top.clone().addScaledVector(it.faceN, -0.035), wristCam, PIP_WRIST);
          svg += `<line x1="${a1.x}" y1="${a1.y}" x2="${a2.x}" y2="${a2.y}" stroke="#ff3b4e" stroke-width="4"/><circle cx="${g.x}" cy="${g.y}" r="9" fill="none" stroke="#fff" stroke-width="3"/>`;
          const rollDeg = Math.round(THREE.MathUtils.radToDeg(it.gripRoll));
          const gx = Math.min(b.x1 + 8, PIP_WRIST.x + PIP_WRIST.w - 196);
          svg += `<rect x="${gx}" y="${b.y1 - 30}" width="188" height="28" fill="#a3162b"/><text x="${gx + 8}" y="${b.y1 - 10}" font-family="Courier Prime, monospace" font-weight="700" font-size="18" fill="#fff">BEST GRIP · ${rollDeg > 0 ? "+" : ""}${rollDeg}°</text>`;
        }
      });
    }
  } else pw.style.visibility = "hidden";

  // station PiP (scan A and unknown E)
  const scanWin = [
    { s: SCANS[0], a: 8.3, b: 11.45 },
    { s: SCANS[3], a: items.E.ev.shown - 0.55, b: T.phoneIn - 0.05 },
  ].find((w) => t > w.a && t < w.b);
  const ps = $("pip-station");
  if (scanWin) {
    const v = win(t, scanWin.a, scanWin.b, 0.35, 0.3);
    ps.style.visibility = "visible";
    ps.style.height = `${PIP_STATION.h * easeOut(v)}px`;
    const r = { ...PIP_STATION, h: PIP_STATION.h * easeOut(v) };
    pipRects.push({ cam: stationCam, rect: r, full: PIP_STATION });
    const s = scanWin.s;
    const codeChip = $("code-chip"), verdict = $("verdict-chip");
    if (v >= 1) {
      if (t < s.found) {
        const k = ((t - scanWin.a) * 1.4) % 2;
        const yy = PIP_STATION.y + PIP_STATION.h * (0.12 + 0.76 * (k < 1 ? k : 2 - k));
        svg += `<line x1="${PIP_STATION.x + 20}" y1="${yy}" x2="${PIP_STATION.x + PIP_STATION.w - 20}" y2="${yy}" stroke="#ff3b3b" stroke-width="3" opacity="0.85"/>`;
        svg += corners(PIP_STATION.x + 150, PIP_STATION.y + 70, PIP_STATION.w - 300, PIP_STATION.h - 140, "#fff", 0.9);
        codeChip.style.visibility = "visible";
        codeChip.textContent = "Looking for a barcode…";
        verdict.style.visibility = "hidden";
      } else {
        const quad = s.it.quad.map((q) => project(q.clone().applyMatrix4(s.it.mesh.matrixWorld), stationCam, PIP_STATION));
        const col = s.known ? "#25c26a" : "#ff3b4e";
        svg += `<polygon points="${quad.map((q) => `${q.x},${q.y}`).join(" ")}" fill="${col}" fill-opacity="0.16" stroke="${col}" stroke-width="4"/>`;
        const digits = s.it.product.code;
        const n = Math.min(13, Math.floor(((t - s.found) / 0.32) * 13));
        codeChip.style.visibility = "visible";
        codeChip.textContent = `EAN ${digits.slice(0, n)}${n < 13 ? "_" : ""}`;
        const vv = clamp01((t - s.at) / 0.2);
        verdict.style.visibility = vv > 0 ? "visible" : "hidden";
        verdict.style.opacity = String(vv);
        verdict.className = "chip " + (s.known ? "ok" : "bad");
        verdict.textContent = s.known ? `Match · ${s.it.product.name}` : "Not in catalog";
      }
    } else {
      codeChip.style.visibility = "hidden";
      verdict.style.visibility = "hidden";
    }
  } else {
    ps.style.visibility = "hidden";
    $("code-chip").style.visibility = "hidden";
    $("verdict-chip").style.visibility = "hidden";
  }

  // result card
  setOv($("card"), win(t, SCANS[0].at + 0.1, 14.55, 0.3, 0.3), { dx: 40, dy: 0 });

  // logs
  const firstLog = SCANS[0].at + 0.9;
  setOv($("logs"), win(t, firstLog, 26.3, 0.3, 0.3), { dy: 30 });
  let shown = 0;
  for (let i = logRows.length - 1; i >= 0; i--) {
    const { s, row } = logRows[i];
    const at = s.at + 0.9;
    if (t < at || shown >= 3) {
      row.style.display = "none";
      continue;
    }
    shown++;
    row.style.display = "grid";
    row.style.order = String(-i);
    const v = clamp01((t - at) / 0.35);
    row.style.opacity = String(v);
    row.style.transform = `translateX(${(1 - easeOut(v)) * -30}px)`;
    row.style.background = t - at < 1.2 ? (s.known ? "#e9f5ee" : "#fbecee") : "#fff";
  }
  $("log-rows").style.display = "flex";
  $("log-rows").style.flexDirection = "column";
  const nLogs = logRows.filter((r) => t >= r.s.at + 0.9).length;
  $("logs-sub").textContent = `${nLogs} ${nLogs === 1 ? "event" : "events"} today · every scan keeps its photo`;

  // catalog strip
  setOv($("catalog"), win(t, 14.7, 20.0, 0.3, 0.3), { dx: 40, dy: 0 });
  for (const p of [...stripPrints, ...winPrints]) {
    if (p.c.unknown) continue;
    const done = p.c.changes.filter((at) => t >= at);
    p.count.textContent = String(p.c.count + done.length);
    const lastAt = done[done.length - 1];
    const pulse = lastAt !== undefined ? clamp01(1 - (t - lastAt) / 0.6) : 0;
    p.count.style.transform = `scale(${1 + 0.45 * pulse})`;
    p.count.style.color = pulse > 0 ? "#1d7a45" : "";
    if (done.length) {
      p.date.textContent = "checked now";
      p.date.classList.add("now");
      p.el.removeAttribute("data-due");
    } else {
      p.date.textContent = `checked ${p.c.checked} ago`;
      p.date.classList.remove("now");
      if (p.c.due) p.el.dataset.due = "";
    }
  }

  // manager phone
  const vp = win(t, T.phoneIn, 26.6, 0.4, 0.3);
  setOv($("phone"), vp, { dx: 80, dy: 0, scale: 0.96 });
  $("phone").style.transform += " scale(0.86)";
  const vb = win(t, T.phoneIn + 0.25, T.phoneIn + 2.2, 0.35, 0.35);
  $("banner").style.opacity = String(vb);
  $("banner").style.transform = `translateY(${(1 - easeOut(vb)) * -24}px)`;
  const vm = clamp01((t - T.phoneIn - 0.55) / 0.4);
  $("msg").style.opacity = String(vm);
  $("msg").style.transform = `translateY(${(1 - easeOut(vm)) * 14}px)`;

  // catalog window + end card
  setOv($("catwin"), win(t, 26.4, 28.6, 0.35, 0.35), { dx: 60, dy: 0 });
  setOv($("end"), win(t, 27.9, 31, 0.4, 0.3), { dx: -80, dy: 0 });

  $("draw").innerHTML = svg;
}

function corners(x, y, w, h, col, op) {
  const L = 34;
  return `<path d="M${x} ${y + L}V${y}H${x + L}M${x + w - L} ${y}H${x + w}V${y + L}M${x + w} ${y + h - L}V${y + h}H${x + w - L}M${x + L} ${y + h}H${x}V${y + h - L}" fill="none" stroke="${col}" stroke-width="4" opacity="${op}"/>`;
}

// ---------------------------------------------------------------- frame
let pipRects = [];
function renderFrame(t) {
  applyTime(t);
  cameraAt(t);
  pipRects = [];
  updateUI(t); // fills pipRects and the overlay for this frame
  renderer.shadowMap.needsUpdate = true;
  // laptop feed shows what the station camera sees
  stationCam.aspect = 16 / 9;
  stationCam.updateProjectionMatrix();
  renderer.setRenderTarget(feedRT);
  renderer.render(scene, stationCam);
  renderer.setRenderTarget(null);
  renderer.setViewport(0, 0, W, H);
  renderer.render(scene, mainCam);
  for (const { cam, rect, full } of pipRects) {
    if (rect.h < 2) continue;
    const y = H - rect.y - rect.h;
    renderer.setScissorTest(true);
    renderer.setScissor(rect.x, y, rect.w, rect.h);
    // keep the full PiP framing while the frame wipes open
    renderer.setViewport(full.x, H - full.y - full.h, full.w, full.h);
    cam.aspect = full.w / full.h;
    cam.updateProjectionMatrix();
    renderer.render(scene, cam);
    renderer.setScissorTest(false);
  }
  renderer.setViewport(0, 0, W, H);
}

window.seek = (t) => {
  renderFrame(Math.max(0, Math.min(DUR - 1e-3, t)));
  return true;
};
window.DUR = DUR;
window.ikTest = (tcp, dir, dirWeight = 0.35) => {
  const best = arm.solveRobust(V3(...tcp), V3(...dir), 0, SEEDS, { dirWeight }, 40);
  return `${(best.err * 1000).toFixed(0)}/${Math.round(THREE.MathUtils.radToDeg(Math.acos(Math.min(1, 1 - (best.dirErr * best.dirErr) / 2))))}°`;
};
window.shoulder = () => arm.jointPos("shoulder_lift").toArray().map((v) => +v.toFixed(3));
window.debugInfo = () => ({ IKLOG, T, ev: Object.fromEntries(Object.entries(items).map(([k, v]) => [k, v.ev])), kf: KF.length });

// ---------------------------------------------------------------- live player
const stage = $("stage");
function fit() {
  const ctl = RENDER ? 0 : 56;
  const s = Math.min(innerWidth / W, (innerHeight - ctl) / H);
  stage.style.transform = `scale(${s})`;
  $("viewport").style.bottom = ctl + "px";
}
addEventListener("resize", fit);
fit();
$("loading").remove();

if (RENDER) {
  window.seek(0);
  window.ready = true;
} else {
  let playing = true, t = 0, last = performance.now();
  const scrub = $("scrub"), clock = $("clock"), play = $("play");
  play.onclick = () => {
    playing = !playing;
    play.textContent = playing ? "❚❚" : "▶";
    last = performance.now();
  };
  scrub.oninput = () => {
    t = +scrub.value;
    window.seek(t);
  };
  addEventListener("keydown", (e) => {
    if (e.code === "Space") {
      e.preventDefault();
      play.click();
    }
  });
  const loop = (now) => {
    if (playing) {
      t = (t + (now - last) / 1000) % DUR;
      window.seek(t);
      scrub.value = String(t);
    }
    clock.textContent = `${t.toFixed(1)} s`;
    last = now;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  window.ready = true;
}
