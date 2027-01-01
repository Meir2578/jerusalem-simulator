import * as THREE from 'three';

const TEAL = '#2f9d94';
const TEAL_D = '#23736d';
const AMBER = '#f0b24a';

function agentMesh(uniform, isPlayer) {
  const g = new THREE.Group();
  const mat = (c) => new THREE.MeshLambertMaterial({ color: c });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.7, 0.34), mat(uniform));
  torso.position.y = 1.18;
  g.add(torso);

  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.44, 0.38), mat(AMBER));
  vest.position.y = 1.26;
  g.add(vest);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.36), mat('#2b3a3d'));
  belt.position.y = 0.86;
  g.add(belt);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mat('#d8b08c'));
  head.position.y = 1.66;
  g.add(head);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.11, 8), mat('#eef2ee'));
  cap.position.y = 1.79;
  g.add(cap);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.178, 0.178, 0.035, 8), mat(AMBER));
  band.position.y = 1.74;
  g.add(band);

  const legs = [];
  for (const sx of [-0.15, 0.15]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.78, 0.2), mat('#33404a'));
    leg.position.set(sx, 0.39, 0);
    leg.geometry.translate(0, -0.39, 0);
    leg.position.y = 0.78;
    g.add(leg);
    legs.push(leg);
  }
  const arms = [];
  for (const sx of [-0.38, 0.38]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.6, 0.17), mat(uniform));
    arm.position.set(sx, 1.42, 0);
    arm.geometry.translate(0, -0.3, 0);
    arm.position.y = 1.42;
    g.add(arm);
    arms.push(arm);
  }
  const radio = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.07), mat('#2b3a3d'));
  radio.position.set(0.24, 1.44, 0.2);
  g.add(radio);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.55, 12),
    new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.22, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  g.add(shadow);

  if (isPlayer) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.78, 1.02, 20),
      new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    g.add(ring);
  }

  g.userData = { legs, arms, phase: 0 };
  return g;
}

export class Player {
  constructor(scene, spawn, colliders, bounds) {
    this.mesh = agentMesh(TEAL, true);
    this.mesh.position.set(spawn.x, 0, spawn.z);
    scene.add(this.mesh);
    this.x = spawn.x;
    this.z = spawn.z;
    this.yaw = spawn.yaw || 0;
    this.speed = 0;
    this.colliders = colliders;
    this.bounds = bounds;
    this.formation = 'line';

    // 4 collègues de l'unité
    this.unit = [];
    for (let i = 0; i < 4; i++) {
      const m = agentMesh(i % 2 ? TEAL_D : TEAL);
      m.position.set(spawn.x - 2 - i, 0, spawn.z + (i - 1.5) * 1.2);
      scene.add(m);
      this.unit.push({ mesh: m, x: m.position.x, z: m.position.z, yaw: 0, off: new THREE.Vector3() });
    }
  }

  get position() { return { x: this.x, z: this.z }; }

  setFormation(f) {
    this.formation = f;
    const offsets = {
      line: [[-4.2, 2.6], [-1.4, 2.6], [1.4, 2.6], [4.2, 2.6]],
      cordon: [[-3.2, 1.4], [3.2, 1.4], [-4.4, -1.6], [4.4, -1.6]],
      retreat: [[-1.6, -4.2], [1.6, -4.2], [-3.4, -6.2], [3.4, -6.2]]
    }[f] || [];
    offsets.forEach((o, i) => { if (this.unit[i]) this.unit[i].off.set(o[0], 0, o[1]); });
  }

  update(dt, move, camYaw) {
    // move: {x, z} normalisé dans l'espace caméra
    const len = Math.hypot(move.x, move.z);
    const target = len > 0.05 ? 5.4 : 0;
    this.speed += (target - this.speed) * Math.min(1, dt * 9);

    if (len > 0.05) {
      const sin = Math.sin(camYaw), cos = Math.cos(camYaw);
      const dx = move.x * cos + move.z * sin;
      const dz = -move.x * sin + move.z * cos;
      const dl = Math.hypot(dx, dz) || 1;
      this.x += (dx / dl) * this.speed * dt;
      this.z += (dz / dl) * this.speed * dt;
      const want = Math.atan2(dx, dz);
      let diff = want - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * 12);
    }

    // bornes + collisions simples avec les immeubles
    const b = this.bounds;
    this.x = Math.max(b.minX, Math.min(b.maxX, this.x));
    this.z = Math.max(b.minZ, Math.min(b.maxZ, this.z));
    for (const c of this.colliders) {
      if (this.x > c.minX - 0.5 && this.x < c.maxX + 0.5 && this.z > c.minZ - 0.5 && this.z < c.maxZ + 0.5) {
        const dxl = Math.abs(this.x - (c.minX - 0.5));
        const dxr = Math.abs(c.maxX + 0.5 - this.x);
        const dzt = Math.abs(this.z - (c.minZ - 0.5));
        const dzb = Math.abs(c.maxZ + 0.5 - this.z);
        const m = Math.min(dxl, dxr, dzt, dzb);
        if (m === dxl) this.x = c.minX - 0.5;
        else if (m === dxr) this.x = c.maxX + 0.5;
        else if (m === dzt) this.z = c.minZ - 0.5;
        else this.z = c.maxZ + 0.5;
      }
    }

    const ud = this.mesh.userData;
    this.mesh.position.set(this.x, 0, this.z);
    this.mesh.rotation.y = this.yaw;
    ud.phase += dt * this.speed * 1.7;
    const sw = Math.sin(ud.phase) * Math.min(1, this.speed / 4) * 0.55;
    ud.legs[0].rotation.x = sw;
    ud.legs[1].rotation.x = -sw;
    ud.arms[0].rotation.x = -sw * 0.7;
    ud.arms[1].rotation.x = sw * 0.7;

    // collègues : rejoignent leur place dans la formation
    const sinY = Math.sin(this.yaw), cosY = Math.cos(this.yaw);
    this.unit.forEach((u, i) => {
      const tx = this.x + u.off.x * cosY + u.off.z * sinY;
      const tz = this.z - u.off.x * sinY + u.off.z * cosY;
      const dx = tx - u.x, dz = tz - u.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.25) {
        const sp = Math.min(9, d * 2.6);
        u.x += (dx / d) * sp * dt;
        u.z += (dz / d) * sp * dt;
        u.yaw = Math.atan2(dx, dz);
        u.mesh.userData.phase += dt * sp * 1.6;
      }
      const uu = u.mesh.userData;
      const sw2 = Math.sin(uu.phase) * Math.min(1, d / 3) * 0.5;
      uu.legs[0].rotation.x = sw2;
      uu.legs[1].rotation.x = -sw2;
      uu.arms[0].rotation.x = -sw2 * 0.7;
      uu.arms[1].rotation.x = sw2 * 0.7;
      u.mesh.position.set(u.x, 0, u.z);
      u.mesh.rotation.y = u.yaw;
    });
  }
}
