// Renders ALL SunPods V2 3D static stills & setup/pairing clip frames directly from the live
// app/src/main/assets/hero3d/index.html?debug=1 WebGL scene in headless Chrome (wrapped inside
// withRenderSlot from sunpods-3d/render_lock.mjs).
//
// Outputs raw RGBA PNGs under --out:
//   stills/<device>/{pair,budL,budR,case|side,front}_<color>.png
//   clips/<device>_<open|pair>_<color>/f0000.png ...
//
// Then run branding/render/pack_v2_webp.py to encode compact WebPs into:
//   app/src/main/assets/turntable/*.webp       (21 files, 800x570)
//   app/src/main/res/drawable-nodpi/*.webp     (92 files, 720x512 / 280x236 / 240x194)
//   app/src/main/res/raw/*.webp                (16 animated WebPs, 512x512)
//
// Usage:
//   node branding/render/wire_v2_assets.mjs --out <rawDir> [--only=stills,clips] [--devices=xm5,...]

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

// CLI args
function parseArgs(argv) {
  const out = { only: new Set(['stills', 'clips']), devices: null, outDir: null, skipExisting: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out' && argv[i + 1]) out.outDir = path.resolve(argv[++i]);
    else if (a.startsWith('--out=')) out.outDir = path.resolve(a.slice(6));
    else if (a.startsWith('--only=')) out.only = new Set(a.slice(7).split(',').map((s) => s.trim()).filter(Boolean));
    else if (a.startsWith('--devices=')) out.devices = new Set(a.slice(10).split(',').map((s) => s.trim()).filter(Boolean));
    else if (a === '--skip-existing') out.skipExisting = true;
  }
  if (!out.outDir) out.outDir = path.join(os.tmpdir(), 'sunpods_v2_raw');
  return out;
}

const ARGS = parseArgs(process.argv.slice(2));

const DEVICES = [
  { id: 'xm5',       kind: 'xm5', colors: ['black', 'silver', 'pink'],             clipColors: { open: ['black'], pair: ['black', 'silver', 'pink'] } },
  { id: 'wf1000xm6', kind: 'bud', colors: ['black', 'silver'],                     clipColors: { open: ['black'], pair: ['black'] } },
  { id: 'wf1000xm4', kind: 'bud', colors: ['black', 'silver'],                     clipColors: { open: ['black'], pair: ['black'] } },
  { id: 'c710n',     kind: 'bud', colors: ['black', 'white', 'blue', 'pink'],      clipColors: { open: ['black'], pair: ['black'] } },
  { id: 'wh1000xm6', kind: 'wh',  colors: ['black', 'silver', 'blue', 'pink'],     clipColors: { open: ['black'], pair: ['black'] } },
  { id: 'wh1000xm5', kind: 'wh',  colors: ['black', 'silver', 'blue', 'pink'],     clipColors: { open: ['black'], pair: ['black'] } },
  { id: 'wh1000xm4',     kind: 'wh',  colors: ['black', 'silver', 'blue', 'white'],                 clipColors: { open: ['black'], pair: ['black'] } },
  { id: 'wh1000xm4c',    kind: 'wh',  colors: ['black', 'silver', 'lavender'],                  clipColors: { open: ['black'], pair: ['black'] } },
  { id: 'linkbuds_s',    kind: 'bud', colors: ['black', 'white', 'ecru', 'blue', 'violet'],     clipColors: { open: ['black'], pair: ['black'] } },
  { id: 'linkbuds_clip', kind: 'bud', colors: ['black', 'green', 'greige', 'lavender'],         clipColors: { open: ['black'], pair: ['black'] } },
  { id: 'wf_c510',       kind: 'bud', colors: ['black', 'white', 'blue', 'yellow'],             clipColors: { open: ['black'], pair: ['black'] } },
  { id: 'wf_c700n',      kind: 'bud', colors: ['black', 'white', 'lavender', 'sage'],           clipColors: { open: ['black'], pair: ['black'] } },
  { id: 'wf_l900',       kind: 'bud', colors: ['gray', 'white'],                                clipColors: { open: ['gray'],  pair: ['gray'] } },
  { id: 'wh_ult900n',    kind: 'wh_simple', hasCase: true,  colors: ['black', 'off_white', 'forest_gray'],          clipColors: { open: ['black'], pair: ['black'] } },
  { id: 'wh_ch720n',     kind: 'wh_simple', hasCase: false, colors: ['black', 'white', 'blue', 'pink'],             clipColors: { open: ['black'], pair: ['black'] } },
  { id: 'wh_h910n',      kind: 'wh_simple', hasCase: false, colors: ['black', 'red', 'blue', 'green', 'orange'],    clipColors: { open: ['black'], pair: ['black'] } },
  { id: 'wi_1000xm2',    kind: 'wh_simple', hasCase: true,  colors: ['black', 'silver'],                            clipColors: { open: ['black'], pair: ['black'] } },
];

// Single-subject studio poses matching Sony's product shots (same as existing tools/stills.mjs)
const STILL_POSES = {
  xm5: {
    budL: [14, -4, 0, 0, 0, 1.0],
    budR: [-14, -4, 0, 0, 0, 1.0],
    case: [-26, 22, 0, 0, 0, 1.0],
  },
  wf1000xm6: {
    budR: [-36, 4, -4, 0, 0, 1.0],
    budL: [36, 4, 4, 0, 0, 1.0],
    case: [-28, 28, 0, 0, 0, 1.0],
  },
  wf1000xm4: {
    budR: [-8.7, 2.5, 8.3, 0, 0, 1.0],
    budL: [8.7, 2.5, -8.3, 0, 0, 1.0],
    case: [-24, 26, 0, 0, 0, 1.0],
  },
  c710n: {
    budR: [10.26, -0.29, 1.54, 0, 0, 1.0],
    budL: [-10.21, -0.53, -1.60, 0, 0, 1.0],
    case: [-24, 26, 0, 0, 0, 1.0],
  },
  wh1000xm6: {
    side: ['phones', 0, [-40, 10, 0, 0, 0, 1.0]],
    front: ['phones', 0, [0, 6, 0, 0, 0, 1.0]],
    case: ['case', 0, [-30, 38, 0, 0, 0, 1.0]],
  },
  wh1000xm5: {
    side: ['phones', 0, [-42, 11, 0, 0, 0, 1.0]],
    front: ['phones', 0, [0, 6, 0, 0, 0, 1.0]],
    case: ['case', 0, [-32, 38, 0, 0, 0, 1.0]],
  },
  wh1000xm4: {
    side: ['phones', 0, [-40, 10, 0, 0, 0, 1.0]],
    front: ['phones', 0, [0, 6, 0, 0, 0, 1.0]],
    case: ['case', 0, [-30, 38, 0, 0, 0, 1.0]],
  },
  wh1000xm4c: {
    side: ['phones', 0, [-40, 10, 0, 0, 0, 1.0]],
    front: ['phones', 0, [0, 6, 0, 0, 0, 1.0]],
    case: ['case', 0, [-30, 38, 0, 0, 0, 1.0]],
  },
  linkbuds_s: {
    budR: [22, -10, -12, 0, 0, 1.0],
    budL: [34, 14, -18, 0, 0, 1.0],
    case: [-22, 20, 0, 0, 0, 1.0],
  },
  linkbuds_clip: {
    budR: [42, 14, -16, 0, 0, 1.0],
    budL: [-48, 10, 18, 0, 0, 1.0],
    case: [-22, 20, 0, 0, 0, 1.0],
  },
  wf_c510: {
    budR: [18, -6, -8, 0, 0, 1.0],
    budL: [-18, -6, 8, 0, 0, 1.0],
    case: [-22, 20, 0, 0, 0, 1.0],
  },
  wf_c700n: {
    budR: [18, -6, -8, 0, 0, 1.0],
    budL: [-18, -6, 8, 0, 0, 1.0],
    case: [-22, 20, 0, 0, 0, 1.0],
  },
  wf_l900: {
    budR: [14, -4, 0, 0, 0, 1.0],
    budL: [-14, -4, 0, 0, 0, 1.0],
    case: [-22, 22, 0, 0, 0, 1.0],
  },
};

const OPEN_FRAMES = 96; // ~4.03s @ 42ms/frame (24 fps)
const PAIR_FRAMES = 132; // ~5.54s @ 42ms/frame (24 fps)
const CLIP_FRAME_MS = 42; // 24 fps for all onboarding clips
const STILL_PAIR_W = 1600;
const STILL_PAIR_H = 1140; // exact 1000:712 aspect (2x SSAA for 800x570 turntable & 720x512 pair)
const STILL_SINGLE_SZ = 840; // ~3x SSAA for 280x236 / 240x194 drawables
const CLIP_RENDER_SZ = 1024; // clean 2x SSAA for 512x512 animated WebP

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json',
  '.txt': 'text/plain', '.webp': 'image/webp', '.hdr': 'application/octet-stream',
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const lerp = (a, b, t) => a + (b - a) * t;
const lerpA = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

function track(keys, f) {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [f0, v0] = keys[i], [f1, v1] = keys[i + 1];
    if (f <= f1) {
      const t = ease((f - f0) / (f1 - f0));
      return Array.isArray(v0) ? lerpA(v0, v1, t) : lerp(v0, v1, t);
    }
  }
  return keys[keys.length - 1][1];
}

function linTrack(keys, f) {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [f0, v0] = keys[i], [f1, v1] = keys[i + 1];
    if (f <= f1) return lerp(v0, v1, (f - f0) / (f1 - f0));
  }
  return keys[keys.length - 1][1];
}

// Explicit 24 fps triple-flash blue LED cadence (5 frames ON = 210ms, 5 OFF = 210ms, x3 pulses)
const PAIR_LED_START = 84;
function ledFlashAt(f) {
  const s = f - PAIR_LED_START;
  if (s < 0 || s >= 25) return 0.0;
  return Math.floor(s / 5) % 2 === 0 ? 1.0 : 0.0;
}

function savePng(file, dataUrl) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'));
}

// ---------------------------------------------------------------------------
// Headless Chrome CDP helper (runs strictly inside withRenderSlot)
async function openHero(query, width, height) {
  const httpFailures = [];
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

  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'sunpods-wire-v2-'));
  const dbgPort = 9350 + Math.floor(Math.random() * 500);
  const chrome = spawn(CHROME, [
    '--headless=new',
    `--remote-debugging-port=${dbgPort}`,
    `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check',
    '--ignore-gpu-blocklist', '--enable-gpu',
    `--use-angle=${process.env.XM_ANGLE || 'd3d11'}`,
    `--window-size=${width},${height}`,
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
      pageErrors.push(msg);
      console.error('[page exception]', msg);
    } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
      const msg = m.params.args.map((a) => a.value ?? a.description).join(' ');
      pageErrors.push(msg);
      console.error('[page console.error]', msg);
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
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html?debug=1&${query}` });
  let ok = false;
  for (let i = 0; i < 450 && !ok; i++) {
    ok = await evaluate('!!(window.sunpods && window.sunpods.isReady)').catch(() => false);
    if (!ok) await sleep(100);
  }
  if (!ok) throw new Error(`hero3d page not ready for ${query}`);
  // Wait for the photographic HDRI environment map (PMREM) to replace the fallback studio env.
  let hdri = null;
  for (let i = 0; i < 300; i++) {
    hdri = await evaluate('({ ready: !!window.sunpods.hdriReady, error: window.sunpods.hdriError || null, hasEnv: !!(window.sunpods.state) })').catch(() => null);
    if (hdri && (hdri.ready || hdri.error)) break;
    await sleep(100);
  }
  if (!hdri || !hdri.ready) throw new Error(`hero3d HDRI not ready for ${query}: ${hdri ? hdri.error : 'timeout'}`);
  console.log(`[hdri] ${query} loaded`);

  const close = () => new Promise((r) => {
    try { ws.close(); } catch { /* ignore */ }
    try { chrome.kill(); } catch { /* ignore */ }
    try { server.close(); } catch { /* ignore */ }
    setTimeout(() => {
      try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* locked */ }
      r();
    }, 450);
  });
  const injectFile = async (absPath) => evaluate(fs.readFileSync(absPath, 'utf8') + '\n;true');
  return { evaluate, send, close, injectFile, pageErrors, httpFailures };
}

// ---------------------------------------------------------------------------
// Inline WF-1000XM6 V2 adapter (handles mm-space caseAsm + setLidAngle + bud scale cleanly)
const WF6_HELPER_JS = `
window.WF6V2 = (() => {
  let d = null, T = null, rig = null, cam = null, restore = null;
  let ring = null, ringMat = null, ledGlow = null, ledMat = null, subject = null;
  const D = 30, FOV = 14;
  const viewH = () => 2 * D * Math.tan(FOV * Math.PI / 360);

  async function init() {
    d = await window.sunpods.debugMod('wf1000xm6', true);
    T = d.THREE;
    d.stopMotion(); d.anims.clear();
    d.setDeviceNow('wf1000xm6');
    rig = new T.Group(); rig.name = 'WF6V2_rig'; d.scene.add(rig);
    cam = new T.PerspectiveCamera(FOV, 1, 1, 200);
    return true;
  }
  function hideAll() {
    const M = d.M;
    M.buds.root.visible = false;
    M.kase.root.visible = false;
    d.scene.traverse((o) => { if (o.name === 'buds' || o.name === 'case') o.visible = false; });
  }
  function useSubject(kind, lid = 0) {
    if (restore) restore();
    const M = d.M;
    hideAll();
    let obj;
    if (kind === 'case') {
      obj = M.kase.spin;
      M.kase.spin.rotation.y = 0;
      if (typeof M.kase.setLidAngle === 'function') M.kase.setLidAngle(M.LID_OPEN * lid);
      else M.kase.lid.rotation.x = -M.LID_OPEN * lid;
      for (const an of M.kase.anchors) {
        if (!an.q0) an.q0 = an.node.quaternion.clone();
        if (!an.p0) an.p0 = an.node.position.clone();
        an.node.position.set(an.p0.x, an.y - M.CASE.budSeat.drop * 10 * (1 - Math.min(1, lid * 1.6)), an.p0.z);
        an.node.quaternion.copy(an.q0);
        an.node.visible = lid > 0.01;
      }
    } else {
      obj = kind === 'budR' ? M.buds.budR : M.buds.budL;
    }
    const parent = obj.parent, pos = obj.position.clone(), quat = obj.quaternion.clone(), scl = obj.scale.clone();
    const holder = new T.Group();
    rig.add(holder); holder.add(obj);
    obj.position.set(0, 0, 0); obj.quaternion.identity(); obj.scale.copy(scl);
    rig.position.set(0, 0, 0); rig.quaternion.identity(); rig.scale.setScalar(1); rig.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(obj, true);
    const c = box.getCenter(new T.Vector3()), size = box.getSize(new T.Vector3());
    holder.position.copy(c).negate();
    subject = { kind, obj, holder, size, diag: size.length() };
    restore = () => {
      parent.add(obj); obj.position.copy(pos); obj.quaternion.copy(quat); obj.scale.copy(scl);
      rig.remove(holder); restore = null;
    };
    return { size: size.toArray(), diag: size.length() };
  }
  function setPose(p) {
    const [yaw, pitch, roll, tx, ty, sc] = p;
    const hc = d.camera;
    hc.updateMatrixWorld();
    cam.position.copy(hc.position); cam.quaternion.copy(hc.quaternion); cam.updateMatrixWorld();
    const fwd = new T.Vector3(0, 0, -1).applyQuaternion(hc.quaternion);
    const right = new T.Vector3(1, 0, 0).applyQuaternion(hc.quaternion);
    const up = new T.Vector3(0, 1, 0).applyQuaternion(hc.quaternion);
    const vh = viewH();
    rig.position.copy(hc.position).addScaledVector(fwd, D).addScaledVector(right, tx * vh).addScaledVector(up, ty * vh);
    const qo = new T.Quaternion().setFromEuler(new T.Euler(pitch * Math.PI / 180, yaw * Math.PI / 180, roll * Math.PI / 180, 'ZXY'));
    rig.quaternion.copy(hc.quaternion).multiply(qo);
    rig.scale.setScalar(sc);
    rig.updateMatrixWorld(true);
  }
  function shot(kind, pose, color, size = 840) {
    const info = useSubject(kind, 0);
    if (color) d.setColor(color, true);
    const p = pose.slice();
    p[5] = (kind === 'case' ? 0.78 : 0.76) * viewH() / Math.max(0.1, info.diag);
    setPose(p);
    const r = d.renderer;
    r.setPixelRatio(1); r.setSize(size, size, false);
    r.setClearColor(0x000000, 0);
    r.render(d.scene, cam);
    return d.canvas.toDataURL('image/png');
  }
  function initClip(clipKind, color) {
    d.setColor(color, true);
    useSubject('case', clipKind === 'pair' ? 1 : 0);
    const M = d.M;
    const mmGroup = M.kase.spin.getObjectByName('WF6_CaseMmToCm') || M.kase.spin.children[0];
    const caseRootMm = mmGroup.children[0] || mmGroup;
    if (clipKind === 'pair') {
      // Exact mm coords from WF6_SPECS: pairing ring [-11.2, 10.6, -13.25], front LED [0, 22.0, 13.25]
      ringMat = new T.MeshBasicMaterial({
        color: new T.Color(1.0, 0.78, 0.36), transparent: true, opacity: 0,
        depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
      });
      ring = new T.Mesh(new T.RingGeometry(2.7, 3.35, 64), ringMat);
      ring.position.set(-11.2, 10.6, -13.55);
      ring.rotation.y = Math.PI;
      ring.renderOrder = 20;
      caseRootMm.add(ring);

      const cv = document.createElement('canvas'); cv.width = cv.height = 128;
      const g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(225,242,255,1)');
      gr.addColorStop(0.20, 'rgba(45,135,255,0.95)');
      gr.addColorStop(0.50, 'rgba(20,95,255,0.35)');
      gr.addColorStop(1, 'rgba(10,70,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      ledMat = new T.MeshBasicMaterial({
        map: new T.CanvasTexture(cv), color: new T.Color(0.20, 0.58, 1.0),
        transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending,
      });
      ledGlow = new T.Mesh(new T.PlaneGeometry(4.2, 4.2), ledMat);
      ledGlow.position.set(0.0, 22.0, 13.60);
      ledGlow.renderOrder = 20;
      caseRootMm.add(ledGlow);
    }
    return true;
  }
  function clipFrame(s) {
    hideAll();
    const M = d.M;
    const lid = s.lid ?? 0;
    const lift = s.lift || 0;
    if (typeof M.kase.setLidAngle === 'function') M.kase.setLidAngle(M.LID_OPEN * lid);
    else M.kase.lid.rotation.x = -M.LID_OPEN * lid;
    for (const an of M.kase.anchors) {
      const side = an.side === 'R' ? 1 : -1;
      const baseX = an.p0 ? an.p0.x : side * 14.2;
      const baseZ = an.p0 ? an.p0.z : 0;
      // mm-space lift (10x cm): cleanly out of wells toward viewer
      an.node.position.set(
        baseX + side * 2.8 * lift,
        an.y - M.CASE.budSeat.drop * 10 * (1 - Math.min(1, lid * 1.6)) + 24.0 * lift,
        baseZ + 7.5 * lift
      );
      an.node.visible = lid > 0.01;
      if (an.q0) {
        const qHero = new T.Quaternion().setFromEuler(
          side < 0 ? new T.Euler(0.10, -0.56, 0.15, 'XYZ') : new T.Euler(0.05, 1.16, -0.08, 'XYZ')
        );
        an.node.quaternion.slerpQuaternions(an.q0, qHero, lift);
      }
    }
    if (ringMat && ring) {
      ringMat.opacity = s.glow || 0;
      ring.scale.setScalar(1 + 0.25 * (s.ringGrow || 0));
    }
    if (ledMat) ledMat.opacity = s.led || 0;
    setPose(s.pose);
    const sz = s.size || ${CLIP_RENDER_SZ};
    const r = d.renderer;
    r.setPixelRatio(1); r.setSize(sz, sz, false);
    r.setClearColor(0x000000, 0);
    r.render(d.scene, cam);
    return d.canvas.toDataURL('image/png');
  }
  function project(pose, ptMm, size = ${CLIP_RENDER_SZ}, lid = 1) {
    setPose(pose);
    const M = d.M;
    if (typeof M.kase.setLidAngle === 'function') M.kase.setLidAngle(M.LID_OPEN * lid);
    const mmGroup = M.kase.spin.getObjectByName('WF6_CaseMmToCm') || M.kase.spin.children[0];
    const caseRootMm = mmGroup.children[0] || mmGroup;
    cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    caseRootMm.updateWorldMatrix(true, false);
    const v = new T.Vector3(ptMm[0], ptMm[1], ptMm[2]).applyMatrix4(caseRootMm.matrixWorld).project(cam);
    return [(v.x * 0.5 + 0.5) * size, (0.5 - v.y * 0.5) * size];
  }
  function doneClip() {
    if (ring && ring.parent) { ring.parent.remove(ring); ring.geometry.dispose(); ring.material.dispose(); }
    if (ledGlow && ledGlow.parent) { ledGlow.parent.remove(ledGlow); ledGlow.geometry.dispose(); ledGlow.material.dispose(); }
    ring = null; ringMat = null; ledGlow = null; ledMat = null;
    for (const an of d.M.kase.anchors) {
      if (an.q0) an.node.quaternion.copy(an.q0);
      if (an.p0) an.node.position.copy(an.p0);
    }
    if (restore) restore();
    rig.position.set(0, 0, 0);
  }
  return { init, shot, initClip, clipFrame, project, doneClip,
    get d() { return d; }, get rig() { return rig; }, get cam() { return cam; } };
})();
;true`;

// ---------------------------------------------------------------------------
// Inline XM5 adapter for single buds, closed case, anim_open (96f) & anim_pair (132f)
const XM5_HELPER_JS = `
window.XM5V2 = (() => {
  let d = null, T = null, rig = null, cam = null, restore = null;
  let ring = null, ringMat = null, ledGlow = null, ledMat = null, ledPrevEm = null;
  let subject = null;
  const D = 30, FOV = 14;
  const viewH = () => 2 * D * Math.tan(FOV * Math.PI / 360);

  async function init() {
    d = await window.sunpods.debugMod('xm5', true);
    T = d.THREE;
    d.stopMotion(); d.anims.clear();
    d.setDeviceNow('xm5');
    rig = new T.Group(); rig.name = 'XM5V2_rig'; d.scene.add(rig);
    cam = new T.PerspectiveCamera(FOV, 1, 1, 200);
    return true;
  }
  function hideAll() {
    d.buds.root.visible = false;
    d.kase.root.visible = false;
  }
  function useSubject(kind, lid = 0) {
    if (restore) restore();
    hideAll();
    let obj;
    if (kind === 'case') {
      obj = d.kase.spin.children[0] || d.kase.spin;
      d.kase.lid.rotation.x = d.LID_OPEN * lid;
      for (const an of d.kase.anchors) {
        if (an.q0 === undefined) an.q0 = an.node.quaternion.clone();
        if (an.p0 === undefined) an.p0 = an.node.position.clone();
        an.node.position.y = an.y - 0.45 * (1 - Math.min(1, lid * 1.6));
        an.node.visible = true;
      }
    } else {
      obj = kind === 'budL' ? d.buds.pivotL : d.buds.pivotR;
    }
    const parent = obj.parent, pos = obj.position.clone(), quat = obj.quaternion.clone(), scl = obj.scale.clone();
    const holder = new T.Group();
    rig.add(holder); holder.add(obj);
    obj.position.set(0, 0, 0); obj.quaternion.identity(); obj.scale.copy(scl);
    if (kind !== 'case') {
      // keep hero yaw neutral so our studio pose starts cleanly from Blender world orientation
      obj.rotation.set(0, 0, 0);
    }
    rig.position.set(0, 0, 0); rig.quaternion.identity(); rig.scale.setScalar(1); rig.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(obj, true);
    const c = box.getCenter(new T.Vector3()), size = box.getSize(new T.Vector3());
    holder.position.copy(c).negate();
    subject = { kind, obj, holder, size, diag: size.length() };
    restore = () => {
      parent.add(obj); obj.position.copy(pos); obj.quaternion.copy(quat); obj.scale.copy(scl);
      rig.remove(holder); restore = null;
    };
    return { size: size.toArray(), diag: size.length() };
  }
  function setPose(p) {
    const [yaw, pitch, roll, tx, ty, sc] = p;
    const hc = d.camera;
    hc.updateMatrixWorld();
    cam.position.copy(hc.position); cam.quaternion.copy(hc.quaternion); cam.updateMatrixWorld();
    const fwd = new T.Vector3(0, 0, -1).applyQuaternion(hc.quaternion);
    const right = new T.Vector3(1, 0, 0).applyQuaternion(hc.quaternion);
    const up = new T.Vector3(0, 1, 0).applyQuaternion(hc.quaternion);
    const vh = viewH();
    rig.position.copy(hc.position).addScaledVector(fwd, D).addScaledVector(right, tx * vh).addScaledVector(up, ty * vh);
    const qo = new T.Quaternion().setFromEuler(new T.Euler(pitch * Math.PI / 180, yaw * Math.PI / 180, roll * Math.PI / 180, 'ZXY'));
    rig.quaternion.copy(hc.quaternion).multiply(qo);
    rig.scale.setScalar(sc);
    rig.updateMatrixWorld(true);
  }
  function shot(kind, pose, color, size = 840) {
    const info = useSubject(kind, 0);
    if (color) d.setColor(color, true);
    const p = pose.slice();
    if (p[5] === 1.0) p[5] = (kind === 'case' ? 0.78 : 0.76) * viewH() / Math.max(0.1, info.diag);
    setPose(p);
    const r = d.renderer;
    r.setPixelRatio(1); r.setSize(size, size, false);
    r.setClearColor(0x000000, 0);
    r.render(d.scene, cam);
    return d.canvas.toDataURL('image/png');
  }
  function initClip(clipKind, color) {
    d.setColor(color, true);
    useSubject('case', clipKind === 'pair' ? 1 : 0);
    const caseScene = subject.obj;
    const isLight = color === 'silver' || color === 'pink';
    if (clipKind === 'pair') {
      const btnMesh = caseScene.getObjectByName('SM_Case_Button');
      const ledMesh = caseScene.getObjectByName('SM_Case_LED');
      const ringMatOpts = isLight
        ? { color: new T.Color(0.96, 0.48, 0.08), transparent: true, opacity: 0, depthWrite: false, depthTest: false, side: T.DoubleSide }
        : { color: new T.Color(1.0, 0.76, 0.32), transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide };
      ringMat = new T.MeshBasicMaterial(ringMatOpts);
      ring = new T.Mesh(new T.RingGeometry(0.18, 0.25, 64), ringMat);
      if (btnMesh) {
        const b = new T.Box3().setFromObject(btnMesh, true);
        const c = b.getCenter(new T.Vector3());
        ring.position.set(c.x, c.y, b.min.z - 0.04);
      } else {
        ring.position.set(1.02, 1.46, -1.28);
      }
      ring.rotation.y = Math.PI;
      ring.renderOrder = 20;
      caseScene.add(ring);

      const cv = document.createElement('canvas'); cv.width = cv.height = 128;
      const g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(220,240,255,1)');
      gr.addColorStop(0.20, 'rgba(40,130,255,0.92)');
      gr.addColorStop(0.50, 'rgba(20,95,255,0.35)');
      gr.addColorStop(1, 'rgba(10,70,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      ledMat = new T.MeshBasicMaterial({
        map: new T.CanvasTexture(cv), color: new T.Color(0.22, 0.58, 1.0),
        transparent: true, opacity: 0, depthWrite: false,
        blending: isLight ? T.NormalBlending : T.AdditiveBlending,
      });
      ledGlow = new T.Mesh(new T.PlaneGeometry(0.44, 0.44), ledMat);
      if (ledMesh) {
        const lb = new T.Box3().setFromObject(ledMesh, true);
        const lc = lb.getCenter(new T.Vector3());
        ledGlow.position.set(lc.x, lc.y, lb.max.z + 0.04);
      } else {
        ledGlow.position.set(0, 2.07, 1.36);
      }
      ledGlow.renderOrder = 20;
      caseScene.add(ledGlow);
      if (d.MATS.MAT_Case_LED) ledPrevEm = d.MATS.MAT_Case_LED.emissive.clone();
    }
    return true;
  }
  function clipFrame(s) {
    hideAll();
    d.kase.lid.rotation.x = d.LID_OPEN * (s.lid ?? 0);
    const lift = s.lift || 0;
    for (const an of d.kase.anchors) {
      const side = an.side === 'R' ? 1 : (an.side === 'L' ? -1 : (an.node.position.x >= 0 ? 1 : -1));
      const baseX = an.p0 ? an.p0.x : an.node.position.x;
      const baseZ = an.p0 ? an.p0.z : an.node.position.z;
      an.node.position.y = an.y - 0.45 * (1 - Math.min(1, (s.lid ?? 0) * 1.6)) + 2.05 * lift;
      an.node.position.x = baseX + side * 0.25 * lift;
      an.node.position.z = baseZ + 0.65 * lift;
      if (an.q0) {
        const qHero = new T.Quaternion().setFromEuler(
          new T.Euler(0.32 * lift, side * -0.18 * lift, side * 0.12 * lift, 'YXZ')
        );
        an.node.quaternion.copy(an.q0).premultiply(qHero);
      }
      an.node.visible = true;
    }
    if (ringMat && ring) {
      ringMat.opacity = s.glow || 0;
      ring.scale.setScalar(1 + 0.26 * (s.ringGrow || 0));
    }
    if (ledMat && d.MATS.MAT_Case_LED) {
      const led = s.led || 0;
      ledMat.opacity = led;
      d.MATS.MAT_Case_LED.emissive.setRGB(0.10 * led, 0.42 * led, 1.0 * led);
    }
    setPose(s.pose);
    const sz = s.size || ${CLIP_RENDER_SZ};
    const r = d.renderer;
    r.setPixelRatio(1); r.setSize(sz, sz, false);
    r.setClearColor(0x000000, 0);
    r.render(d.scene, cam);
    return d.canvas.toDataURL('image/png');
  }
  function doneClip() {
    if (ring && ring.parent) { ring.parent.remove(ring); ring.geometry.dispose(); ring.material.dispose(); }
    if (ledGlow && ledGlow.parent) { ledGlow.parent.remove(ledGlow); ledGlow.geometry.dispose(); ledGlow.material.dispose(); }
    ring = null; ringMat = null; ledGlow = null; ledMat = null;
    if (d && d.MATS && d.MATS.MAT_Case_LED && ledPrevEm) d.MATS.MAT_Case_LED.emissive.copy(ledPrevEm);
    for (const an of d.kase.anchors) {
      if (an.q0) an.node.quaternion.copy(an.q0);
      if (an.p0) an.node.position.copy(an.p0);
    }
    if (restore) restore();
    rig.position.set(0, 0, 0);
  }
  return { init, shot, initClip, clipFrame, doneClip,
    get d() { return d; }, get rig() { return rig; }, get cam() { return cam; } };
})();
;true`;

// ---------------------------------------------------------------------------
// Inline procedural earbud adapter for LinkBuds S & LinkBuds Clip (cm-space kase + buds)
const PROC_BUD_SPECS = {
  linkbuds_s: {
    btnName: 'LBS_PairButton',
    ledName: 'LBS_CaseLed',
    btnPt: [0.619, 1.184, -1.388],
    ledPt: [0.0, 2.508, 1.381],
    ringInner: 0.21,
    ringOuter: 0.265,
    ledGlowW: 1.56,
    ledGlowH: 0.46,
    drop: 0.14,
    seatLift: 1.95,
    seatXSpread: 0.36,
    seatZPull: 0.50,
  },
  linkbuds_clip: {
    btnName: 'LBC_PairButton',
    ledName: 'LBC_CaseLed',
    btnPt: [0.480, 0.982, -2.545],
    ledPt: [0.0, 1.758, 2.521],
    ringInner: 0.20,
    ringOuter: 0.255,
    ledGlowW: 0.78,
    ledGlowH: 0.46,
    drop: 0.12,
    seatLift: 1.85,
    seatXSpread: 0.38,
    seatZPull: 0.45,
  },
  wf_c510: {
    btnName: 'C510_PairBtn',
    ledName: 'C510_CaseLed',
    btnPt: [0.46, 0.86, -1.22],
    ledPt: [0.0, 0.84, 1.25],
    ringInner: 0.21,
    ringOuter: 0.27,
    ledGlowW: 0.90,
    ledGlowH: 0.44,
    drop: 0.14,
    seatLift: 1.85,
    seatXSpread: 0.36,
    seatZPull: 0.45,
  },
  wf_c700n: {
    btnName: 'C700_PairBtn',
    ledName: 'C700_CaseLed',
    btnPt: [0.54, 0.73, -1.57],
    ledPt: [0.0, 0.85, 1.63],
    ringInner: 0.245,
    ringOuter: 0.305,
    ledGlowW: 0.90,
    ledGlowH: 0.44,
    drop: 0.14,
    seatLift: 1.85,
    seatXSpread: 0.36,
    seatZPull: 0.45,
  },
  wf_l900: {
    btnName: 'L900_PairBtn',
    ledName: 'L900_CaseLed',
    btnPt: [0.48, 0.66, -2.01],
    ledPt: [0.0, 1.28, 2.04],
    ringInner: 0.165,
    ringOuter: 0.220,
    ledGlowW: 1.15,
    ledGlowH: 0.40,
    drop: 0.14,
    seatLift: 1.85,
    seatXSpread: 0.34,
    seatZPull: 0.45,
  },
};

// Pairing clip specs for Class-A standalone headphone/neckband GLB heroes (wh_simple).
// Anchors concentric amber button-hold halo on the real Power button mesh + vivid blue LED triple-flash bloom.
const WH_SIMPLE_PAIR_SPECS = {
  wh_ult900n: {
    btnName: 'ULT_PowerBtn',
    btnNormalMesh: 'ULT_PwrLabel',
    ledName: 'ULT_Led',
    ringInner: 0.35,
    ringOuter: 0.47,
    ringOffset: 0.12,
    ledGlowSz: 1.55,
    ledCamOffset: 0.30,
    yawBias: -14,
    ledYawDelta: 8,
    btnScale: 0.86,
    ledScale: 0.88,
    pitchClamp: [-24, 18],
  },
  wh_ch720n: {
    btnName: 'CH720_PowerBtn',
    useLocalYAxis: true,
    ledName: 'CH720_Led',
    ringInner: 0.34,
    ringOuter: 0.46,
    ringOffset: 0.12,
    ledGlowSz: 1.45,
    ledCamOffset: 0.28,
    yawBias: -14,
    ledYawDelta: 8,
    btnScale: 0.80,
    ledScale: 0.82,
    pitchClamp: [-24, 18],
  },
  wh_h910n: {
    btnName: 'H910_PowerBtn',
    useLocalYAxis: true,
    ledName: 'H910_Led',
    ringInner: 0.27,
    ringOuter: 0.38,
    ringOffset: 0.14,
    ledGlowSz: 1.40,
    ledCamOffset: 0.28,
    yawBias: -14,
    ledYawDelta: 8,
    heroScale: 0.78,
    btnScale: 0.76,
    ledScale: 0.76,
    pitchClamp: [-24, 18],
  },
  wi_1000xm2: {
    btnName: 'WI_PowerCap_L',
    btnNormal: [-0.963, 0.0, -0.269],
    ledName: null,
    ledPt: [4.383, -3.606, 3.260],
    ledNormal: [-0.202, -0.927, -0.316],
    ringInner: 0.26,
    ringOuter: 0.38,
    ringOffset: 0.09,
    ledGlowSz: 1.50,
    ledCamOffset: 0.62,
    yawBias: -12,
    ledYawDelta: 0,
    btnScale: 0.80,
    ledScale: 0.78,
    pitchClamp: [-34, 18],
  },
};

const WH_SIMPLE_PAIR_HELPER_JS = `
window.WHSPAIR = (() => {
  let d = null, T = null, hpSpin = null, hpHolder = null, hpScene = null;
  let ring = null, ringMat = null, ledGlow = null, ledMat = null;
  let ledMeshMat = null, ledPrevEm = null, ledPrevEmInt = 1;
  let ledCenterLocal = null, ledCamOffset = 0.26;
  let origSpinPos = null, origSpinRot = null, origHolderScale = null;
  let aim = null;
  const rad = (deg) => deg * Math.PI / 180;

  function localBoxOf(base, obj) {
    if (!obj) return null;
    base.updateMatrixWorld(true);
    const invBase = new T.Matrix4().copy(base.matrixWorld).invert();
    const box = new T.Box3();
    const v = new T.Vector3();
    obj.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const p = o.geometry.attributes.position;
      const m = new T.Matrix4().multiplyMatrices(invBase, o.matrixWorld);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m);
        box.expandByPoint(v);
      }
    });
    return box.isEmpty() ? null : box;
  }
  function findNamed(base, name) {
    if (!name) return null;
    let hit = null;
    base.traverse((o) => { if (!hit && o.name === name) hit = o; });
    return hit;
  }
  function facingAngles(localDir, pitchClamp, yawBias = 0) {
    // Transform direction from hpScene into hpSpin space (with hpSpin at identity)
    hpSpin.rotation.set(0, 0, 0, 'XYZ');
    hpSpin.updateMatrixWorld(true);
    const m = new T.Matrix4().copy(hpSpin.matrixWorld).invert().multiply(hpScene.matrixWorld);
    const n = localDir.clone().transformDirection(m).normalize();
    const yawRad = Math.atan2(-n.x, n.z);
    const r = Math.hypot(n.x, n.z);
    const pitchRad = Math.atan2(n.y, r);
    const yawDeg = yawRad * 180 / Math.PI + yawBias;
    const pitchDeg = Math.max(pitchClamp[0], Math.min(pitchClamp[1], pitchRad * 180 / Math.PI));
    return [yawDeg, pitchDeg];
  }

  async function init(id, spec, color) {
    // Run one debugShot at CLIP_RENDER_SZ x CLIP_RENDER_SZ first so hero3d's fitCamera sets exact square FOV & lighting
    await window.sunpods.debugShot({ device: id, model: 'buds', color, angle: 0, w: ${CLIP_RENDER_SZ}, h: ${CLIP_RENDER_SZ} });
    d = await window.sunpods.debugMod(id, true);
    T = d.THREE;
    d.stopMotion(); d.anims.clear();
    d.setDeviceNow(id);
    d.setColor(color, true);
    d.M.buds.root.visible = true;
    if (d.M.kase && d.M.kase.root) d.M.kase.root.visible = false;
    hpSpin = d.M.buds.root.children[0];
    hpHolder = hpSpin.children[0];
    hpScene = hpHolder.children[0];

    origSpinPos = hpSpin.position.clone();
    origSpinRot = hpSpin.rotation.clone();
    origHolderScale = hpHolder.scale.clone();
    hpSpin.position.set(0, 0, 0);
    hpSpin.rotation.set(0, 0, 0, 'XYZ');
    hpSpin.updateMatrixWorld(true);

    const btnMesh = findNamed(hpScene, spec.btnName);
    const ledMesh = findNamed(hpScene, spec.ledName);
    const btnBox = localBoxOf(hpScene, btnMesh);
    const btnC = btnBox ? btnBox.getCenter(new T.Vector3()) : new T.Vector3();

    let btnN = new T.Vector3(0, 0, 1);
    if (spec.btnNormal) {
      btnN.set(spec.btnNormal[0], spec.btnNormal[1], spec.btnNormal[2]).normalize();
    } else if (spec.btnNormalMesh) {
      const refMesh = findNamed(hpScene, spec.btnNormalMesh);
      const refBox = localBoxOf(hpScene, refMesh);
      if (refBox && btnBox) {
        const diff = refBox.getCenter(new T.Vector3()).sub(btnC);
        if (diff.lengthSq() > 1e-6) btnN.copy(diff).normalize();
      }
    } else if (spec.useLocalYAxis && btnMesh) {
      const invScene = new T.Matrix4().copy(hpScene.matrixWorld).invert();
      const rel = new T.Matrix4().multiplyMatrices(invScene, btnMesh.matrixWorld);
      btnN.set(0, 1, 0).transformDirection(rel).normalize();
    }

    const ledBox = localBoxOf(hpScene, ledMesh);
    ledCenterLocal = ledBox
      ? ledBox.getCenter(new T.Vector3())
      : new T.Vector3(...(spec.ledPt || [0, 0, 0]));
    let ledN = btnN.clone();
    if (spec.ledNormal) {
      ledN.set(spec.ledNormal[0], spec.ledNormal[1], spec.ledNormal[2]).normalize();
    } else if (spec.useLocalYAxis && ledMesh) {
      const invScene = new T.Matrix4().copy(hpScene.matrixWorld).invert();
      const rel = new T.Matrix4().multiplyMatrices(invScene, ledMesh.matrixWorld);
      ledN.set(0, 1, 0).transformDirection(rel).normalize();
    }

    ledCamOffset = spec.ledCamOffset || 0.26;

    ringMat = new T.MeshBasicMaterial({
      color: new T.Color(1.0, 0.84, 0.44), transparent: true, opacity: 0,
      depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    });
    ring = new T.Mesh(new T.RingGeometry(spec.ringInner || 0.30, spec.ringOuter || 0.42, 64), ringMat);
    ring.position.copy(btnC).addScaledVector(btnN, spec.ringOffset || 0.12);
    ring.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), btnN);
    ring.renderOrder = 25;
    hpScene.add(ring);

    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(235,246,255,1)');
    gr.addColorStop(0.20, 'rgba(55,155,255,0.98)');
    gr.addColorStop(0.48, 'rgba(20,105,255,0.48)');
    gr.addColorStop(1, 'rgba(10,70,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const ledTex = new T.CanvasTexture(cv);
    ledTex.colorSpace = T.SRGBColorSpace;
    ledMat = new T.MeshBasicMaterial({
      map: ledTex, color: new T.Color(0.32, 0.72, 1.0),
      transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending,
    });
    const lsz = spec.ledGlowSz || 1.45;
    ledGlow = new T.Mesh(new T.PlaneGeometry(lsz, lsz), ledMat);
    ledGlow.position.copy(ledCenterLocal);
    ledGlow.renderOrder = 26;
    hpScene.add(ledGlow);

    ledMeshMat = (ledMesh && ledMesh.material && ledMesh.material.emissive) ? ledMesh.material : null;
    if (ledMeshMat) {
      ledPrevEm = ledMeshMat.emissive.clone();
      ledPrevEmInt = ledMeshMat.emissiveIntensity ?? 1;
    }

    const [bYaw, bPitch] = facingAngles(btnN, spec.pitchClamp || [-26, 18], spec.yawBias || 0);
    const [lYawRaw, lPitch] = facingAngles(ledN, spec.pitchClamp || [-32, 18], (spec.yawBias || 0) + (spec.ledYawDelta || 0));
    // Keep LED yaw on the shortest continuous arc from button yaw (no 360-degree spin flip!)
    let lYaw = lYawRaw;
    while (lYaw - bYaw > 180) lYaw -= 360;
    while (lYaw - bYaw < -180) lYaw += 360;
    aim = {
      hero: [0, 0, spec.heroScale || 0.88],
      button: [bYaw, bPitch, spec.btnScale || 0.84],
      led: [lYaw, lPitch, spec.ledScale || 0.84],
      ledClose: [lYaw - 3, lPitch, (spec.ledScale || 0.84) + 0.02],
    };
    return aim;
  }

  function frame(s) {
    const [yaw, pitch, sc] = s.pose;
    hpSpin.position.set(0, 0, 0);
    hpSpin.rotation.set(rad(pitch), rad(yaw), 0, 'XYZ');
    hpHolder.scale.copy(origHolderScale).multiplyScalar(sc);
    d.scene.updateMatrixWorld(true);

    if (ringMat && ring) {
      const gl = s.glow || 0;
      ringMat.opacity = Math.min(1, gl * 1.05);
      ring.scale.setScalar(1 + 0.26 * (s.ringGrow || 0));
    }
    if (ledMat && ledGlow && ledCenterLocal) {
      const led = s.led || 0;
      ledMat.opacity = led;
      // Billboard blue LED bloom cleanly toward camera and offset slightly toward camera so pinhole bevel never clips it
      const hpWorldQ = hpScene.getWorldQuaternion(new T.Quaternion());
      ledGlow.quaternion.copy(hpWorldQ).invert().multiply(d.camera.quaternion);
      const camPosLocal = d.camera.position.clone();
      hpScene.worldToLocal(camPosLocal);
      const toCam = camPosLocal.sub(ledCenterLocal).normalize();
      ledGlow.position.copy(ledCenterLocal).addScaledVector(toCam, ledCamOffset);
      if (ledMeshMat) {
        if (led > 0) {
          ledMeshMat.emissive.setRGB(0.14 * led, 0.56 * led, 1.0 * led);
          ledMeshMat.emissiveIntensity = 3.6 * led;
        } else if (ledPrevEm) {
          ledMeshMat.emissive.copy(ledPrevEm);
          ledMeshMat.emissiveIntensity = ledPrevEmInt;
        }
      }
    }
    const sz = s.size || ${CLIP_RENDER_SZ};
    const r = d.renderer;
    r.setPixelRatio(1); r.setSize(sz, sz, false);
    // Lock camera.aspect = 1.0 before every square clip frame (debugShot's resize() restores viewport aspect!).
    d.fitCamera(sz, sz);
    r.setClearColor(0x000000, 0);
    r.render(d.scene, d.camera);
    return d.canvas.toDataURL('image/png');
  }

  function done() {
    if (ring && ring.parent) { ring.parent.remove(ring); ring.geometry.dispose(); ring.material.dispose(); }
    if (ledGlow && ledGlow.parent) { ledGlow.parent.remove(ledGlow); ledGlow.geometry.dispose(); if (ledGlow.material.map) ledGlow.material.map.dispose(); ledGlow.material.dispose(); }
    ring = null; ringMat = null; ledGlow = null; ledMat = null;
    if (ledMeshMat && ledPrevEm) {
      ledMeshMat.emissive.copy(ledPrevEm);
      ledMeshMat.emissiveIntensity = ledPrevEmInt;
    }
    ledMeshMat = null; ledPrevEm = null;
    if (hpSpin && origSpinPos && origSpinRot) {
      hpSpin.position.copy(origSpinPos);
      hpSpin.rotation.copy(origSpinRot);
    }
    if (hpHolder && origHolderScale) hpHolder.scale.copy(origHolderScale);
  }
  return { init, frame, done, get d() { return d; }, get spin() { return hpSpin; }, get cam() { return d && d.camera; } };
})();
;true`;

const PROC_BUD_HELPER_JS = `
window.PBUDV2 = (() => {
  let d = null, T = null, rig = null, cam = null, restore = null, spec = null, devId = null;
  let ring = null, ringMat = null;
  let ledGlow = null, ledMat = null, ledMeshMat = null, ledPrevEm = null, ledPrevEmInt = 1;
  let subject = null;
  const D = 30, FOV = 14;
  const viewH = () => 2 * D * Math.tan(FOV * Math.PI / 360);

  async function init(id, s) {
    devId = id;
    spec = s;
    d = await window.sunpods.debugMod(id, true);
    T = d.THREE;
    d.stopMotion(); d.anims.clear();
    d.setDeviceNow(id);
    rig = new T.Group(); rig.name = 'PBUDV2_rig'; d.scene.add(rig);
    cam = new T.PerspectiveCamera(FOV, 1, 1, 200);
    return true;
  }
  function hideAll() {
    const M = d.M;
    M.buds.root.visible = false;
    M.kase.root.visible = false;
    d.scene.traverse((o) => { if (o.name === 'buds' || o.name === 'case') o.visible = false; });
  }
  function useSubject(kind, lid = 0) {
    if (restore) restore();
    const M = d.M;
    hideAll();
    let obj;
    if (kind === 'case') {
      obj = M.kase.spin;
      M.kase.spin.rotation.y = 0;
      M.kase.lid.rotation.x = -M.LID_OPEN * lid;
      for (const an of M.kase.anchors) {
        if (!an.q0) an.q0 = an.node.quaternion.clone();
        if (!an.p0) an.p0 = an.node.position.clone();
        an.node.position.set(an.p0.x, an.y - spec.drop * (1 - Math.min(1, lid * 1.6)), an.p0.z);
        an.node.quaternion.copy(an.q0);
        an.node.visible = true;
      }
    } else {
      obj = kind === 'budR' ? M.buds.budR : M.buds.budL;
    }
    const parent = obj.parent, pos = obj.position.clone(), quat = obj.quaternion.clone(), scl = obj.scale.clone();
    const holder = new T.Group();
    rig.add(holder); holder.add(obj);
    obj.position.set(0, 0, 0); obj.quaternion.identity(); obj.scale.copy(scl);
    rig.position.set(0, 0, 0); rig.quaternion.identity(); rig.scale.setScalar(1); rig.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(obj, true);
    const c = box.getCenter(new T.Vector3()), size = box.getSize(new T.Vector3());
    holder.position.copy(c).negate();
    subject = { kind, obj, holder, size, diag: size.length() };
    restore = () => {
      parent.add(obj); obj.position.copy(pos); obj.quaternion.copy(quat); obj.scale.copy(scl);
      rig.remove(holder); restore = null;
    };
    return { size: size.toArray(), diag: size.length() };
  }
  function setPose(p) {
    const [yaw, pitch, roll, tx, ty, sc] = p;
    const hc = d.camera;
    hc.updateMatrixWorld();
    cam.position.copy(hc.position); cam.quaternion.copy(hc.quaternion); cam.updateMatrixWorld();
    const fwd = new T.Vector3(0, 0, -1).applyQuaternion(hc.quaternion);
    const right = new T.Vector3(1, 0, 0).applyQuaternion(hc.quaternion);
    const up = new T.Vector3(0, 1, 0).applyQuaternion(hc.quaternion);
    const vh = viewH();
    rig.position.copy(hc.position).addScaledVector(fwd, D).addScaledVector(right, tx * vh).addScaledVector(up, ty * vh);
    const qo = new T.Quaternion().setFromEuler(new T.Euler(pitch * Math.PI / 180, yaw * Math.PI / 180, roll * Math.PI / 180, 'ZXY'));
    rig.quaternion.copy(hc.quaternion).multiply(qo);
    rig.scale.setScalar(sc);
    rig.updateMatrixWorld(true);
  }
  function shot(kind, pose, color, size = 840) {
    const info = useSubject(kind, 0);
    if (color) d.setColor(color, true);
    const p = pose.slice();
    p[5] = (kind === 'case' ? 0.78 : 0.76) * viewH() / Math.max(0.1, info.diag);
    setPose(p);
    const r = d.renderer;
    r.setPixelRatio(1); r.setSize(size, size, false);
    r.setClearColor(0x000000, 0);
    r.render(d.scene, cam);
    return d.canvas.toDataURL('image/png');
  }
  function localBoxOf(base, obj) {
    if (!obj) return null;
    base.updateMatrixWorld(true);
    const invBase = new T.Matrix4().copy(base.matrixWorld).invert();
    const box = new T.Box3();
    const v = new T.Vector3();
    obj.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const p = o.geometry.attributes.position;
      const m = new T.Matrix4().multiplyMatrices(invBase, o.matrixWorld);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m);
        box.expandByPoint(v);
      }
    });
    return box.isEmpty() ? null : box;
  }
  function findNamedMesh(base, name) {
    let hit = null;
    if (!name) return null;
    base.traverse((o) => { if (!hit && o.isMesh && o.name === name) hit = o; });
    return hit;
  }
  function initClip(clipKind, color) {
    d.setColor(color, true);
    useSubject('case', clipKind === 'pair' ? 1 : 0);
    const base = d.M.kase.base;
    let btnPos = spec.btnPt.slice();
    let ledPos = spec.ledPt.slice();
    if (clipKind === 'pair') {
      const baseBox = localBoxOf(base, base);
      const btnMesh = findNamedMesh(base, spec.btnName);
      const ledMesh = findNamedMesh(base, spec.ledName);
      const btnBox = localBoxOf(base, btnMesh);
      const ledBox = localBoxOf(base, ledMesh);

      if (btnBox) {
        const c = btnBox.getCenter(new T.Vector3());
        // Anchor directly on the outer rear face of the button mesh (NOT baseBox, which includes the open lid swung in -Z!).
        const rearZ = btnBox.min.z - 0.025;
        btnPos = [c.x, c.y, rearZ];
      } else {
        btnPos = [spec.btnPt[0], spec.btnPt[1], spec.btnPt[2] - 0.025];
      }

      if (ledBox) {
        const c = ledBox.getCenter(new T.Vector3());
        const frontZ = Math.max(ledBox.max.z, baseBox ? baseBox.max.z : ledBox.max.z) + 0.035;
        ledPos = [c.x, c.y, frontZ];
      } else {
        ledPos = [spec.ledPt[0], spec.ledPt[1], spec.ledPt[2] + 0.035];
      }

      const rIn = spec.ringInner || 0.21;
      const rOut = spec.ringOuter || 0.265;
      ringMat = new T.MeshBasicMaterial({
        color: new T.Color(1.0, 0.86, 0.50), transparent: true, opacity: 0,
        depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
      });
      ring = new T.Mesh(new T.RingGeometry(rIn, rOut, 64), ringMat);
      ring.position.set(btnPos[0], btnPos[1], btnPos[2]);
      ring.rotation.y = Math.PI;
      ring.renderOrder = 25;
      base.add(ring);

      const cv = document.createElement('canvas'); cv.width = cv.height = 128;
      const g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(235,246,255,1)');
      gr.addColorStop(0.20, 'rgba(55,155,255,0.98)');
      gr.addColorStop(0.48, 'rgba(20,105,255,0.48)');
      gr.addColorStop(1, 'rgba(10,70,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      const ledTex = new T.CanvasTexture(cv);
      ledTex.colorSpace = T.SRGBColorSpace;
      ledMat = new T.MeshBasicMaterial({
        map: ledTex, color: new T.Color(0.32, 0.68, 1.0),
        transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending,
      });
      ledGlow = new T.Mesh(new T.PlaneGeometry(spec.ledGlowW || 0.72, spec.ledGlowH || 0.44), ledMat);
      ledGlow.position.set(ledPos[0], ledPos[1], ledPos[2]);
      ledGlow.renderOrder = 25;
      base.add(ledGlow);

      ledMeshMat = (ledMesh && ledMesh.material && ledMesh.material.emissive) ? ledMesh.material : null;
      if (ledMeshMat) {
        ledPrevEm = ledMeshMat.emissive.clone();
        ledPrevEmInt = ledMeshMat.emissiveIntensity ?? 1;
      }
    }
    return { btnPt: btnPos, ledPt: ledPos };
  }
  function clipFrame(s) {
    hideAll();
    const M = d.M;
    const lid = s.lid ?? 0;
    const lift = s.lift || 0;
    M.kase.lid.rotation.x = -M.LID_OPEN * lid;
    for (const an of M.kase.anchors) {
      const side = an.side === 'R' ? -1 : 1;
      const baseX = an.p0 ? an.p0.x : side * 1.0;
      const baseZ = an.p0 ? an.p0.z : 0;
      an.node.position.set(
        baseX + side * spec.seatXSpread * lift,
        an.y - spec.drop * (1 - Math.min(1, lid * 1.6)) + spec.seatLift * lift,
        baseZ + spec.seatZPull * lift
      );
      an.node.visible = true;
      if (an.q0) {
        const qx = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), 0.50 * lift);
        const qz = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), side * -0.18 * lift);
        an.node.quaternion.copy(qz).multiply(qx).multiply(an.q0);
      }
    }
    if (ringMat && ring) {
      const gl = s.glow || 0;
      ringMat.opacity = Math.min(1, gl * 1.05);
      ring.scale.setScalar(1 + 0.24 * (s.ringGrow || 0));
    }
    if (ledMat) {
      const led = s.led || 0;
      ledMat.opacity = led;
      if (ledMeshMat) {
        if (led > 0) {
          ledMeshMat.emissive.setRGB(0.14 * led, 0.54 * led, 1.0 * led);
          ledMeshMat.emissiveIntensity = 3.2 * led;
        } else if (ledPrevEm) {
          ledMeshMat.emissive.copy(ledPrevEm);
          ledMeshMat.emissiveIntensity = ledPrevEmInt;
        }
      }
    }
    setPose(s.pose);
    const sz = s.size || ${CLIP_RENDER_SZ};
    const r = d.renderer;
    r.setPixelRatio(1); r.setSize(sz, sz, false);
    r.setClearColor(0x000000, 0);
    r.render(d.scene, cam);
    return d.canvas.toDataURL('image/png');
  }
  function project(pose, pt, size = ${CLIP_RENDER_SZ}, lid = 1) {
    setPose(pose);
    const M = d.M;
    M.kase.lid.rotation.x = -M.LID_OPEN * lid;
    cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    M.kase.base.updateWorldMatrix(true, false);
    const v = new T.Vector3(pt[0], pt[1], pt[2]).applyMatrix4(M.kase.base.matrixWorld).project(cam);
    return [(v.x * 0.5 + 0.5) * size, (0.5 - v.y * 0.5) * size];
  }
  function doneClip() {
    if (ring && ring.parent) { ring.parent.remove(ring); ring.geometry.dispose(); ring.material.dispose(); }
    if (ledGlow && ledGlow.parent) { ledGlow.parent.remove(ledGlow); ledGlow.geometry.dispose(); if (ledGlow.material.map) ledGlow.material.map.dispose(); ledGlow.material.dispose(); }
    ring = null; ringMat = null; ledGlow = null; ledMat = null;
    if (ledMeshMat && ledPrevEm) {
      ledMeshMat.emissive.copy(ledPrevEm);
      ledMeshMat.emissiveIntensity = ledPrevEmInt;
    }
    ledMeshMat = null; ledPrevEm = null;
    for (const an of d.M.kase.anchors) {
      if (an.q0) an.node.quaternion.copy(an.q0);
      if (an.p0) an.node.position.copy(an.p0);
    }
    if (restore) restore();
    rig.position.set(0, 0, 0);
  }
  return { init, shot, initClip, clipFrame, project, doneClip,
    get d() { return d; }, get rig() { return rig; }, get cam() { return cam; } };
})();
;true`;

// ---------------------------------------------------------------------------
// Per-frame clip centering: every rendered onboarding clip frame locks the subject's
// true live projected bounding box (visible product meshes only, effects excluded) to
// screen center x=0 so rotation never swings the hero off-center.
const CLIP_CENTER_JS = `
window.__CLIPCENTER = (() => {
  let active = null;
  const EPS = 1e-5;
  function bounds(d, cam, roots) {
    const T = d.THREE;
    const tanH = Math.tan(cam.fov * Math.PI / 360);
    const aspect = cam.aspect || 1;
    cam.updateMatrixWorld();
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    const inv = cam.matrixWorldInverse;
    const v = new T.Vector3();
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;
    const seen = new Set();
    for (const root of roots) {
      if (!root) continue;
      root.traverse((o) => {
        if (!o.isMesh || !o.geometry) return;
        if ((o.renderOrder || 0) >= 20) return;
        for (let p = o; p; p = p.parent) if (!p.visible) return;
        if (seen.has(o)) return;
        seen.add(o);
        const geo = o.geometry;
        if (!geo.boundingBox) geo.computeBoundingBox();
        const bb = geo.boundingBox;
        if (!bb) return;
        for (let i = 0; i < 8; i++) {
          v.set(
            (i & 1) ? bb.max.x : bb.min.x,
            (i & 2) ? bb.max.y : bb.min.y,
            (i & 4) ? bb.max.z : bb.min.z
          ).applyMatrix4(o.matrixWorld).applyMatrix4(inv);
          if (!isFinite(v.x) || !isFinite(v.y) || v.z >= 0) continue;
          const z = -v.z;
          const nx = v.x / (z * tanH * aspect);
          const ny = v.y / (z * tanH);
          if (nx < minX) minX = nx;
          if (nx > maxX) maxX = nx;
          if (ny < minY) minY = ny;
          if (ny > maxY) maxY = ny;
          if (v.z < minZ) minZ = v.z;
          if (v.z > maxZ) maxZ = v.z;
        }
      });
    }
    if (!isFinite(minX)) return null;
    return { cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, depth: Math.max(0.1, -(minZ + maxZ) / 2) };
  }
  function apply(cfg) {
    const d = cfg.d, T = d.THREE;
    const cam = cfg.getCamera();
    if (!cam) return;
    const roots = (cfg.getRoots() || []).filter(Boolean);
    if (!roots.length) return;
    d.scene.updateMatrixWorld(true);
    const right = new T.Vector3(1, 0, 0).transformDirection(cam.matrixWorld);
    const up = new T.Vector3(0, 1, 0).transformDirection(cam.matrixWorld);
    const tanH = Math.tan(cam.fov * Math.PI / 360);
    for (let it = 0; it < 4; it++) {
      const b = bounds(d, cam, roots);
      if (!b) break;
      const lockY = !!cfg.lockY;
      if (Math.abs(b.cx) < EPS && (!lockY || Math.abs(b.cy) < EPS)) break;
      const scale = b.depth * tanH;
      const dx = -b.cx * scale;
      const dy = lockY ? -b.cy * scale : 0;
      for (const r of roots) r.position.addScaledVector(right, dx).addScaledVector(up, dy);
      d.scene.updateMatrixWorld(true);
    }
    cam.updateMatrixWorld();
    const last = bounds(d, cam, roots);
    if (last) {
      cfg.last = last;
      cfg.maxAbsCx = Math.max(cfg.maxAbsCx || 0, Math.abs(last.cx));
      cfg.frames = (cfg.frames || 0) + 1;
    }
  }
  function attach(cfg) {
    detach();
    const d = cfg.d;
    const renderer = d.renderer;
    const orig = renderer.render;
    const wrapped = function (scene, camera) {
      try {
        if (!cfg.getCamera || camera === cfg.getCamera()) apply(cfg);
      } catch (err) { console.error('[clipcenter]', err && err.message || err); }
      return orig.call(this, scene, camera);
    };
    renderer.render = wrapped;
    active = { cfg, renderer, orig, wrapped };
    return true;
  }
  function detach() {
    if (!active) return;
    if (active.renderer.render === active.wrapped) active.renderer.render = active.orig;
    active = null;
  }
  function stats() {
    if (!active) return null;
    const c = active.cfg;
    return { frames: c.frames || 0, maxAbsCx: c.maxAbsCx || 0, last: c.last || null };
  }
  return { attach, detach, stats, get d() { return active ? active.cfg.d : null; } };
})();
;true`;

const WF4_LED_PATCH_RE = /ledGlow = new T\.Mesh\(new T\.PlaneGeometry\(0\.62, 0\.36\), ledMat\);\s*ledGlow\.position\.set\(0, C\.led\.y, C\.B \+ 0\.03\); ledGlow\.renderOrder = 20;\s*X4\.kase\.base\.add\(ledGlow\);/;

function patchWf4ClipPageSource(src) {
  // Anchor the XM4 front LED glow on the live front-exterior LED mesh instead of hard-coded lip constants.
  const replacement = `const ledMesh = X4.kase.parts && X4.kase.parts.led;
    let ledPos = new T.Vector3(0, C.led.y, C.B + 0.002);
    let ledSize = new T.Vector3(C.led.w, C.led.h, 0.03);
    if (ledMesh) {
      ledMesh.updateWorldMatrix(true, false);
      X4.kase.base.updateWorldMatrix(true, false);
      const lb = new T.Box3().setFromObject(ledMesh, true);
      const lc = lb.getCenter(new T.Vector3()), ls = lb.getSize(new T.Vector3());
      X4.kase.base.worldToLocal(lc);
      ledPos.copy(lc); ledSize.copy(ls);
    }
    ledGlow = new T.Mesh(new T.PlaneGeometry(Math.max(0.48, ledSize.x * 1.5), Math.max(0.20, ledSize.y * 2.4)), ledMat);
    ledGlow.position.set(ledPos.x, ledPos.y, ledPos.z + ledSize.z * 0.5 + 0.012); ledGlow.renderOrder = 20;
    X4.kase.base.add(ledGlow);`;
  if (!WF4_LED_PATCH_RE.test(src)) {
    console.warn('[wf1000xm4] ledGlow patch target not found; using clip_page.js as-is');
    return src;
  }
  return src.replace(WF4_LED_PATCH_RE, replacement);
}

async function attachClipCenter(page, label, { dExpr, rootsExpr, camExpr, lockY = false }) {
  await page.evaluate(`(async () => {
    const d = ${dExpr};
    window.__CLIPCENTER.attach({
      d,
      getRoots: () => (${rootsExpr}),
      getCamera: () => (${camExpr}),
      lockY: ${lockY ? 'true' : 'false'},
    });
    return true;
  })()`);
  return label;
}

async function detachClipCenter(page, label) {
  const st = await page.evaluate(`(() => { const s = window.__CLIPCENTER.stats(); window.__CLIPCENTER.detach(); return s; })()`);
  if (st && st.maxAbsCx > 0.02) {
    throw new Error(`${label}: horizontal center drift maxAbsCx=${st.maxAbsCx.toFixed(4)} NDC over ${st.frames} frames`);
  }
  return st;
}

// ---------------------------------------------------------------------------
// Calm 24 fps timelines: 96-frame open (~4.03s) & 132-frame pair (~5.54s), clean seamless loops!
// Shared open cadence (96f): 0..6 closed hold, 6..32 eased camera open, lid opens 24..42 while the
// camera settles, lift rises 40..54, clear open/awake pause 54..72, then lift lowers 72..84,
// lid closes 72..86, camera returns 76..95, closed hold 95->0 (seamless loop).
const OPEN_T = {
  closedHoldEnd: 6,
  poseOpenEnd: 32,
  poseHoldEnd: 76,
  poseCloseEnd: 95,
  end: 95,
};

// Shared pair cadence (132f): front hold -> eased orbit to button -> calm button-press hold ->
// eased orbit to LED -> LED view hold with triple blue flash -> eased orbit back to front.
const PAIR_T = {
  frontHoldEnd: 6,
  btnStart: 28,
  btnEnd: 62,
  ledStart: 84,
  ledHoldEnd: 110,
  end: 131,
};

function openMotion(f) {
  return {
    lid: track([[0, 0], [24, 0], [42, 1], [72, 1], [86, 0], [95, 0]], f),
    liftFull: track([[0, 0], [40, 0], [54, 1], [72, 1], [84, 0], [95, 0]], f),
    liftSoft: track([[0, 0], [40, 0], [54, 0.85], [72, 0.85], [84, 0], [95, 0]], f),
  };
}

function buttonGlow(f, b0, b1) {
  if (f < b0 || f > b1) return { glow: 0, ringGrow: 0 };
  const span = b1 - b0;
  const t = (f - b0) / span;
  const envIn = Math.min(1, (f - b0 + 1) / 3);
  const envOut = f > b1 - 3 ? Math.max(0, (b1 - f) / 3) : 1;
  const breath = 0.68 + 0.32 * Math.sin(t * Math.PI * 4); // 2 calm pulses across the hold
  const glow = Math.max(0, Math.min(1, envIn * envOut * breath));
  return { glow, ringGrow: ease(t) };
}

function xm5OpenState(f) {
  const closed = [-26, 22, 0, 0, -0.02, 0.60];
  const openTop = [-14, 17, 0, 0, -0.11, 0.62];
  const pose = track([
    [0, closed], [OPEN_T.closedHoldEnd, closed],
    [OPEN_T.poseOpenEnd, openTop], [OPEN_T.poseHoldEnd, openTop],
    [OPEN_T.poseCloseEnd, closed], [OPEN_T.end, closed],
  ], f);
  const m = openMotion(f);
  return { pose, lid: m.lid, lift: m.liftFull };
}

function xm5PairState(f) {
  const front = [-22, 16, 0, 0, -0.02, 0.62];
  const btn = [180 + 16, 10, 0, 0.01, 0.02, 0.72];
  const led = [-14, 15, 0, 0, -0.02, 0.70];
  const ledW = [-16, 16, 0, 0, -0.02, 0.66];
  const pose = track([
    [0, front], [PAIR_T.frontHoldEnd, front],
    [PAIR_T.btnStart, btn], [PAIR_T.btnEnd, btn],
    [PAIR_T.ledStart, led], [PAIR_T.ledHoldEnd, ledW],
    [PAIR_T.end, front],
  ], f);
  const g = buttonGlow(f, PAIR_T.btnStart, PAIR_T.btnEnd);
  return { pose, lid: 1, lift: 0, ...g, led: ledFlashAt(f) };
}

function budOpenState(devId, f) {
  const closed = [-28, 22, 0, 0, -0.02, devId === 'wf1000xm4' ? 0.60 : 0.62];
  const openTop = [-14, 18, 0, 0, -0.09, devId === 'wf1000xm4' ? 0.66 : 0.70];
  const pose = track([
    [0, closed], [OPEN_T.closedHoldEnd, closed],
    [OPEN_T.poseOpenEnd, openTop], [OPEN_T.poseHoldEnd, openTop],
    [OPEN_T.poseCloseEnd, closed], [OPEN_T.end, closed],
  ], f);
  const m = openMotion(f);
  return { pose, lid: m.lid, lift: m.liftFull };
}

function budPairState(aim, f) {
  const front = [-22, 18, 0, 0, -0.04, 0.66];
  const pose = track([
    [0, front], [PAIR_T.frontHoldEnd, front],
    [PAIR_T.btnStart, aim.button], [PAIR_T.btnEnd, aim.button],
    [PAIR_T.ledStart, aim.led], [PAIR_T.ledHoldEnd, aim.ledWide],
    [PAIR_T.end, front],
  ], f);
  const g = buttonGlow(f, PAIR_T.btnStart, PAIR_T.btnEnd);
  return { pose, lid: 1, lift: 0, ...g, led: ledFlashAt(f) };
}

function xm4BudPairState(f) {
  const front = [-20, 20, 0, 0, -0.04, 0.62];
  const turned = [16, 16, 0, 0, -0.04, 0.62];
  const up = [0, 12, 0, 0, -0.08, 0.68];
  const close = [0, 10, 0, 0, -0.14, 0.72];
  const pose = track([
    [0, front], [6, front], [26, turned], [30, turned],
    [46, up], [58, close], [106, close], [131, front],
  ], f);
  const lift = track([[0, 0], [16, 0], [36, 1], [106, 1], [128, 0], [131, 0]], f);
  const out = track([[0, 0], [22, 0], [40, 1], [106, 1], [124, 0], [131, 0]], f);
  const hold = track([[0, 0], [52, 0], [57, 1], [100, 1], [106, 0], [131, 0]], f);
  const prog = linTrack([[0, 0], [57, 0], [86, 1], [88, 1], [100, 1], [106, 0], [131, 0]], f);
  const pulseStart = 88, pulseLen = 18; // 3 expanding pulses of 6f (250ms) after progress completes
  let done = 0, doneGrow = 0;
  if (f >= pulseStart && f < pulseStart + pulseLen) {
    const cyc = (f - pulseStart) % 6;
    doneGrow = cyc / 6;
    done = 1 - 0.85 * (cyc / 6);
  }
  // Green lid-open indicator: starts at 0 on frame 0 so the loop seam stays clean.
  const led = f < 16 ? Math.min(1, f / 3) * (f > 10 ? Math.max(0, (16 - f) / 6) : 1) : 0;
  return { pose, lid: 1, lift, out, hold, prog, done, doneGrow, led };
}

function whOpenState(devId, f) {
  const isXm4 = devId === 'wh1000xm4' || devId === 'wh1000xm4c';
  const closed = [-30, 42, 0, 0, -0.02, isXm4 ? 1.44 : 1.46];
  const liftScale = isXm4 ? 1.14 : 1.32;
  const flyY = isXm4 ? -0.04 : -0.06;
  const flyScale = isXm4 ? 1.66 : (devId === 'wh1000xm5' ? 1.88 : 1.80);
  const arc = isXm4 ? 0.50 : (devId === 'wh1000xm5' ? 0.76 : 0.64);
  const arcZ = isXm4 ? 0.68 : (devId === 'wh1000xm5' ? 0.84 : 0.78);
  const openTop = [-14, 28, 0, 0, -0.24, liftScale];
  const pose = track([
    [0, closed], [OPEN_T.closedHoldEnd, closed],
    [OPEN_T.poseOpenEnd, openTop], [OPEN_T.poseHoldEnd, openTop],
    [OPEN_T.poseCloseEnd, closed], [OPEN_T.end, closed],
  ], f);
  const m = openMotion(f);
  return { pose, lid: m.lid, lift: m.liftSoft, flyY, flyScale, arc, arcZ };
}

function whPairState(aim, f) {
  const pose = track([
    [0, aim.hero], [PAIR_T.frontHoldEnd, aim.hero],
    [PAIR_T.btnStart, aim.button], [PAIR_T.btnEnd, aim.button],
    [PAIR_T.ledStart, aim.led], [PAIR_T.ledHoldEnd, aim.ledClose],
    [PAIR_T.end, aim.hero],
  ], f);
  const g = buttonGlow(f, PAIR_T.btnStart, PAIR_T.btnEnd);
  return { pose, ...g, led: ledFlashAt(f) };
}

// ---------------------------------------------------------------------------
// Per-device capture runner
async function renderDevice(dev) {
  const tDev = Date.now();
  const stillDir = path.join(ARGS.outDir, 'stills', dev.id);
  const wantStills = ARGS.only.has('stills');
  const wantClips = ARGS.only.has('clips');

  const page = await openHero(`device=${dev.id}`, STILL_PAIR_W, STILL_PAIR_H);
  try {
    if (wantClips) await page.evaluate(CLIP_CENTER_JS);
    if (wantStills) {
      fs.mkdirSync(stillDir, { recursive: true });
      for (const c of dev.colors) {
        const pairFile = path.join(stillDir, `pair_${c}.png`);
        if (ARGS.skipExisting && fs.existsSync(pairFile)) continue;
        let url;
        if (dev.kind === 'wh_simple') {
          url = await page.evaluate(`(async () => {
            await window.sunpods.debugShot({ device: '${dev.id}', model: 'buds', color: '${c}', angle: 0, w: ${STILL_PAIR_W}, h: ${STILL_PAIR_H} });
            const d = await window.sunpods.debugMod('${dev.id}', true);
            const T = d.THREE;
            d.stopMotion(); d.anims.clear();
            d.setDeviceNow('${dev.id}');
            d.setColor('${c}', true);
            d.M.buds.root.visible = true;
            if (d.M.kase && d.M.kase.root) d.M.kase.root.visible = false;
            const spin = d.M.buds.root.children[0];
            const holder = spin.children[0];
            const origPos = holder.position.clone();
            const origScale = holder.scale.clone();
            const origRot = holder.rotation.clone();
            spin.rotation.set(0, 0, 0);
            d.renderer.setPixelRatio(1);
            d.renderer.setSize(${STILL_PAIR_W}, ${STILL_PAIR_H}, false);
            d.fitCamera(${STILL_PAIR_W}, ${STILL_PAIR_H});
            d.scene.updateMatrixWorld(true);
            // Auto-fit full 3D bounding box inside 84% of viewport height/width with zero edge cropping.
            for (let it = 0; it < 4; it++) {
              d.scene.updateMatrixWorld(true);
              const cam = d.camera;
              cam.updateMatrixWorld();
              const inv = cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
              const tanH = Math.tan(cam.fov * Math.PI / 360);
              const aspect = cam.aspect || (${STILL_PAIR_W} / ${STILL_PAIR_H});
              const v = new T.Vector3();
              let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
              d.M.buds.root.traverse((o) => {
                if (!o.isMesh || !o.geometry || (o.renderOrder || 0) >= 20) return;
                for (let p = o; p; p = p.parent) if (!p.visible) return;
                if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
                const bb = o.geometry.boundingBox;
                for (let i = 0; i < 8; i++) {
                  v.set((i&1)?bb.max.x:bb.min.x, (i&2)?bb.max.y:bb.min.y, (i&4)?bb.max.z:bb.min.z)
                    .applyMatrix4(o.matrixWorld).applyMatrix4(inv);
                  if (v.z >= 0) continue;
                  const z = -v.z;
                  const nx = v.x / (z * tanH * aspect), ny = v.y / (z * tanH);
                  if (nx < minX) minX = nx; if (nx > maxX) maxX = nx;
                  if (ny < minY) minY = ny; if (ny > maxY) maxY = ny;
                  if (v.z < minZ) minZ = v.z; if (v.z > maxZ) maxZ = v.z;
                }
              });
              if (!isFinite(minX)) break;
              const spanX = maxX - minX, spanY = maxY - minY;
              const need = Math.max(spanX / 1.68, spanY / 1.68);
              if (need > 1.005 || need < 0.92) holder.scale.multiplyScalar(1 / need);
              const depth = Math.max(0.1, -(minZ + maxZ) / 2);
              const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
              holder.position.x -= cx * depth * tanH * aspect;
              holder.position.y -= cy * depth * tanH;
            }
            d.renderer.setClearColor(0x000000, 0);
            d.renderer.render(d.scene, d.camera);
            const out = d.canvas.toDataURL('image/png');
            holder.position.copy(origPos); holder.scale.copy(origScale); holder.rotation.copy(origRot);
            return out;
          })()`);
        } else {
          url = await page.evaluate(
            `window.sunpods.debugShot({ device: '${dev.id}', model: 'buds', color: '${c}', angle: 0, w: ${STILL_PAIR_W}, h: ${STILL_PAIR_H} })`
          );
        }
        savePng(pairFile, url);
        console.log(`[still] ${dev.id}/pair_${c}.png`);
      }
    }

    if (dev.kind === 'xm5') {
      await page.evaluate(XM5_HELPER_JS);
      await page.evaluate('window.XM5V2.init()');
      if (wantStills) {
        for (const c of dev.colors) {
          for (const k of ['budL', 'budR', 'case']) {
            const f = path.join(stillDir, `${k}_${c}.png`);
            if (ARGS.skipExisting && fs.existsSync(f)) continue;
            const url = await page.evaluate(`window.XM5V2.shot('${k}', ${JSON.stringify(STILL_POSES.xm5[k])}, '${c}', ${STILL_SINGLE_SZ})`);
            savePng(f, url);
          }
          console.log(`[still] xm5 singles ${c}`);
        }
      }
      if (wantClips) {
        for (const c of dev.clipColors.open) {
          const dir = path.join(ARGS.outDir, 'clips', `xm5_open_${c}`);
          fs.mkdirSync(dir, { recursive: true });
          await page.evaluate(`window.XM5V2.initClip('open', '${c}')`);
          await attachClipCenter(page, `xm5_open_${c}`, {
            dExpr: 'window.XM5V2.d',
            rootsExpr: '[window.XM5V2.rig]',
            camExpr: 'window.XM5V2.cam',
          });
          for (let f = 0; f < OPEN_FRAMES; f++) {
            const url = await page.evaluate(`window.XM5V2.clipFrame(${JSON.stringify({ ...xm5OpenState(f), size: CLIP_RENDER_SZ })})`);
            savePng(path.join(dir, `f${String(f).padStart(4, '0')}.png`), url);
          }
          await detachClipCenter(page, `xm5_open_${c}`);
          await page.evaluate('window.XM5V2.doneClip()');
          console.log(`[clip] xm5_open_${c} (${OPEN_FRAMES}f)`);
        }
        for (const c of dev.clipColors.pair) {
          const dir = path.join(ARGS.outDir, 'clips', `xm5_pair_${c}`);
          fs.mkdirSync(dir, { recursive: true });
          await page.evaluate(`window.XM5V2.initClip('pair', '${c}')`);
          await attachClipCenter(page, `xm5_pair_${c}`, {
            dExpr: 'window.XM5V2.d',
            rootsExpr: '[window.XM5V2.rig]',
            camExpr: 'window.XM5V2.cam',
          });
          for (let f = 0; f < PAIR_FRAMES; f++) {
            const url = await page.evaluate(`window.XM5V2.clipFrame(${JSON.stringify({ ...xm5PairState(f), size: CLIP_RENDER_SZ })})`);
            savePng(path.join(dir, `f${String(f).padStart(4, '0')}.png`), url);
          }
          await detachClipCenter(page, `xm5_pair_${c}`);
          await page.evaluate('window.XM5V2.doneClip()');
          console.log(`[clip] xm5_pair_${c} (${PAIR_FRAMES}f)`);
        }
      }
    } else if (dev.id === 'wf1000xm6') {
      await page.evaluate(WF6_HELPER_JS);
      await page.evaluate('window.WF6V2.init()');
      if (wantStills) {
        for (const c of dev.colors) {
          for (const k of ['budL', 'budR', 'case']) {
            const f = path.join(stillDir, `${k}_${c}.png`);
            if (ARGS.skipExisting && fs.existsSync(f)) continue;
            const url = await page.evaluate(`window.WF6V2.shot('${k}', ${JSON.stringify(STILL_POSES.wf1000xm6[k])}, '${c}', ${STILL_SINGLE_SZ})`);
            savePng(f, url);
          }
          console.log(`[still] wf1000xm6 singles ${c}`);
        }
      }
      if (wantClips) {
        for (const clipKind of ['open', 'pair']) {
          for (const c of dev.clipColors[clipKind]) {
            await page.evaluate(`window.WF6V2.initClip('${clipKind}', '${c}')`);
            let aim = null;
            if (clipKind === 'pair') {
              const centre = async (pose, ptMm) => {
                const p = pose.slice();
                for (let i = 0; i < 3; i++) {
                  const [x, y] = await page.evaluate(`window.WF6V2.project(${JSON.stringify(p)}, ${JSON.stringify(ptMm)}, ${CLIP_RENDER_SZ}, 1)`);
                  p[3] -= ((x - CLIP_RENDER_SZ / 2) / CLIP_RENDER_SZ) * 0.40;
                  p[4] += ((y - CLIP_RENDER_SZ / 2) / CLIP_RENDER_SZ) * 0.35;
                }
                p[4] = Math.max(-0.08, Math.min(0.02, p[4]));
                return p;
              };
              aim = {
                button: await centre([180 + 12, 10, 0, 0, -0.04, 0.84], [-11.2, 10.6, -13.25]),
                led: await centre([-14, 16, 0, 0, -0.04, 0.80], [0.0, 22.0, 13.25]),
                ledWide: await centre([-16, 16, 0, 0, -0.04, 0.78], [0.0, 22.0, 13.25]),
              };
            }
            const n = clipKind === 'open' ? OPEN_FRAMES : PAIR_FRAMES;
            const dir = path.join(ARGS.outDir, 'clips', `wf1000xm6_${clipKind}_${c}`);
            fs.mkdirSync(dir, { recursive: true });
            await attachClipCenter(page, `wf1000xm6_${clipKind}_${c}`, {
              dExpr: 'window.WF6V2.d',
              rootsExpr: '[window.WF6V2.rig]',
              camExpr: 'window.WF6V2.cam',
            });
            for (let f = 0; f < n; f++) {
              const s = clipKind === 'open' ? budOpenState('wf1000xm6', f) : budPairState(aim, f);
              const url = await page.evaluate(`window.WF6V2.clipFrame(${JSON.stringify({ ...s, size: CLIP_RENDER_SZ })})`);
              savePng(path.join(dir, `f${String(f).padStart(4, '0')}.png`), url);
            }
            await detachClipCenter(page, `wf1000xm6_${clipKind}_${c}`);
            await page.evaluate('window.WF6V2.doneClip()');
            console.log(`[clip] wf1000xm6_${clipKind}_${c} (${n}f)`);
          }
        }
      }
    } else if (PROC_BUD_SPECS[dev.id]) {
      const spec = PROC_BUD_SPECS[dev.id];
      await page.evaluate(PROC_BUD_HELPER_JS);
      await page.evaluate(`window.PBUDV2.init('${dev.id}', ${JSON.stringify(spec)})`);
      if (wantStills) {
        for (const c of dev.colors) {
          for (const k of ['budL', 'budR', 'case']) {
            const f = path.join(stillDir, `${k}_${c}.png`);
            if (ARGS.skipExisting && fs.existsSync(f)) continue;
            const url = await page.evaluate(`window.PBUDV2.shot('${k}', ${JSON.stringify(STILL_POSES[dev.id][k])}, '${c}', ${STILL_SINGLE_SZ})`);
            savePng(f, url);
          }
          console.log(`[still] ${dev.id} singles ${c}`);
        }
      }
      if (wantClips) {
        for (const clipKind of ['open', 'pair']) {
          for (const c of dev.clipColors[clipKind]) {
            const clipPts = await page.evaluate(`window.PBUDV2.initClip('${clipKind}', '${c}')`);
            let aim = null;
            if (clipKind === 'pair') {
              const btnTarget = (clipPts && clipPts.btnPt) || spec.btnPt;
              const ledTarget = (clipPts && clipPts.ledPt) || spec.ledPt;
              const centre = async (pose, pt) => {
                const p = pose.slice();
                for (let i = 0; i < 3; i++) {
                  const [x, y] = await page.evaluate(`window.PBUDV2.project(${JSON.stringify(p)}, ${JSON.stringify(pt)}, ${CLIP_RENDER_SZ}, 1)`);
                  p[3] -= ((x - CLIP_RENDER_SZ / 2) / CLIP_RENDER_SZ) * 0.40;
                  p[4] += ((y - CLIP_RENDER_SZ / 2) / CLIP_RENDER_SZ) * 0.35;
                }
                p[4] = Math.max(-0.08, Math.min(0.02, p[4]));
                return p;
              };
              aim = {
                button: await centre([180 + 12, 10, 0, 0, -0.04, 0.84], btnTarget),
                led: await centre([-14, 16, 0, 0, -0.04, 0.80], ledTarget),
                ledWide: await centre([-16, 16, 0, 0, -0.04, 0.78], ledTarget),
              };
            }
            const n = clipKind === 'open' ? OPEN_FRAMES : PAIR_FRAMES;
            const dir = path.join(ARGS.outDir, 'clips', `${dev.id}_${clipKind}_${c}`);
            fs.mkdirSync(dir, { recursive: true });
            await attachClipCenter(page, `${dev.id}_${clipKind}_${c}`, {
              dExpr: 'window.PBUDV2.d',
              rootsExpr: '[window.PBUDV2.rig]',
              camExpr: 'window.PBUDV2.cam',
            });
            for (let f = 0; f < n; f++) {
              const s = clipKind === 'open' ? budOpenState(dev.id, f) : budPairState(aim, f);
              const url = await page.evaluate(`window.PBUDV2.clipFrame(${JSON.stringify({ ...s, size: CLIP_RENDER_SZ })})`);
              savePng(path.join(dir, `f${String(f).padStart(4, '0')}.png`), url);
            }
            await detachClipCenter(page, `${dev.id}_${clipKind}_${c}`);
            await page.evaluate('window.PBUDV2.doneClip()');
            console.log(`[clip] ${dev.id}_${clipKind}_${c} (${n}f)`);
          }
        }
      }
    } else if (dev.kind === 'bud') {
      const toolsDir = path.join(HERE, dev.id, 'tools');
      const fitNs = dev.id === 'wf1000xm4' ? 'X4FIT' : 'C7FIT';
      const clipNs = dev.id === 'wf1000xm4' ? 'X4CLIP' : 'C7CLIP';
      await page.injectFile(path.join(toolsDir, 'fit_page.js'));
      await page.evaluate(`window.${fitNs}.init()`);
      if (wantStills) {
        const viewScale = await page.evaluate(`2 * 30 * Math.tan(14 * Math.PI / 360)`);
        for (const c of dev.colors) {
          for (const k of ['budL', 'budR', 'case']) {
            const f = path.join(stillDir, `${k}_${c}.png`);
            if (ARGS.skipExisting && fs.existsSync(f)) continue;
            const sz = await page.evaluate(`window.${fitNs}.useSubject('${k}', 0).size`);
            const p = STILL_POSES[dev.id][k].slice();
            p[5] = (k === 'case' ? 0.78 : 0.76) * viewScale / Math.max(0.1, Math.hypot(...sz));
            const r = await page.evaluate(`window.${fitNs}.shot('${k}', 0, ${JSON.stringify(p)}, '${c}', ${STILL_SINGLE_SZ})`);
            savePng(f, r.color);
          }
          console.log(`[still] ${dev.id} singles ${c}`);
        }
      }
      if (wantClips) {
        const clipPagePath = path.join(toolsDir, 'clip_page.js');
        let clipPageSrc = fs.readFileSync(clipPagePath, 'utf8');
        if (dev.id === 'wf1000xm4') clipPageSrc = patchWf4ClipPageSource(clipPageSrc);
        await page.evaluate(clipPageSrc + '\n;true');
        if (dev.id === 'wh1000xm4') {
          await page.evaluate(`(async () => {
            const d = await window.sunpods.debugMod('wh1000xm4', false);
            const hp = d.M.headphoneModel;
            if (!hp.materials || !hp.materials.statusLedMaterial) {
              const ledGroup = hp.parts.leftSide.earcupShell.parent.getObjectByName('statusLed');
              let ledMat = null;
              if (ledGroup) ledGroup.traverse((o) => { if (!ledMat && o.isMesh && o.material && /StatusLed/i.test(o.material.name || '')) ledMat = o.material; });
              if (!ledMat && ledGroup) ledGroup.traverse((o) => { if (!ledMat && o.isMesh && o.geometry?.type === 'CircleGeometry') ledMat = o.material; });
              hp.materials = { ...(hp.materials || {}), statusLedMaterial: ledMat };
            }
          })()`);
        }
        for (const clipKind of ['open', 'pair']) {
          for (const c of dev.clipColors[clipKind]) {
            await page.evaluate(`window.${fitNs}.done()`);
            await page.evaluate(`(async () => { const d = await window.sunpods.debugMod('${dev.id}', false); d.setColor('${c}', true); })()`);
            await sleep(900);
            await page.evaluate(`window.${clipNs}.init(${clipKind === 'open' ? 0 : 1})`);
            let aim = null;
            if (clipKind === 'pair' && dev.id !== 'wf1000xm4') {
              const C = await page.evaluate(`(async () => { const d = await window.sunpods.debugMod('${dev.id}', false); return (d.M || d.C7).CASE; })()`);
              const btnPt = dev.id === 'c710n' ? [C.button.x * 0.5, C.yP, -C.B] : [C.button.x, C.button.y, -C.B];
              const ledPt = dev.id === 'c710n' ? [0, C.yP, C.B] : [0, C.led.y, C.B];
              const centre = async (pose, pt) => {
                const p = pose.slice();
                for (let i = 0; i < 3; i++) {
                  const [x, y] = await page.evaluate(`window.${clipNs}.project(${JSON.stringify(p)}, ${JSON.stringify(pt)}, ${CLIP_RENDER_SZ}, 1)`);
                  p[3] -= ((x - CLIP_RENDER_SZ / 2) / CLIP_RENDER_SZ) * 0.40;
                  p[4] += ((y - CLIP_RENDER_SZ / 2) / CLIP_RENDER_SZ) * 0.35;
                }
                p[4] = Math.max(-0.08, Math.min(0.02, p[4]));
                return p;
              };
              aim = {
                button: await centre([180 + 12, 10, 0, 0, -0.04, 0.84], btnPt),
                led: await centre([-14, 16, 0, 0, -0.04, 0.80], ledPt),
                ledWide: await centre([-16, 16, 0, 0, -0.04, 0.78], ledPt),
              };
            }
            const n = clipKind === 'open' ? OPEN_FRAMES : PAIR_FRAMES;
            const dir = path.join(ARGS.outDir, 'clips', `${dev.id}_${clipKind}_${c}`);
            fs.mkdirSync(dir, { recursive: true });
            await attachClipCenter(page, `${dev.id}_${clipKind}_${c}`, {
              dExpr: `(await window.sunpods.debugMod('${dev.id}', false))`,
              rootsExpr: `(() => { const s = window.${fitNs}.subject; return [s && s.holder ? s.holder.parent : null]; })()`,
              camExpr: `window.${fitNs}.camera`,
            });
            for (let f = 0; f < n; f++) {
              const s = clipKind === 'open'
                ? budOpenState(dev.id, f)
                : (dev.id === 'wf1000xm4' ? xm4BudPairState(f) : budPairState(aim, f));
              const url = await page.evaluate(`window.${clipNs}.frame(${JSON.stringify({ ...s, size: CLIP_RENDER_SZ })})`);
              savePng(path.join(dir, `f${String(f).padStart(4, '0')}.png`), url);
            }
            await detachClipCenter(page, `${dev.id}_${clipKind}_${c}`);
            await page.evaluate(`window.${clipNs}.done()`);
            console.log(`[clip] ${dev.id}_${clipKind}_${c} (${n}f)`);
          }
        }
      }
      await page.evaluate(`window.${fitNs}.done()`);
    } else if (dev.kind === 'wh') {
      const isXm4 = dev.id === 'wh1000xm4' || dev.id === 'wh1000xm4c';
      const toolsDir = path.join(HERE, dev.id === 'wh1000xm4c' ? 'wh1000xm4' : dev.id, 'tools');
      const fitSrc = fs.readFileSync(path.join(toolsDir, 'fit_page.js'), 'utf8');
      await page.evaluate((dev.id === 'wh1000xm4c' ? fitSrc.replaceAll("'wh1000xm4'", "'wh1000xm4c'") : fitSrc) + '\n;true');
      await page.evaluate('window.XMFIT.init()');
      if (wantStills) {
        for (const c of dev.colors) {
          for (const [k, [subject, lid, pose]] of Object.entries(STILL_POSES[dev.id])) {
            const f = path.join(stillDir, `${k}_${c}.png`);
            if (ARGS.skipExisting && fs.existsSync(f)) continue;
            const sz = await page.evaluate(`XMFIT.useSubject('${subject}', ${lid}).size`);
            const p = pose.slice();
            p[5] = 0.80 * 7.37 / Math.max(0.1, Math.hypot(...sz));
            const r = await page.evaluate(`XMFIT.shot('${subject}', ${lid}, ${JSON.stringify(p)}, '${c}', ${STILL_SINGLE_SZ})`);
            savePng(f, r.color);
          }
          console.log(`[still] ${dev.id} singles ${c}`);
        }
      }
      if (wantClips) {
        const clipSrc = fs.readFileSync(path.join(toolsDir, 'clip_page.js'), 'utf8');
        await page.evaluate((dev.id === 'wh1000xm4c' ? clipSrc.replaceAll("'wh1000xm4'", "'wh1000xm4c'") : clipSrc) + '\n;true');
        await page.evaluate(CLIP_CENTER_JS);
        if (isXm4) {
          await page.evaluate(`(async () => {
            const d = await window.sunpods.debugMod('${dev.id}', false);
            const hp = d.M.headphoneModel;
            if (!hp.materials || !hp.materials.statusLedMaterial) {
              const ledGroup = hp.parts.leftSide.earcupShell.parent.getObjectByName('statusLed');
              let ledMat = null;
              if (ledGroup) ledGroup.traverse((o) => { if (!ledMat && o.isMesh && o.material && /StatusLed/i.test(o.material.name || '')) ledMat = o.material; });
              if (!ledMat && ledGroup) ledGroup.traverse((o) => { if (!ledMat && o.isMesh && o.geometry?.type === 'CircleGeometry') ledMat = o.material; });
              hp.materials = { ...(hp.materials || {}), statusLedMaterial: ledMat };
            }
          })()`);
        }
        for (const clipKind of ['open', 'pair']) {
          for (const c of dev.clipColors[clipKind]) {
            await page.evaluate('window.XMFIT.done()');
            await page.evaluate(`(async () => { const d = await window.sunpods.debugMod('${dev.id}', false); d.setColor('${c}', true); })()`);
            await sleep(900);
            await page.evaluate(`window.XMCLIP.init('${clipKind}')`);
            let aim = null;
            if (clipKind === 'pair') {
              const centre = async (pose, part) => {
                const p = pose.slice();
                for (let i = 0; i < 3; i++) {
                  const [x, y] = await page.evaluate(`window.XMCLIP.project(${JSON.stringify(p)}, '${part}', ${CLIP_RENDER_SZ})`);
                  p[3] -= ((x - CLIP_RENDER_SZ / 2) / CLIP_RENDER_SZ) * 0.45;
                  p[4] += ((y - CLIP_RENDER_SZ / 2) / CLIP_RENDER_SZ) * 0.35;
                }
                p[4] = Math.max(-0.04, Math.min(0.06, p[4]));
                return p;
              };
              const [yb, pb] = await page.evaluate(`window.XMCLIP.facing('powerButton')`);
              const hero = await page.evaluate(`(async () => { const d = await window.sunpods.debugMod('${dev.id}', false); return d.M.HERO.rot; })()`);
              const sidePitch = isXm4 ? Math.max(-20, Math.min(14, pb * 0.25)) : pb;
              const scBase = isXm4 ? 2.20 : (dev.id === 'wh1000xm5' ? 2.35 : 2.25);
              aim = {
                hero: [hero[0], hero[1], hero[2], 0, 0, scBase],
                button: await centre([yb + (isXm4 ? 22 : 20), sidePitch - (isXm4 ? 6 : 10), 0, 0, 0, scBase + (isXm4 ? 0.05 : 0.30)], 'powerButton'),
                led: await centre([yb + (isXm4 ? 18 : 16), sidePitch - (isXm4 ? 4 : 8), 0, 0, 0, scBase + (isXm4 ? 0.05 : 0.25)], 'statusLed'),
                ledClose: await centre([yb + (isXm4 ? 16 : 14), sidePitch - (isXm4 ? 3 : 7), 0, 0, 0, scBase + (isXm4 ? 0.12 : 0.33)], 'statusLed'),
              };
            }
            const n = clipKind === 'open' ? OPEN_FRAMES : PAIR_FRAMES;
            const dir = path.join(ARGS.outDir, 'clips', `${dev.id}_${clipKind}_${c}`);
            fs.mkdirSync(dir, { recursive: true });
            await attachClipCenter(page, `${dev.id}_${clipKind}_${c}`, {
              dExpr: `(await window.sunpods.debugMod('${dev.id}', false))`,
              rootsExpr: `(() => { const d = window.__CLIPCENTER.d; const rr = []; const s = window.XMFIT.subject; if (s && s.holder && s.holder.parent) rr.push(s.holder.parent); const hp = d && d.M && d.M.headphoneModel && d.M.headphoneModel.rootGroup; if (hp && hp.visible && hp.parent === d.scene) rr.push(hp); return rr; })()`,
              camExpr: 'window.XMFIT.camera',
            });
            for (let f = 0; f < n; f++) {
              const s = clipKind === 'open' ? whOpenState(dev.id, f) : whPairState(aim, f);
              const url = await page.evaluate(`window.XMCLIP.frame(${JSON.stringify({ ...s, size: CLIP_RENDER_SZ })})`);
              savePng(path.join(dir, `f${String(f).padStart(4, '0')}.png`), url);
            }
            await detachClipCenter(page, `${dev.id}_${clipKind}_${c}`);
            await page.evaluate('window.XMCLIP.done()');
            console.log(`[clip] ${dev.id}_${clipKind}_${c} (${n}f)`);
          }
        }
      }
      await page.evaluate('window.XMFIT.done()');
    } else if (dev.kind === 'wh_simple') {
      const sDir = path.join(ARGS.outDir, 'stills', dev.id);
      fs.mkdirSync(sDir, { recursive: true });
      if (wantStills) {
        for (const c of dev.colors) {
          const urlSide = await page.evaluate(`window.sunpods.debugShot(${JSON.stringify({ device: dev.id, model: 'buds', color: c, angle: 0, w: STILL_SINGLE_SZ, h: STILL_SINGLE_SZ })})`);
          savePng(path.join(sDir, `side_${c}.png`), urlSide);
          const urlFront = await page.evaluate(`window.sunpods.debugShot(${JSON.stringify({ device: dev.id, model: 'buds', color: c, angle: 40, w: STILL_SINGLE_SZ, h: STILL_SINGLE_SZ })})`);
          savePng(path.join(sDir, `front_${c}.png`), urlFront);
          const urlCase = await page.evaluate(`window.sunpods.debugShot(${JSON.stringify({ device: dev.id, model: dev.hasCase ? 'case' : 'buds', color: c, angle: dev.hasCase ? 18 : -35, w: STILL_SINGLE_SZ, h: STILL_SINGLE_SZ })})`);
          savePng(path.join(sDir, `case_${c}.png`), urlCase);
          console.log(`[still] ${dev.id} singles ${c}`);
        }
      }
      if (wantClips) {
        const pairSpec = WH_SIMPLE_PAIR_SPECS[dev.id];
        if (pairSpec) await page.evaluate(WH_SIMPLE_PAIR_HELPER_JS);
        for (const clipKind of ['open', 'pair']) {
          for (const c of dev.clipColors[clipKind]) {
            const n = clipKind === 'open' ? OPEN_FRAMES : PAIR_FRAMES;
            const dir = path.join(ARGS.outDir, 'clips', `${dev.id}_${clipKind}_${c}`);
            fs.mkdirSync(dir, { recursive: true });
            if (clipKind === 'pair' && pairSpec) {
              const aim = await page.evaluate(`window.WHSPAIR.init('${dev.id}', ${JSON.stringify(pairSpec)}, '${c}')`);
              console.log(`[pair-aim] ${dev.id}:`, JSON.stringify(aim));
              await attachClipCenter(page, `${dev.id}_pair_${c}`, {
                dExpr: 'window.WHSPAIR.d',
                rootsExpr: '[window.WHSPAIR.spin]',
                camExpr: 'window.WHSPAIR.cam',
                lockY: true,
              });
              for (let f = 0; f < n; f++) {
                const s = whPairState(aim, f);
                const url = await page.evaluate(`window.WHSPAIR.frame(${JSON.stringify({ ...s, size: CLIP_RENDER_SZ })})`);
                savePng(path.join(dir, `f${String(f).padStart(4, '0')}.png`), url);
              }
              await detachClipCenter(page, `${dev.id}_pair_${c}`);
              await page.evaluate('window.WHSPAIR.done()');
            } else {
              for (let f = 0; f < n; f++) {
                const t = f / Math.max(1, n - 1);
                let opts;
                if (clipKind === 'open' && dev.hasCase) {
                  // Seamless loop: closed case -> smooth transition to headphones -> back to closed case
                  const cp = t < 0.15 ? 1.0 : t < 0.45 ? 1.0 - ease((t - 0.15) / 0.30) : t < 0.72 ? 0.0 : ease((t - 0.72) / 0.28);
                  const ang = Math.sin(t * Math.PI * 2) * 26;
                  opts = { device: dev.id, color: c, angle: ang, caseProgress: cp, w: CLIP_RENDER_SZ, h: CLIP_RENDER_SZ };
                } else if (clipKind === 'open') {
                  // Seamless 360-degree gentle showcase loop for no-case headphones
                  opts = { device: dev.id, model: 'buds', color: c, angle: t * 360, w: CLIP_RENDER_SZ, h: CLIP_RENDER_SZ };
                } else {
                  const turn = t < 0.28 ? ease(t / 0.28) : t < 0.76 ? 1.0 : 1.0 - ease((t - 0.76) / 0.24);
                  const ang = turn * (dev.id === 'wi_1000xm2' ? 68 : -48);
                  opts = { device: dev.id, model: 'buds', color: c, angle: ang, w: CLIP_RENDER_SZ, h: CLIP_RENDER_SZ };
                }
                const url = await page.evaluate(`window.sunpods.debugShot(${JSON.stringify(opts)})`);
                savePng(path.join(dir, `f${String(f).padStart(4, '0')}.png`), url);
              }
            }
            console.log(`[clip] ${dev.id}_${clipKind}_${c} (${n}f)`);
          }
        }
      }
    }

    if (page.pageErrors.length) {
      throw new Error(`${dev.id} reported ${page.pageErrors.length} page error(s): ${page.pageErrors[0]}`);
    }
    if (page.httpFailures.length) {
      throw new Error(`${dev.id} reported ${page.httpFailures.length} HTTP failure(s): ${page.httpFailures[0]}`);
    }
    console.log(`[done] ${dev.id} in ${((Date.now() - tDev) / 1000).toFixed(1)}s`);
  } finally {
    await page.close();
  }
}

const targets = DEVICES.filter((d) => !ARGS.devices || ARGS.devices.has(d.id));
console.log(`wire_v2_assets: out=${ARGS.outDir} only=[${[...ARGS.only].join(',')}] devices=[${targets.map((d) => d.id).join(',')}]`);

const failed = [];
await withRenderSlot('wire-v2-art', async ({ slot }) => {
  console.log(`Acquired render slot-${slot}`);
  for (const dev of targets) {
    try {
      await renderDevice(dev);
    } catch (err) {
      failed.push({ id: dev.id, error: String(err?.message || err).slice(0, 600) });
      console.error(`[FAIL] ${dev.id}:`, err?.message || err);
    }
  }
});

if (failed.length) {
  console.error('\nFAILED DEVICES:', JSON.stringify(failed, null, 2));
  process.exit(1);
}
console.log('ALL RENDERS COMPLETE');
