window.X6CLIP = (() => {
  let d = null, T = null, ring = null, ringMat = null, ledGlow = null, ledMat = null, kind = null;
  async function init(lid0) {
    d = await window.sunpods.debugMod('wf1000xm6', false);
    T = d.THREE;
    const X6 = d.M, C = X6.CASE;
    window.X6FIT.useSubject('case', lid0);
    kind = 'case';
    ringMat = new T.MeshBasicMaterial({ color: new T.Color(1.0, 0.78, 0.36), transparent: true, opacity: 0, depthWrite: false,
      blending: T.AdditiveBlending, side: T.DoubleSide });
    ring = new T.Mesh(new T.RingGeometry(0.30, 0.36, 64), ringMat);
    ring.position.set(C.button.x, C.button.y, -C.B - 0.03); ring.rotation.y = Math.PI; ring.renderOrder = 20;
    X6.kase.base.add(ring);
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const tex = new T.CanvasTexture(cv);
    ledMat = new T.MeshBasicMaterial({ map: tex, color: new T.Color(0.15, 0.45, 1.0), transparent: true, opacity: 0, depthWrite: false,
      blending: T.AdditiveBlending });
    ledGlow = new T.Mesh(new T.PlaneGeometry(0.32, 0.32), ledMat);
    ledGlow.position.set(0, C.led.y, C.B + 0.03); ledGlow.renderOrder = 20;
    X6.kase.base.add(ledGlow);
    return true;
  }
  function frame(s) {
    const X6 = d.M, C = X6.CASE;
    X6.kase.lid.rotation.x = -X6.LID_OPEN * s.lid;
    const lift = s.lift || 0;
    for (const an of X6.kase.anchors) {
      const side = an.side === 'R' ? 1 : -1;
      an.node.position.y = an.y - C.budSeat.drop * (1 - Math.min(1, s.lid * 1.6)) + 2.65 * lift;
      an.node.position.x = side * (C.budSeat.pos[0] + 0.30 * lift);
      an.node.position.z = C.budSeat.pos[2] + 0.80 * lift;
      an.node.visible = true;
      if (!an.q0) an.q0 = an.node.quaternion.clone();
      const qHero = new T.Quaternion().setFromEuler(
        side < 0 ? new T.Euler(0.10, -0.56, 0.15, 'XYZ') : new T.Euler(0.05, 1.16, -0.08, 'XYZ'),
      );
      an.node.quaternion.slerpQuaternions(an.q0, qHero, lift);
    }
    ringMat.opacity = s.glow || 0;
    ring.scale.setScalar(1 + 0.25 * (s.ringGrow || 0));
    const led = s.led || 0;
    ledMat.opacity = led;
    X6.M.led.emissive.setRGB(0.10 * led, 0.40 * led, 1.0 * led);
    window.X6FIT.setPose(s.pose);
    const size = s.size || 960;
    const r = d.renderer;
    r.setPixelRatio(1); r.setSize(size, size, false);
    r.setClearColor(0x000000, 0);
    r.render(d.scene, window.X6FIT.camera);
    return d.canvas.toDataURL('image/png');
  }
  function project(pose, pt, size = 960, lid = 1) {
    window.X6FIT.setPose(pose);
    const X6 = d.M;
    X6.kase.lid.rotation.x = -X6.LID_OPEN * lid;
    const cam = window.X6FIT.camera;
    cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    X6.kase.base.updateWorldMatrix(true, false);
    const v = new T.Vector3(pt[0], pt[1], pt[2]).applyMatrix4(X6.kase.base.matrixWorld).project(cam);
    return [(v.x * 0.5 + 0.5) * size, (0.5 - v.y * 0.5) * size];
  }
  function done() { if (ring) ring.parent.remove(ring); if (ledGlow) ledGlow.parent.remove(ledGlow); d.M.M.led.emissive.setRGB(0, 0, 0); window.X6FIT.done(); }
  return { init, frame, project, done };
})();
