// Procedural props for the Workshop Sorter film: snacks with real EAN-13 barcodes, tray, bins,
// gooseneck webcam, laptop, phone and the table. All textures are drawn on canvases.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export const FONT_DISPLAY = '"Archivo Black", "Arial Black", sans-serif';
export const FONT_STAMP = '"Courier Prime", "Courier New", monospace';
const FONT_UI = '"Segoe UI", system-ui, sans-serif';

export function canvas(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  return c;
}

export function tex(c, { repeat } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

// ---------- EAN-13 ----------
const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
const G = ["0100111", "0110011", "0011011", "0100001", "0011101", "0111001", "0000101", "0010001", "0001001", "0010111"];
const R = L.map((s) => [...s].map((c) => (c === "0" ? "1" : "0")).join(""));
const PAR = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];

export function ean13(d12) {
  const d = [...d12].map(Number);
  const sum = d.reduce((s, v, i) => s + v * (i % 2 ? 3 : 1), 0);
  const all = [...d, (10 - (sum % 10)) % 10];
  let bits = "101";
  for (let i = 1; i <= 6; i++) bits += (PAR[all[0]][i - 1] === "L" ? L : G)[all[i]];
  bits += "01010";
  for (let i = 7; i <= 12; i++) bits += R[all[i]];
  bits += "101";
  return { bits, code: all.join("") };
}

/** Draws a barcode block (white label, bars, digits). Returns the full 13-digit code. */
export function drawBarcode(g, x, y, w, h, d12) {
  const { bits, code } = ean13(d12);
  g.fillStyle = "#fff";
  g.fillRect(x, y, w, h);
  const quiet = w * 0.09;
  const mod = (w - quiet * 2) / bits.length;
  const barH = h * 0.74;
  const guards = new Set([0, 1, 2, 45, 46, 47, 48, 49, 92, 93, 94]);
  g.fillStyle = "#111";
  for (let i = 0; i < bits.length; i++) {
    if (bits[i] !== "1") continue;
    const long = guards.has(i);
    g.fillRect(x + quiet + i * mod, y + h * 0.06, Math.ceil(mod), barH + (long ? h * 0.08 : 0));
  }
  g.font = `700 ${Math.round(h * 0.15)}px ${FONT_STAMP}`;
  g.textBaseline = "alphabetic";
  g.textAlign = "center";
  const ty = y + h * 0.95;
  g.fillText(code[0], x + quiet * 0.5, ty);
  for (let i = 0; i < 6; i++) g.fillText(code[1 + i], x + quiet + (3 + 7 * i + 3.5) * mod, ty);
  for (let i = 0; i < 6; i++) g.fillText(code[7 + i], x + quiet + (50 + 7 * i + 3.5) * mod, ty);
  return code;
}

// ---------- packaging art ----------
function crimp(g, w, h, frac, color) {
  const sh = h * frac;
  for (const top of [true, false]) {
    const y0 = top ? 0 : h - sh;
    g.fillStyle = color;
    g.fillRect(0, y0, w, sh);
    g.strokeStyle = "rgba(0,0,0,0.18)";
    g.lineWidth = 2;
    for (let x = 0; x < w; x += 7) {
      g.beginPath();
      g.moveTo(x, y0 + 2);
      g.lineTo(x, y0 + sh - 2);
      g.stroke();
    }
  }
}

function outlinedText(g, text, x, y, size, fill, stroke, sw, rot = 0, font = FONT_DISPLAY) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.font = `${size}px ${font}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.lineJoin = "round";
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = sw;
    g.strokeText(text, 0, 0);
  }
  g.fillStyle = fill;
  g.fillText(text, 0, 0);
  g.restore();
}

function nutritionPanel(g, x, y, w, h, ink = "#222") {
  g.fillStyle = "#fff";
  g.fillRect(x, y, w, h);
  g.strokeStyle = ink;
  g.lineWidth = 3;
  g.strokeRect(x + 6, y + 6, w - 12, h - 12);
  g.fillStyle = ink;
  g.font = `700 ${Math.round(w * 0.075)}px ${FONT_STAMP}`;
  g.textAlign = "left";
  g.textBaseline = "top";
  g.fillText("NUTRITION INFORMATION", x + 16, y + 16);
  const rows = ["Energy", "Protein", "Fat, total", "Carbohydrate", "Sodium"];
  g.font = `700 ${Math.round(w * 0.06)}px ${FONT_STAMP}`;
  rows.forEach((r, i) => {
    const ry = y + 16 + w * 0.12 + i * w * 0.085;
    g.fillText(r, x + 16, ry);
    g.fillRect(x + 12, ry + w * 0.072, w - 24, 1.5);
  });
}

function backPanel(w, h, bg, d12, crimpColor, crimpFrac = 0.09) {
  let code = "";
  const c = canvas(w, h, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    nutritionPanel(g, w * 0.1, h * 0.14, w * 0.8, h * 0.42);
    g.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 4; i++) g.fillRect(w * 0.1, h * 0.6 + i * 18, w * (0.8 - (i % 2) * 0.2), 8);
    code = drawBarcode(g, w * 0.2, h * 0.7, w * 0.6, h * 0.17, d12);
    if (crimpColor) crimp(g, w, h, crimpFrac, crimpColor);
  });
  return { c, code };
}

const art = {
  corn(w, h) {
    return canvas(w, h, (g) => {
      const grd = g.createLinearGradient(0, 0, 0, h);
      grd.addColorStop(0, "#ffd935");
      grd.addColorStop(1, "#f2b600");
      g.fillStyle = grd;
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#5b2a12";
      g.beginPath();
      g.moveTo(0, h * 0.5);
      g.bezierCurveTo(w * 0.3, h * 0.38, w * 0.7, h * 0.62, w, h * 0.48);
      g.lineTo(w, h);
      g.lineTo(0, h);
      g.fill();
      for (let i = 0; i < 7; i++) {
        const cx = w * (0.15 + ((i * 0.37) % 0.75)), cy = h * (0.66 + ((i * 0.13) % 0.2));
        g.strokeStyle = "#e08a1e";
        g.lineWidth = w * 0.035;
        g.lineCap = "round";
        g.beginPath();
        for (let a = 0; a < Math.PI * 3.2; a += 0.2) {
          const r = w * 0.012 * a;
          const px = cx + Math.cos(a + i) * r, py = cy + Math.sin(a + i) * r * 0.7;
          a === 0 ? g.moveTo(px, py) : g.lineTo(px, py);
        }
        g.stroke();
      }
      outlinedText(g, "CORN", w / 2, h * 0.2, w * 0.27, "#d8261d", "#fff", w * 0.03, -0.1);
      outlinedText(g, "CURLS", w / 2, h * 0.33, w * 0.25, "#d8261d", "#fff", w * 0.03, -0.1);
      g.fillStyle = "#5b2a12";
      g.beginPath();
      g.roundRect(w * 0.18, h * 0.42, w * 0.64, h * 0.07, h * 0.035);
      g.fill();
      outlinedText(g, "BBQ CURRY", w / 2, h * 0.456, w * 0.085, "#ffd935", null, 0, 0);
      outlinedText(g, "60g", w * 0.84, h * 0.88, w * 0.07, "#fff", null, 0, 0, FONT_STAMP);
      crimp(g, w, h, 0.09, "#e9a900");
    });
  },
  cocoa(w, h) {
    return canvas(w, h, (g) => {
      g.fillStyle = "#f39bb8";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(255,255,255,0.35)";
      for (let y = 0; y < h; y += 46) for (let x = (y / 46) % 2 ? 23 : 0; x < w; x += 46) {
        g.beginPath();
        g.arc(x, y, 7, 0, Math.PI * 2);
        g.fill();
      }
      const bx = w * 0.3, by = h * 0.55, r = w * 0.17;
      g.fillStyle = "#6b3f22";
      for (const s of [-1, 1]) {
        g.beginPath();
        g.arc(bx + s * r * 0.75, by - r * 0.8, r * 0.38, 0, Math.PI * 2);
        g.fill();
      }
      g.beginPath();
      g.arc(bx, by, r, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#f6dfc2";
      g.beginPath();
      g.ellipse(bx, by + r * 0.3, r * 0.5, r * 0.38, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#111";
      for (const s of [-1, 1]) {
        g.beginPath();
        g.arc(bx + s * r * 0.38, by - r * 0.15, r * 0.11, 0, Math.PI * 2);
        g.fill();
      }
      g.beginPath();
      g.ellipse(bx, by + r * 0.18, r * 0.14, r * 0.1, 0, 0, Math.PI * 2);
      g.fill();
      for (let i = 0; i < 3; i++) {
        const cx = w * (0.62 + i * 0.12), cy = h * (0.62 + (i % 2) * 0.12);
        g.fillStyle = "#e9c48f";
        g.beginPath();
        g.arc(cx, cy, w * 0.06, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#6b3f22";
        g.beginPath();
        g.arc(cx, cy, w * 0.025, 0, Math.PI * 2);
        g.fill();
      }
      outlinedText(g, "COCOA", w / 2, h * 0.17, w * 0.2, "#5a1730", "#fff", w * 0.025);
      outlinedText(g, "BEAR", w / 2, h * 0.31, w * 0.2, "#5a1730", "#fff", w * 0.025);
      outlinedText(g, "choco-filled biscuits", w / 2, h * 0.86, w * 0.06, "#5a1730", null, 0, 0, FONT_STAMP);
      crimp(g, w, h, 0.1, "#e98aa9");
    });
  },
  gummy(w, h) {
    return canvas(w, h, (g) => {
      g.fillStyle = "#1d5bd1";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "rgba(255,255,255,0.18)";
      g.lineWidth = 10;
      for (let y = h * 0.5; y < h; y += 34) {
        g.beginPath();
        for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x / 22) * 8);
        g.stroke();
      }
      for (let i = 0; i < 3; i++) {
        const cx = w * (0.25 + i * 0.25), cy = h * (0.62 + (i % 2) * 0.1), r = w * 0.09;
        g.fillStyle = ["#ff4d2e", "#ffb21e", "#ff4d2e"][i];
        g.beginPath();
        g.ellipse(cx, cy, r, r * 0.7, 0, 0, Math.PI * 2);
        g.fill();
        for (const s of [-1, 1]) {
          g.beginPath();
          g.arc(cx + s * r * 1.15, cy - r * 0.7, r * 0.38, 0, Math.PI * 2);
          g.fill();
        }
      }
      outlinedText(g, "GUMMY", w / 2, h * 0.2, w * 0.21, "#ffd400", "#0d2c6b", w * 0.03);
      outlinedText(g, "CRABS", w / 2, h * 0.36, w * 0.21, "#ffd400", "#0d2c6b", w * 0.03);
      crimp(g, w, h, 0.1, "#174bb0");
    });
  },
  tea(w, h) {
    return canvas(w, h, (g) => {
      g.fillStyle = "#2f7a3b";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(190,230,150,0.35)";
      for (let i = 0; i < 6; i++) {
        g.save();
        g.translate(w * (0.2 + (i % 3) * 0.3), h * (0.6 + Math.floor(i / 3) * 0.18));
        g.rotate(0.6 + i);
        g.beginPath();
        g.ellipse(0, 0, w * 0.12, w * 0.05, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      outlinedText(g, "GREEN TEA", w / 2, h * 0.2, w * 0.15, "#fff", null, 0);
      outlinedText(g, "WAFERS", w / 2, h * 0.33, w * 0.2, "#fff", null, 0);
      outlinedText(g, "NET 31 g", w / 2, h * 0.9, w * 0.08, "#fff", null, 0, 0, FONT_STAMP);
    });
  },
};

/** Pillow-pack geometry: a subdivided box squeezed to flat crimped seals top and bottom. */
function packetGeometry(w, h, t, sealFrac) {
  const geo = new THREE.BoxGeometry(w, h, t, 20, 30, 1);
  const p = geo.attributes.position;
  const seal = 1 - sealFrac * 2;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const v = Math.abs(y) / (h / 2);
    const u = Math.abs(x) / (w / 2);
    const fy = v >= seal ? 0.04 : Math.sin((Math.PI / 2) * Math.min(1, (seal - v) / 0.42));
    const fx = 0.3 + 0.7 * Math.cos((Math.PI / 2) * Math.pow(u, 4));
    let nz = z * Math.max(0.04, fy * fx);
    if (v >= seal) nz += Math.sign(z) * 0.0004 * Math.sin(x * 950);
    p.setXYZ(i, x * (1 - 0.04 * fy * (1 - u)), y, nz);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Products. code12 is the first 12 digits; the 13th (check digit) is computed. */
export const PRODUCTS = {
  corn: { name: "Corn Curls BBQ", category: "Consumables", code12: "200100100001", w: 0.095, h: 0.135, t: 0.034, kind: "packet", art: "corn", back: "#f6c400", crimp: "#e9a900" },
  cocoa: { name: "Cocoa Bear Biscuits", category: "Consumables", code12: "200100200002", w: 0.1, h: 0.088, t: 0.03, kind: "packet", art: "cocoa", back: "#f39bb8", crimp: "#e98aa9" },
  gummy: { name: "Gummy Crabs", category: "Consumables", code12: "200100300003", w: 0.072, h: 0.092, t: 0.022, kind: "packet", art: "gummy", back: "#1d5bd1", crimp: "#174bb0" },
  tea: { name: "Green tea wafers box", category: "Other", code12: "209773100002", w: 0.07, h: 0.112, t: 0.03, kind: "box", art: "tea", back: "#2f7a3b" },
};

export function makeItem(key) {
  const pr = PRODUCTS[key];
  const px = 420;
  const front = art[pr.art](px, Math.round((px * pr.h) / pr.w));
  const { c: back, code } = backPanel(px, front.height, pr.back, pr.code12, pr.crimp, pr.kind === "packet" ? (key === "corn" ? 0.09 : 0.1) : 0);
  pr.code = code;
  const foil = { roughness: 0.32, metalness: 0.05, clearcoat: 0.8, clearcoatRoughness: 0.25 };
  const card = { roughness: 0.6, metalness: 0, clearcoat: 0.15, clearcoatRoughness: 0.6 };
  const finish = pr.kind === "packet" ? foil : card;
  const fm = new THREE.MeshPhysicalMaterial({ map: tex(front), ...finish });
  const bm = new THREE.MeshPhysicalMaterial({ map: tex(back), ...finish });
  const sm = new THREE.MeshPhysicalMaterial({ color: pr.back, ...finish });
  const geo = pr.kind === "packet" ? packetGeometry(pr.w, pr.h, pr.t, key === "corn" ? 0.09 : 0.1) : new THREE.BoxGeometry(pr.w, pr.h, pr.t);
  const mesh = new THREE.Mesh(geo, [sm, sm, sm, sm, fm, bm]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  // Barcode quad on the back face (local coords): back face is -Z, viewed from behind x is mirrored.
  const bw = pr.w * 0.6, bh = pr.h * 0.17, by = pr.h / 2 - pr.h * 0.7 - bh / 2; // canvas top-down -> local y
  const seal = 1 - 2 * (key === "corn" ? 0.09 : 0.1);
  const vb = Math.abs(by) / (pr.h / 2);
  const fy = Math.sin((Math.PI / 2) * Math.min(1, Math.max(0, (seal - vb) / 0.42)));
  const zb = -(pr.t / 2) * (pr.kind === "packet" ? fy : 1) - 0.001;
  const quad = [
    new THREE.Vector3(-bw / 2, by + bh / 2, zb),
    new THREE.Vector3(bw / 2, by + bh / 2, zb),
    new THREE.Vector3(bw / 2, by - bh / 2, zb),
    new THREE.Vector3(-bw / 2, by - bh / 2, zb),
  ];
  return { key, product: pr, mesh, front, back, quad };
}

// ---------- containers ----------
export function makeTub(w, d, h, color, wall = 0.007, { rough = 0.38, clear = 0.5 } = {}) {
  const g = new THREE.Group();
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: clear, clearcoatRoughness: 0.35 });
  const add = (sx, sy, sz, x, y, z) => {
    const b = new THREE.Mesh(new RoundedBoxGeometry(sx, sy, sz, 3, Math.min(sx, sy, sz) * 0.45), m);
    b.position.set(x, y, z);
    b.castShadow = b.receiveShadow = true;
    g.add(b);
  };
  add(w, wall, d, 0, wall / 2, 0);
  add(w, h, wall, 0, h / 2, d / 2 - wall / 2);
  add(w, h, wall, 0, h / 2, -d / 2 + wall / 2);
  add(wall, h, d, w / 2 - wall / 2, h / 2, 0);
  add(wall, h, d, -w / 2 + wall / 2, h / 2, 0);
  // rim lip
  add(w + 0.008, 0.004, wall + 0.006, 0, h, d / 2 - wall / 2);
  add(w + 0.008, 0.004, wall + 0.006, 0, h, -d / 2 + wall / 2);
  add(wall + 0.006, 0.004, d, w / 2 - wall / 2, h, 0);
  add(wall + 0.006, 0.004, d, -w / 2 + wall / 2, h, 0);
  g.userData.material = m;
  return g;
}

export function labelPlane(text, w, h, { bg = "#fff", ink = "#111", font = FONT_DISPLAY, px = 512, border } = {}) {
  const ch = Math.round((px * h) / w);
  const c = canvas(px, ch, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, px, ch);
    if (border) {
      g.strokeStyle = border;
      g.lineWidth = ch * 0.08;
      g.strokeRect(0, 0, px, ch);
    }
    g.fillStyle = ink;
    g.font = `${Math.round(ch * 0.56)}px ${font}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, px / 2, ch * 0.54);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex(c), roughness: 0.7, transparent: bg === "transparent" }));
  m.receiveShadow = true;
  return m;
}

export function makeReviewMat(size) {
  const g = new THREE.Group();
  const tape = new THREE.MeshStandardMaterial({ color: 0xc41f30, roughness: 0.45 });
  const tw = 0.016;
  for (const [sx, sz, x, z] of [
    [size, tw, 0, size / 2 - tw / 2],
    [size, tw, 0, -size / 2 + tw / 2],
    [tw, size, size / 2 - tw / 2, 0],
    [tw, size, -size / 2 + tw / 2, 0],
  ]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.0012, sz), tape);
    b.position.set(x, 0.0006, z);
    b.receiveShadow = true;
    g.add(b);
  }
  const lab = labelPlane("SET ASIDE", size * 0.8, size * 0.16, { bg: "#c41f30", ink: "#fff" });
  lab.rotation.x = -Math.PI / 2;
  lab.position.set(0, 0.0013, size / 2 + size * 0.12);
  g.add(lab);
  return g;
}

// ---------- station camera on a gooseneck ----------
export function makeGooseneck(basePos, camPos, lookAt) {
  const g = new THREE.Group();
  const black = new THREE.MeshPhysicalMaterial({ color: 0x111214, roughness: 0.32, clearcoat: 0.6 });
  const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.018, 48), black);
  puck.position.copy(basePos).add(new THREE.Vector3(0, 0.009, 0));
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.13, 32), black);
  sleeve.position.copy(basePos).add(new THREE.Vector3(0, 0.083, 0));
  for (const m of [puck, sleeve]) {
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  }
  const look = new THREE.Vector3().subVectors(lookAt, camPos).normalize();
  const back = camPos.clone().addScaledVector(look, -0.05);
  const top = basePos.clone().add(new THREE.Vector3(0, 0.148, 0));
  const pts = [
    top,
    top.clone().add(new THREE.Vector3(-0.005, 0.12, 0.0)),
    new THREE.Vector3(basePos.x - 0.03, camPos.y + 0.15, basePos.z + 0.03),
    new THREE.Vector3((basePos.x + back.x) / 2 - 0.02, camPos.y + 0.13, (basePos.z + back.z) / 2 + 0.02),
    back.clone().add(new THREE.Vector3(0, 0.06, 0)).addScaledVector(look, -0.04),
    back,
  ];
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 0.0055, 16), black);
  tube.castShadow = true;
  g.add(tube);
  // green tape wrap
  const tapeM = new THREE.MeshStandardMaterial({ color: 0x1f5a35, roughness: 0.5 });
  const tp = curve.getPointAt(0.42);
  const tt = curve.getTangentAt(0.42);
  const tape = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.03, 24), tapeM);
  tape.position.copy(tp);
  tape.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tt);
  g.add(tape);

  // clamp + webcam head, oriented to look at the target
  const head = new THREE.Group();
  head.position.copy(camPos);
  head.lookAt(lookAt); // Object3D.lookAt points local +Z (the lens side) at the target
  const clampM = black;
  const clamp = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.07, 0.022, 3, 0.006), clampM);
  clamp.position.set(0, 0, -0.03);
  head.add(clamp);
  const spring = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.05, 16), new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.9, roughness: 0.3 }));
  spring.position.set(0, 0, -0.045);
  spring.rotation.x = Math.PI / 2;
  head.add(spring);
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.095, 0.03, 0.028, 4, 0.0135), black);
  body.position.set(0, 0, -0.008);
  head.add(body);
  const lensRing = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 0.004, 32), new THREE.MeshStandardMaterial({ color: 0x2a2c30, metalness: 0.6, roughness: 0.25 }));
  lensRing.rotation.x = Math.PI / 2;
  lensRing.position.set(0, 0, 0.0075);
  head.add(lensRing);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.0078, 32), new THREE.MeshPhysicalMaterial({ color: 0x050608, roughness: 0.05, metalness: 0.2, clearcoat: 1 }));
  glass.position.set(0, 0, 0.0098);
  head.add(glass);
  const led = new THREE.Mesh(new THREE.CircleGeometry(0.0018, 16), new THREE.MeshBasicMaterial({ color: 0x9dff9d }));
  led.position.set(0.03, 0, 0.0062);
  head.add(led);
  for (const s of [-1, 1]) {
    const grille = new THREE.Mesh(new THREE.CircleGeometry(0.0045, 16), new THREE.MeshStandardMaterial({ color: 0x2b2d31, roughness: 0.9 }));
    grille.position.set(s * 0.034, 0, 0.0065);
    head.add(grille);
  }
  head.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  g.add(head);

  const cam = new THREE.PerspectiveCamera(46, 16 / 9, 0.01, 5);
  cam.position.copy(camPos).addScaledVector(look, 0.012);
  cam.lookAt(lookAt);
  return { group: g, cam, led };
}

// ---------- desk props ----------
export function makeLaptop(uiCanvas, feedTexture) {
  const g = new THREE.Group();
  const shell = new THREE.MeshPhysicalMaterial({ color: 0x2a2c30, roughness: 0.35, metalness: 0.5, clearcoat: 0.3 });
  const base = new THREE.Mesh(new RoundedBoxGeometry(0.33, 0.014, 0.23, 3, 0.005), shell);
  base.position.y = 0.007;
  base.castShadow = base.receiveShadow = true;
  g.add(base);
  const kb = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.1), new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.8 }));
  kb.rotation.x = -Math.PI / 2;
  kb.position.set(0, 0.0145, -0.03);
  g.add(kb);
  const hinge = new THREE.Group();
  hinge.position.set(0, 0.014, -0.112);
  hinge.rotation.x = -0.32;
  g.add(hinge);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(0.33, 0.22, 0.008, 3, 0.003), shell);
  lid.position.set(0, 0.11, -0.004);
  lid.castShadow = true;
  hinge.add(lid);
  const screenTex = tex(uiCanvas);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.194), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
  screen.position.set(0, 0.11, 0.0005);
  hinge.add(screen);
  // live station feed area (matches the feed rect drawn on the ui canvas)
  const feed = new THREE.Mesh(new THREE.PlaneGeometry(0.31 * 0.6, 0.31 * 0.6 * (9 / 16)), new THREE.MeshBasicMaterial({ map: feedTexture, toneMapped: false }));
  feed.position.set(-0.31 / 2 + 0.31 * 0.035 + (0.31 * 0.6) / 2, 0.11 + 0.194 / 2 - 0.194 * 0.19 - (0.31 * 0.6 * (9 / 16)) / 2, 0.0008);
  hinge.add(feed);
  return { group: g, screenTex };
}

export function stationUICanvas() {
  return canvas(1024, 640, (g, w, h) => {
    g.fillStyle = "#e9eaec";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#111";
    g.fillRect(0, 0, w, h * 0.11);
    g.fillStyle = "#fff";
    g.font = `${Math.round(h * 0.05)}px ${FONT_DISPLAY}`;
    g.textBaseline = "middle";
    g.fillText("WORKSHOP", w * 0.03, h * 0.057);
    g.font = `600 ${Math.round(h * 0.03)}px ${FONT_UI}`;
    g.fillStyle = "#c9cdd2";
    ["Station", "Catalog", "Logs", "Manager"].forEach((t, i) => g.fillText(t, w * (0.26 + i * 0.11), h * 0.057));
    g.fillStyle = "#1b1b1b";
    g.fillRect(w * 0.035, h * 0.19, w * 0.6, w * 0.6 * (9 / 16));
    g.fillStyle = "#fff";
    g.beginPath();
    g.roundRect(w * 0.67, h * 0.19, w * 0.3, h * 0.62, 8);
    g.fill();
    g.fillStyle = "#111";
    g.font = `${Math.round(h * 0.04)}px ${FONT_DISPLAY}`;
    g.fillText("SCAN", w * 0.69, h * 0.26);
    g.fillStyle = "#a3162b";
    g.beginPath();
    g.roundRect(w * 0.035, h * 0.78, w * 0.17, h * 0.07, h * 0.035);
    g.fill();
    g.fillStyle = "#fff";
    g.font = `700 ${Math.round(h * 0.03)}px ${FONT_UI}`;
    g.fillText("Scan", w * 0.08, h * 0.815);
  });
}

export function makePhone() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.075, 0.009, 0.155, 4, 0.004), new THREE.MeshPhysicalMaterial({ color: 0x0d0e10, roughness: 0.2, metalness: 0.6, clearcoat: 1 }));
  body.position.y = 0.0045;
  body.castShadow = body.receiveShadow = true;
  g.add(body);
  const screenMat = new THREE.MeshBasicMaterial({ color: 0x050506, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.069, 0.149), screenMat);
  screen.rotation.x = -Math.PI / 2;
  screen.position.y = 0.0092;
  g.add(screen);
  return { group: g, screenMat };
}

export function phoneLockCanvas(title, line) {
  return canvas(360, 780, (g, w, h) => {
    g.fillStyle = "#0b0c0e";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#fff";
    g.font = `600 64px ${FONT_UI}`;
    g.textAlign = "center";
    g.fillText("3:44", w / 2, 150);
    g.fillStyle = "rgba(255,255,255,0.95)";
    g.beginPath();
    g.roundRect(16, 220, w - 32, 120, 22);
    g.fill();
    g.fillStyle = "#a3162b";
    g.beginPath();
    g.roundRect(32, 244, 56, 56, 12);
    g.fill();
    g.textAlign = "left";
    g.fillStyle = "#565a61";
    g.font = `700 20px ${FONT_UI}`;
    g.fillText(title, 104, 262);
    g.fillStyle = "#111";
    g.font = `600 22px ${FONT_UI}`;
    g.fillText(line, 104, 296);
  });
}

export function makeTape() {
  const prof = [
    new THREE.Vector2(0.026, 0),
    new THREE.Vector2(0.046, 0),
    new THREE.Vector2(0.046, 0.026),
    new THREE.Vector2(0.026, 0.026),
    new THREE.Vector2(0.026, 0),
  ];
  const m = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), new THREE.MeshStandardMaterial({ color: 0x1f5a35, roughness: 0.45 }));
  m.castShadow = m.receiveShadow = true;
  return m;
}

export function makeMouse() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshPhysicalMaterial({ color: 0x3b3e43, roughness: 0.5, clearcoat: 0.3 }));
  m.scale.set(0.034, 0.02, 0.06);
  m.position.y = 0.0;
  m.castShadow = true;
  return m;
}

export function woodCanvas() {
  return canvas(1024, 1024, (g, w, h) => {
    g.fillStyle = "#4a2d1c";
    g.fillRect(0, 0, w, h);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 260; i++) {
      const y = rnd() * h;
      g.strokeStyle = `rgba(${rnd() < 0.5 ? "30,16,8" : "105,66,40"},${0.08 + rnd() * 0.16})`;
      g.lineWidth = 1 + rnd() * 4;
      g.beginPath();
      for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / (80 + rnd() * 40) + i) * 6);
      g.stroke();
    }
  });
}

export function makeChair() {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0x3a3c40, roughness: 0.6 });
  const seat = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.03, 0.42, 3, 0.012), m);
  seat.position.y = 0.46;
  const back = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.34, 0.025, 3, 0.012), m);
  back.position.set(0, 0.68, -0.2);
  back.rotation.x = -0.1;
  g.add(seat, back);
  for (const [x, z] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.46, 12), m);
    leg.position.set(x, 0.23, z);
    g.add(leg);
  }
  g.traverse((o) => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true;
  });
  return g;
}
