import * as THREE from 'three';
import { buildWorld } from './world.js';
import { Crowd } from './crowd.js';
import { Player } from './player.js';
import { t, setLang, detectLang, applyI18n } from './i18n.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#scene');
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

// ---------- rendu ----------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isTouch, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTouch ? 1.4 : 1.75));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 500);

const world = buildWorld(scene, renderer);
const crowd = new Crowd(scene, world.anchors);
const player = new Player(scene, world.spawn, world.colliders, world.bounds);
player.setFormation('line');

// ---------- état ----------
const state = {
  running: false,
  score: 0,
  best: Number(localStorage.getItem('jsim_best') || 0),
  elapsed: 0,
  camYaw: world.spawn.yaw,
  camPitch: 0.12,
  camDist: isTouch ? 8.4 : 7.6,
  formation: 'line',
  formCooldown: 0,
  cd: { disperse: 0, contain: 0, talk: 0 },
  fps: 60,
  quality: Math.min(window.devicePixelRatio || 1, isTouch ? 1.4 : 1.75),
  qualityT: 0,
  lastWave: null
};
const CD = { disperse: 14, contain: 11, talk: 16 };

// ---------- entrées ----------
const keys = new Set();
const touchMove = { x: 0, z: 0 };
let dragging = false, lastPtr = null;

addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  keys.add(k);
  if (!state.running) return;
  if (k === '1') order('disperse');
  if (k === '2') order('contain');
  if (k === '3') order('talk');
  if (k === '4') setFormation('line');
  if (k === '5') setFormation('cordon');
  if (k === '6') setFormation('retreat');
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());

canvas.addEventListener('mousedown', (e) => {
  if (!state.running || isTouch) return;
  if (document.pointerLockElement !== canvas) {
    const p = canvas.requestPointerLock?.();
    if (p && p.catch) p.catch(() => {});
    dragging = true;
    lastPtr = { x: e.clientX, y: e.clientY };
  }
});
addEventListener('mouseup', () => { dragging = false; lastPtr = null; });
addEventListener('mousemove', (e) => {
  if (!state.running) return;
  let dx = 0, dy = 0;
  if (document.pointerLockElement === canvas) { dx = e.movementX; dy = e.movementY; }
  else if (dragging && lastPtr) { dx = e.clientX - lastPtr.x; dy = e.clientY - lastPtr.y; lastPtr = { x: e.clientX, y: e.clientY }; }
  else return;
  state.camYaw -= dx * 0.0032;
  state.camPitch = Math.max(-0.32, Math.min(0.62, state.camPitch + dy * 0.0026));
});

// tactile : joystick + glisser pour regarder
const stick = $('#stick'), knob = $('#stickKnob');
let stickId = null, lookId = null, lookPrev = null;
if (isTouch) {
  stick.addEventListener('pointerdown', (e) => { stickId = e.pointerId; stick.setPointerCapture(e.pointerId); moveStick(e); });
  stick.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) moveStick(e); });
  const endStick = (e) => { if (e.pointerId === stickId) { stickId = null; touchMove.x = 0; touchMove.z = 0; knob.style.transform = 'translate(-50%,-50%)'; } };
  stick.addEventListener('pointerup', endStick);
  stick.addEventListener('pointercancel', endStick);

  canvas.addEventListener('pointerdown', (e) => { if (lookId === null) { lookId = e.pointerId; lookPrev = { x: e.clientX, y: e.clientY }; } });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== lookId || !lookPrev) return;
    state.camYaw -= (e.clientX - lookPrev.x) * 0.005;
    state.camPitch = Math.max(-0.32, Math.min(0.62, state.camPitch + (e.clientY - lookPrev.y) * 0.004));
    lookPrev = { x: e.clientX, y: e.clientY };
  });
  const endLook = (e) => { if (e.pointerId === lookId) { lookId = null; lookPrev = null; } };
  canvas.addEventListener('pointerup', endLook);
  canvas.addEventListener('pointercancel', endLook);
}
function moveStick(e) {
  const r = stick.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2);
  const l = Math.hypot(dx, dy);
  if (l > 1) { dx /= l; dy /= l; }
  touchMove.x = dx;
  touchMove.z = -dy;
  knob.style.transform = `translate(calc(-50% + ${dx * 34}px), calc(-50% + ${dy * 34}px))`;
}

// ---------- HUD ----------
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), 1700);
}

function setFormation(f) {
  if (!state.running || state.formCooldown > 0) return;
  state.formation = f;
  player.setFormation(f);
  state.formCooldown = 3.5;
  document.querySelectorAll('#formations button').forEach((b) => b.classList.toggle('on', b.dataset.formation === f));
  toast(`${t('msgFormation')} · ${t(f === 'line' ? 'formLine' : f === 'cordon' ? 'formCordon' : 'formRetreat')}`);
}

function order(type) {
  if (!state.running) return;
  if (state.cd[type] > 0) { toast(t('msgCooldown')); return; }
  const near = crowd.nearestWave(player.position, 30);
  if (!near) { toast(t('msgNoTarget')); return; }
  const w = near.wave;

  if (type === 'talk' && (near.dist > 12 || player.speed > 1.4)) { toast(t('msgTalkMove')); return; }

  if (type === 'disperse') {
    const n = Math.ceil(w.members.length * 0.55);
    for (let i = 0; i < n; i++) {
      const p = w.members[i];
      p.wave = null;
      p.scatter = 2.6;
      const a = Math.atan2(p.z - w.z, p.x - w.x) + (Math.random() - 0.5) * 0.5;
      p.tx = p.x + Math.cos(a) * 24;
      p.tz = p.z + Math.sin(a) * 24;
    }
    w.members = w.members.slice(n);
    w.size = w.members.length;
    w.tension = Math.min(100, w.tension + 6);
    w.disperseT = 7;
    toast(t('msgDisperse'));
  } else if (type === 'contain') {
    w.containT = 8;
    w.tension = Math.max(0, w.tension - 3);
    toast(t('msgContain'));
  } else if (type === 'talk') {
    w.talkT = 7;
    w.tension = Math.max(0, w.tension - 5);
    toast(t('msgTalk'));
  }
  state.cd[type] = CD[type];
}

document.querySelectorAll('#orders button').forEach((b) => {
  b.addEventListener('click', () => order(b.dataset.order));
});
document.querySelectorAll('#formations button').forEach((b) => {
  b.addEventListener('click', () => setFormation(b.dataset.formation));
});
document.querySelectorAll('#langs button').forEach((b) => {
  b.addEventListener('click', () => {
    setLang(b.dataset.lang);
    document.querySelectorAll('#langs button').forEach((x) => x.classList.toggle('on', x.dataset.lang === b.dataset.lang));
    renderHud(true);
  });
});

let hudT = 0;
function renderHud(force) {
  $('#score').textContent = Math.round(state.score);
  $('#best').textContent = Math.round(state.best);
  const m = Math.floor(state.elapsed / 60), s = Math.floor(state.elapsed % 60);
  $('#clock').textContent = `${m}:${String(s).padStart(2, '0')}`;

  const near = crowd.nearestWave(player.position, 60);
  const w = near ? near.wave : null;
  $('#targetName').textContent = w ? t(w.key) : '—';
  const fill = $('#tensionFill');
  const val = w ? Math.round(w.tension) : 0;
  fill.style.width = `${val}%`;
  fill.style.background = val > 70 ? 'var(--red)' : val > 40 ? 'var(--amber)' : 'var(--green)';
  $('#tensionVal').textContent = w ? `${val}` : '';

  const list = $('#waveList');
  const items = crowd.waves.map((x) => `<li class="${x.tension > 70 ? 'crit' : ''}"><span>${t(x.key)}</span><b>${Math.round(x.tension)}</b></li>`).join('');
  if (list.dataset.sig !== items) { list.innerHTML = items; list.dataset.sig = items; }

  for (const key of Object.keys(state.cd)) {
    const btn = document.querySelector(`#orders button[data-order="${key}"]`);
    if (!btn) continue;
    const pct = state.cd[key] > 0 ? (state.cd[key] / CD[key]) * 100 : 0;
    btn.querySelector('.cd').style.width = `${pct}%`;
    btn.classList.toggle('ready', state.cd[key] <= 0);
  }
  document.querySelectorAll('#formations button').forEach((b) => {
    b.classList.toggle('on', b.dataset.formation === state.formation);
  });
}

// ---------- boucle ----------
const clock = new THREE.Clock();
let camPos = new THREE.Vector3(player.x, 5, player.z + 8);

function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(clock.getDelta(), 0.05);
  state.fps = state.fps * 0.92 + (1 / Math.max(dt, 0.001)) * 0.08;

  if (state.running) {
    state.elapsed += dt;
    for (const k of Object.keys(state.cd)) state.cd[k] = Math.max(0, state.cd[k] - dt);
    state.formCooldown = Math.max(0, state.formCooldown - dt);

    let mx = 0, mz = 0;
    if (keys.has('z') || keys.has('w') || keys.has('arrowup')) mz -= 1;
    if (keys.has('s') || keys.has('arrowdown')) mz += 1;
    if (keys.has('q') || keys.has('a') || keys.has('arrowleft')) mx -= 1;
    if (keys.has('d') || keys.has('arrowright')) mx += 1;
    if (isTouch) { mx = touchMove.x; mz = touchMove.z; }
    player.update(dt, { x: mx, z: mz }, state.camYaw);

    crowd.update(dt, {
      player: player.position,
      formation: state.formation,
      playerSpeed: player.speed,
      spawnAllowed: true,
      onSpawn: (w) => toast(`${t('msgNew')} · ${t(w.key)}`),
      onResolved: () => { state.score += 150; toast(t('msgResolved')); },
      onIncident: () => {
        state.score = Math.max(0, state.score - 200);
        toast(t('msgIncident'));
        const f = $('#flash');
        f.classList.add('on');
        setTimeout(() => f.classList.remove('on'), 700);
      }
    });

    // score continu : plus la tension moyenne est basse, plus on marque
    if (crowd.waves.length) {
      let sum = 0;
      for (const w of crowd.waves) sum += w.tension;
      const avg = sum / crowd.waves.length;
      if (avg < 60) state.score += ((60 - avg) / 60) * 3.4 * dt;
    }
    if (state.score > state.best) {
      state.best = state.score;
      localStorage.setItem('jsim_best', String(Math.round(state.best)));
    }

    hudT -= dt;
    if (hudT <= 0) { renderHud(); hudT = 0.1; }
  }

  world.update(dt);

  // qualité adaptative : sur un téléphone qui rame, on baisse la résolution de rendu
  if (state.running && state.quality > 0.81) {
    state.qualityT += dt;
    if (state.qualityT > 3) {
      if (state.fps < 38) {
        state.quality = Math.max(0.8, state.quality - 0.25);
        renderer.setPixelRatio(state.quality);
        renderer.setSize(window.innerWidth, window.innerHeight, false);
      }
      state.qualityT = 0;
    }
  }

  // caméra troisième personne (elle ne rentre pas dans les immeubles)
  const cp = Math.cos(state.camPitch), sp = Math.sin(state.camPitch);
  const dirx = -Math.sin(state.camYaw) * cp, dirz = -Math.cos(state.camYaw) * cp;
  let t = 1;
  for (; t > 0.28; t -= 0.08) {
    const cx = player.x + dirx * state.camDist * t;
    const cz = player.z + dirz * state.camDist * t;
    let hit = false;
    for (const c of world.colliders) {
      if (cx > c.minX - 0.7 && cx < c.maxX + 0.7 && cz > c.minZ - 0.7 && cz < c.maxZ + 0.7) { hit = true; break; }
    }
    if (!hit) break;
  }
  const want = new THREE.Vector3(
    player.x + dirx * state.camDist * t,
    2.6 + state.camDist * t * sp,
    player.z + dirz * state.camDist * t
  );
  camPos.lerp(want, Math.min(1, dt * 6));
  camera.position.copy(camPos);
  camera.lookAt(player.x, 1.5, player.z);

  renderer.render(scene, camera);
}

// ---------- démarrage ----------
function resize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight, false);
}
addEventListener('resize', resize);

setLang(detectLang());
document.querySelectorAll('#langs button').forEach((b) => b.classList.toggle('on', b.dataset.lang === document.documentElement.lang));
applyI18n();

$('#startBtn').addEventListener('click', () => {
  $('#start').classList.add('gone');
  $('#hud').hidden = false;
  if (isTouch) $('#touch').hidden = false;
  state.running = true;
  crowd.spawnTimer = 1.2;
  clock.getDelta();
  if (!isTouch) { const p = canvas.requestPointerLock?.(); if (p && p.catch) p.catch(() => {}); }
});
$('#best').textContent = Math.round(state.best);
tick();

// petit tableau de bord pour les vérifications
window.__JSIM = {
  state: () => ({
    running: state.running, score: Math.round(state.score), best: Math.round(state.best),
    elapsed: Math.round(state.elapsed), fps: Math.round(state.fps), formation: state.formation,
    cd: { ...state.cd }, player: { x: +player.x.toFixed(1), z: +player.z.toFixed(1) },
    waves: crowd.waves.map((w) => ({ key: w.key, name: t(w.key), x: +w.x.toFixed(1), z: +w.z.toFixed(1), tension: Math.round(w.tension), size: w.size, resolved: w.resolved, incident: w.incident })),
    lang: document.documentElement.lang, isTouch
  }),
  start: () => $('#startBtn').click(),
  order: (k) => { order(k); return state.cd; },
  formation: (f) => { state.formCooldown = 0; setFormation(f); return state.formation; },
  teleport: (x, z) => { player.x = x; player.z = z; },
  look: (yaw, pitch) => { state.camYaw = yaw; if (pitch != null) state.camPitch = pitch; },
  spawn: () => { const a = world.anchors[Math.floor(Math.random() * world.anchors.length)]; const w = crowd.spawnWave(a); return { key: w.key, x: w.x, z: w.z }; },
  info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geoms: renderer.info.memory.geometries, tex: renderer.info.memory.textures }),
  nearest: () => { const n = crowd.nearestWave(player.position, 400); return n ? { x: +n.wave.x.toFixed(1), z: +n.wave.z.toFixed(1), dist: +n.dist.toFixed(1) } : null; },
  tickTension: (w, v) => { if (w && crowd.waves[0]) crowd.waves[0].tension = v; }
};
