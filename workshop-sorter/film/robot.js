// SO-101 follower arm (with wrist camera) built from TheRobotStudio's URDF and STL meshes.
// Minimal URDF reader + forward kinematics + damped-least-squares IK.
import * as THREE from "three";
import { STLLoader } from "three/addons/loaders/STLLoader.js";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

const nums = (s, d = "0 0 0") => (s || d).trim().split(/\s+/).map(Number);
const kids = (el, tag) => [...el.children].filter((c) => c.tagName === tag);

function applyOrigin(obj, o) {
  if (!o) return;
  const [x, y, z] = nums(o.getAttribute("xyz"));
  const [r, p, w] = nums(o.getAttribute("rpy"));
  obj.position.set(x, y, z);
  obj.quaternion.setFromEuler(new THREE.Euler(r, p, w, "ZYX"));
}

export const ARM_JOINTS = ["shoulder_pan", "shoulder_lift", "elbow_flex", "wrist_flex", "wrist_roll", "gripper"];

export async function loadSO101(base = "so101/", { printed = 0xf3f1ec, servo = 0x17181a } = {}) {
  const xml = await (await fetch(base + "so101_new_calib_camera.urdf")).text();
  const doc = new DOMParser().parseFromString(xml, "text/xml");
  const robotEl = doc.documentElement;

  const matPrinted = new THREE.MeshPhysicalMaterial({
    color: printed,
    roughness: 0.62,
    clearcoat: 0.12,
    clearcoatRoughness: 0.7,
  });
  const matServo = new THREE.MeshStandardMaterial({ color: servo, roughness: 0.42, metalness: 0.15 });

  const loader = new STLLoader();
  const cache = new Map();
  const loadGeo = (file) => {
    if (!cache.has(file)) {
      cache.set(
        file,
        loader.loadAsync(file).then((g) => {
          const smooth = toCreasedNormals(g, Math.PI / 7);
          g.dispose();
          return smooth;
        }),
      );
    }
    return cache.get(file);
  };

  const links = {};
  const jobs = [];
  for (const l of kids(robotEl, "link")) {
    const g = new THREE.Group();
    g.name = l.getAttribute("name");
    links[g.name] = g;
    for (const v of kids(l, "visual")) {
      const geoEl = v.querySelector("geometry > mesh");
      if (!geoEl) continue;
      const file = base + geoEl.getAttribute("filename").replace(/^assets\//, "");
      const scale = nums(geoEl.getAttribute("scale"), "1 1 1");
      const matName = v.querySelector("material")?.getAttribute("name");
      const origin = kids(v, "origin")[0];
      jobs.push(
        loadGeo(file).then((geo) => {
          const mesh = new THREE.Mesh(geo, matName === "sts3215" ? matServo : matPrinted);
          applyOrigin(mesh, origin);
          mesh.scale.set(scale[0], scale[1], scale[2]);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          g.add(mesh);
        }),
      );
    }
  }

  const joints = {};
  const children = new Set();
  for (const j of kids(robotEl, "joint")) {
    const name = j.getAttribute("name");
    const parent = links[j.querySelector("parent").getAttribute("link")];
    const child = links[j.querySelector("child").getAttribute("link")];
    children.add(child.name);
    const frame = new THREE.Group();
    frame.name = name + ":frame";
    applyOrigin(frame, kids(j, "origin")[0]);
    const mover = new THREE.Group();
    mover.name = name;
    frame.add(mover);
    mover.add(child);
    parent.add(frame);
    const axisEl = kids(j, "axis")[0];
    const axis = new THREE.Vector3(...nums(axisEl?.getAttribute("xyz"), "0 0 1"));
    const lim = kids(j, "limit")[0];
    joints[name] = {
      type: j.getAttribute("type"),
      mover,
      frame,
      axis: axis.lengthSq() > 0 ? axis.normalize() : new THREE.Vector3(0, 0, 1),
      lower: lim ? +lim.getAttribute("lower") : 0,
      upper: lim ? +lim.getAttribute("upper") : 0,
      value: 0,
    };
  }
  await Promise.all(jobs);

  const rootLink = Object.values(links).find((l) => !children.has(l.name));
  // URDF is Z-up; three.js is Y-up.
  const zUp = new THREE.Group();
  zUp.rotation.x = -Math.PI / 2;
  zUp.add(rootLink);
  const root = new THREE.Group();
  root.name = "so101";
  root.add(zUp);

  return new Arm(root, links, joints, matPrinted, matServo);
}

const _v = new THREE.Vector3();
const _w = new THREE.Vector3();

export class Arm {
  constructor(root, links, joints, matPrinted, matServo) {
    this.root = root;
    this.links = links;
    this.joints = joints;
    this.matPrinted = matPrinted;
    this.matServo = matServo;
  }

  set(name, value) {
    const j = this.joints[name];
    j.value = value;
    j.mover.quaternion.setFromAxisAngle(j.axis, value);
  }

  /** q = [pan, lift, elbow, wristFlex, wristRoll, gripper] */
  setQ(q) {
    for (let i = 0; i < ARM_JOINTS.length; i++) if (q[i] !== undefined) this.set(ARM_JOINTS[i], q[i]);
    this.root.updateMatrixWorld(true);
  }

  getQ() {
    return ARM_JOINTS.map((n) => this.joints[n].value);
  }

  /** Tool centre point (between the jaw tips), tool axis (towards the tips) and jaw closing axis, in world space. */
  tool() {
    const tip = this.links.gripper_frame_link.getWorldPosition(new THREE.Vector3());
    const roll = this.joints.wrist_roll;
    const rollPos = roll.mover.getWorldPosition(new THREE.Vector3());
    const dir = roll.axis.clone().transformDirection(roll.mover.matrixWorld);
    if (_v.subVectors(tip, rollPos).dot(dir) < 0) dir.negate();
    const g = this.joints.gripper;
    const gAxis = g.axis.clone().transformDirection(g.frame.matrixWorld);
    const close = new THREE.Vector3().crossVectors(gAxis, dir).normalize();
    return { tip, dir, close, rollPos };
  }

  /** World position of a named joint's axis origin. */
  jointPos(name) {
    return this.joints[name].mover.getWorldPosition(new THREE.Vector3());
  }

  /**
   * Solve the four positioning joints for a TCP position and tool direction, wrist roll held fixed.
   * Returns { q, err } with q = [pan, lift, elbow, wristFlex].
   */
  solve(target, wantDir, roll, seed, { dirWeight = 0.35, iters = 400 } = {}) {
    const names = ARM_JOINTS.slice(0, 4);
    const q = seed.slice(0, 4);
    const lim = names.map((n) => [this.joints[n].lower + 0.01, this.joints[n].upper - 0.01]);
    const want = wantDir.clone().normalize();
    const residual = () => {
      this.setQ([...q, roll]);
      const t = this.tool();
      return [
        target.x - t.tip.x,
        target.y - t.tip.y,
        target.z - t.tip.z,
        (want.x - t.dir.x) * dirWeight,
        (want.y - t.dir.y) * dirWeight,
        (want.z - t.dir.z) * dirWeight,
      ];
    };
    let e = residual();
    let lambda = 0.02;
    for (let it = 0; it < iters; it++) {
      const err = Math.hypot(...e);
      if (err < 2e-5) break;
      const eps = 1e-4;
      const J = [];
      for (let k = 0; k < 4; k++) {
        const keep = q[k];
        q[k] = keep + eps;
        const e2 = residual();
        q[k] = keep;
        J.push(e.map((v, i) => (v - e2[i]) / eps)); // d(tip)/dq (negated residual delta)
      }
      // DLS: dq = (JᵀJ + λ²I)⁻¹ Jᵀ e   (J stored column-major: J[k][i])
      const A = [0, 1, 2, 3].map((a) => [0, 1, 2, 3].map((b) => J[a].reduce((s, v, i) => s + v * J[b][i], 0)));
      for (let a = 0; a < 4; a++) A[a][a] += lambda * lambda;
      const g = [0, 1, 2, 3].map((a) => J[a].reduce((s, v, i) => s + v * e[i], 0));
      const dq = solve4(A, g);
      const prev = q.slice();
      for (let k = 0; k < 4; k++) q[k] = Math.min(lim[k][1], Math.max(lim[k][0], q[k] + Math.max(-0.3, Math.min(0.3, dq[k]))));
      const e2 = residual();
      if (Math.hypot(...e2) < err) {
        e = e2;
        lambda = Math.max(0.002, lambda * 0.7);
      } else {
        for (let k = 0; k < 4; k++) q[k] = prev[k];
        e = residual();
        lambda *= 2.5;
        if (lambda > 10) break;
      }
    }
    return { q, err: Math.hypot(e[0], e[1], e[2]), dirErr: Math.hypot(e[3], e[4], e[5]) / dirWeight };
  }

  /** Multi-start solve: tries the given seeds, then deterministic random seeds within the joint limits. */
  solveRobust(target, wantDir, roll, seeds, opts = {}, tries = 28) {
    const score = (r) => r.err + 0.02 * r.dirErr;
    let best = null;
    for (const s of seeds) {
      const r = this.solve(target, wantDir, roll, s, opts);
      if (!best || score(r) < score(best)) best = r;
    }
    if (best.err < 0.002 && best.dirErr < 0.05) return best;
    let seed = 12345;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const names = ARM_JOINTS.slice(0, 4);
    for (let k = 0; k < tries; k++) {
      const s = names.map((n) => {
        const j = this.joints[n];
        return j.lower + (j.upper - j.lower) * (0.1 + 0.8 * rnd());
      });
      const r = this.solve(target, wantDir, roll, s, { ...opts, iters: 250 });
      if (score(r) < score(best)) best = r;
    }
    return best;
  }
}

function solve4(A, b) {
  const n = 4;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    const d = M[c][c] || 1e-12;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / d;
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row, i) => row[n] / (row[i] || 1e-12));
}
