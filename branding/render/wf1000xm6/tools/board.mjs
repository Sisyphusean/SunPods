import fs from 'node:fs';
import path from 'node:path';
import { openHero, savePng, X4DIR } from './harness.mjs';

const outDir = process.argv[2] ? path.resolve(process.argv[2]) : path.join(X4DIR, 'board_now');
fs.mkdirSync(outDir, { recursive: true });

const page = await openHero({ query: 'device=wf1000xm6', width: 960, height: 960, log: false });
await page.inject('fit_page.js');
await page.evaluate('window.X6FIT.init()');

// 1. Clay mode multi-angle renders (bud hero, bud flank, case closed, case open, open empty wells)
await page.evaluate('window.X6FIT.setClay(true)');
const clayShots = [
  ['clay_bud_front', 'budR', 0, [-12, 4, 8, 0, 0, 2.05], 'black'],
  ['clay_bud_flank', 'budR', 0, [58, 6, 4, 0, 0, 2.05], 'black'],
  ['clay_case_closed', 'case', 0, [-28, 22, 0, 0, 0, 0.96], 'black'],
  ['clay_case_rear', 'case', 0, [156, 16, 0, 0, 0, 0.96], 'black'],
  ['clay_case_open', 'case', 1, [-12, 22, 0, 0, -0.05, 0.88], 'black'],
];
for (const [name, kind, lid, pose, col] of clayShots) {
  const r = await page.evaluate(`window.X6FIT.shot('${kind}', ${lid}, ${JSON.stringify(pose)}, '${col}', 720)`);
  savePng(path.join(outDir, `${name}.png`), r.color);
}
// High-angle top-down shot of empty open case wells & hinge (hiding docked buds)
const clayWells = await page.evaluate(`(async () => {
  const d = await window.sunpods.debugMod('wf1000xm6', false);
  window.X6FIT.useSubject('case', 1);
  for (const an of d.M.kase.anchors) an.node.visible = false;
  window.X6FIT.setPose([-12, 48, 0, 0, -0.06, 0.92]);
  const r = d.renderer;
  r.setPixelRatio(1); r.setSize(720, 720, false); r.setClearColor(0x000000, 0);
  r.render(d.scene, window.X6FIT.camera);
  const url = d.canvas.toDataURL('image/png');
  for (const an of d.M.kase.anchors) an.node.visible = true;
  return url;
})()`);
savePng(path.join(outDir, 'clay_case_empty_wells.png'), clayWells);

// 2. Reference-matched textured renders (Black & Platinum Silver)
await page.evaluate('window.X6FIT.setClay(false); window.X6FIT.done();');

// Full hero pair shots matching Sony primary shots (with case cleanly hidden)
for (const c of ['black', 'silver']) {
  const pairUrl = await page.evaluate(`window.sunpods.debugShot({ device: 'wf1000xm6', model: 'buds', color: '${c}', angle: 0, w: 960, h: 720 })`);
  savePng(path.join(outDir, `ref_buds_pair_${c}.png`), pairUrl);
}

const refShots = [
  ['ref_bud_black', 'budR', 0, [-14, 6, 8, 0, 0, 2.05], 'black'],
  ['ref_bud_silver', 'budR', 0, [-14, 6, 8, 0, 0, 2.05], 'silver'],
  ['ref_case_closed_black', 'case', 0, [-24, 24, 0, 0, 0, 0.96], 'black'],
  ['ref_case_closed_silver', 'case', 0, [-24, 24, 0, 0, 0, 0.96], 'silver'],
  ['ref_case_open_black', 'case', 1, [-4, 18, 0, 0, -0.05, 0.88], 'black'],
  ['ref_case_open_silver', 'case', 1, [-4, 18, 0, 0, -0.05, 0.88], 'silver'],
  ['ref_case_rear_black', 'case', 0, [156, 16, 0, 0, 0, 0.96], 'black'],
  ['ref_case_rear_silver', 'case', 0, [156, 16, 0, 0, 0, 0.96], 'silver'],
];
for (const [name, kind, lid, pose, col] of refShots) {
  const r = await page.evaluate(`window.X6FIT.shot('${kind}', ${lid}, ${JSON.stringify(pose)}, '${col}', 720)`);
  savePng(path.join(outDir, `${name}.png`), r.color);
}

// Open case with right bud hovering above empty well (sony_gallery_06.jpg parity check)
const openOneUrl = await page.evaluate(`(async () => {
  const d = await window.sunpods.debugMod('wf1000xm6', false);
  d.setColor('black', true);
  window.X6FIT.useSubject('case', 1);
  const anR = d.M.kase.anchors.find((a) => a.side === 'R');
  const pos0 = anR ? anR.node.position.clone() : null;
  const q0 = anR ? anR.node.quaternion.clone() : null;
  if (anR) {
    anR.node.position.set(1.85, 7.25, 0.70);
    anR.node.quaternion.setFromEuler(new d.THREE.Euler(0.08, 0.55, -0.06, 'XYZ'));
  }
  window.X6FIT.setPose([-4, 26, 0, 0, -0.18, 0.68]);
  const r = d.renderer;
  r.setPixelRatio(1); r.setSize(720, 720, false); r.setClearColor(0x000000, 0);
  r.render(d.scene, window.X6FIT.camera);
  const url = d.canvas.toDataURL('image/png');
  if (anR && pos0 && q0) { anR.node.position.copy(pos0); anR.node.quaternion.copy(q0); }
  return url;
})()`);
savePng(path.join(outDir, 'ref_case_open_one_black.png'), openOneUrl);

await page.evaluate('window.X6FIT.done()');
await page.close();
console.log('board frames written to', outDir);
process.exit(0);
