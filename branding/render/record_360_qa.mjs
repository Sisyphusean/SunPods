// Records a real 360-degree yaw rotation QA video of the 7 Black hero3d devices.
// Opens app/src/main/assets/hero3d/index.html in headless Chrome (HDRI ready), renders
// 36 frames per device (10 deg per frame = 360 deg), composites each live frame over a
// dark OLED #121216 background with a subtle model label, then encodes 252 PNG frames
// into qa_out/hero3d_360_qa.mp4 at 18 fps (H.264, yuv420p) and removes the temp PNGs.
//
// Usage: node branding/render/record_360_qa.mjs

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..');
const HERO = path.join(REPO, 'app', 'src', 'main', 'assets', 'hero3d');
const OUT_DIR_DEFAULT = path.join(REPO, 'qa_out');
const OUT_MP4_DEFAULT = path.join(OUT_DIR_DEFAULT, 'hero3d_360_qa.mp4');
const FRAME_DIR = path.join(os.tmpdir(), `sunpods_360_qa_frames_${process.pid}`);

const W = 720;
const H = 720;
const BG = '#121216';
const FPS = 18;
const FRAMES_PER_DEVICE = 24;
const DEG_PER_FRAME = 360 / FRAMES_PER_DEVICE;
const VIEWS = [
  { model: 'buds', suffix: 'HERO' },
  { model: 'case', suffix: 'CASE' },
];

const DEVICES = [
  { id: 'xm5', label: 'WF-1000XM5' },
  { id: 'wf1000xm6', label: 'WF-1000XM6' },
  { id: 'wf1000xm4', label: 'WF-1000XM4' },
  { id: 'c710n', label: 'WF-C710N' },
  { id: 'wh1000xm6', label: 'WH-1000XM6' },
  { id: 'wh1000xm5', label: 'WH-1000XM5' },
  { id: 'wh1000xm4', label: 'WH-1000XM4' },
  { id: 'wh1000xm4c', label: 'WH-1000XM4C' },
  { id: 'linkbuds_s', label: 'LinkBuds S' },
  { id: 'linkbuds_clip', label: 'LinkBuds Clip' },
  { id: 'wf_c510', label: 'WF-C510' },
  { id: 'wf_c700n', label: 'WF-C700N' },
  { id: 'wf_l900', label: 'LinkBuds', color: 'gray' },
  { id: 'wh_ult900n', label: 'ULT WEAR' },
  { id: 'wh_ch720n', label: 'WH-CH720N', hasCase: false },
  { id: 'wh_h910n', label: 'WH-H910N', hasCase: false },
  { id: 'wi_1000xm2', label: 'WI-1000XM2' },
];

function parseArgs(argv) {
  const opts = { devices: null, outDir: OUT_DIR_DEFAULT, perDevice: false, frames: FRAMES_PER_DEVICE };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--devices=')) opts.devices = new Set(a.slice(10).split(',').map((s) => s.trim()).filter(Boolean));
    else if (a.startsWith('--out-dir=')) opts.outDir = path.resolve(a.slice(10));
    else if (a === '--per-device') opts.perDevice = true;
    else if (a.startsWith('--frames=')) opts.frames = Math.max(12, parseInt(a.slice(9), 10) || FRAMES_PER_DEVICE);
  }
  return opts;
}

const ARGS = parseArgs(process.argv.slice(2));
const TARGET_DEVICES = DEVICES.filter((d) => !ARGS.devices || ARGS.devices.has(d.id));
const OUT_DIR = ARGS.outDir;
const OUT_MP4 = path.join(OUT_DIR, path.basename(OUT_MP4_DEFAULT));
const FRAMES_N = ARGS.frames;
const DEG_STEP = 360 / FRAMES_N;

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.json': 'application/json', '.txt': 'text/plain',
  '.webp': 'image/webp', '.hdr': 'application/octet-stream',
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function savePng(file, dataUrl) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'));
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.rmSync(FRAME_DIR, { recursive: true, force: true });
  fs.mkdirSync(FRAME_DIR, { recursive: true });

  const httpFailures = [];
  const consoleErrors = [];
  const glslErrors = [];

  const server = http.createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const p = path.join(HERO, u);
    if (!p.startsWith(HERO) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) {
      const msg = `HTTP 404 ${u}`;
      httpFailures.push(msg);
      console.error('[http]', msg);
      res.writeHead(404); res.end(); return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(p).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;

  const CHROME = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  ].find((p) => fs.existsSync(p));
  if (!CHROME) throw new Error('Chrome/Edge executable not found');

  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'sunpods-360-chrome-'));
  const dbgPort = 9350 + Math.floor(Math.random() * 500);
  const chrome = spawn(CHROME, [
    '--headless=new',
    '--force-high-performance-gpu',
    `--remote-debugging-port=${dbgPort}`,
    `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check',
    '--ignore-gpu-blocklist', '--enable-gpu',
    `--use-angle=${process.env.XM_ANGLE || 'd3d11'}`,
    `--window-size=${W},${H}`,
    'about:blank',
  ], { stdio: 'ignore' });

  const closeAll = () => new Promise((r) => {
    try { ws?.close(); } catch { /* ignore */ }
    try { chrome.kill(); } catch { /* ignore */ }
    try { server.close(); } catch { /* ignore */ }
    setTimeout(() => {
      try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* locked */ }
      r();
    }, 450);
  });

  let ws = null;
  try {
    let target = null;
    for (let i = 0; i < 120 && !target; i++) {
      try {
        target = (await (await fetch(`http://127.0.0.1:${dbgPort}/json/list`)).json()).find((t) => t.type === 'page');
      } catch { /* wait */ }
      if (!target) await sleep(200);
    }
    if (!target) throw new Error('Chrome did not start');

    ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((r) => ws.addEventListener('open', r, { once: true }));
    let seq = 0;
    const pending = new Map();
    ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
      if (m.method === 'Runtime.exceptionThrown') {
        const msg = JSON.stringify(m.params.exceptionDetails).slice(0, 800);
        consoleErrors.push(msg);
        console.error('[page exception]', msg);
      } else if (m.method === 'Runtime.consoleAPICalled') {
        const text = (m.params.args || []).map((a) => a.value ?? a.description).join(' ');
        if (m.params.type === 'error') {
          consoleErrors.push(text);
          console.error('[page console.error]', text);
        } else if (m.params.type === 'warning' && /shader|glsl|webglprogram|program info/i.test(text)) {
          glslErrors.push(text);
          console.error('[page GLSL warning]', text);
        }
      }
    });
    const send = (method, params = {}) => new Promise((r) => {
      const id = ++seq;
      pending.set(id, r);
      ws.send(JSON.stringify({ id, method, params }));
    });
    const evaluate = async (expression) => {
      const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (r.result?.exceptionDetails) {
        throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 1200));
      }
      return r.result?.result?.value;
    };

    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html?debug=1&device=xm5&color=black` });

    let ok = false;
    for (let i = 0; i < 450 && !ok; i++) {
      ok = await evaluate('!!(window.sunpods && window.sunpods.isReady)').catch(() => false);
      if (!ok) await sleep(100);
    }
    if (!ok) throw new Error('hero3d page not ready');

    let hdri = null;
    for (let i = 0; i < 300; i++) {
      hdri = await evaluate('({ ready: !!window.sunpods.hdriReady, error: window.sunpods.hdriError || null })').catch(() => null);
      if (hdri && (hdri.ready || hdri.error)) break;
      await sleep(100);
    }
    if (!hdri || !hdri.ready) throw new Error(`hero3d HDRI not ready: ${hdri ? hdri.error : 'timeout'}`);
    console.log('[hdri] loaded');

    // Dark OLED page background + helper that composites one live WebGL frame with subtle overlay.
    await evaluate(`(() => {
      document.documentElement.style.background = '${BG}';
      document.body.style.background = '${BG}';
      const cv = document.createElement('canvas');
      cv.width = ${W}; cv.height = ${H};
      window.__qaComposite = async ({ url, label, angle, color }) => {
        const img = new Image();
        await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
        const g = cv.getContext('2d');
        g.clearRect(0, 0, ${W}, ${H});
        g.fillStyle = '${BG}';
        g.fillRect(0, 0, ${W}, ${H});
        g.drawImage(img, 0, 0, ${W}, ${H});
        g.textBaseline = 'alphabetic';
        g.font = '600 22px "Segoe UI", Arial, sans-serif';
        g.fillStyle = 'rgba(238, 238, 244, 0.78)';
        g.fillText(label, 30, ${H} - 30);
        g.font = '500 14px "Segoe UI", Arial, sans-serif';
        g.fillStyle = 'rgba(238, 238, 244, 0.40)';
        const tag = String(color || 'black').toUpperCase() + '  ·  ' + String(angle).padStart(3, '0') + '°';
        const tw = g.measureText(tag).width;
        g.fillText(tag, ${W} - 30 - tw, ${H} - 30);
        return cv.toDataURL('image/png');
      };
      return true;
    })()`);

    let frameIndex = 0;
    const encodeFrames = (inputDir, outFile) => {
      const encode = (codecArgs) => spawnSync('ffmpeg', [
        '-y', '-hide_banner', '-loglevel', 'error',
        '-framerate', String(FPS),
        '-i', path.join(inputDir, 'f%04d.png'),
        ...codecArgs,
        '-pix_fmt', 'yuv420p',
        '-r', String(FPS),
        '-movflags', '+faststart',
        outFile,
      ], { encoding: 'utf8' });

      let enc = encode(['-c:v', 'h264_nvenc', '-preset', 'p5', '-cq', '22', '-b:v', '0']);
      if (enc.status !== 0) {
        console.warn('[ffmpeg] h264_nvenc failed, retrying libx264:', (enc.stderr || '').trim().slice(0, 300));
        enc = encode(['-c:v', 'libx264', '-preset', 'medium', '-crf', '20']);
      }
      if (enc.status !== 0) throw new Error(`ffmpeg encode failed: ${(enc.stderr || '').trim()}`);
      if (!fs.existsSync(outFile) || fs.statSync(outFile).size === 0) {
        throw new Error(`encoded mp4 missing or empty: ${outFile}`);
      }
      console.log(`[encode] ${outFile} (${(fs.statSync(outFile).size / 1024).toFixed(1)} KB)`);
    };

    for (const dev of TARGET_DEVICES) {
      const devDir = ARGS.perDevice ? path.join(FRAME_DIR, dev.id) : FRAME_DIR;
      fs.mkdirSync(devDir, { recursive: true });
      let devIdx = 0;
      const devColor = dev.color || 'black';
      const views = dev.hasCase === false ? VIEWS.filter((v) => v.model !== 'case') : VIEWS;
      for (const view of views) {
        for (let f = 0; f < FRAMES_N; f++) {
          const angle = f * DEG_STEP;
          const raw = await evaluate(
            `window.sunpods.debugShot(${JSON.stringify({ device: dev.id, model: view.model, color: devColor, angle, w: W, h: H })})`
          );
          const composed = await evaluate(
            `window.__qaComposite(${JSON.stringify({ url: raw, label: `${dev.label}  ${view.suffix}`, angle, color: devColor })})`
          );
          const idx = ARGS.perDevice ? devIdx++ : frameIndex++;
          const file = path.join(devDir, `f${String(idx).padStart(4, '0')}.png`);
          savePng(file, composed);
        }
        console.log(`[360] ${dev.id} ${view.model} (${FRAMES_N} frames)`);
      }
      if (ARGS.perDevice) {
        encodeFrames(devDir, path.join(OUT_DIR, `${dev.id}_360_qa.mp4`));
        fs.rmSync(devDir, { recursive: true, force: true });
      }
    }

    if (httpFailures.length) throw new Error(`${httpFailures.length} HTTP failure(s): ${httpFailures[0]}`);
    if (consoleErrors.length) throw new Error(`${consoleErrors.length} console/page error(s): ${consoleErrors[0]}`);
    if (glslErrors.length) throw new Error(`${glslErrors.length} GLSL error(s): ${glslErrors[0]}`);

    if (!ARGS.perDevice) {
      console.log(`[frames] ${frameIndex} PNG frames rendered (${TARGET_DEVICES.length} devices x ${FRAMES_N})`);
      encodeFrames(FRAME_DIR, OUT_MP4);
    }
  } finally {
    await closeAll();
    try { fs.rmSync(FRAME_DIR, { recursive: true, force: true }); } catch { /* ignore */ }
  }
}

main().then(() => {
  console.log('360 QA VIDEO COMPLETE');
}).catch((err) => {
  console.error('360 QA VIDEO FAILED:', err?.stack || err);
  process.exit(1);
});
