(() => {
  // ── Renderer ──────────────────────────────────────────────────────────
  const canvas  = document.getElementById('three-canvas');
  const wrap    = document.getElementById('viewer-wrap');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type    = THREE.PCFSoftShadowMap;
  renderer.outputEncoding    = THREE.sRGBEncoding;
  renderer.toneMapping       = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene  = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 100);
  camera.position.set(5.2, 2.0, 3.8);
  camera.lookAt(0, 0.45, 0);

  function resize() {
    const w = wrap.clientWidth, h = wrap.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  new ResizeObserver(resize).observe(wrap);

  // ── Car Geometry ────────────────────────────────────────────────────
  const car = new THREE.Group();
  scene.add(car);

  // Material refs (reassigned per style)
  let mBody, mCabin, mWheel, mGlass, mHead, mTail;

  function addBox(group, w, h, d, x, y, z, role, rotZ = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mBody);
    m.position.set(x, y, z);
    if (rotZ) m.rotation.z = rotZ;
    m.castShadow = m.receiveShadow = true;
    m.userData.role = role;
    group.add(m);
    return m;
  }

  function buildCar() {
    // ─ Body slab
    addBox(car, 3.7, 0.42, 1.78,  0.0,  0.50,  0,   'body');
    // ─ Front fender volume
    addBox(car, 1.1, 0.60, 1.80,  1.0,  0.52,  0,   'body');
    // ─ Rear fender volume
    addBox(car, 1.0, 0.60, 1.80, -1.0,  0.52,  0,   'body');
    // ─ Cabin roofline
    addBox(car, 1.75, 0.52, 1.58, -0.12, 1.00,  0,  'cabin');
    // ─ Hood slope
    addBox(car, 1.05, 0.09, 1.74,  0.96, 0.82,  0,  'body', -0.11);
    // ─ Trunk lid
    addBox(car, 0.85, 0.11, 1.74, -1.08, 0.82,  0,  'body');
    // ─ Front bumper face
    addBox(car, 0.14, 0.30, 1.68,  1.90, 0.40,  0,  'body');
    // ─ Rear bumper face
    addBox(car, 0.14, 0.28, 1.68, -1.90, 0.40,  0,  'body');
    // ─ Side skirts L/R
    addBox(car, 3.30, 0.12, 0.14,  0,    0.28,  0.92, 'body');
    addBox(car, 3.30, 0.12, 0.14,  0,    0.28, -0.92, 'body');
    // ─ Windshield
    addBox(car, 0.09, 0.54, 1.48,  0.80, 0.95,  0,  'glass',  0.44);
    // ─ Rear window
    addBox(car, 0.09, 0.48, 1.44, -0.97, 0.96,  0,  'glass', -0.40);
    // ─ Side glass L
    addBox(car, 1.62, 0.38, 0.07, -0.10, 1.02,  0.79, 'glass');
    // ─ Side glass R
    addBox(car, 1.62, 0.38, 0.07, -0.10, 1.02, -0.79, 'glass');
    // ─ Spoiler uprights
    addBox(car, 0.09, 0.30, 0.12, -1.48, 1.00,  0.62, 'body');
    addBox(car, 0.09, 0.30, 0.12, -1.48, 1.00, -0.62, 'body');
    // ─ Spoiler wing
    addBox(car, 0.38, 0.07, 1.38, -1.46, 1.17,  0,   'body');
    // ─ Headlights L/R
    {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.17, 0.48), mHead);
      m.position.set(1.91, 0.60,  0.57); m.userData.role = 'head'; m.castShadow = true; car.add(m);
      const m2 = m.clone(); m2.position.z = -0.57; car.add(m2);
    }
    // ─ Taillights L/R
    {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.50), mTail);
      m.position.set(-1.91, 0.60,  0.57); m.userData.role = 'tail'; m.castShadow = true; car.add(m);
      const m2 = m.clone(); m2.position.z = -0.57; car.add(m2);
    }
    // ─ Grille strip
    addBox(car, 0.05, 0.20, 1.60,  1.92, 0.44,  0,   'body');
    // ─ Wheels ×4
    const wGeo = new THREE.CylinderGeometry(0.40, 0.40, 0.25, 22);
    const rimGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.27, 16);
    [[1.08, 0.39,  0.95],[1.08, 0.39, -0.95],
     [-1.08,0.39,  0.95],[-1.08,0.39, -0.95]].forEach(([x,y,z]) => {
      const tire = new THREE.Mesh(wGeo, mWheel);
      tire.rotation.z = Math.PI/2; tire.position.set(x,y,z);
      tire.castShadow = true; tire.userData.role = 'wheel'; car.add(tire);
      const rim = new THREE.Mesh(rimGeo, mWheel);
      rim.rotation.z = Math.PI/2; rim.position.set(x, y, z > 0 ? z+0.01 : z-0.01);
      rim.userData.role = 'rim'; car.add(rim);
    });
  }

  // ── Floor ──────────────────────────────────────────────────────────
  const floorGeo = new THREE.PlaneGeometry(30, 30);
  let floorMesh = new THREE.Mesh(floorGeo, new THREE.MeshStandardMaterial({ color: 0x334455, roughness: 0.9 }));
  floorMesh.rotation.x = -Math.PI/2;
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  function setFloor(mat) {
    floorMesh.material.dispose();
    floorMesh.material = mat;
  }

  // ── Lights ────────────────────────────────────────────────────────
  const ambient  = new THREE.AmbientLight(0xF0E6D0, 0.5);   scene.add(ambient);
  const key      = new THREE.DirectionalLight(0xffffff, 2.5); key.position.set(5,8,3); key.castShadow = true; scene.add(key);
  const rim      = new THREE.DirectionalLight(0x7EC8E3, 3.0); rim.position.set(-4,2,-5); scene.add(rim);
  const fill     = new THREE.PointLight(0xFFCC88, 0.3, 16);  fill.position.set(0,-0.5,0); scene.add(fill);

  // Burnout
  const bTop   = new THREE.SpotLight(0xFFAA44, 0); bTop.position.set(0,12,0); bTop.angle=Math.PI/5; scene.add(bTop);
  const bRed   = new THREE.PointLight(0xFF4400, 0, 10); bRed.position.set(3,1,3); scene.add(bRed);
  const bBlue  = new THREE.PointLight(0x0044AA, 0, 10); bBlue.position.set(-3,1,-3); scene.add(bBlue);
  const bUnder = new THREE.PointLight(0xFF6600, 0, 4); bUnder.position.set(0,0.1,0); scene.add(bUnder);

  // NFS
  const nUnder = new THREE.PointLight(0xAA00FF, 0, 7);  nUnder.position.set(0,-0.05,0); scene.add(nUnder);
  const nStrip = new THREE.PointLight(0x6600FF, 0, 5);  nStrip.position.set(0,0.18,0); scene.add(nStrip);
  const nSL    = new THREE.PointLight(0xFF6600, 0, 14); nSL.position.set(-6,4,0); scene.add(nSL);
  const nSR    = new THREE.PointLight(0xFF6600, 0, 14); nSR.position.set(6,4,0); scene.add(nSR);
  const nBack  = new THREE.DirectionalLight(0x220033, 0); nBack.position.set(0,2,-8); scene.add(nBack);

  // ── Style Presets ──────────────────────────────────────────────────
  const STYLES = [
    {
      id: 'initiald',
      badge: 'INITIAL D MODE',
      badgeColor: 'var(--amber)',
      apply() {
        mBody  = new THREE.MeshToonMaterial({ color: 0xEEEEEE });
        mCabin = new THREE.MeshToonMaterial({ color: 0xDDDDDD });
        mWheel = new THREE.MeshToonMaterial({ color: 0x202020 });
        mGlass = new THREE.MeshToonMaterial({ color: 0x7AACBB, transparent: true, opacity: 0.68 });
        mHead  = new THREE.MeshToonMaterial({ color: 0xFFFFCC, emissive: 0xFFFFAA, emissiveIntensity: 0.6 });
        mTail  = new THREE.MeshToonMaterial({ color: 0xFF1100, emissive: 0xFF1100, emissiveIntensity: 0.8 });

        ambient.color.set(0xF0E6D0); ambient.intensity = 0.5;
        key.color.set(0xFFFFFF); key.intensity = 2.5; key.position.set(5,8,3);
        rim.color.set(0x7EC8E3); rim.intensity = 3.0;
        fill.intensity = 0.3;
        bTop.intensity=0; bRed.intensity=0; bBlue.intensity=0; bUnder.intensity=0;
        nUnder.intensity=0; nStrip.intensity=0; nSL.intensity=0; nSR.intensity=0; nBack.intensity=0;

        scene.background = new THREE.Color(0x8BAAC8);
        scene.fog = new THREE.Fog(0x8BAAC8, 10, 30);
        setFloor(new THREE.MeshStandardMaterial({ color: 0x334455, roughness: 0.92, metalness: 0.0 }));
        renderer.toneMappingExposure = 1.0;
      }
    },
    {
      id: 'burnout',
      badge: 'BURNOUT MODE',
      badgeColor: 'var(--burnt)',
      apply() {
        mBody  = new THREE.MeshStandardMaterial({ color: 0x080808, metalness: 0.96, roughness: 0.04, emissive: 0xFF3300, emissiveIntensity: 0.12 });
        mCabin = new THREE.MeshStandardMaterial({ color: 0x050505, metalness: 0.92, roughness: 0.08 });
        mWheel = new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.85, roughness: 0.18 });
        mGlass = new THREE.MeshStandardMaterial({ color: 0x112233, transparent: true, opacity: 0.45, metalness: 0, roughness: 0 });
        mHead  = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, emissive: 0xFFEECC, emissiveIntensity: 5.0 });
        mTail  = new THREE.MeshStandardMaterial({ color: 0xFF0000, emissive: 0xFF0000, emissiveIntensity: 5.0 });

        ambient.color.set(0x080810); ambient.intensity = 0.08;
        key.intensity = 0; rim.intensity = 0; fill.intensity = 0;
        bTop.color.set(0xFFAA44); bTop.intensity = 9.0;
        bRed.intensity = 5.0; bBlue.intensity = 3.5; bUnder.intensity = 1.5;
        nUnder.intensity=0; nStrip.intensity=0; nSL.intensity=0; nSR.intensity=0; nBack.intensity=0;

        scene.background = new THREE.Color(0x020206);
        scene.fog = new THREE.Fog(0x020206, 5, 18);
        setFloor(new THREE.MeshStandardMaterial({ color: 0x040408, roughness: 0.15, metalness: 0.9 }));
        renderer.toneMappingExposure = 1.7;
      }
    },
    {
      id: 'nfs',
      badge: 'NFS MODE',
      badgeColor: 'var(--neon)',
      apply() {
        mBody  = new THREE.MeshStandardMaterial({ color: 0x18002E, metalness: 0.88, roughness: 0.12, emissive: 0x4400AA, emissiveIntensity: 0.35 });
        mCabin = new THREE.MeshStandardMaterial({ color: 0x09001A, metalness: 0.75, roughness: 0.22 });
        mWheel = new THREE.MeshStandardMaterial({ color: 0x060010, metalness: 0.92, roughness: 0.08 });
        mGlass = new THREE.MeshStandardMaterial({ color: 0x0D0022, transparent: true, opacity: 0.38, metalness: 0, roughness: 0 });
        mHead  = new THREE.MeshStandardMaterial({ color: 0xCCAAFF, emissive: 0xBB99FF, emissiveIntensity: 6.0 });
        mTail  = new THREE.MeshStandardMaterial({ color: 0xFF00AA, emissive: 0xFF00AA, emissiveIntensity: 6.0 });

        ambient.color.set(0x040008); ambient.intensity = 0.04;
        key.intensity=0; rim.intensity=0; fill.intensity=0;
        bTop.intensity=0; bRed.intensity=0; bBlue.intensity=0; bUnder.intensity=0;
        nUnder.color.set(0xAA00FF); nUnder.intensity = 6.0;
        nStrip.intensity = 10.0;
        nSL.intensity = 2.8; nSR.intensity = 2.8;
        nBack.intensity = 0.6;

        scene.background = new THREE.Color(0x03010C);
        scene.fog = new THREE.FogExp2(0x03010C, 0.075);
        setFloor(new THREE.MeshStandardMaterial({ color: 0x060010, roughness: 0.04, metalness: 0.95 }));
        renderer.toneMappingExposure = 1.4;
      }
    }
  ];

  function injectMaterials() {
    car.traverse(n => {
      if (!n.isMesh) return;
      const r = n.userData.role;
      if      (r === 'body'  || r === 'cabin') n.material = (r === 'cabin') ? mCabin : mBody;
      else if (r === 'wheel' || r === 'rim')   n.material = mWheel;
      else if (r === 'glass')                  n.material = mGlass;
      else if (r === 'head')                   n.material = mHead;
      else if (r === 'tail')                   n.material = mTail;
    });
  }

  let activeStyle = 0;
  function applyStyle(idx) {
    activeStyle = idx;
    STYLES[idx].apply();
    injectMaterials();

    // CSS class
    wrap.className = 'viewer-wrap s-' + STYLES[idx].id;
    // Badge
    const badge = document.getElementById('hud-badge');
    badge.textContent = STYLES[idx].badge;
    badge.style.color = STYLES[idx].badgeColor;
    badge.style.borderColor = STYLES[idx].badgeColor;
    // Buttons
    document.querySelectorAll('.sw-btn').forEach((b, i) => b.classList.toggle('active', i === idx));
  }

  // ── Init ─────────────────────────────────────────────────────────
  STYLES[0].apply();   // set initial material refs
  buildCar();          // build geometry with those materials
  applyStyle(0);       // reapply (sets scene + traverses)

  // ── Switcher clicks ───────────────────────────────────────────────
  document.querySelectorAll('.sw-btn').forEach(btn => {
    btn.addEventListener('click', () => applyStyle(+btn.dataset.idx));
  });

  // ── Mouse / touch drag rotation ───────────────────────────────────
  let dragging = false, prevX = 0;
  let targetY = 0, curY = 0;
  let autoRot = true, autoTimer;

  function startDrag(x) { dragging = true; prevX = x; autoRot = false; clearTimeout(autoTimer); }
  function moveDrag(x)  { if (!dragging) return; targetY += (x - prevX) * 0.013; prevX = x; }
  function endDrag()    { dragging = false; autoTimer = setTimeout(() => autoRot = true, 2500); }

  canvas.addEventListener('mousedown',  e => startDrag(e.clientX));
  canvas.addEventListener('touchstart', e => startDrag(e.touches[0].clientX), {passive:true});
  window.addEventListener('mousemove',  e => moveDrag(e.clientX));
  window.addEventListener('touchmove',  e => moveDrag(e.touches[0].clientX), {passive:true});
  window.addEventListener('mouseup',    endDrag);
  window.addEventListener('touchend',   endDrag);

  // ── Render loop ────────────────────────────────────────────────────
  const clock = new THREE.Clock();
  let pulse = 0;

  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    if (autoRot) targetY += 0.0038;
    curY += (targetY - curY) * 0.07;
    car.rotation.y = curY;

    // NFS underglow pulse
    if (activeStyle === 2) {
      pulse = Math.sin(t * 2.6) * 0.5 + 0.5;
      nUnder.intensity = 5.0 + pulse * 2.5;
      nStrip.intensity = 8.0 + pulse * 4.0;
    }
    // Burnout emissive flicker
    if (activeStyle === 1 && mTail) {
      mTail.emissiveIntensity = 4.5 + Math.random() * 1.2;
    }

    renderer.render(scene, camera);
  }
  animate();
})();

// ══════ GALLERY DATA ═════════════════════════════════════════════════════
const FLEET = [
  { make:'Toyota',     model:'AE86 Trueno',       year:'86', hp:'128hp', drive:'FR', style:'Initial D', sc:'#F0A050', bg:'#1A1200' },
  { make:'Mazda',      model:'RX-7 FD3S',          year:'93', hp:'255hp', drive:'FR', style:'Burnout',   sc:'#FF4400', bg:'#180800' },
  { make:'Nissan',     model:'Skyline GT-R R34',   year:'99', hp:'276hp', drive:'AWD',style:'NFS',       sc:'#AA00FF', bg:'#0E0022' },
  { make:'Mitsubishi', model:'Lancer Evo VI',      year:'99', hp:'280hp', drive:'AWD',style:'Initial D', sc:'#F0A050', bg:'#081022' },
  { make:'Subaru',     model:'Impreza WRX STi',    year:'01', hp:'280hp', drive:'AWD',style:'Burnout',   sc:'#FF4400', bg:'#001230' },
  { make:'Honda',      model:'NSX Type-R',          year:'92', hp:'270hp', drive:'MR', style:'NFS',       sc:'#AA00FF', bg:'#120020' },
  { make:'Toyota',     model:'Supra MK4',           year:'94', hp:'320hp', drive:'FR', style:'Burnout',   sc:'#FF4400', bg:'#150A00' },
  { make:'Mazda',      model:'MX-5 NA',             year:'90', hp:'116hp', drive:'FR', style:'Initial D', sc:'#F0A050', bg:'#001A0A' },
];

const grid = document.getElementById('car-grid');
// Built with textContent / CSSOM (no innerHTML) so data can never inject markup.
function el(className, text, style) {
  const node = document.createElement('div');
  node.className = className;
  if (text != null) node.textContent = text;
  if (style) Object.assign(node.style, style);
  return node;
}

FLEET.forEach(c => {
  const card  = el('car-card');
  const thumb = el('car-thumb');
  thumb.append(
    el('car-thumb-bg', null, { background: `linear-gradient(135deg,${c.bg} 0%,#0A0A1A 60%,${c.bg}66 100%)` }),
    el('car-thumb-mark', c.model.split(' ').slice(-1)[0].toUpperCase(), { color: c.sc }),
    el('car-thumb-bar', null, { background: c.sc }),
    el('car-thumb-year', `'${c.year} · ${c.drive}`, { color: `${c.sc}99` }),
  );
  const info = el('car-info');
  info.append(
    el('car-make', c.make, { color: c.sc }),
    el('car-model', c.model),
    el('car-spec', `${c.year} · ${c.hp}`),
    el('car-style-chip', c.style, { color: c.sc, borderColor: `${c.sc}44` }),
  );
  card.append(thumb, info);
  grid.appendChild(card);
});

// ══════ CTA HANDLER ════════════════════════════════════════════════════════
document.querySelector('.cta-form').addEventListener('submit', handleWaitlist);
function handleWaitlist(e) {
  e.preventDefault();
  const btn = e.target.querySelector('.cta-submit');
  const input = e.target.querySelector('.cta-input');
  btn.textContent = 'You\'re on the list ✓';
  btn.style.background = '#1A6644';
  input.disabled = btn.disabled = true;
}
