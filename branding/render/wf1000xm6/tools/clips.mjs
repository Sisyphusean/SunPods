import fs from 'node:fs';
import path from 'node:path';
import { openHero, savePng } from './harness.mjs';

const [outDir, which = 'both', ...cols] = process.argv.slice(2);
const colours = cols.length ? cols : ['black'];
const SIZE = 960;
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const lerp = (a, b, t) => a + (b - a) * t;
const lerpA = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

function track(keys, f) {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [f0, v0] = keys[i], [f1, v1] = keys[i + 1];
    if (f <= f1) { const t = ease((f - f0) / (f1 - f0)); return Array.isArray(v0) ? lerpA(v0, v1, t) : lerp(v0, v1, t); }
  }
  return keys[keys.length - 1][1];
}

function openState(f) {
  const pose = track([
    [0, [-28, 22, 0, 0, -0.02, 0.62]],
    [18, [-24, 22, 0, 0, -0.02, 0.64]],
    [60, [-18, 20, 0, 0, -0.06, 0.70]],
    [100, [-14, 18, 0, 0, -0.10, 0.72]],
    [119, [-13, 18, 0, 0, -0.10, 0.72]]
  ], f);
  const lid = track([[0, 0], [10, 0], [38, 1], [119, 1]], f);
  const lift = track([[0, 0], [42, 0], [92, 1], [119, 1]], f);
  return { pose, lid, lift };
}

function blink(f, start, end) {
  if (f < start || f > end) return 0;
  const k = (f - start) % 31;
  return (k < 5 || (k >= 10 && k < 15)) ? 1 : 0;
}

function pairState(f, aim) {
  const front = [-22, 18, 0, 0, -0.04, 0.66];
  const back = [180 + 18, 12, 0, 0, -0.04, 0.68];
  const pose = track([
    [0, front],
    [18, front],
    [48, back],
    [62, aim.button],
    [132, aim.button],
    [142, aim.button],
    [168, aim.led],
    [182, aim.ledWide],
    [209, front]
  ], f);
  let glow = 0, grow = 0;
  if (f >= 66 && f <= 136) {
    const t = (f - 66) / 70;
    glow = Math.min(1, (f - 66) / 8) * (0.65 + 0.35 * Math.sin(t * Math.PI * 6)) * (f > 130 ? (136 - f) / 6 : 1);
    grow = t;
  }
  return { pose, lid: 1, lift: 0, glow, ringGrow: grow, led: blink(f, 150, 183) };
}

const page = await openHero({ query: 'device=wf1000xm6', width: SIZE, height: SIZE, log: false });
await page.inject('fit_page.js');
await page.evaluate('window.X6FIT.init()');
await page.inject('clip_page.js');
for (const clip of which === 'both' ? ['open', 'pair'] : [which]) {
  for (const c of colours) {
    await page.evaluate(`window.X6FIT.done()`);
    await page.evaluate(`(async () => { const d = await window.sunpods.debugMod("wf1000xm6", false); d.setColor('${c}', true); })()`);
    await new Promise((r) => setTimeout(r, 2000));
    await page.evaluate(`window.X6CLIP.init(${clip === 'open' ? 0 : 1})`);
    let aim = null;
    if (clip === 'pair') {
      const C = await page.evaluate('(async () => { const d = await window.sunpods.debugMod("wf1000xm6", false); return d.M.CASE; })()');
      const centre = async (pose, pt) => {
        let p = pose.slice();
        for (let i = 0; i < 3; i++) {
          const [x, y] = await page.evaluate(`window.X6CLIP.project(${JSON.stringify(p)}, ${JSON.stringify(pt)}, ${SIZE}, 1)`);
          p[3] -= ((x - SIZE / 2) / SIZE) * 0.40;
          p[4] += ((y - SIZE / 2) / SIZE) * 0.35;
        }
        p[4] = Math.max(-0.08, Math.min(0.02, p[4]));
        return p;
      };
      aim = {
        button: await centre([180 + 12, 10, 0, 0, -0.04, 0.84], [C.button.x, C.button.y, -C.B]),
        led: await centre([-14, 16, 0, 0, -0.04, 0.80], [0, C.led.y, C.B]),
        ledWide: await centre([-16, 16, 0, 0, -0.04, 0.78], [0, C.led.y, C.B])
      };
    }
    const n = clip === 'open' ? 120 : 210;
    const dir = path.join(outDir, `${clip}_${c}`);
    fs.mkdirSync(dir, { recursive: true });
    for (let f = 0; f < n; f++) {
      const s = clip === 'open' ? openState(f) : pairState(f, aim);
      const url = await page.evaluate(`window.X6CLIP.frame(${JSON.stringify({ ...s, size: SIZE })})`);
      savePng(path.join(dir, `f${String(f).padStart(4, '0')}.png`), url);
    }
    await page.evaluate(`window.X6CLIP.done()`);
    console.log('clip', clip, c, n, 'frames');
  }
}
await page.close();
process.exit(0);
