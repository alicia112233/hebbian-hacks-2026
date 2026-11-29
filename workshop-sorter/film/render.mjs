// Renders the film frame by frame to an MP4 (1920x1080, 30 fps) with simple scanner sound effects.
//
//   npm install            (once, in this folder)
//   FFMPEG=/path/to/ffmpeg node render.mjs [out.mp4] [fps]
//
// Needs Google Chrome installed (Playwright drives it) and an ffmpeg build with libx264.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const dir = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(process.argv[2] || path.join(dir, "workshop-sorter-sim.mp4"));
const FPS = Number(process.argv[3] || 30);
const FFMPEG = process.env.FFMPEG || "ffmpeg";

const types = { ".html": "text/html", ".js": "text/javascript", ".urdf": "text/xml", ".stl": "application/octet-stream", ".webp": "image/webp" };
const server = http.createServer((req, res) => {
  const p = path.join(dir, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!p.startsWith(dir)) return res.writeHead(403).end();
  fs.readFile(p, (err, data) => {
    if (err) return res.writeHead(404).end();
    res.writeHead(200, { "Content-Type": types[path.extname(p)] || "application/octet-stream" });
    res.end(data);
  });
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));

const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.error("[page]", e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/index.html?render`);
await page.waitForFunction(() => window.ready === true, null, { timeout: 180000 });
const info = await page.evaluate(() => window.debugInfo());
const DUR = await page.evaluate(() => window.DUR);

// ---- sound design: chirp on every match, low double buzz on the unknown, phone vibration, chapter ticks
const sounds = [];
const tone = (at, f, d, vol) => sounds.push({ at, f, d, vol });
for (const id of ["A", "B", "C"]) {
  const t = info.ev[id].result;
  tone(t, 1568, 0.06, 0.32);
  tone(t + 0.07, 2093, 0.09, 0.32);
}
tone(info.ev.E.result, 311, 0.16, 0.4);
tone(info.ev.E.result + 0.22, 233, 0.22, 0.4);
tone(info.T.phoneIn, 165, 0.22, 0.45);
tone(info.T.phoneIn + 0.32, 165, 0.22, 0.45);
for (const t of [0.12, 2.6, 5.4, 7.6, 11.5, 14.6, 20.0, 27.9]) tone(t, 880, 0.035, 0.18);

// pass 1: frames -> video only
const tmp = out.replace(/\.mp4$/i, "") + ".video.mp4";
const ff = spawn(FFMPEG, ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-",
  "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p", tmp], { stdio: ["pipe", "inherit", "inherit"] });
const done = new Promise((resolve, reject) => ff.on("close", (c) => (c === 0 ? resolve() : reject(new Error(`ffmpeg exited ${c}`)))));

const frames = Math.round(DUR * FPS);
const t0 = Date.now();
for (let i = 0; i < frames; i++) {
  await page.evaluate((t) => window.seek(t), i / FPS);
  const jpg = await page.screenshot({ type: "jpeg", quality: 94 });
  if (!ff.stdin.write(jpg)) await new Promise((r) => ff.stdin.once("drain", r));
  if (i % 60 === 0) console.log(`frame ${i}/${frames}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
ff.stdin.end();
await done;
await browser.close();
server.close();

// pass 2: one synthesized audio track (sum of enveloped sine tones), muxed with the video
const env = (s) => `min(1\\,min((t-${s.at})/0.005\\,(${s.at + s.d}-t)/0.02))`;
const expr = sounds.map((s) => `${s.vol}*sin(2*PI*${s.f}*t)*between(t\\,${s.at}\\,${s.at + s.d})*${env(s)}`).join("+");
await new Promise((resolve, reject) => {
  const mux = spawn(FFMPEG, ["-y", "-loglevel", "error", "-i", tmp, "-f", "lavfi", "-i", `aevalsrc=exprs=${expr}:s=48000:d=${DUR}`,
    "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-ac", "2", "-shortest", "-movflags", "+faststart", out], { stdio: ["ignore", "inherit", "inherit"] });
  mux.on("close", (c) => (c === 0 ? resolve() : reject(new Error(`ffmpeg mux exited ${c}`))));
});
fs.unlinkSync(tmp);
console.log("wrote", out);
