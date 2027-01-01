import * as THREE from 'three';

// ---------- textures procédurales (aucune image externe) ----------
function cv(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return { c, x: c.getContext('2d') };
}

function facadeTexture(base, shade) {
  const { c, x } = cv(128);
  x.fillStyle = base;
  x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 220; i++) {
    x.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(90,74,50,.06)';
    x.fillRect(Math.random() * 128, Math.random() * 128, 14, 8);
  }
  x.strokeStyle = 'rgba(120,104,80,.28)';
  x.lineWidth = 1;
  for (let y = 0; y < 128; y += 21) {
    x.beginPath(); x.moveTo(0, y + 0.5); x.lineTo(128, y + 0.5); x.stroke();
    const off = (y / 21) % 2 ? 16 : 0;
    for (let px = off; px < 128; px += 32) {
      x.beginPath(); x.moveTo(px + 0.5, y); x.lineTo(px + 0.5, y + 21); x.stroke();
    }
  }
  x.fillStyle = 'rgba(60,58,52,.9)';
  x.fillRect(44, 34, 40, 52);
  x.fillStyle = shade;
  x.fillRect(47, 37, 34, 46);
  x.fillStyle = 'rgba(255,255,255,.18)';
  x.fillRect(47, 37, 34, 12);
  x.strokeStyle = 'rgba(255,255,255,.55)';
  x.lineWidth = 2;
  x.strokeRect(46, 36, 36, 48);
  x.fillStyle = 'rgba(0,0,0,.22)';
  x.fillRect(43, 86, 42, 4);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function noiseTexture(base, spec, dots) {
  const { c, x } = cv(64);
  x.fillStyle = base; x.fillRect(0, 0, 64, 64);
  for (let i = 0; i < dots; i++) {
    x.fillStyle = spec;
    x.globalAlpha = 0.25 + Math.random() * 0.4;
    const s = 1 + Math.random() * 2;
    x.fillRect(Math.random() * 64, Math.random() * 64, s, s);
  }
  x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function signTexture(text, bg, fg) {
  const { c, x } = cv(256);
  x.fillStyle = bg; x.fillRect(0, 0, 256, 128);
  x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, 108, 256, 20);
  x.fillStyle = fg;
  x.direction = 'rtl';
  x.font = 'bold 52px "Segoe UI", Arial, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 128, 60, 232);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function skyTexture() {
  const { c, x } = cv(256);
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#7fa8cb');
  g.addColorStop(0.42, '#c8d6de');
  g.addColorStop(0.7, '#f2dfc4');
  g.addColorStop(1, '#e9d0aa');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------- géographie du prototype ----------
export const ANCHORS = [
  { key: 'loc_jaffa', x: -52, z: 4 },
  { key: 'loc_mahane', x: -44, z: 22 },
  { key: 'loc_zion', x: 14, z: -6 },
  { key: 'loc_gate', x: 104, z: 6 },
  { key: 'loc_tram', x: 4, z: -11 },
  { key: 'loc_street', x: 56, z: -3 },
  { key: 'loc_wall', x: 44, z: -32 }
];
export const SPAWN = { x: -30, z: 5, yaw: Math.PI / 2 };
export const BOUNDS = { minX: -136, maxX: 122, minZ: -43, maxZ: 43 };

const STONE = ['#e6d9ba', '#ddcba6', '#efe1c3', '#d7c5a0', '#e2d2ac'];
const SIGNS = [
  ['קפה רימון', '#1f3a3a', '#f4e2b8'],
  ['פלאפל אור', '#3a2320', '#f7d79b'],
  ['מכולת השכונה', '#22333f', '#e8f0ea'],
  ['ספרים הדר', '#2c2a3d', '#e9dff0'],
  ['מאפיית הבוקר', '#3d3126', '#fbe9c8'],
  ['תבלינים שוק', '#2f3b26', '#e7f0c8']
];

export function buildWorld(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const colliders = [];
  const addCollider = (x, z, w, d) => colliders.push({
    minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2
  });
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const V = new THREE.Vector3();
  const S = new THREE.Vector3();
  const inst = (geo, mat, list) => {
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((it, i) => {
      V.set(it[0], it[1], it[2]);
      Q.setFromEuler(new THREE.Euler(0, it[4] || 0, 0));
      S.set(it[3] ? it[3][0] : 1, it[3] ? it[3][1] : 1, it[3] ? it[3][2] : 1);
      M.compose(V, Q, S);
      m.setMatrixAt(i, M);
    });
    m.instanceMatrix.needsUpdate = true;
    root.add(m);
    return m;
  };

  // ciel + lumières
  root.add(new THREE.Mesh(
    new THREE.SphereGeometry(430, 24, 12),
    new THREE.MeshBasicMaterial({ map: skyTexture(), side: THREE.BackSide, depthWrite: false, fog: false })
  ));
  scene.fog = new THREE.Fog('#e6d6ba', 80, 250);
  root.add(new THREE.HemisphereLight('#d5e8f2', '#94815f', 1.15));
  const sun = new THREE.DirectionalLight('#ffe9c6', 1.25);
  sun.position.set(-70, 90, 50);
  root.add(sun);
  root.add(new THREE.AmbientLight('#ffffff', 0.26));

  // sol
  const groundTex = noiseTexture('#cdbd97', 'rgba(150,132,98,.9)', 900);
  groundTex.repeat.set(70, 70);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(430, 430), new THREE.MeshLambertMaterial({ map: groundTex }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  root.add(ground);

  // chaussée rue Jaffa (axe X) + rue transversale
  const asphalt = noiseTexture('#4d4d52', 'rgba(125,125,132,.7)', 700);
  asphalt.repeat.set(42, 2);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(300, 16), new THREE.MeshLambertMaterial({ map: asphalt }));
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.01;
  root.add(road);

  const asphalt2 = asphalt.clone(); asphalt2.repeat.set(6, 12); asphalt2.needsUpdate = true;
  const road2 = new THREE.Mesh(new THREE.PlaneGeometry(12, 88), new THREE.MeshLambertMaterial({ map: asphalt2 }));
  road2.rotation.x = -Math.PI / 2;
  road2.position.set(44, 0.012, 0);
  root.add(road2);

  // trottoirs
  const kerbMat = new THREE.MeshLambertMaterial({ color: '#d5c9ac' });
  for (const z of [-10.6, 10.6]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(300, 0.28, 6.4), kerbMat);
    sw.position.set(0, 0.14, z);
    root.add(sw);
  }
  for (const x of [36.6, 51.4]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(6, 0.28, 88), kerbMat);
    sw.position.set(x, 0.14, 0);
    root.add(sw);
  }

  // voie du tram
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(300, 6.4), new THREE.MeshLambertMaterial({ color: '#5a5a60' }));
  bed.rotation.x = -Math.PI / 2; bed.position.y = 0.02;
  root.add(bed);
  const railMat = new THREE.MeshLambertMaterial({ color: '#c2c5cb' });
  inst(new THREE.BoxGeometry(300, 0.1, 0.12), railMat, [[0, 0.07, -3.05], [0, 0.07, -1.35], [0, 0.07, 1.35], [0, 0.07, 3.05]]);
  const dashList = [];
  for (const z of [-6.4, 6.4]) for (let i = 0; i < 40; i++) dashList.push([-150 + i * 7.6, 0.04, z]);
  inst(new THREE.BoxGeometry(3, 0.02, 0.16), new THREE.MeshLambertMaterial({ color: '#e8e6df' }), dashList);

  // ---------- immeubles en pierre ----------
  const facadeTex = [0, 1, 2, 3].map((i) => facadeTexture(STONE[i], i % 2 ? '#3c4c54' : '#48565e'));
  const cornices = [];
  const signs = [];
  const buildSide = (zSign) => {
    let x = -146;
    while (x < 118) {
      if (x > 30 && x < 58) { x += 28; continue; }
      if (zSign > 0 && x > -72 && x < -16) { x += 8; continue; }
      const w = 12 + Math.random() * 14;
      const h = 10 + Math.random() * 13;
      const d = 12 + Math.random() * 8;
      const tex = facadeTex[Math.floor(Math.random() * facadeTex.length)].clone();
      tex.needsUpdate = true;
      tex.repeat.set(Math.max(2, Math.round(w / 3.6)), Math.max(2, Math.round(h / 3.6)));
      const mat = new THREE.MeshLambertMaterial({ map: tex, color: STONE[Math.floor(Math.random() * STONE.length)] });
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      const cz = zSign * (14 + d / 2);
      b.position.set(x + w / 2, h / 2, cz);
      root.add(b);
      addCollider(x + w / 2, cz, w, d);
      cornices.push([x + w / 2, h + 0.2, cz, [w + 0.6, 0.5, d + 0.6]]);
      if (Math.random() > 0.4) {
        signs.push([x + w / 2, 3.5, cz - zSign * (d / 2 + 0.08), zSign]);
      }
      x += w + 1.5 + Math.random() * 3;
    }
  };
  buildSide(-1);
  buildSide(1);
  inst(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: '#f0e5c9' }), cornices);
  for (const [sx, sy, sz, zSign] of signs) {
    const s = SIGNS[Math.floor(Math.random() * SIGNS.length)];
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 2.2),
      new THREE.MeshBasicMaterial({ map: signTexture(s[0], s[1], s[2]) })
    );
    sign.position.set(sx, sy, sz);
    if (zSign > 0) sign.rotation.y = Math.PI;
    root.add(sign);
  }

  // ---------- Mahane Yehuda ----------
  const stalls = [], awnings = [], posts = [], crates = [];
  const stallColors = ['#b8452f', '#2f6d4f', '#c58a2a', '#2c4a6e'];
  for (let i = 0; i < 10; i++) {
    const sx = -66 + (i % 5) * 9;
    const sz = 18 + Math.floor(i / 5) * 9;
    stalls.push([sx, 0.55, sz]);
    awnings.push([sx, 2.9, sz, [1, 1, 1], 0]);
    for (const px of [-2, 0, 2]) posts.push([sx + px, 1.45, sz + 1.6]);
    for (let k = 0; k < 3; k++) crates.push([sx - 1.4 + k * 1.4, 1.35, sz + 0.2]);
    addCollider(sx, sz, 5.4, 3.2);
  }
  inst(new THREE.BoxGeometry(5.4, 1.1, 3.2), new THREE.MeshLambertMaterial({ color: '#8a7a5c' }), stalls);
  inst(new THREE.BoxGeometry(6, 0.16, 3.8), new THREE.MeshLambertMaterial({ color: '#b8452f' }), awnings.slice(0, 5));
  inst(new THREE.BoxGeometry(6, 0.16, 3.8), new THREE.MeshLambertMaterial({ color: '#2f6d4f' }), awnings.slice(5));
  inst(new THREE.CylinderGeometry(0.07, 0.07, 2.9, 5), new THREE.MeshLambertMaterial({ color: '#5d5342' }), posts);
  inst(new THREE.BoxGeometry(1, 0.5, 0.9), new THREE.MeshLambertMaterial({ color: '#d8622f' }), crates.filter((_, i) => i % 3 === 0));
  inst(new THREE.BoxGeometry(1, 0.5, 0.9), new THREE.MeshLambertMaterial({ color: '#c9b23a' }), crates.filter((_, i) => i % 3 === 1));
  inst(new THREE.BoxGeometry(1, 0.5, 0.9), new THREE.MeshLambertMaterial({ color: '#4f8a3c' }), crates.filter((_, i) => i % 3 === 2));

  // ---------- arrière-plan : deuxième rideau d'immeubles ----------
  const back = [];
  for (let i = 0; i < 34; i++) {
    const w = 10 + Math.random() * 16, h = 8 + Math.random() * 18, d = 10 + Math.random() * 14;
    const bx = -150 + i * 9.4 + Math.random() * 5;
    const bz = (i % 2 ? 1 : -1) * (52 + Math.random() * 16);
    back.push([bx, h / 2, bz, [w, h, d]]);
  }
  inst(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: '#d9c8a6' }), back);

  // ---------- remparts, porte de ville, silhouette ----------
  const wallMat = new THREE.MeshLambertMaterial({ color: '#d3c096' });
  // rempart nord
  const wall = new THREE.Mesh(new THREE.BoxGeometry(320, 14, 6), wallMat);
  wall.position.set(0, 7, -48);
  root.add(wall);
  const merlons = [];
  for (let i = 0; i < 54; i++) merlons.push([-159 + i * 6, 15, -48]);
  inst(new THREE.BoxGeometry(3, 2.2, 3), wallMat, merlons);
  for (const tx of [-96, -20, 62]) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(15, 20, 15), wallMat);
    tower.position.set(tx, 10, -48);
    root.add(tower);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(16.5, 1.2, 16.5), new THREE.MeshLambertMaterial({ color: '#e2d2ab' }));
    cap.position.set(tx, 20.4, -48);
    root.add(cap);
  }
  // porte monumentale à l'est : deux pans de mur + deux tours + arche au-dessus de la rue
  const gateX = 128;
  for (const [z0, z1] of [[-48, -14], [14, 46]]) {
    const len = z1 - z0;
    const pane = new THREE.Mesh(new THREE.BoxGeometry(7, 16, len), wallMat);
    pane.position.set(gateX, 8, (z0 + z1) / 2);
    root.add(pane);
    const ml = [];
    for (let i = 0; i < Math.floor(len / 6); i++) ml.push([gateX, 17, z0 + 3 + i * 6]);
    inst(new THREE.BoxGeometry(3, 2.2, 3), wallMat, ml);
  }
  for (const tz of [-13, 13]) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(11, 21, 11), wallMat);
    tower.position.set(gateX, 10.5, tz);
    root.add(tower);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(12.5, 1.2, 12.5), new THREE.MeshLambertMaterial({ color: '#e2d2ab' }));
    cap.position.set(gateX, 21.4, tz);
    root.add(cap);
  }
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(7.5, 4.5, 26), wallMat);
  archTop.position.set(gateX, 13.2, 0);
  root.add(archTop);
  const archBand = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1, 27), new THREE.MeshLambertMaterial({ color: '#e2d2ab' }));
  archBand.position.set(gateX, 10.6, 0);
  root.add(archBand);

  // dômes génériques + minaret au loin (derrière la porte et au nord)
  const domeMat = new THREE.MeshLambertMaterial({ color: '#dcb862' });
  const hill = new THREE.Mesh(new THREE.ConeGeometry(110, 30, 12), new THREE.MeshLambertMaterial({ color: '#c0ad84' }));
  hill.position.set(60, -6, -125);
  root.add(hill);
  const domes = [[168, 20, -48, 9], [192, 17, -22, 7], [-34, 16, -100, 8]];
  for (const [dx, dy, dz, r] of domes) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r, 8, 8), wallMat);
    base.position.set(dx, dy - 5, dz);
    root.add(base);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
    dome.position.set(dx, dy - 1, dz);
    root.add(dome);
  }
  const minaret = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.1, 26, 6), wallMat);
  minaret.position.set(196, 13, -62);
  root.add(minaret);
  const minaretTop = new THREE.Mesh(new THREE.ConeGeometry(2.3, 4.5, 6), domeMat);
  minaretTop.position.set(196, 28, -62);
  root.add(minaretTop);

  // ---------- arbres, lampadaires, abri du tram ----------
  const trunks = [], crowns = [], poles = [], bulbs = [];
  for (let i = 0; i < 30; i++) {
    const side = i % 2 ? 1 : -1;
    const tx = -138 + i * 9.6 + Math.random() * 3;
    const tz = side * 12.6;
    trunks.push([tx, 1, tz]);
    crowns.push([tx, 4.2, tz, [0.9 + Math.random() * 0.4, 0.85 + Math.random() * 0.5, 0.9 + Math.random() * 0.4]]);
  }
  inst(new THREE.CylinderGeometry(0.18, 0.24, 2, 5), new THREE.MeshLambertMaterial({ color: '#6b5236' }), trunks);
  inst(new THREE.ConeGeometry(1.15, 5.2, 6), new THREE.MeshLambertMaterial({ color: '#406e4b' }), crowns);
  for (let i = 0; i < 18; i++) {
    const lx = -132 + i * 15;
    const lz = i % 2 ? 11.6 : -11.6;
    poles.push([lx, 2.7, lz]);
    bulbs.push([lx, 5.5, lz]);
  }
  inst(new THREE.CylinderGeometry(0.09, 0.12, 5.4, 5), new THREE.MeshLambertMaterial({ color: '#3d4a44' }), poles);
  inst(new THREE.SphereGeometry(0.34, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffe9b0' }), bulbs);

  const shelter = new THREE.Group();
  const roof = new THREE.Mesh(new THREE.BoxGeometry(8, 0.2, 3), new THREE.MeshLambertMaterial({ color: '#8fa3a0' }));
  roof.position.y = 3;
  shelter.add(roof);
  for (const px of [-3.6, 3.6]) for (const pz of [-1.2, 1.2]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3, 5), new THREE.MeshLambertMaterial({ color: '#3d4a44' }));
    leg.position.set(px, 1.5, pz);
    shelter.add(leg);
  }
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 2.6),
    new THREE.MeshLambertMaterial({ color: '#cfe0dd', transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  panel.position.set(0, 1.7, -1.4);
  shelter.add(panel);
  shelter.position.set(4, 0.28, -11.6);
  root.add(shelter);

  // ---------- trams ----------
  const trams = [];
  const makeTram = (dir, z, startX) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(17, 2.9, 2.5), new THREE.MeshLambertMaterial({ color: '#e9eef0' }));
    body.position.y = 1.75;
    g.add(body);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(17.05, 0.55, 2.55), new THREE.MeshLambertMaterial({ color: '#2f9d94' }));
    stripe.position.y = 1.05;
    g.add(stripe);
    const win = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.95, 2.56), new THREE.MeshLambertMaterial({ color: '#2b3c44' }));
    win.position.y = 2.3;
    g.add(win);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 2.3), new THREE.MeshLambertMaterial({ color: '#cdd6d7' }));
    nose.position.set(dir > 0 ? 8.9 : -8.9, 1.5, 0);
    g.add(nose);
    const panto = new THREE.Mesh(new THREE.BoxGeometry(2, 0.12, 0.12), new THREE.MeshLambertMaterial({ color: '#5a5a5a' }));
    panto.position.set(0, 3.4, 0);
    g.add(panto);
    g.position.set(startX, 0.1, z);
    root.add(g);
    trams.push({ g, dir, x: startX, speed: dir > 0 ? 8.5 : 7.5 });
  };
  makeTram(1, -2.2, -18);
  makeTram(-1, 2.2, 86);

  function update(dt) {
    for (const tr of trams) {
      tr.x += tr.speed * tr.dir * dt;
      if (tr.dir > 0 && tr.x > 170) tr.x = -170;
      if (tr.dir < 0 && tr.x < -170) tr.x = 170;
      tr.g.position.x = tr.x;
    }
  }

  return { root, update, colliders, anchors: ANCHORS, bounds: BOUNDS, spawn: SPAWN };
}
