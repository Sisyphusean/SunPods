// Captures the live app/src/main/assets/hero3d/index.html viewer (with the wired studio HDRI
// + AgX tone mapping) for all 7 devices and every colorway, then saves raw PNGs + manifest for
// branding/render/compose_v3_hdri_sheet.py to assemble qa_out/v3_wired_hdri_sheet.png.
//
// Usage: node branding/render/v3_hdri_sheet.mjs [--raw-dir <dir>]

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..');
const HERO = path.join(REPO, 'app', 'src', 'main', 'assets', 'hero3d');
const LOCK_PATH = 'C:\\Users\\peyio\\.gemini\\antigravity\\scratch\\sunpods-3d\\render_lock.mjs';
const { withRenderSlot } = await import(pathToFileURL(LOCK_PATH).href);

const argv = process.argv.slice(2);
let rawDir = path.join(REPO, 'qa_out', 'v3_hdri_raw');
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--raw-dir' && argv[i + 1]) rawDir = path.resolve(argv[++i]);
  else if (argv[i].startsWith('--raw-dir=')) rawDir = path.resolve(argv[i].slice(10));
}

const DEVICES = [
  { id: 'xm5', colors: ['black', 'silver', 'pink'] },
  { id: 'wf1000xm6', colors: ['black', 'silver'] },
  { id: 'wf1000xm4', colors: ['black', 'silver'] },
  { id: 'c710n', colors: ['black', 'white', 'blue', 'pink'] },
  { id: 'wh1000xm6', colors: ['black', 'silver', 'blue', 'pink'] },
  { id: 'wh1000xm5', colors: ['black', 'silver', 'blue', 'pink'] },
  { id: 'wh1000xm4', colors: ['black', 'silver', 'blue', 'white'] },
];

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json',
  '.txt': 'text/plain', '.webp': 'image/webp', '.hdr': 'application/octet-stream',
};

const W = 1000, H = 712;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function savePng(file, dataUrl) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'));
}

await withRenderSlot('v3-hdri-sheet', async ({ slot }) => {
  console.log(`Acquired render slot-${slot}`);
  const httpFailures = [];
  const server = http.createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const p = path.join(HERO, u);
    if (!p.startsWith(HERO) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) {
      httpFailures.push(`HTTP 404 ${u}`);
      console.error('[http] HTTP 404', u);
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

  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'sunpods-v3-sheet-'));
  const dbgPort = 9350 + Math.floor(Math.random() * 500);
  const chrome = spawn(CHROME, [
    '--headless=new',
    `--remote-debugging-port=${dbgPort}`,
    `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check',
    '--ignore-gpu-blocklist', '--enable-gpu',
    `--use-angle=${process.env.XM_ANGLE || 'd3d11'}`,
    `--window-size=${W},${H}`,
    'about:blank',
  ], { stdio: 'ignore' });

  let target = null;
  for (let i = 0; i < 120 && !target; i++) {
    try {
      target = (await (await fetch(`http://127.0.0.1:${dbgPort}/json/list`)).json()).find((t) => t.type === 'page');
    } catch { /* wait */ }
    if (!target) await sleep(200);
  }
  if (!target) throw new Error('Chrome did not start');

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let seq = 0;
  const pending = new Map();
  const pageErrors = [];
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    else if (m.method === 'Runtime.exceptionThrown') {
      const msg = JSON.stringify(m.params.exceptionDetails).slice(0, 600);
      pageErrors.push(msg); console.error('[page exception]', msg);
    } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
      const msg = m.params.args.map((a) => a.value ?? a.description).join(' ');
      pageErrors.push(msg); console.error('[page console.error]', msg);
    }
  });
  const send = (method, params = {}) => new Promise((r) => {
    const id = ++seq; pending.set(id, r);
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 1200));
    return r.result?.result?.value;
  };

  try {
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html?debug=1&device=xm5` });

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
    console.log('HDRI ready:', JSON.stringify(hdri));

    fs.mkdirSync(rawDir, { recursive: true });
    for (const dev of DEVICES) {
      for (const color of dev.colors) {
        const url = await evaluate(
          `window.sunpods.debugShot({ device: '${dev.id}', model: 'buds', color: '${color}', angle: 0, lid: 0, w: ${W}, h: ${H} })`
        );
        if (!url || !url.startsWith('data:image/png;base64,')) throw new Error(`empty shot ${dev.id}_${color}`);
        savePng(path.join(rawDir, `${dev.id}_${color}.png`), url);
        console.log(`[shot] ${dev.id} ${color}`);
      }
    }
    fs.writeFileSync(path.join(rawDir, 'manifest.json'), JSON.stringify({
      source: 'app/src/main/assets/hero3d/index.html?debug=1',
      width: W, height: H, hdriReady: hdri.ready, devices: DEVICES,
    }, null, 2));
    if (pageErrors.length || httpFailures.length) {
      throw new Error(`errors=${pageErrors.length} httpFailures=${httpFailures.length} first=${pageErrors[0] || httpFailures[0]}`);
    }
    console.log('CAPTURE COMPLETE');
  } finally {
    try { ws.close(); } catch { /* ignore */ }
    try { chrome.kill(); } catch { /* ignore */ }
    try { server.close(); } catch { /* ignore */ }
    await sleep(500);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* locked */ }
  }
});
