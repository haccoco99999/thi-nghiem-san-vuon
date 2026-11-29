// @ts-nocheck
// Progressive refinement for interactive use: a small wrapper next to the STAGE kit, which stays unchanged (noted in
// HANDOFF.md). The kit draws all of a frame's samples inside one S.seek(t, n) call, which would block the page for
// many frames' worth of time. Here a still is refined over several animation frames instead. Each pass is one
// ordinary kit frame (S.seek(t, 1), with all its post-processing) in which the kit's own sample pattern for sample i
// of a many-sample frame is applied by hand: the Halton point on the lens aperture (true depth of field), the
// sub-pixel offset (clean edges), the point on the sun's disk (soft shadows) and on the sky dome (sky occlusion).
// Pass 0 is the plain moving frame. Passes are averaged in a half-float target; to get the kit's finished picture
// into a target of ours, renderer.setRenderTarget is wrapped for the length of the call (the kit always draws its
// last pass to the canvas, null). Film grain is left out of the passes and added once on top with the kit's formula
// and seed, so a refined still has exactly the grain of the moving frame it replaces.
//
// Ambient motion (a scene that keeps moving a little on its own): the average becomes a moving one (each new pass
// weighs at least 1/6), so still parts sharpen and moving parts get a short trail, like motion blur.

export function createRefiner(S, inner) {
  const { THREE, K, renderer, camera, W, H, R } = S;
  const halton = K.halton;
  const LD = { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const centreRT = new THREE.WebGLRenderTarget(W, H, LD);
  const passRT = new THREE.WebGLRenderTarget(W, H, LD);
  const accRT = new THREE.WebGLRenderTarget(W, H, { ...LD, type: THREE.HalfFloatType });
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const qScene = new THREE.Scene(), qCam = new THREE.Camera();
  qScene.add(quad);
  const mAdd = new THREE.ShaderMaterial({
    vertexShader: VS, depthTest: false, depthWrite: false, transparent: true, blending: THREE.NormalBlending,
    fragmentShader: 'precision highp float; uniform sampler2D tex; uniform float w; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tex, vUv).rgb, w); }',
    uniforms: { tex: { value: null }, w: { value: 1 } },
  });
  const mShow = new THREE.ShaderMaterial({
    vertexShader: VS, depthTest: false, depthWrite: false,
    fragmentShader: `precision highp float; uniform sampler2D centre, acc; uniform float k, grain, seed; varying vec2 vUv;
      float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      void main(){ vec3 c = mix(texture2D(centre, vUv).rgb, texture2D(acc, vUv).rgb, k); float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        float g = (h21(gl_FragCoord.xy + seed) + h21(gl_FragCoord.xy * 1.37 + seed * 1.7) - 1.0);
        gl_FragColor = vec4(c + g * grain * (0.55 + 0.45 * (1.0 - l)), 1.0); }`,
    uniforms: { centre: { value: centreRT.texture }, acc: { value: accRT.texture }, k: { value: 0 }, grain: { value: 0 }, seed: { value: 0 } },
  });
  const draw = (m, target, blend = false) => {
    quad.material = m; renderer.setRenderTarget(target);
    renderer.autoClear = !blend; renderer.render(qScene, qCam); renderer.autoClear = true;
  };

  // the api the kit calls: the world's own update, then this pass's offsets
  let jit = -1, softs = [], skies = [];
  const softBase = [], skyBase = [];
  const right = new THREE.Vector3(), up = new THREE.Vector3(), dir = new THREE.Vector3(), zero = new THREE.Vector3();
  const api = { update(t) { inner.update(t); if (jit >= 0) offsets(jit); } };
  if (inner.overlay) api.overlay = (ctx, t, w, h) => inner.overlay(ctx, t, w, h);

  // the kit's subRender() for sample i of n > 1, written as camera.view and light positions, which survive the
  // projection update the kit makes after update(t)
  function offsets(i) {
    softs.forEach((s, k) => {
      const l = s.light, base = softBase[k];
      const u = (halton(i + 1, 3) + k * 0.37) % 1, v = (halton(i + 1, 5) + k * 0.61) % 1, r = Math.sqrt(u) * s.radius, a = 2 * Math.PI * v;
      dir.copy(base).sub(l.target ? l.target.position : zero).normalize();
      right.set(0, 1, 0).cross(dir); if (right.lengthSq() < 1e-6) right.set(1, 0, 0); right.normalize(); up.crossVectors(dir, right);
      l.position.copy(base).addScaledVector(right, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r);
    });
    skies.forEach((s, k) => {
      const u = (halton(i + 1, 2) + k * 0.31) % 1, v = (halton(i + 1, 3) + k * 0.53) % 1;
      const sinT = Math.sqrt(u) * s.spread, cosT = Math.sqrt(Math.max(0, 1 - sinT * sinT)), a = 2 * Math.PI * v, c = s.light.target.position;
      s.light.position.set(c.x + Math.cos(a) * sinT * s.dist, c.y + cosT * s.dist, c.z + Math.sin(a) * sinT * s.dist);
    });
    camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    const e = camera.projectionMatrix.elements;
    let ex = (halton(i + 1, 5) - 0.5) * 2 / W, ey = (halton(i + 1, 7) - 0.5) * 2 / H;   // what the kit adds to e[8], e[9]
    const ap = camera.userData.aperture || 0, fd = Math.max(0.05, camera.userData.focus || 8);
    if (ap > 0) {
      const r = Math.sqrt(halton(i + 1, 2)) * ap, a = 2 * Math.PI * halton(i + 1, 3), dx = Math.cos(a) * r, dy = Math.sin(a) * r;
      right.setFromMatrixColumn(camera.matrixWorld, 0); up.setFromMatrixColumn(camera.matrixWorld, 1);
      camera.position.addScaledVector(right, dx).addScaledVector(up, dy); camera.updateMatrixWorld();
      ex -= e[0] * dx / fd; ey -= e[5] * dy / fd;
    }
    // e[8] = 2·offsetX / view.width and e[9] = −2·offsetY / view.height (PerspectiveCamera.updateProjectionMatrix)
    const v = camera.view && camera.view.enabled ? camera.view : { fullWidth: W, fullHeight: H, offsetX: 0, offsetY: 0, width: W, height: H };
    camera.setViewOffset(v.fullWidth, v.fullHeight, v.offsetX + ex * v.width / 2, v.offsetY - ey * v.height / 2, v.width, v.height);
  }

  // the kit's finished frame into `target` instead of the canvas
  function seekInto(target, t) {
    const set = renderer.setRenderTarget;
    renderer.setRenderTarget = (rt, face, mip) => set.call(renderer, rt === null ? target : rt, face, mip);
    try { S.seek(t, 1); } finally { renderer.setRenderTarget = set; }
  }

  let p = 0;
  const out = {
    api,
    /** false once a pass has moved the lights: the shadow maps then hold a jittered light and must be drawn again */
    shadowsCentred: false,
    get passes() { return p; },
    /** forget the still (something changed) */
    reset() { p = 0; },
    /**
     * Add up to n passes (the still has `total` in all) for time t and show the result on the canvas. Returns true
     * when the still is complete (never while `ambient`).
     */
    refine(t, n, total, ambient = false) {
      const grain = R.grain;
      R.grain = 0;
      try {
        for (let k = 0; k < n && (ambient || p < total); k++) {
          if (p === 0) {
            if (!out.shadowsCentred) renderer.shadowMap.needsUpdate = true;
            out.shadowsCentred = true;
            seekInto(centreRT, t);
            mAdd.uniforms.tex.value = centreRT.texture; mAdd.uniforms.w.value = 1;
          } else {
            softs = S.softLights; skies = S.skyLights; S.softLights = []; S.skyLights = [];
            softBase.length = 0; skyBase.length = 0;
            for (const s of softs) softBase.push(s.light.position.clone());
            for (const s of skies) skyBase.push(s.light.position.clone());
            jit = (p - 1) % 64;
            renderer.shadowMap.needsUpdate = true; out.shadowsCentred = false;
            try { seekInto(passRT, t); } finally {
              jit = -1;
              softs.forEach((s, j) => s.light.position.copy(softBase[j])); skies.forEach((s, j) => s.light.position.copy(skyBase[j]));
              S.softLights = softs; S.skyLights = skies;
              api.update(t);                                  // the camera back on its centre (picking reads it)
            }
            mAdd.uniforms.tex.value = passRT.texture; mAdd.uniforms.w.value = Math.max(1 / (p + 1), ambient ? 1 / 6 : 0);
          }
          draw(mAdd, accRT, true);
          p++;
        }
      } finally { R.grain = grain; }
      const k = Math.min(1, Math.max(0, (p - 1) / 6));        // ease from the plain frame into the average: no jump
      const u = mShow.uniforms;
      u.k.value = k * k * (3 - 2 * k); u.grain.value = R.grain; u.seed.value = Math.round(t * R.fps) * 17.0 % 1000;
      draw(mShow, null);
      return !ambient && p >= total;
    },
    dispose() {
      centreRT.dispose(); passRT.dispose(); accRT.dispose(); quad.geometry.dispose(); mAdd.dispose(); mShow.dispose();
    },
  };
  return out;
}
