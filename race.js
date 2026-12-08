/* ============================================
   TypeRacer Pro — 3D Bike Typing Race Engine
   ============================================ */
(() => {
  'use strict';

  const canvas = document.getElementById('race-road');
  if (!canvas) return;
  const g = canvas.getContext('2d');
  if (!g) return;

  const $ = (id) => document.getElementById(id);

  // ── Race Passages (includes original 4 + extra smooth race tracks)
  const texts = [
    'the road is long but my bike is fast and i will not stop until i reach the finish line',
    'a calm mind and quick fingers can win any race when you type each word with care',
    'the river flows past the green fields as the riders race toward the old city gate',
    'practice every day and your speed will grow while your mistakes slowly fade away',
    'neon lights flash above the open highway as four riders push their engines to the limit',
    'keep your eyes on the horizon and let every keystroke carry your bike past the rivals',
    'sharp focus and steady rhythm will clear every roadblock between you and first place',
    'wind rushes past the helmet visor while the checkered banner waits just beyond the bridge',
  ];

  // ── Logical Canvas Dimensions + HiDPI Scaling
  const W = 760;
  const H = 440;
  const HOR = 150;
  const STEP = 8;

  function syncCanvasDPR() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(W * dpr);
    const targetH = Math.round(H * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  syncCanvasDPR();

  // ── Riders
  const names = ['You', 'Ali (Bot)', 'Sara (Bot)', 'Hamza (Bot)'];
  const colors = ['#e2336b', '#1e88e5', '#f59e0b', '#22a55a'];
  const lanes = [-0.35, -1.25, 0.5, 1.3];

  // ── State
  let text = texts[0];
  let pos = 0;
  let blocked = false;
  let state = 'idle'; // 'idle' | 'count' | 'race'
  let t0 = 0;
  let keys = 0;
  let errors = 0;
  let bots = [];
  let finished = [];
  let botTimer = null;
  let countTimer = null;
  let cam = 0;
  let lastFrameTime = 0;
  let rafId = null;
  let isPageActive = document.getElementById('page-race')?.classList.contains('active') || false;
  let liveWpm = 0;
  let sparks = [];
  let nitroBurst = 0;
  let sfxEnabled = true;

  // ── Persistent Race Stats
  const STORAGE_KEY = 'typeracer_race_stats';
  function loadStats() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          wins: Number(parsed.wins) || 0,
          bestWpm: Number(parsed.bestWpm) || 0,
        };
      }
    } catch (_) {}
    return { wins: 0, bestWpm: 0 };
  }

  function saveStats(statsObj) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(statsObj));
    } catch (_) {}
  }

  let raceRecord = loadStats();
  function renderBestBadge() {
    const el = $('race-best');
    if (el) el.innerHTML = `${raceRecord.wins} 🏆 · ${raceRecord.bestWpm} <small>WPM</small>`;
  }

  // ── Web Audio API Arcade SFX (zero external assets)
  let audioCtx = null;
  function playTone(freq, duration, type = 'sine', vol = 0.06, slideTo = null) {
    if (!sfxEnabled) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume();

      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);

      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch (_) {}
  }

  const sfx = {
    tick: () => playTone(540, 0.035, 'triangle', 0.035, 680),
    count: () => playTone(440, 0.11, 'sine', 0.07),
    go: () => playTone(760, 0.22, 'triangle', 0.09, 980),
    hit: () => playTone(150, 0.18, 'sawtooth', 0.08, 70),
    clear: () => playTone(380, 0.13, 'triangle', 0.075, 760),
    win: () => {
      playTone(523.25, 0.14, 'triangle', 0.08);
      setTimeout(() => playTone(659.25, 0.14, 'triangle', 0.08), 110);
      setTimeout(() => playTone(783.99, 0.28, 'triangle', 0.09), 220);
    },
    finish: () => {
      playTone(440, 0.14, 'triangle', 0.07);
      setTimeout(() => playTone(554.37, 0.22, 'triangle', 0.07), 120);
    },
  };

  // ── 3D Projection & Drawing Helpers (z = camera distance; player rides around z=6)
  const pr = (x, z) => {
    const k = 6 / z;
    return { k, x: W / 2 + x * 130 * k, y: HOR + (H - HOR - 30) * k };
  };
  const rect = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  const poly = (c, ...p) => {
    g.fillStyle = c;
    g.beginPath();
    p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
    g.closePath();
    g.fill();
  };
  const dot = (x, y, r, c) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };

  function scenery(i, side, z) {
    const p = pr(side * (3.4 + (i % 3) * 0.5), z);
    const k = p.k;
    const city = Math.floor(i / 14) % 2 === 0;
    if (city) {
      const w = 170 * k;
      const h = (150 + ((i * 53 + side * 31 + 200) % 170)) * k;
      const x = p.x - w / 2;
      const palette = ['#3b4c6b', '#51456a', '#2f5d6b', '#6d4b6e'];
      rect(x, p.y - h, w, h, palette[(i + (side > 0 ? 2 : 0)) % 4]);
      rect(x, p.y - h, w, 8 * k, '#ffffff22');
      for (let r = 22; r < h / k - 20; r += 30) {
        for (let c = 18; c < 150; c += 44) {
          const lit = (i + r + c) % 5 !== 0;
          rect(x + c * k, p.y - h + r * k, 22 * k, 17 * k, lit ? '#fde68a' : '#1e293b');
        }
      }
    } else {
      rect(p.x - 6 * k, p.y - 60 * k, 12 * k, 60 * k, '#5c3d24');
      dot(p.x, p.y - 85 * k, 40 * k, '#228b4d');
      dot(p.x - 18 * k, p.y - 68 * k, 28 * k, '#2ea45c');
      dot(p.x + 15 * k, p.y - 72 * k, 24 * k, '#1b733e');
    }
  }

  function bridge(z, isFinish = false) {
    const a = pr(-2.6, z);
    const b = pr(2.6, z);
    const k = a.k;
    rect(a.x - 26 * k, a.y - 190 * k, 26 * k, 190 * k, '#64748b');
    rect(b.x, b.y - 190 * k, 26 * k, 190 * k, '#64748b');
    rect(a.x - 70 * k, a.y - 205 * k, b.x - a.x + 140 * k, 45 * k, isFinish ? '#1e1b4b' : '#94a3b8');
    rect(a.x - 70 * k, a.y - 225 * k, b.x - a.x + 140 * k, 7 * k, isFinish ? '#fbbf24' : '#475569');
    for (let x = a.x - 70 * k; x < b.x + 70 * k; x += 30 * k) {
      rect(x, a.y - 225 * k, 5 * k, 22 * k, isFinish ? '#fbbf24' : '#475569');
    }
    if (isFinish) {
      const span = b.x - a.x + 140 * k;
      const sq = span / 16;
      for (let i = 0; i < 16; i++) {
        rect(a.x - 70 * k + i * sq, a.y - 168 * k, sq + 0.5, 9 * k, i % 2 ? '#fff' : '#0f172a');
      }
    }
  }

  function barrier(x, z) {
    const p = pr(x, z);
    const k = p.k;
    rect(p.x - 38 * k, p.y - 30 * k, 8 * k, 30 * k, '#1e293b');
    rect(p.x + 30 * k, p.y - 30 * k, 8 * k, 30 * k, '#1e293b');
    for (let i = 0; i < 6; i++) {
      rect(p.x + (-45 + i * 15) * k, p.y - 46 * k, 15 * k, 22 * k, i % 2 ? '#fff' : '#ef4444');
    }
    // Flashing beacon light on top of barrier
    const pulse = 0.55 + 0.45 * Math.sin(Date.now() * 0.015);
    g.save();
    g.globalAlpha = pulse;
    dot(p.x, p.y - 54 * k, 8 * k, '#f97316');
    g.restore();
  }

  function shadeColor(hex, amt) {
    const num = parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amt));
    const gr = Math.max(0, Math.min(255, ((num >> 8) & 255) + amt));
    const bl = Math.max(0, Math.min(255, (num & 255) + amt));
    return `rgb(${r},${gr},${bl})`;
  }

  function bike(x, z, color, name, stop, isPlayer, speedFactor = 0) {
    const p = pr(x, z);
    const k = p.k;
    if (k <= 0 || z < 2.2) return;

    const darkCol = shadeColor(color, -55);
    const lightCol = shadeColor(color, 50);
    const nowMs = Date.now();
    const lean = state === 'race' && !stop ? Math.sin(nowMs * 0.004 + x * 3) * 0.035 * Math.min(1, speedFactor) : 0;
    const bounce = state === 'race' && !stop ? Math.sin(nowMs * 0.025 + x * 5) * 1.1 * Math.min(1, speedFactor) : 0;

    g.save();
    g.translate(p.x, p.y + bounce * k);
    g.scale(k, k);
    g.rotate(lean);

    // Forward headlight cone cast onto road
    if (!stop && (state === 'race' || isPlayer)) {
      const beam = g.createLinearGradient(0, -18, 0, -125);
      beam.addColorStop(0, 'rgba(254, 249, 195, 0.32)');
      beam.addColorStop(1, 'rgba(254, 249, 195, 0)');
      g.fillStyle = beam;
      g.beginPath();
      g.moveTo(-10, -24);
      g.lineTo(10, -24);
      g.lineTo(36, -120);
      g.lineTo(-36, -120);
      g.closePath();
      g.fill();
    }

    // Ground contact shadow
    g.fillStyle = 'rgba(0, 0, 0, 0.55)';
    g.beginPath();
    g.ellipse(0, 2, 34, 9, 0, 0, Math.PI * 2);
    g.fill();

    // Twin titanium exhaust pipes + heat shimmer / nitro flame
    const drawExhaust = (side) => {
      g.save();
      g.scale(side, 1);
      const pipeGrad = g.createLinearGradient(14, -32, 30, -10);
      pipeGrad.addColorStop(0, '#475569');
      pipeGrad.addColorStop(0.5, '#cbd5e1');
      pipeGrad.addColorStop(1, '#334155');
      g.fillStyle = pipeGrad;
      g.beginPath();
      g.moveTo(14, -30);
      g.lineTo(27, -27);
      g.lineTo(30, -13);
      g.lineTo(18, -14);
      g.closePath();
      g.fill();
      // Titanium tip & dark bore
      g.fillStyle = '#38bdf8';
      g.beginPath();
      g.ellipse(24, -14, 5, 3.2, 0.2, 0, Math.PI * 2);
      g.fill();
      dot(24, -14, 2.6, '#090d16');

      if (isPlayer && state === 'race' && !stop && (liveWpm >= 22 || nitroBurst > 0)) {
        const fl = 10 + Math.min(18, liveWpm * 0.26) + nitroBurst * 12 + Math.random() * 6;
        poly('#38bdf8', [20, -13], [28, -13], [25, -13 + fl]);
        poly('#f472b6', [22, -13], [26, -13], [24, -13 + fl * 0.65]);
      }
      g.restore();
    };
    drawExhaust(-1);
    drawExhaust(1);

    // Wide sportbike rear tire with rubber shading & alloy rim
    const tireGrad = g.createLinearGradient(-13, 0, 13, 0);
    tireGrad.addColorStop(0, '#090d16');
    tireGrad.addColorStop(0.3, '#1f2937');
    tireGrad.addColorStop(0.5, '#374151');
    tireGrad.addColorStop(0.7, '#1f2937');
    tireGrad.addColorStop(1, '#090d16');
    g.fillStyle = tireGrad;
    g.beginPath();
    g.roundRect(-13, -44, 26, 44, 10);
    g.fill();

    // Tire tread grooves (flicker with speed)
    g.strokeStyle = 'rgba(15, 23, 42, 0.85)';
    g.lineWidth = 2;
    const treadShift = state === 'race' && !stop ? ((nowMs * 0.08) % 10) : 0;
    for (let ty = -38 + treadShift; ty < -4; ty += 10) {
      g.beginPath();
      g.moveTo(-8, ty);
      g.lineTo(-2, ty + 3);
      g.moveTo(8, ty);
      g.lineTo(2, ty + 3);
      g.stroke();
    }

    // Rear swingarm, brake disc & chain sprocket
    rect(-16, -34, 4, 16, '#64748b');
    rect(12, -34, 4, 16, '#64748b');
    rect(-15, -27, 3, 8, '#cbd5e1'); // disc glint
    rect(12, -27, 3, 8, '#94a3b8');  // sprocket

    // Carbon rear mudguard / hugger & plate bracket
    poly('#111827', [-12, -46], [12, -46], [10, -34], [-10, -34]);
    rect(-5, -36, 10, 7, '#e2e8f0');

    // Fairing lower belly pan & wide mid-body
    poly('#0f172a', [-27, -34], [-14, -60], [14, -60], [27, -34], [15, -30], [0, -44], [-15, -30]);

    // Sculpted rear tail cowl with metallic paint gradient
    const cowlGrad = g.createLinearGradient(-22, -62, 22, -40);
    cowlGrad.addColorStop(0, darkCol);
    cowlGrad.addColorStop(0.5, lightCol);
    cowlGrad.addColorStop(1, darkCol);
    poly(cowlGrad, [-24, -40], [24, -40], [16, -60], [-16, -60]);
    // Specular tail highlight
    poly('rgba(255,255,255,0.22)', [-12, -57], [12, -57], [15, -47], [-15, -47]);

    // Twin sleek LED boomerang taillights + brake bloom
    if (stop) {
      const bloom = g.createRadialGradient(0, -43, 2, 0, -43, 24);
      bloom.addColorStop(0, 'rgba(255, 45, 45, 0.85)');
      bloom.addColorStop(1, 'rgba(255, 45, 45, 0)');
      g.fillStyle = bloom;
      g.beginPath();
      g.arc(0, -43, 24, 0, Math.PI * 2);
      g.fill();
    }
    poly(stop ? '#ff2424' : '#ef4444', [-15, -45], [-4, -41], [-5, -38], [-16, -41]);
    poly(stop ? '#ff2424' : '#ef4444', [15, -45], [4, -41], [5, -38], [16, -41]);

    // Front fairing shoulders + wing mirrors + clip-on handlebars
    poly(darkCol, [-28, -72], [-16, -72], [-18, -58], [-25, -58]);
    poly(darkCol, [28, -72], [16, -72], [18, -58], [25, -58]);
    // Mirrors
    g.strokeStyle = '#1e293b';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(-25, -72);
    g.lineTo(-35, -83);
    g.moveTo(25, -72);
    g.lineTo(35, -83);
    g.stroke();
    poly('#0f172a', [-44, -87], [-31, -86], [-33, -79], [-43, -81]);
    poly('#0f172a', [44, -87], [31, -86], [33, -79], [43, -81]);
    // Handlebars & levers
    rect(-40, -73, 14, 5, '#1e293b');
    rect(26, -73, 14, 5, '#1e293b');
    rect(-42, -71, 6, 2, '#cbd5e1');
    rect(36, -71, 6, 2, '#cbd5e1');

    // Rider boots & armored racing legs hugging tank
    poly('#090d16', [-22, -32], [-14, -32], [-16, -45], [-23, -45]);
    poly('#090d16', [22, -32], [14, -32], [16, -45], [23, -45]);
    poly('#1e293b', [-25, -45], [-13, -45], [-16, -64], [-27, -58]);
    poly('#1e293b', [25, -45], [13, -45], [16, -64], [27, -58]);
    // Knee sliders
    dot(-25, -53, 4.2, color);
    dot(25, -53, 4.2, color);

    // Rider armored racing jacket + spine aero hump
    const suitGrad = g.createLinearGradient(-24, -100, 24, -56);
    suitGrad.addColorStop(0, darkCol);
    suitGrad.addColorStop(0.5, color);
    suitGrad.addColorStop(1, darkCol);
    poly(suitGrad, [-17, -56], [17, -56], [26, -96], [12, -102], [-12, -102], [-26, -96]);
    // Leather spine hump & shoulder armor
    poly('#0f172a', [-8, -98], [8, -98], [5, -66], [-5, -66]);
    poly('rgba(255,255,255,0.22)', [-4, -95], [4, -95], [3, -70], [-3, -70]);
    dot(-22, -93, 6.5, '#1e293b');
    dot(22, -93, 6.5, '#1e293b');

    // Rider articulated arms gripping clip-ons
    g.strokeStyle = '#1e293b';
    g.lineWidth = 9;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(-22, -92);
    g.lineTo(-30, -80);
    g.lineTo(-33, -71);
    g.moveTo(22, -92);
    g.lineTo(30, -80);
    g.lineTo(33, -71);
    g.stroke();
    // Racing gloves
    dot(-33, -71, 4.8, color);
    dot(33, -71, 4.8, color);

    // Full-face aerodynamic MotoGP helmet + tinted visor + rear spoiler
    const helmGrad = g.createRadialGradient(-4, -118, 3, 0, -113, 18);
    helmGrad.addColorStop(0, lightCol);
    helmGrad.addColorStop(0.6, color);
    helmGrad.addColorStop(1, darkCol);
    g.fillStyle = helmGrad;
    g.beginPath();
    g.ellipse(0, -114, 16, 17, 0, 0, Math.PI * 2);
    g.fill();
    // Helmet aero rear fin & dark iridium visor edge
    poly('#0f172a', [-9, -106], [9, -106], [6, -100], [-6, -100]);
    poly('#1e293b', [-15, -117], [15, -117], [13, -111], [-13, -111]);
    rect(-10, -116, 20, 2.5, 'rgba(56, 189, 248, 0.7)');
    // Glossy helmet highlight
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.beginPath();
    g.ellipse(-5, -122, 6, 3, -0.35, 0, Math.PI * 2);
    g.fill();

    g.restore();

    // Rider floating pill label
    const labelY = p.y - 148 * k;
    g.font = 'bold 12px Inter, system-ui, sans-serif';
    const tw = g.measureText(name).width + 16;
    g.fillStyle = isPlayer ? 'rgba(226,51,107,0.9)' : 'rgba(15,23,42,0.82)';
    g.beginPath();
    g.roundRect(p.x - tw / 2, labelY - 13, tw, 20, 10);
    g.fill();
    g.strokeStyle = isPlayer ? '#fda4af' : 'rgba(255,255,255,0.28)';
    g.lineWidth = 1;
    g.stroke();

    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#fff';
    g.fillText(name, p.x, labelY - 3);
    g.textBaseline = 'alphabetic';

    if (stop && !isPlayer) barrier(x, z + 1.5);
  }

  function spawnSparks(x, z) {
    const p = pr(x, z);
    for (let i = 0; i < 14; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2 + Math.random() * 5;
      sparks.push({
        x: p.x,
        y: p.y - 25 * p.k,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 2,
        life: 1,
        color: i % 2 ? '#fbbf24' : '#f472b6',
      });
    }
  }

  function updateSparks(dtSec) {
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx * dtSec * 60;
      s.y += s.vy * dtSec * 60;
      s.vy += 0.25 * dtSec * 60;
      s.life -= 2.4 * dtSec;
      if (s.life <= 0) {
        sparks.splice(i, 1);
      } else {
        g.save();
        g.globalAlpha = Math.max(0, s.life);
        dot(s.x, s.y, 3.2, s.color);
        g.restore();
      }
    }
  }

  function draw() {
    // Sunset / Arcade Twilight Sky
    const sky = g.createLinearGradient(0, 0, 0, HOR);
    sky.addColorStop(0, '#1e1b4b');
    sky.addColorStop(0.55, '#6d28d9');
    sky.addColorStop(1, '#fb923c');
    rect(0, 0, W, HOR, sky);

    // Glowing sun + halo
    const halo = g.createRadialGradient(620, 64, 8, 620, 64, 64);
    halo.addColorStop(0, '#fef08a');
    halo.addColorStop(0.4, 'rgba(251, 146, 60, 0.45)');
    halo.addColorStop(1, 'rgba(251, 146, 60, 0)');
    g.fillStyle = halo;
    g.beginPath();
    g.arc(620, 64, 64, 0, Math.PI * 2);
    g.fill();
    dot(620, 64, 22, '#fef9c3');

    // Distant skyline silhouettes
    for (let x = 0; x < W; x += 48) {
      const h = 22 + ((x * 7) % 52);
      rect(x, HOR - h, 44, h, '#2e2656');
    }

    // Roadside ground
    const ground = g.createLinearGradient(0, HOR, 0, H);
    ground.addColorStop(0, '#1f4d36');
    ground.addColorStop(1, '#143625');
    rect(0, HOR, W, H - HOR, ground);

    // Perspective Road Strips
    const far = 90;
    for (let i = Math.floor((cam + far) / 4); i >= Math.floor(cam / 4) - 1; i--) {
      const z1 = Math.max(2.5, i * 4 - cam);
      const z2 = Math.max(2.5, i * 4 + 4 - cam);
      const odd = i & 1;
      const band = (l, r, c) => {
        const a = pr(l, z1);
        const b = pr(r, z1);
        const d = pr(r, z2);
        const e = pr(l, z2);
        poly(c, [a.x, a.y], [b.x, b.y], [d.x, d.y + 0.6], [e.x, e.y + 0.6]);
      };
      band(-2.4, 2.4, odd ? '#e2e8f0' : '#e11d48');
      band(-2.1, 2.1, odd ? '#334155' : '#3b4252');
      if (odd) {
        band(-0.9, -0.84, '#f8fafc');
        band(0.02, 0.08, '#f8fafc');
        band(0.9, 0.96, '#f8fafc');
      }
    }

    // Depth-sorted Scenery, Bridges & Riders
    const things = [];
    const end = text.length * STEP + 6;
    for (let i = Math.floor(cam / 9); i < (cam + far) / 9; i++) {
      const z = i * 9 - cam;
      if (z > 3) {
        [-1, 1].forEach((s) => things.push([z, () => scenery(i, s, z)]));
      }
    }
    for (let d = 90; d < end; d += 130) {
      const z = d - cam;
      if (z > 3 && z < far) things.push([z, () => bridge(z, false)]);
    }
    const fz = end - cam;
    if (fz > 3 && fz < far) {
      things.push([
        fz,
        () => {
          bridge(fz, true);
          const p = pr(0, fz);
          g.font = `900 ${Math.max(10, 32 * p.k)}px Inter, system-ui, sans-serif`;
          g.textAlign = 'center';
          g.fillStyle = '#fef08a';
          g.fillText('FINISH', p.x, p.y - 175 * p.k);
        },
      ]);
    }

    const me = pos * STEP + 6 - cam;
    const playerSpeedFactor = state === 'race' ? Math.min(1, liveWpm / 40) : 0;
    things.push([me, () => bike(lanes[0], me, colors[0], names[0], blocked, true, playerSpeedFactor)]);
    if (blocked) things.push([me + 1.5, () => barrier(lanes[0], me + 1.5)]);

    bots.forEach((b, i) => {
      const z = me + Math.min(far - 4, (b.p * text.length - pos) * STEP * 0.55);
      if (z > 2.3) {
        const isBotStopped = b.stop > Date.now() && state === 'race';
        things.push([
          z,
          () => bike(lanes[i + 1], z, colors[i + 1], names[i + 1], isBotStopped, false, isBotStopped ? 0 : 0.7),
        ]);
      }
    });

    things.sort((a, b) => b[0] - a[0]).forEach((t) => t[1]());

    // Speed lines when player is cruising fast
    if (state === 'race' && !blocked && liveWpm >= 35) {
      const intensity = Math.min(8, Math.floor((liveWpm - 30) / 8));
      g.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      g.lineWidth = 2;
      for (let i = 0; i < intensity; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        const sx = W / 2 + side * (180 + ((i * 73) % 160));
        const sy = HOR + 35 + ((Date.now() * 0.5 + i * 67) % 210);
        g.beginPath();
        g.moveTo(sx, sy);
        g.lineTo(sx + side * 26, sy + 28);
        g.stroke();
      }
    }

    // Top Minimap Track Bar
    g.fillStyle = 'rgba(15, 23, 42, 0.65)';
    g.beginPath();
    g.roundRect(18, 12, W - 36, 30, 15);
    g.fill();
    g.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    g.lineWidth = 1;
    g.stroke();

    rect(34, 24, W - 150, 6, 'rgba(255, 255, 255, 0.18)');
    const trackLen = W - 150;
    const progressRatio = text.length ? pos / text.length : 0;
    [progressRatio, ...bots.map((b) => b.p)].forEach((prog, i) => {
      const clamped = Math.max(0, Math.min(1, prog));
      dot(34 + trackLen * clamped, 27, i ? 6 : 8.5, colors[i]);
    });

    // Checkered flag marker on minimap
    g.font = '14px system-ui';
    g.textAlign = 'center';
    g.fillText('🏁', 34 + trackLen + 14, 32);

    const rank = 1 + bots.filter((b) => b.p > progressRatio).length;
    g.font = 'bold 13px Inter, system-ui, sans-serif';
    g.textAlign = 'right';
    g.fillStyle = rank === 1 ? '#fbbf24' : '#f8fafc';
    g.fillText(`POS ${rank}/4`, W - 30, 31);
  }

  // ── Animation Loop (runs only when page-race is visible)
  function frame(ts) {
    if (!isPageActive) {
      rafId = null;
      return;
    }
    if (!lastFrameTime) lastFrameTime = ts;
    const dtSec = Math.min(0.05, (ts - lastFrameTime) / 1000);
    lastFrameTime = ts;

    const target = pos * STEP - (blocked ? 1 : 0);
    const smooth = 1 - Math.pow(0.0015, dtSec); // framerate-independent smoothing
    cam += (target - cam) * smooth;
    if (nitroBurst > 0) nitroBurst = Math.max(0, nitroBurst - dtSec * 3.5);

    syncCanvasDPR();
    draw();
    updateSparks(dtSec);

    rafId = requestAnimationFrame(frame);
  }

  function startLoop() {
    if (!rafId && isPageActive) {
      lastFrameTime = 0;
      rafId = requestAnimationFrame(frame);
    }
  }

  // ── UI Helpers
  function escapeHtml(ch) {
    if (ch === '&') return '&amp;';
    if (ch === '<') return '&lt;';
    if (ch === '>') return '&gt;';
    return ch;
  }

  function showText() {
    const box = $('race-text');
    if (!box) return;
    box.innerHTML = [...text]
      .map((c, i) => {
        const safe = escapeHtml(c);
        if (i < pos) return `<span class="race-done">${safe}</span>`;
        if (i === pos) return `<span class="${blocked ? 'race-wrong' : 'race-now'}">${safe}</span>`;
        return safe;
      })
      .join('');
  }

  function setStatus(msg, tone = '') {
    const el = $('race-msg');
    if (!el) return;
    el.textContent = msg;
    el.className = 'race-status-pill' + (tone ? ' ' + tone : '');
  }

  function setStageState() {
    const stage = $('race-stage');
    const hazard = $('race-hazard-pill');
    const inputEl = $('race-in');
    if (stage) {
      stage.classList.toggle('is-racing', state === 'race' && !blocked);
      stage.classList.toggle('is-blocked', state === 'race' && blocked);
    }
    if (hazard) hazard.hidden = !(state === 'race' && blocked);
    if (inputEl) inputEl.classList.toggle('is-blocked', state === 'race' && blocked);
  }

  function updateHUD() {
    let wpm = 0;
    if (state === 'race' && t0 > 0) {
      const min = Math.max((Date.now() - t0) / 60000, 1 / 60);
      wpm = Math.round(pos / 5 / min);
    } else if (state === 'idle' && t0 > 0 && pos === text.length) {
      wpm = liveWpm;
    }
    liveWpm = wpm;
    const acc = keys ? Math.round(((keys - errors) / keys) * 100) : 100;
    const progressRatio = text.length ? pos / text.length : 0;
    const rank = 1 + bots.filter((b) => b.p > progressRatio).length;
    const ordinals = ['1st', '2nd', '3rd', '4th'];

    if ($('race-wpm')) $('race-wpm').textContent = String(wpm);
    if ($('race-acc')) $('race-acc').textContent = String(acc);
    if ($('race-pos')) $('race-pos').innerHTML = `${ordinals[rank - 1]} <small>/ 4</small>`;

    const posCard = $('race-pos-card');
    if (posCard) {
      posCard.classList.remove('pos-1', 'pos-2', 'pos-3', 'pos-4');
      posCard.classList.add('pos-' + rank);
    }

    // Update rider lineup strip live badges
    const pace0 = $('rider-pace-0');
    if (pace0) {
      if (state === 'race') {
        pace0.textContent = blocked ? '🚧 Blocked' : `${wpm} WPM · ${Math.round(progressRatio * 100)}%`;
      } else if (pos === text.length && t0 > 0) {
        pace0.textContent = `🏁 ${wpm} WPM`;
      } else {
        pace0.textContent = 'Ready';
      }
    }
    bots.forEach((b, i) => {
      const el = $(`rider-pace-${i + 1}`);
      if (!el) return;
      if (state === 'race' || state === 'idle' && b.p > 0) {
        if (b.done) {
          el.textContent = `🏁 ${Math.round(b.avgWpm || b.wpm)} WPM`;
        } else if (b.stop > Date.now() && state === 'race') {
          el.textContent = '🚧 Blocked';
        } else {
          el.textContent = `${Math.round(b.liveWpm || b.wpm)} WPM · ${Math.round(b.p * 100)}%`;
        }
      } else {
        el.textContent = b.role;
      }
    });

    return { wpm, acc, rank };
  }

  function reset(pickNewText = true) {
    clearInterval(botTimer);
    clearInterval(countTimer);
    botTimer = null;
    countTimer = null;
    state = 'idle';

    if (pickNewText) {
      text = texts[Math.floor(Math.random() * texts.length)];
    }
    pos = 0;
    keys = 0;
    errors = 0;
    cam = 0;
    t0 = 0;
    liveWpm = 0;
    nitroBurst = 0;
    sparks = [];
    blocked = false;
    finished = [];

    const base = Number($('race-level')?.value) || 29;
    const profiles = [
      { mult: 0.76, role: 'Cruiser' },
      { mult: 1.00, role: 'Fast Start' },
      { mult: 1.24, role: 'Sprinter' },
    ];
    bots = profiles.map((cfg) => ({
      p: 0,
      wpm: base * cfg.mult,
      liveWpm: base * cfg.mult,
      avgWpm: base * cfg.mult,
      role: cfg.role,
      done: false,
      finishSec: null,
      stop: 0,
      launchAt: 0,
    }));

    const stage = $('race-stage');
    if (stage) stage.classList.remove('is-won', 'is-blocked', 'is-racing');
    if ($('race-countdown-overlay')) $('race-countdown-overlay').hidden = true;
    if ($('race-podium-overlay')) $('race-podium-overlay').hidden = true;

    setStageState();
    showText();
    updateHUD();
    renderBestBadge();
    setStatus('Press “Start Race” or hit Enter to begin.');
    if (!isPageActive) draw();
  }

  function keepCaretAtEnd() {
    const inputEl = $('race-in');
    if (!inputEl) return;
    if (inputEl.value !== ' ') inputEl.value = ' ';
    try {
      inputEl.setSelectionRange(1, 1);
    } catch (_) {}
  }

  function startRace() {
    reset(true);
    state = 'count';
    const inputEl = $('race-in');
    if (inputEl) {
      inputEl.value = ' ';
      inputEl.focus();
      keepCaretAtEnd();
    }

    const overlay = $('race-countdown-overlay');
    const numEl = $('race-countdown-num');
    let n = 3;
    if (overlay && numEl) {
      overlay.hidden = false;
      numEl.textContent = String(n);
      numEl.style.animation = 'none';
      void numEl.offsetWidth;
      numEl.style.animation = '';
    }
    sfx.count();
    setStatus(`Get ready: ${n}...`, 'is-go');

    countTimer = setInterval(() => {
      n--;
      if (n > 0) {
        if (numEl) {
          numEl.textContent = String(n);
          numEl.style.animation = 'none';
          void numEl.offsetWidth;
          numEl.style.animation = '';
        }
        sfx.count();
        setStatus(`Get ready: ${n}...`, 'is-go');
        return;
      }

      clearInterval(countTimer);
      countTimer = null;
      if (overlay) overlay.hidden = true;

      state = 'race';
      t0 = Date.now();
      bots.forEach((b, i) => {
        // Sara launches quick, Ali & Hamza launch like real riders
        const delay = i === 1 ? 180 + Math.random() * 180 : 280 + Math.random() * 280;
        b.launchAt = t0 + delay;
      });
      sfx.go();
      setStageState();
      setStatus('GO! Type fast to pull ahead!', 'is-go');

      let lastTick = t0;
      botTimer = setInterval(() => {
        const now = Date.now();
        // Clamp dt so tab-switching never teleports bots to the finish line
        const dt = Math.min(0.25 / 60, (now - lastTick) / 60000);
        lastTick = now;

        bots.forEach((b, i) => {
          if (b.done || now < b.launchAt || b.stop > now) return;
          if (Math.random() < 0.0065) {
            b.stop = now + 550 + Math.random() * 400;
            return;
          }
          // Fast launch ramp (0.7s) + distinct rider pacing personality
          const ramp = Math.min(1, (now - b.launchAt) / 700);
          let styleBoost = 1;
          if (i === 1) styleBoost = b.p < 0.4 ? 1.12 : 0.96; // Sara: fast starter
          if (i === 2) styleBoost = b.p > 0.65 ? 1.16 : 0.97; // Hamza: late sprinter

          const instantWpm = b.wpm * (0.55 + 0.45 * ramp) * styleBoost * (0.9 + Math.random() * 0.24);
          b.liveWpm = instantWpm;
          b.p = Math.min(1, b.p + (instantWpm * 5 * dt) / text.length);
          if (b.p === 1) {
            b.done = true;
            b.finishSec = (now - t0) / 1000;
            b.avgWpm = Math.round(text.length / 5 / Math.max(b.finishSec / 60, 1 / 60));
            finished.push(i);
          }
        });

        updateHUD();
      }, 100);
    }, 800);
  }

  function showPodium(place, wpm, acc, elapsedSec, isNewBest) {
    const medals = ['🥇', '🥈', '🥉', '🏁'];
    const titles = [
      '1st Place Victory!',
      '2nd Place Finish!',
      '3rd Place Podium!',
      '4th Place Finish',
    ];
    const subs = [
      isNewBest ? '🔥 New Personal Best Race Speed!' : 'You smoked Ali, Sara & Hamza on the highway!',
      'So close to gold — hit Race Again for 1st place!',
      'Solid ride! Clear fewer barriers to climb to 1st.',
      'Tough race! Practice cleanly and rematch the pack!',
    ];

    if ($('race-podium-medal')) $('race-podium-medal').textContent = medals[place - 1];
    if ($('race-podium-title')) $('race-podium-title').textContent = titles[place - 1];
    if ($('race-podium-sub')) $('race-podium-sub').textContent = subs[place - 1];
    if ($('podium-wpm')) $('podium-wpm').textContent = String(wpm);
    if ($('podium-acc')) $('podium-acc').textContent = `${acc}%`;
    if ($('podium-time')) $('podium-time').textContent = `${elapsedSec.toFixed(1)}s`;
    if ($('podium-err')) $('podium-err').textContent = String(errors);

    // Build full 4-rider race standings
    const standingsEl = $('race-standings');
    if (standingsEl) {
      const doneBots = finished.map((botIdx) => ({
        name: names[botIdx + 1],
        color: colors[botIdx + 1],
        isYou: false,
        done: true,
        time: bots[botIdx].finishSec || elapsedSec,
        meta: `${Math.round(bots[botIdx].avgWpm || bots[botIdx].wpm)} WPM · ${(bots[botIdx].finishSec || elapsedSec).toFixed(1)}s`,
      }));
      const playerRow = {
        name: 'You',
        color: colors[0],
        isYou: true,
        done: true,
        time: elapsedSec,
        meta: `${wpm} WPM · ${elapsedSec.toFixed(1)}s`,
      };
      const pendingBots = bots
        .map((b, idx) => ({ b, idx }))
        .filter(({ b }) => !b.done)
        .sort((a, z) => z.b.p - a.b.p)
        .map(({ b, idx }) => {
          const botWpm = Math.round((b.p * text.length) / 5 / Math.max(elapsedSec / 60, 1 / 60));
          return {
            name: names[idx + 1],
            color: colors[idx + 1],
            isYou: false,
            done: false,
            meta: `${botWpm} WPM · ${Math.round(b.p * 100)}%`,
          };
        });

      const ordered = [...doneBots, playerRow, ...pendingBots];
      const ordinals = ['1st', '2nd', '3rd', '4th'];
      standingsEl.innerHTML = ordered
        .map(
          (r, idx) => `
          <div class="standing-row${r.isYou ? ' is-you' : ''}">
            <span class="standing-pos">${ordinals[idx]}</span>
            <span class="standing-dot" style="background:${r.color}"></span>
            <span>${r.name}</span>
            <span class="standing-meta">${r.meta}</span>
          </div>`
        )
        .join('');
    }

    if ($('race-podium-overlay')) $('race-podium-overlay').hidden = false;
  }

  function press(c) {
    if (state !== 'race') return;
    if (blocked) {
      sfx.hit();
      setStatus('Road blocked! Press Backspace to clear the barrier.', 'is-warn');
      return;
    }

    keys++;
    if (c === text[pos]) {
      pos++;
      nitroBurst = 1;
      sfx.tick();
      setStatus('Full throttle! Keep going!', 'is-go');
    } else {
      errors++;
      blocked = true;
      sfx.hit();
      setStageState();
      setStatus('Wrong key! Barrier dropped — press Backspace!', 'is-warn');
    }

    showText();
    const { wpm, acc } = updateHUD();

    if (pos === text.length) {
      clearInterval(botTimer);
      botTimer = null;
      state = 'idle';
      blocked = false;
      setStageState();
      showText();

      const elapsedSec = Math.max(0.1, (Date.now() - t0) / 1000);
      const place = finished.length + 1;
      const ordinals = ['1st', '2nd', '3rd', '4th'];

      let isNewBest = false;
      if (wpm > raceRecord.bestWpm) {
        raceRecord.bestWpm = wpm;
        isNewBest = true;
      }
      if (place === 1) {
        raceRecord.wins += 1;
        $('race-stage')?.classList.add('is-won');
        sfx.win();
      } else {
        sfx.finish();
      }
      saveStats(raceRecord);
      renderBestBadge();

      setStatus(
        `Finished ${ordinals[place - 1]} · ${wpm} WPM · ${acc}% accuracy!`,
        place === 1 ? 'is-win' : 'is-ok'
      );
      showPodium(place, wpm, acc, elapsedSec, isNewBest);
    }
  }

  function back() {
    if (state !== 'race' || !blocked) return;
    blocked = false;
    spawnSparks(lanes[0], pos * STEP + 6 - cam + 1.5);
    sfx.clear();
    setStageState();
    setStatus('Barrier cleared! Type the highlighted letter.', 'is-ok');
    showText();
  }

  // ── Event Bindings
  const inputEl = $('race-in');
  if (inputEl) {
    // The field always holds one space so Backspace is reliably detected on mobile & desktop
    inputEl.addEventListener('input', () => {
      const v = inputEl.value;
      if (!v.length) {
        back();
      } else {
        for (const c of v.slice(1)) {
          press(c.toLowerCase());
        }
      }
      keepCaretAtEnd();
    });

    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        reset(true);
        keepCaretAtEnd();
        return;
      }
      if (e.key === 'Enter' && state === 'idle') {
        e.preventDefault();
        startRace();
        return;
      }
      // Prevent ArrowLeft/Home from moving cursor before the anchor space
      if (e.key === 'ArrowLeft' || e.key === 'Home') {
        e.preventDefault();
        keepCaretAtEnd();
      }
    });

    inputEl.addEventListener('focus', keepCaretAtEnd);
    inputEl.addEventListener('click', keepCaretAtEnd);
    inputEl.addEventListener('paste', (e) => e.preventDefault());
  }

  $('race-text')?.addEventListener('click', () => {
    inputEl?.focus();
    keepCaretAtEnd();
  });

  $('race-start')?.addEventListener('click', startRace);
  $('race-again-btn')?.addEventListener('click', startRace);
  $('race-reset')?.addEventListener('click', () => {
    reset(true);
    inputEl?.focus();
    keepCaretAtEnd();
  });
  $('race-podium-close')?.addEventListener('click', () => {
    if ($('race-podium-overlay')) $('race-podium-overlay').hidden = true;
  });

  // Difficulty buttons
  document.querySelectorAll('.race-diff-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.race-diff-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      if ($('race-level')) $('race-level').value = btn.dataset.wpm || '12';
      reset(true);
    });
  });

  // SFX Toggle
  $('race-sfx')?.addEventListener('click', () => {
    sfxEnabled = !sfxEnabled;
    const btn = $('race-sfx');
    if (btn) btn.setAttribute('aria-pressed', String(sfxEnabled));
    if ($('race-sfx-icon')) $('race-sfx-icon').textContent = sfxEnabled ? '🔊' : '🔇';
    if ($('race-sfx-label')) $('race-sfx-label').textContent = sfxEnabled ? 'SFX On' : 'Muted';
    if (sfxEnabled) sfx.tick();
  });

  // Pause/Resume animation cleanly when switching pages in the SPA
  window.addEventListener('typeracer:pagechange', (e) => {
    const active = e.detail?.page === 'race';
    isPageActive = active;
    if (active) {
      startLoop();
      setTimeout(() => {
        inputEl?.focus();
        keepCaretAtEnd();
      }, 100);
    } else if (state !== 'idle') {
      reset(false);
    }
  });

  window.addEventListener('resize', () => {
    syncCanvasDPR();
    if (!isPageActive) draw();
  });

  // Initial boot
  reset(true);
  draw();
  if (isPageActive) startLoop();
})();
