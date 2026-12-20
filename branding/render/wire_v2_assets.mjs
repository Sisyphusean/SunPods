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
//   app/src/main/res/raw/*.webp                (16 animated WebPs, 360x360)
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
  { id: 'wh1000xm4', kind: 'wh',  colors: ['black', 'silver', 'blue', 'white'],    clipColors: { open: ['black'], pair: ['black'] } },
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
};

const OPEN_FRAMES = 32; // ~2.50s @ 78ms/frame
const PAIR_FRAMES = 44; // ~3.65s @ 83ms/frame
const STILL_PAIR_W = 1600;
const STILL_PAIR_H = 1140; // exact 1000:712 aspect (2x SSAA for 800x570 turntable & 720x512 pair)
const STILL_SINGLE_SZ = 840; // ~3x SSAA for 280x236 / 240x194 drawables
const CLIP_RENDER_SZ = 720;  // 2x SSAA for 360x360 animated WebP

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json',
  '.txt': 'text/plain', '.webp': 'image/webp',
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

// Explicit 12 fps double-flash LED cadence (2 frames ON = 166ms, 2 OFF = 166ms, 2 ON, 2 OFF, 2 ON)
function ledFlash44(f) {
  if (f === 28 || f === 29 || f === 32 || f === 33 || f === 36 || f === 37) return 1.0;
  return 0.0;
}

function savePng(file, dataUrl) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'));
}

// ---------------------------------------------------------------------------
// Headless Chrome CDP helper (runs strictly inside withRenderSlot)
async function openHero(query, width, height) {
  const server = http.createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const p = path.join(HERO, u);
    if (!p.startsWith(HERO) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) {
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
  return { evaluate, send, close, injectFile, pageErrors };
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
  return { init, shot, initClip, clipFrame, project, doneClip };
})();
;true`;

// ---------------------------------------------------------------------------
// Inline XM5 adapter for single buds, closed case, anim_open (32f) & anim_pair (44f)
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
  return { init, shot, initClip, clipFrame, doneClip };
})();
;true`;

// ---------------------------------------------------------------------------
// Compact 32-frame open & 44-frame pair timelines (clean seamless loops!)
function xm5OpenState(f) {
  const closed = [-26, 22, 0, 0, -0.02, 0.60];
  const pose = track([
    [0, closed],
    [6, [-22, 21, 0, 0, -0.05, 0.61]],
    [14, [-16, 18, 0, 0, -0.10, 0.62]],
    [19, [-14, 17, 0, 0, -0.11, 0.62]],
    [26, [-22, 21, 0, 0, -0.05, 0.61]],
    [31, closed],
  ], f);
  const lid = track([[0, 0], [3, 0], [11, 1], [21, 1], [29, 0], [31, 0]], f);
  const lift = track([[0, 0], [10, 0], [16, 1], [20, 1], [26, 0], [31, 0]], f);
  return { pose, lid, lift };
}

function xm5PairState(f) {
  const front = [-22, 16, 0, 0, -0.02, 0.62];
  const back = [180 + 18, 12, 0, 0, -0.02, 0.64];
  const btn = [180 + 16, 10, 0, 0.01, 0.02, 0.72];
  const led = [-14, 15, 0, 0, -0.02, 0.70];
  const ledW = [-16, 16, 0, 0, -0.02, 0.66];
  const pose = track([
    [0, front],
    [4, front],
    [10, back],
    [13, btn],
    [23, btn],
    [28, led],
    [36, ledW],
    [42, front],
    [43, front],
  ], f);
  let glow = 0, grow = 0;
  if (f >= 13 && f <= 23) {
    const t = (f - 13) / 10;
    glow = Math.min(1, (f - 13 + 1) / 2) * (0.68 + 0.32 * Math.sin(t * Math.PI * 5)) * (f > 21 ? (23 - f + 1) / 2.5 : 1);
    grow = t;
  }
  return { pose, lid: 1, lift: 0, glow, ringGrow: grow, led: ledFlash44(f) };
}

function budOpenState(devId, f) {
  const closed = [-28, 22, 0, 0, -0.02, devId === 'wf1000xm4' ? 0.60 : 0.62];
  const openMid = [-18, 20, 0, 0, -0.06, devId === 'wf1000xm4' ? 0.65 : 0.68];
  const openTop = [-14, 18, 0, 0, -0.09, devId === 'wf1000xm4' ? 0.66 : 0.70];
  const pose = track([
    [0, closed], [5, [-24, 22, 0, 0, -0.02, closed[5] + 0.02]],
    [13, openMid], [19, openTop], [24, openMid], [30, closed], [31, closed],
  ], f);
  const lid = track([[0, 0], [3, 0], [11, 1], [21, 1], [29, 0], [31, 0]], f);
  const lift = track([[0, 0], [10, 0], [16, 1], [20, 1], [26, 0], [31, 0]], f);
  return { pose, lid, lift };
}

function budPairState(aim, f) {
  const front = [-22, 18, 0, 0, -0.04, 0.66];
  const back = [180 + 18, 12, 0, 0, -0.04, 0.68];
  const pose = track([
    [0, front], [4, front], [10, back], [13, aim.button],
    [23, aim.button], [28, aim.led], [36, aim.ledWide], [42, front], [43, front],
  ], f);
  let glow = 0, grow = 0;
  if (f >= 13 && f <= 23) {
    const t = (f - 13) / 10;
    glow = Math.min(1, (f - 13 + 1) / 2) * (0.68 + 0.32 * Math.sin(t * Math.PI * 5)) * (f > 21 ? (23 - f + 1) / 2.5 : 1);
    grow = t;
  }
  return { pose, lid: 1, lift: 0, glow, ringGrow: grow, led: ledFlash44(f) };
}

function xm4BudPairState(f) {
  const front = [-20, 20, 0, 0, -0.04, 0.62];
  const turned = [16, 16, 0, 0, -0.04, 0.62];
  const up = [0, 12, 0, 0, -0.08, 0.68];
  const close = [0, 10, 0, 0, -0.14, 0.72];
  const pose = track([
    [0, front], [3, front], [8, turned], [11, turned],
    [17, up], [21, close], [36, close], [42, front], [43, front],
  ], f);
  const lift = track([[0, 0], [9, 0], [15, 1], [38, 1], [42, 0], [43, 0]], f);
  const out = track([[0, 0], [12, 0], [19, 1], [37, 1], [41, 0], [43, 0]], f);
  const hold = track([[0, 0], [20, 0], [22, 1], [35, 1], [37, 0], [43, 0]], f);
  const prog = linTrack([[0, 0], [21, 0], [34, 1], [36, 1], [37, 0], [43, 0]], f);
  const pulseOn = (f >= 35 && f <= 39);
  const done = pulseOn ? (f === 35 || f === 38 ? 1.0 : f === 36 || f === 39 ? 0.6 : 0.15) : 0;
  const doneGrow = pulseOn ? ((f - 35) % 3) / 3 : 0;
  const led = f < 9 ? Math.min(1, (f + 1) / 2) * (f > 6 ? (9 - f) / 3 : 1) : 0;
  return { pose, lid: 1, lift, out, hold, prog, done, doneGrow, led };
}

function whOpenState(devId, f) {
  const closed = [-30, 42, 0, 0, -0.02, devId === 'wh1000xm4' ? 1.44 : 1.46];
  const liftScale = devId === 'wh1000xm4' ? 1.14 : 1.32;
  const flyY = devId === 'wh1000xm4' ? -0.04 : -0.06;
  const flyScale = devId === 'wh1000xm4' ? 1.66 : (devId === 'wh1000xm5' ? 1.88 : 1.80);
  const arc = devId === 'wh1000xm4' ? 0.50 : (devId === 'wh1000xm5' ? 0.76 : 0.64);
  const arcZ = devId === 'wh1000xm4' ? 0.68 : (devId === 'wh1000xm5' ? 0.84 : 0.78);
  const pose = track([
    [0, closed],
    [5, [-24, 40, 0, 0, -0.08, devId === 'wh1000xm4' ? 1.34 : 1.40]],
    [13, [-18, 34, 0, 0, devId === 'wh1000xm4' ? -0.18 : -0.16, devId === 'wh1000xm4' ? 1.18 : 1.36]],
    [19, [-14, 28, 0, 0, -0.24, liftScale]],
    [24, [-18, 34, 0, 0, devId === 'wh1000xm4' ? -0.18 : -0.16, devId === 'wh1000xm4' ? 1.18 : 1.36]],
    [30, closed],
    [31, closed],
  ], f);
  const lid = track([[0, 0], [3, 0], [11, 1], [21, 1], [29, 0], [31, 0]], f);
  const lift = track([[0, 0], [10, 0], [16, 0.85], [20, 0.85], [26, 0], [31, 0]], f);
  return { pose, lid, lift, flyY, flyScale, arc, arcZ };
}

function whPairState(aim, f) {
  const pose = track([
    [0, aim.hero], [4, aim.hero], [11, aim.button],
    [23, aim.button], [28, aim.led], [36, aim.ledClose], [42, aim.hero], [43, aim.hero],
  ], f);
  let glow = 0, grow = 0;
  if (f >= 11 && f <= 23) {
    const t = (f - 11) / 12;
    glow = Math.min(1, (f - 11 + 1) / 2) * (0.68 + 0.32 * Math.sin(t * Math.PI * 5)) * (f > 21 ? (23 - f + 1) / 2.5 : 1);
    grow = t;
  }
  return { pose, glow, ringGrow: grow, led: ledFlash44(f) };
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
    if (wantStills) {
      fs.mkdirSync(stillDir, { recursive: true });
      for (const c of dev.colors) {
        const pairFile = path.join(stillDir, `pair_${c}.png`);
        if (ARGS.skipExisting && fs.existsSync(pairFile)) continue;
        const url = await page.evaluate(
          `window.sunpods.debugShot({ device: '${dev.id}', model: 'buds', color: '${c}', angle: 0, w: ${STILL_PAIR_W}, h: ${STILL_PAIR_H} })`
        );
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
          for (let f = 0; f < OPEN_FRAMES; f++) {
            const url = await page.evaluate(`window.XM5V2.clipFrame(${JSON.stringify({ ...xm5OpenState(f), size: CLIP_RENDER_SZ })})`);
            savePng(path.join(dir, `f${String(f).padStart(4, '0')}.png`), url);
          }
          await page.evaluate('window.XM5V2.doneClip()');
          console.log(`[clip] xm5_open_${c} (${OPEN_FRAMES}f)`);
        }
        for (const c of dev.clipColors.pair) {
          const dir = path.join(ARGS.outDir, 'clips', `xm5_pair_${c}`);
          fs.mkdirSync(dir, { recursive: true });
          await page.evaluate(`window.XM5V2.initClip('pair', '${c}')`);
          for (let f = 0; f < PAIR_FRAMES; f++) {
            const url = await page.evaluate(`window.XM5V2.clipFrame(${JSON.stringify({ ...xm5PairState(f), size: CLIP_RENDER_SZ })})`);
            savePng(path.join(dir, `f${String(f).padStart(4, '0')}.png`), url);
          }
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
            for (let f = 0; f < n; f++) {
              const s = clipKind === 'open' ? budOpenState('wf1000xm6', f) : budPairState(aim, f);
              const url = await page.evaluate(`window.WF6V2.clipFrame(${JSON.stringify({ ...s, size: CLIP_RENDER_SZ })})`);
              savePng(path.join(dir, `f${String(f).padStart(4, '0')}.png`), url);
            }
            await page.evaluate('window.WF6V2.doneClip()');
            console.log(`[clip] wf1000xm6_${clipKind}_${c} (${n}f)`);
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
        await page.injectFile(path.join(toolsDir, 'clip_page.js'));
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
            for (let f = 0; f < n; f++) {
              const s = clipKind === 'open'
                ? budOpenState(dev.id, f)
                : (dev.id === 'wf1000xm4' ? xm4BudPairState(f) : budPairState(aim, f));
              const url = await page.evaluate(`window.${clipNs}.frame(${JSON.stringify({ ...s, size: CLIP_RENDER_SZ })})`);
              savePng(path.join(dir, `f${String(f).padStart(4, '0')}.png`), url);
            }
            await page.evaluate(`window.${clipNs}.done()`);
            console.log(`[clip] ${dev.id}_${clipKind}_${c} (${n}f)`);
          }
        }
      }
      await page.evaluate(`window.${fitNs}.done()`);
    } else if (dev.kind === 'wh') {
      const toolsDir = path.join(HERE, dev.id, 'tools');
      await page.injectFile(path.join(toolsDir, 'fit_page.js'));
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
        await page.injectFile(path.join(toolsDir, 'clip_page.js'));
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
              const sidePitch = dev.id === 'wh1000xm4' ? Math.max(-20, Math.min(14, pb * 0.25)) : pb;
              const scBase = dev.id === 'wh1000xm4' ? 2.20 : (dev.id === 'wh1000xm5' ? 2.35 : 2.25);
              aim = {
                hero: [hero[0], hero[1], hero[2], 0, 0, scBase],
                button: await centre([yb + (dev.id === 'wh1000xm4' ? 22 : 20), sidePitch - (dev.id === 'wh1000xm4' ? 6 : 10), 0, 0, 0, scBase + (dev.id === 'wh1000xm4' ? 0.05 : 0.30)], 'powerButton'),
                led: await centre([yb + (dev.id === 'wh1000xm4' ? 18 : 16), sidePitch - (dev.id === 'wh1000xm4' ? 4 : 8), 0, 0, 0, scBase + (dev.id === 'wh1000xm4' ? 0.05 : 0.25)], 'statusLed'),
                ledClose: await centre([yb + (dev.id === 'wh1000xm4' ? 16 : 14), sidePitch - (dev.id === 'wh1000xm4' ? 3 : 7), 0, 0, 0, scBase + (dev.id === 'wh1000xm4' ? 0.12 : 0.33)], 'statusLed'),
              };
            }
            const n = clipKind === 'open' ? OPEN_FRAMES : PAIR_FRAMES;
            const dir = path.join(ARGS.outDir, 'clips', `${dev.id}_${clipKind}_${c}`);
            fs.mkdirSync(dir, { recursive: true });
            for (let f = 0; f < n; f++) {
              const s = clipKind === 'open' ? whOpenState(dev.id, f) : whPairState(aim, f);
              const url = await page.evaluate(`window.XMCLIP.frame(${JSON.stringify({ ...s, size: CLIP_RENDER_SZ })})`);
              savePng(path.join(dir, `f${String(f).padStart(4, '0')}.png`), url);
            }
            await page.evaluate('window.XMCLIP.done()');
            console.log(`[clip] ${dev.id}_${clipKind}_${c} (${n}f)`);
          }
        }
      }
      await page.evaluate('window.XMFIT.done()');
    }

    if (page.pageErrors.length) {
      throw new Error(`${dev.id} reported ${page.pageErrors.length} page error(s): ${page.pageErrors[0]}`);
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
