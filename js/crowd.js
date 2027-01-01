import * as THREE from 'three';
import { t } from './i18n.js';

const PALETTE = ['#c9d3d8', '#8d6f5a', '#4f6b7a', '#b8865f', '#6f7f5a', '#a35d5d',
  '#d6c9a8', '#5c5f70', '#7a8b6a', '#b0a08a', '#9a7f9c', '#c08a5a'];
const PED_COUNT = 250;
const MAX_MEMBERS = 42;
const LEGS = ['#33404a', '#4a4a52', '#5a4a3a', '#3d4a3a'];
const SKIN = ['#d8b08c', '#c99a72', '#a87c58', '#e2c4a4', '#8d6446'];

const rand = (a, b) => a + Math.random() * (b - a);

// zones où les piétons marchent
function randomWalkPoint() {
  const r = Math.random();
  // trottoirs d'abord : c'est là que marche une vraie foule
  if (r < 0.44) return { x: rand(-120, 120), z: Math.random() > 0.5 ? rand(9, 13.4) : rand(-13.4, -9) };
  if (r < 0.68) return { x: rand(-120, 120), z: rand(-8.5, 8.5) };         // chaussée / tram
  if (r < 0.88) return { x: rand(-68, -18), z: rand(15, 30) };             // marché
  return { x: rand(37, 50), z: rand(-38, 38) };                            // rue transversale
}

export class Crowd {
  constructor(scene, anchors) {
    this.anchors = anchors;
    this.waves = [];
    this.nextId = 1;
    this.spawnTimer = 4;
    this.elapsed = 0;

    const legGeo = new THREE.CylinderGeometry(0.12, 0.15, 0.76, 5);
    legGeo.translate(0, 0.38, 0);
    const torsoGeo = new THREE.CylinderGeometry(0.15, 0.19, 0.86, 5);
    torsoGeo.translate(0, 1.18, 0);
    const headGeo = new THREE.SphereGeometry(0.14, 6, 5);
    headGeo.translate(0, 1.73, 0);
    const mat = new THREE.MeshLambertMaterial({});
    this.legs = new THREE.InstancedMesh(legGeo, mat, PED_COUNT);
    this.bodies = new THREE.InstancedMesh(torsoGeo, mat, PED_COUNT);
    this.heads = new THREE.InstancedMesh(headGeo, mat, PED_COUNT);
    for (const m of [this.legs, this.bodies, this.heads]) {
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
      scene.add(m);
    }

    this.peds = [];
    const col = new THREE.Color();
    for (let i = 0; i < PED_COUNT; i++) {
      const p = randomWalkPoint();
      const ped = {
        x: p.x, z: p.z,
        tx: 0, tz: 0,
        speed: rand(0.85, 1.7),
        phase: Math.random() * Math.PI * 2,
        yaw: Math.random() * Math.PI * 2,
        scale: rand(0.9, 1.08),
        wave: null,
        scatter: 0,
        retarget: 0
      };
      this.pickTarget(ped);
      this.peds.push(ped);
      col.set(PALETTE[Math.floor(Math.random() * PALETTE.length)]);
      this.bodies.setColorAt(i, col);
      col.set(LEGS[Math.floor(Math.random() * LEGS.length)]);
      this.legs.setColorAt(i, col);
      col.set(SKIN[Math.floor(Math.random() * SKIN.length)]);
      this.heads.setColorAt(i, col);
    }
    for (const m of [this.legs, this.bodies, this.heads]) m.instanceColor.needsUpdate = true;

    this._m = new THREE.Matrix4();
    this._q = new THREE.Quaternion();
    this._v = new THREE.Vector3();
    this._s = new THREE.Vector3(1, 1, 1);
    this._up = new THREE.Vector3(0, 1, 0);
    this.free = this.peds;
  }

  pickTarget(ped) {
    const p = randomWalkPoint();
    ped.tx = p.x; ped.tz = p.z;
    ped.retarget = rand(6, 16);
  }

  spawnWave(anchor) {
    const wave = {
      id: this.nextId++,
      key: anchor.key,
      x: anchor.x + rand(-2, 2),
      z: anchor.z + rand(-2, 2),
      radius: rand(4.2, 5.8),
      tension: rand(12, 26),
      members: [],
      size: 0,
      age: 0,
      born: this.elapsed,
      containT: 0, talkT: 0, disperseT: 0,
      resolved: false, incident: false, dead: false,
      growT: 0,
      ring: null
    };
    // recrute les piétons les plus proches
    const near = this.peds
      .filter((p) => !p.wave)
      .sort((a, b) => ((a.x - wave.x) ** 2 + (a.z - wave.z) ** 2) - ((b.x - wave.x) ** 2 + (b.z - wave.z) ** 2))
      .slice(0, 16);
    for (const p of near) { p.wave = wave; wave.members.push(p); }
    wave.size = wave.members.length;

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(wave.radius - 0.5, wave.radius, 32),
      new THREE.MeshBasicMaterial({ color: '#5ec27f', transparent: true, opacity: 0.5, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(wave.x, 0.12, wave.z);
    wave.ring = ring;
    this.bodies.parent.add(ring);
    this.waves.push(wave);
    return wave;
  }

  nearestWave(pos, maxDist = 28) {
    let best = null, bd = Infinity;
    for (const w of this.waves) {
      if (w.dead) continue;
      const d = Math.hypot(w.x - pos.x, w.z - pos.z);
      if (d < maxDist && d < bd) { bd = d; best = w; }
    }
    return best ? { wave: best, dist: bd } : null;
  }

  growWave(wave, n) {
    const free = this.peds.filter((p) => !p.wave);
    const near = free
      .sort((a, b) => ((a.x - wave.x) ** 2 + (a.z - wave.z) ** 2) - ((b.x - wave.x) ** 2 + (b.z - wave.z) ** 2))
      .slice(0, n);
    for (const p of near) { p.wave = wave; wave.members.push(p); }
    wave.size = wave.members.length;
  }

  releaseWave(wave, scatter) {
    for (const p of wave.members) {
      p.wave = null;
      if (scatter) {
        p.scatter = 2.5 + Math.random() * 2;
        const a = Math.atan2(p.z - wave.z, p.x - wave.x) + rand(-0.4, 0.4);
        p.tx = p.x + Math.cos(a) * 22;
        p.tz = p.z + Math.sin(a) * 22;
      } else {
        this.pickTarget(p);
      }
    }
    wave.members = [];
    wave.size = 0;
  }

  removeWave(wave) {
    wave.dead = true;
    if (wave.ring) {
      wave.ring.parent.remove(wave.ring);
      wave.ring.geometry.dispose();
      wave.ring.material.dispose();
      wave.ring = null;
    }
    const i = this.waves.indexOf(wave);
    if (i >= 0) this.waves.splice(i, 1);
  }

  update(dt, ctx) {
    this.elapsed += dt;
    const { player, formation, playerSpeed, spawnAllowed } = ctx;

    // --- apparitions ---
    if (spawnAllowed) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.waves.length < 4) {
        const busy = new Set(this.waves.map((w) => w.key));
        const pool = this.anchors.filter((a) => !busy.has(a.key));
        if (pool.length) {
          const a = pool[Math.floor(Math.random() * pool.length)];
          const w = this.spawnWave(a);
          if (ctx.onSpawn) ctx.onSpawn(w);
        }
        const pressure = Math.min(0.55, this.waves.length * 0.12);
        this.spawnTimer = this.waves.length < 2 ? rand(5, 8)
          : (this.waves.length >= 3 ? rand(22, 32) : rand(17, 26)) - pressure * 6;
      }
    }

    // --- logique des attroupements ---
    for (const w of this.waves.slice()) {
      w.age += dt;
      w.containT = Math.max(0, w.containT - dt);
      w.talkT = Math.max(0, w.talkT - dt);
      w.disperseT = Math.max(0, w.disperseT - dt);

      const dist = Math.hypot(w.x - player.x, w.z - player.z);
      const near = dist < 34;

      // croissance du groupe
      if (!w.containT && !w.resolved && !w.incident) {
        w.growT -= dt;
        const formGrow = near && formation === 'retreat' ? 2.6 : (near && formation === 'cordon' ? 0 : 0.7);
        if (w.growT <= 0 && w.size < MAX_MEMBERS) {
          if (formGrow > 0) this.growWave(w, Math.round(formGrow));
          w.growT = rand(2.5, 5);
        }
      }

      // tension
      let d = 0.28 + w.size * 0.022;
      if (w.containT > 0) d -= 1.35;
      if (w.talkT > 0) d -= 3.6;
      if (w.disperseT > 0) d -= 2.4;
      if (near) {
        if (formation === 'line') d += 0.45;
        else if (formation === 'cordon') d += 1.25;
        else if (formation === 'retreat') d -= 1.9;
      } else if (formation === 'retreat') {
        d -= 0.35;
      }
      if (w.incident) d = 6;
      w.tension = Math.max(0, Math.min(100, w.tension + d * dt));

      // couleurs de l'anneau
      if (w.ring) {
        const k = w.tension / 100;
        const c = new THREE.Color().setHSL(0.33 * (1 - k), 0.62, 0.5);
        w.ring.material.color.copy(c);
        w.ring.material.opacity = 0.28 + k * 0.4 + Math.sin(this.elapsed * 3) * 0.06;
      }

      // résolution / incident
      if (!w.resolved && !w.incident && w.tension <= 4 && w.age > 5) {
        w.resolved = true;
        w.doneAt = this.elapsed;
        this.releaseWave(w, false);
        if (ctx.onResolved) ctx.onResolved(w);
      }
      if (!w.incident && w.tension >= 100) {
        w.incident = true;
        w.doneAt = this.elapsed;
        this.releaseWave(w, true);
        if (ctx.onIncident) ctx.onIncident(w);
      }
      if ((w.resolved || w.incident) && this.elapsed - w.doneAt > 3) {
        this.removeWave(w);
      }
    }

    // --- piétons ---
    const m = this._m, q = this._q, v = this._v, s = this._s;
    for (let i = 0; i < this.peds.length; i++) {
      const p = this.peds[i];
      if (p.scatter > 0) {
        p.scatter -= dt;
        p.speed = 4.2;
      }
      if (p.wave && !p.wave.dead) {
        const w = p.wave;
        p.retarget -= dt;
        if (p.retarget <= 0) {
          const a = Math.random() * Math.PI * 2;
          const r = Math.sqrt(Math.random()) * (w.radius - 1.2);
          p.tx = w.x + Math.cos(a) * r;
          p.tz = w.z + Math.sin(a) * r;
          p.retarget = rand(1.2, 3.2);
        }
        const dw = Math.hypot(w.x - p.x, w.z - p.z);
        p.speed = w.incident ? 4.4 : (w.containT > 0 ? 0.7 : (dw > w.radius ? 2.2 : 1.05));
      } else if (p.scatter <= 0) {
        p.retarget -= dt;
        if (p.retarget <= 0) this.pickTarget(p);
        if (p.speed > 2) p.speed = rand(0.85, 1.7);
      }

      const dx = p.tx - p.x, dz = p.tz - p.z;
      const dl = Math.hypot(dx, dz);
      if (dl > 0.35) {
        const sp = Math.min(p.speed, dl / dt * 0.9);
        p.x += (dx / dl) * sp * dt;
        p.z += (dz / dl) * sp * dt;
        p.yaw = Math.atan2(dx, dz);
        p.phase += dt * sp * 5.2;
      }
      p.x = Math.max(-145, Math.min(145, p.x));
      p.z = Math.max(-48, Math.min(48, p.z));

      const bob = Math.abs(Math.sin(p.phase)) * 0.05;
      v.set(p.x, bob, p.z);
      q.setFromAxisAngle(this._up, p.yaw);
      s.set(p.scale, p.scale, p.scale);
      m.compose(v, q, s);
      this.bodies.setMatrixAt(i, m);
      this.legs.setMatrixAt(i, m);
      this.heads.setMatrixAt(i, m);
    }
    this.bodies.instanceMatrix.needsUpdate = true;
    this.legs.instanceMatrix.needsUpdate = true;
    this.heads.instanceMatrix.needsUpdate = true;
  }
}
