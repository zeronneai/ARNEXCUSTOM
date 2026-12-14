// ARNEX 3D stall front: a real-time model of the stall front that the
// configurator drives (width, door type, finish, feed door, open/closed).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const host = document.getElementById('stall3d');
const card = document.querySelector('.stage-card');
if (host && card) init();

function init() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { return; } // no WebGL: the SVG drawing stays
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.9;

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);

  // Lights: warm key like barn sun, cool fill
  const key = new THREE.DirectionalLight(0xffe2c0, 3.0);
  key.position.set(-3.5, 5, 4.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -7; key.shadow.camera.right = 7;
  key.shadow.camera.top = 7; key.shadow.camera.bottom = -7;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004;
  key.shadow.radius = 4;
  scene.add(key);
  scene.add(new THREE.HemisphereLight(0xdfe8f2, 0x6b5540, 0.35));

  // Floor: soft shadow catcher on the card colour
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.22 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // ---------- Materials ----------
  const oakTex = makeOakTexture();
  const oakMats = [0, 1, 2, 3].map(i => {
    const t = oakTex.clone();
    t.offset.set(i * 0.23, i * 0.37);
    t.needsUpdate = true;
    return new THREE.MeshPhysicalMaterial({
      map: t, bumpMap: t, bumpScale: 1.2, color: new THREE.Color().setHSL(0.068, 0.48, 0.5 + (i - 1.5) * 0.03),
      roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.45
    });
  });
  const steel = new THREE.MeshPhysicalMaterial({ color: 0x1d1f22, metalness: 0.35, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35 });
  const galv = new THREE.MeshPhysicalMaterial({ color: 0xb4bac0, metalness: 0.95, roughness: 0.32 });
  const strawTex = makeStrawTexture();

  const finishes = {
    black: { color: 0x1d1f22, metal: 0.35, rough: 0.42, coat: 0.5 },
    navy: { color: 0x182d46, metal: 0.3, rough: 0.4, coat: 0.6 },
    green: { color: 0x2f4a3a, metal: 0.3, rough: 0.42, coat: 0.55 },
    galv: { color: 0xb3b9bf, metal: 0.92, rough: 0.34, coat: 0.0 }
  };
  const finishTarget = new THREE.Color(0x1d1f22);
  let finishMetal = 0.35, finishRough = 0.42, finishCoat = 0.5;

  // ---------- Model ----------
  const H = 2.13, MID = 1.07, T = 0.05; // height 7', rail height, tube size
  const root = new THREE.Group();
  scene.add(root);
  let parts = null;
  let built = null;

  const box = (w, h, d, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    return m;
  };
  const bar = (len, r, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 14), mat);
    m.position.set(x, y, z); m.castShadow = true;
    return m;
  };

  // A panel with frame, oak boards below and round bars above. Local origin = bottom-left.
  function panel(w, withFeed) {
    const g = new THREE.Group();
    g.add(box(T, H, T, steel, T / 2, H / 2, 0));
    g.add(box(T, H, T, steel, w - T / 2, H / 2, 0));
    g.add(box(w, T, T, steel, w / 2, H - T / 2, 0));
    g.add(box(w, T, T, steel, w / 2, T / 2, 0));
    g.add(box(w, T * 1.1, T * 1.15, steel, w / 2, MID, 0));
    // oak boards
    const inner = w - 2 * T, bw = 0.135, n = Math.max(1, Math.round(inner / bw)), real = inner / n;
    for (let i = 0; i < n; i++) {
      const b = box(real - 0.004, MID - T * 1.6, 0.034, oakMats[i % 4], T + real * (i + 0.5), (MID + T) / 2 - 0.005, 0);
      g.add(b);
    }
    // bars
    const top = H - T, bot = MID + T * 0.55, gap = 0.072;
    let feed = null;
    const fw = Math.min(0.5, w * 0.42), fh = 0.55, fx = T + 0.12, fy = MID + 0.22;
    for (let x = T + gap; x < w - T - gap * 0.4; x += gap) {
      if (withFeed && x > fx - 0.01 && x < fx + fw + 0.01) {
        // bars above and below the feed opening
        const l1 = fy - bot; if (l1 > 0.02) g.add(bar(l1, 0.011, steel, x, bot + l1 / 2, 0));
        const l2 = top - (fy + fh); if (l2 > 0.02) g.add(bar(l2, 0.011, steel, x, fy + fh + l2 / 2, 0));
      } else g.add(bar(top - bot, 0.011, steel, x, (top + bot) / 2, 0));
    }
    if (withFeed) {
      // hinged feed door (hinge on its left edge)
      feed = new THREE.Group();
      feed.position.set(fx, fy, 0.012);
      const ft = 0.032;
      feed.add(box(ft, fh, ft, steel, ft / 2, fh / 2, 0));
      feed.add(box(ft, fh, ft, steel, fw - ft / 2, fh / 2, 0));
      feed.add(box(fw, ft, ft, steel, fw / 2, fh - ft / 2, 0));
      feed.add(box(fw, ft, ft, steel, fw / 2, ft / 2, 0));
      for (let x = ft + 0.06; x < fw - ft; x += 0.07) feed.add(bar(fh - ft * 2, 0.009, steel, x, fh / 2, 0));
      feed.add(box(0.02, 0.07, 0.03, galv, fw - 0.03, fh / 2, 0.03)); // latch
      g.add(feed);
    }
    return { g, feed };
  }

  function build(s) {
    while (root.children.length) {
      const c = root.children.pop();
      c.traverse(o => o.geometry && o.geometry.dispose());
    }
    const W = s.w * 0.3048, dw = Math.round(W * 0.42 * 100) / 100, fixedW = W - dw;
    const x0 = -W / 2;
    const fixed = panel(fixedW, false);
    fixed.g.position.set(x0, 0, 0);
    root.add(fixed.g);

    const slide = s.door === 'slide';
    const doorPivot = new THREE.Group(); // swing: pivot on the outer (right) edge
    const doorP = panel(dw, s.feed === 'on');
    if (slide) {
      doorPivot.position.set(x0 + fixedW, 0, 0.075); // runs in front of the fixed panel
      doorP.g.position.set(0, 0.012, 0);
      // rollers
      for (const rx of [0.16, dw - 0.16]) {
        doorP.g.add(box(0.012, 0.12, 0.01, galv, rx, H + 0.04, 0));
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 24), galv);
        wheel.rotation.x = Math.PI / 2; wheel.position.set(rx, H + 0.12, 0); wheel.castShadow = true;
        doorP.g.add(wheel);
      }
      // track over the whole front plus travel
      root.add(box(W + 0.1, 0.05, 0.045, galv, 0, H + 0.17, 0.075));
      for (const bx of [x0 + 0.05, x0 + W - 0.05, x0 + W / 2]) root.add(box(0.03, 0.12, 0.08, galv, bx, H + 0.12, 0.04));
      // floor guide
      root.add(box(0.05, 0.05, 0.05, galv, x0 + fixedW + 0.06, 0.025, 0.075));
    } else {
      doorPivot.position.set(x0 + W, 0, 0);
      doorP.g.position.set(-dw, 0, 0);
      // hinges
      for (const hy of [0.35, H - 0.35]) root.add(bar(0.16, 0.016, galv, x0 + W + 0.005, hy, 0.03));
    }
    // latch handle on the leading edge
    doorP.g.add(box(0.025, 0.16, 0.05, galv, slide ? 0.06 : 0.06, MID + 0.25, 0.045));
    doorPivot.add(doorP.g);
    root.add(doorPivot);
    // the stall behind: plank back wall, side walls and straw bedding
    const D = 2.9, wallMat = oakMats[1].clone();
    wallMat.color = new THREE.Color().setHSL(0.065, 0.32, 0.2);
    for (let y = 0.1; y < H + 0.3; y += 0.2) root.add(box(W, 0.19, 0.04, wallMat, 0, y, -D));
    for (const sx of [x0 - 0.02, x0 + W + 0.02]) {
      for (let y = 0.1; y < MID; y += 0.2) root.add(box(0.04, 0.19, D, wallMat, sx, y, -D / 2));
      for (let z = -0.1; z > -D; z -= 0.09) root.add(bar(H - MID, 0.01, steel, sx, (H + MID) / 2, z));
      root.add(box(0.05, 0.05, D, steel, sx, H, -D / 2));
    }
    const straw = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ color: 0x9a7d4a, roughness: 1, map: strawTex }));
    straw.rotation.x = -Math.PI / 2; straw.position.set(0, 0.006, -D / 2); straw.receiveShadow = true;
    root.add(straw);
    // posts at both ends
    root.add(box(0.075, H + 0.25, 0.075, steel, x0 - 0.04, (H + 0.25) / 2, 0));
    root.add(box(0.075, H + 0.25, 0.075, steel, x0 + W + 0.04, (H + 0.25) / 2, 0));

    parts = { doorPivot, doorG: doorP.g, feed: doorP.feed, slide, dw };
    built = { w: s.w, door: s.door, feed: s.feed };
    frame(W);
  }

  // ---------- Camera framing ----------
  let fitW = 3.66;
  function frame(W) {
    fitW = W;
    const r = host.getBoundingClientRect();
    const aspect = Math.max(0.5, r.width / Math.max(1, r.height));
    const needW = W + 1.4, needH = H + 0.9;
    const vfov = THREE.MathUtils.degToRad(camera.fov);
    const dist = Math.max(needH / 2 / Math.tan(vfov / 2), needW / 2 / (Math.tan(vfov / 2) * aspect));
    camera.position.set(0, 1.55, dist * 1.02);
    camera.lookAt(0, 1.02, -0.4);
  }

  // ---------- State & animation ----------
  let want = { w: 12, door: 'slide', finish: 'black', feed: 'on' };
  let openTarget = 0, open = 0, feedTarget = 0, feedOpen = 0;
  let yaw = -0.38, yawTarget = -0.38, autoSpin = true;

  window.ArnexStall = {
    update(s, isOpen) {
      want = { ...s };
      if (!built || built.w !== s.w || built.door !== s.door || built.feed !== s.feed) build(want);
      const f = finishes[s.finish] || finishes.black;
      finishTarget.set(f.color); finishMetal = f.metal; finishRough = f.rough; finishCoat = f.coat;
      openTarget = isOpen ? 1 : 0;
      feedTarget = isOpen && s.feed === 'on' ? 1 : 0;
      kick();
    }
  };

  // drag to turn (horizontal only, so the page still scrolls on phones)
  const el = renderer.domElement;
  el.style.touchAction = 'pan-y';
  let dragX = null, moved = 0;
  el.addEventListener('pointerdown', e => { dragX = e.clientX; moved = 0; });
  window.addEventListener('pointermove', e => {
    if (dragX === null) return;
    const dx = e.clientX - dragX; dragX = e.clientX; moved += Math.abs(dx);
    if (moved > 4) { autoSpin = false; yawTarget = THREE.MathUtils.clamp(yawTarget + dx * 0.006, -1.1, 1.1); kick(); }
  });
  window.addEventListener('pointerup', () => {
    if (dragX !== null && moved < 5) host.dispatchEvent(new CustomEvent('stall-tap', { bubbles: true }));
    dragX = null;
  });

  const resize = () => {
    const r = host.getBoundingClientRect();
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / Math.max(1, r.height);
    camera.updateProjectionMatrix();
    frame(fitW);
    kick();
  };
  new ResizeObserver(resize).observe(host);

  let visible = true, raf = 0, idle = 0;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) kick(); }, { rootMargin: '100px' }).observe(host);
  const clock = new THREE.Clock();
  function kick() { idle = 0; if (!raf && visible) raf = requestAnimationFrame(loop); }
  function loop() {
    raf = 0;
    const dt = Math.min(clock.getDelta(), 0.05);
    const k = 1 - Math.pow(0.0025, dt); // smooth ease
    open += (openTarget - open) * k * 0.9;
    feedOpen += (feedTarget - feedOpen) * k * 0.7;
    if (autoSpin) yawTarget = -0.38 + Math.sin(performance.now() / 2600) * 0.22;
    yaw += (yawTarget - yaw) * k;
    root.rotation.y = yaw;
    // finish
    steel.color.lerp(finishTarget, k);
    steel.metalness += (finishMetal - steel.metalness) * k;
    steel.roughness += (finishRough - steel.roughness) * k;
    steel.clearcoat += (finishCoat - steel.clearcoat) * k;
    if (parts) {
      const e = easeInOut(open);
      if (parts.slide) parts.doorPivot.position.x = (-fitW / 2) + (fitW - parts.dw) - e * parts.dw * 0.9;
      else parts.doorPivot.rotation.y = -e * 1.45;
      if (parts.feed) parts.feed.rotation.y = -easeInOut(feedOpen) * 1.9;
    }
    renderer.render(scene, camera);
    const settling = Math.abs(openTarget - open) > 0.001 || Math.abs(yawTarget - yaw) > 0.0005 || autoSpin ||
      Math.abs(steel.color.r - finishTarget.r) + Math.abs(steel.color.g - finishTarget.g) + Math.abs(steel.color.b - finishTarget.b) > 0.002 ||
      Math.abs(feedTarget - feedOpen) > 0.001;
    if (settling || idle++ < 10) { if (visible) raf = requestAnimationFrame(loop); }
  }

  card.classList.add('is-3d');
  if (window.__arnexStallState) window.ArnexStall.update(window.__arnexStallState.state, window.__arnexStallState.open);
  else window.ArnexStall.update(want, false);
  resize();
}

function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

// Procedural oak: long grain lines with knots, tiled vertically
function makeOakTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 1024;
  const x = c.getContext('2d');
  x.fillStyle = '#d2a676'; x.fillRect(0, 0, c.width, c.height);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) {
    const px = rnd() * c.width, w = 0.6 + rnd() * 2.2, a = 0.08 + rnd() * 0.22;
    x.strokeStyle = `rgba(${110 + rnd() * 40},${62 + rnd() * 25},${28 + rnd() * 15},${a})`;
    x.lineWidth = w;
    x.beginPath();
    for (let y = 0; y <= c.height; y += 16) {
      const xx = px + Math.sin(y / (60 + rnd() * 40) + i) * (2 + rnd() * 3);
      y === 0 ? x.moveTo(xx, y) : x.lineTo(xx, y);
    }
    x.stroke();
  }
  for (let i = 0; i < 3; i++) {
    const kx = rnd() * c.width, ky = rnd() * c.height;
    const g = x.createRadialGradient(kx, ky, 1, kx, ky, 14);
    g.addColorStop(0, 'rgba(90,50,20,.55)'); g.addColorStop(1, 'rgba(90,50,20,0)');
    x.fillStyle = g; x.beginPath(); x.ellipse(kx, ky, 9, 16, 0, 0, Math.PI * 2); x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function makeStrawTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#c9a463'; x.fillRect(0, 0, 512, 512);
  let seed = 3;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) {
    const px = rnd() * 512, py = rnd() * 512, a = rnd() * Math.PI, l = 8 + rnd() * 26;
    x.strokeStyle = `rgba(${200 + rnd() * 50},${160 + rnd() * 50},${80 + rnd() * 40},${0.35 + rnd() * 0.5})`;
    x.lineWidth = 0.8 + rnd() * 1.4;
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3);
  return t;
}
