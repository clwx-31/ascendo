/**
 * Ascendo — Deep-Space Interactive Mini-Game & Environment
 *
 * Infinite zero-G space sandbox with parallax starfields, gravity-slingshot
 * planets, destructible geometric asteroids, warp rings, and starlight shards.
 * Supports seamless switching between mouse/touch piloting and WASD/Arrow keys.
 */

const STORAGE_BEST = 'ascendo:space-best';

const PALETTES = {
  dark: {
    bg: '#0c0c0b',
    starColors: ['rgba(241,240,236,0.22)', 'rgba(241,240,236,0.42)', 'rgba(214,184,141,0.58)'],
    nebula: ['rgba(214, 184, 141, 0.035)', 'rgba(110, 150, 195, 0.035)', 'rgba(105, 165, 168, 0.03)'],
    shipStroke: '#f1f0ec',
    shipFill: '#141413',
    accent: '#d6b88d',
    accentBright: '#f0d8b2',
    accentSoft: 'rgba(214, 184, 141, 0.22)',
    trailRgb: [214, 184, 141],
    asteroidFill: 'rgba(24, 24, 22, 0.85)',
    asteroidStroke: 'rgba(241, 240, 236, 0.48)',
    asteroidInner: 'rgba(241, 240, 236, 0.1)',
    ringStroke: 'rgba(241, 240, 236, 0.075)',
    tether: 'rgba(214, 184, 141, 0.3)',
    shield: 'rgba(241, 240, 236, 0.45)',
    planets: [
      { body: '#1f262e', rim: '#7ea6d8', ring: 'rgba(126,166,216,0.25)' },
      { body: '#27221b', rim: '#d6b88d', ring: 'rgba(214,184,141,0.28)' },
      { body: '#1b2626', rim: '#6fb0b2', ring: 'rgba(111,176,178,0.25)' },
      { body: '#222220', rim: '#b8b5ab', ring: 'rgba(184,181,171,0.22)' },
    ],
  },
  light: {
    bg: '#f7f7f5',
    starColors: ['rgba(20,20,19,0.14)', 'rgba(20,20,19,0.28)', 'rgba(140,109,67,0.45)'],
    nebula: ['rgba(140, 109, 67, 0.045)', 'rgba(74, 111, 165, 0.04)', 'rgba(63, 122, 124, 0.035)'],
    shipStroke: '#141413',
    shipFill: '#ffffff',
    accent: '#8c6d43',
    accentBright: '#6e522e',
    accentSoft: 'rgba(140, 109, 67, 0.2)',
    trailRgb: [140, 109, 67],
    asteroidFill: 'rgba(255, 255, 255, 0.85)',
    asteroidStroke: 'rgba(20, 20, 19, 0.48)',
    asteroidInner: 'rgba(20, 20, 19, 0.09)',
    ringStroke: 'rgba(20, 20, 19, 0.075)',
    tether: 'rgba(140, 109, 67, 0.34)',
    shield: 'rgba(20, 20, 19, 0.35)',
    planets: [
      { body: '#e5eaf0', rim: '#4a6fa5', ring: 'rgba(74,111,165,0.25)' },
      { body: '#efeae0', rim: '#8c6d43', ring: 'rgba(140,109,67,0.28)' },
      { body: '#e4eded', rim: '#3f7a7c', ring: 'rgba(63,122,124,0.25)' },
      { body: '#eae9e3', rim: '#5e5c57', ring: 'rgba(94,92,87,0.22)' },
    ],
  },
};

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function loadBestScore() {
  try {
    const val = Number(localStorage.getItem(STORAGE_BEST) || 0);
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch (_) {
    return 0;
  }
}

function saveBestScore(score) {
  try {
    localStorage.setItem(STORAGE_BEST, String(score));
  } catch (_) {}
}

export function createSpaceGame({ canvas, scoreEl, hintEl, onPauseChange }) {
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let dpr = 1;
  let running = false;
  let paused = false;
  let rafId = null;
  let lastTime = 0;
  let elapsed = 0;

  // Minimal Web Audio synth (lazily unlocked on user interaction)
  let audioCtx = null;

  function unlockAudio() {
    if (audioCtx) {
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      audioCtx = new AC();
    } catch (_) {}
  }

  function playTone(freq, endFreq, duration, type = 'sine', gainVal = 0.03) {
    if (!audioCtx || audioCtx.state !== 'running') return;
    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (_) {}
  }

  // Input state
  const keys = new Set();
  const pointer = {
    x: 0,
    y: 0,
    active: false,
    down: false,
    lastMoved: -10,
  };
  let userEngaged = false;
  let lastKeyActive = -10;
  let fireCooldown = 0;

  // Game & world state
  let score = 0;
  let best = loadBestScore();
  let combo = 1;
  let comboTimer = 0;
  let shake = 0;
  let warpBoost = 0;

  const ship = {
    x: 0,
    y: 0,
    vx: 45,
    vy: -14,
    angle: -0.3,
    thrusting: false,
    shieldTimer: 0,
    trail: [],
  };

  const cam = { x: 0, y: 0 };

  let stars = [];
  let nebulae = [];
  let planets = [];
  let asteroids = [];
  let shards = [];
  let lasers = [];
  let particles = [];
  let rings = [];
  let warpGates = [];

  function palette() {
    return document.documentElement.dataset.theme === 'dark' ? PALETTES.dark : PALETTES.light;
  }

  function updateHud() {
    if (scoreEl) {
      const comboPart = combo > 1 ? ` · ×${combo}` : '';
      const bestPart = best > 0 ? `  /  BEST ${String(best).padStart(3, '0')}` : '';
      scoreEl.textContent = `${String(score).padStart(3, '0')}${comboPart}${bestPart}`;
    }
    if (hintEl && userEngaged) {
      hintEl.classList.add('is-hidden');
    }
  }

  function addScore(points) {
    score += points * combo;
    combo = Math.min(8, combo + 1);
    comboTimer = 4.2;
    if (score > best) {
      best = score;
      saveBestScore(best);
    }
    updateHud();
  }

  function worldRadius() {
    return Math.max(width, height, 900) * 0.92;
  }

  function spawnPointAroundShip(minR, maxR, biasForward = true) {
    let angle;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (biasForward && speed > 30) {
      const heading = Math.atan2(ship.vy, ship.vx);
      angle = heading + rand(-1.35, 1.35);
    } else {
      angle = rand(0, Math.PI * 2);
    }
    const dist = rand(minR, maxR);
    return [ship.x + Math.cos(angle) * dist, ship.y + Math.sin(angle) * dist];
  }

  function createPlanet(x, y, idx) {
    const r = rand(28, 52);
    return {
      x,
      y,
      radius: r,
      gravityRadius: r * 4.4,
      mass: r * 440,
      styleIdx: idx % 4,
      hasRing: Math.random() < 0.55,
      ringTilt: rand(-0.6, 0.6),
    };
  }

  function createAsteroid(x, y, size = 'large') {
    const isLarge = size === 'large';
    const radius = isLarge ? rand(20, 34) : rand(10, 16);
    const verts = [];
    const count = isLarge ? 9 : 7;
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2;
      const jitter = rand(0.72, 1.15);
      verts.push([Math.cos(a) * radius * jitter, Math.sin(a) * radius * jitter]);
    }
    const speed = isLarge ? rand(14, 38) : rand(35, 78);
    const dir = rand(0, Math.PI * 2);
    return {
      x,
      y,
      vx: Math.cos(dir) * speed,
      vy: Math.sin(dir) * speed,
      radius,
      size,
      angle: rand(0, Math.PI * 2),
      spin: rand(-1.1, 1.1),
      verts,
      hp: isLarge ? 2 : 1,
      hitFlash: 0,
    };
  }

  function createShard(x, y, vx = 0, vy = 0) {
    return {
      x,
      y,
      vx,
      vy,
      angle: rand(0, Math.PI * 2),
      pulse: rand(0, Math.PI * 2),
      life: 28,
    };
  }

  function createWarpGate(x, y) {
    return {
      x,
      y,
      angle: rand(0, Math.PI * 2),
      radius: 34,
      cooldown: 0,
    };
  }

  function spawnBurst(x, y, count, speedMax, accent = false) {
    for (let i = 0; i < count; i += 1) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(25, speedMax);
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: rand(0.32, 0.78),
        maxLife: 0.78,
        size: rand(1.1, 2.6),
        accent,
      });
    }
  }

  function spawnRing(x, y, maxR, accent = true) {
    rings.push({ x, y, r: 6, maxR, alpha: 0.65, accent });
  }

  function initWorld() {
    stars = Array.from({ length: 170 }, () => {
      const layer = Math.random() < 0.55 ? 0 : Math.random() < 0.72 ? 1 : 2;
      return {
        x: Math.random(),
        y: Math.random(),
        r: layer === 0 ? rand(0.5, 1.0) : layer === 1 ? rand(0.9, 1.5) : rand(1.3, 2.1),
        layer,
        depth: layer === 0 ? 0.14 : layer === 1 ? 0.34 : 0.62,
        twinkle: rand(0, Math.PI * 2),
      };
    });

    nebulae = Array.from({ length: 5 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: rand(180, 320),
      colorIdx: i % 3,
      depth: 0.08,
    }));

    planets = [
      createPlanet(220, -140, 1),
      createPlanet(-310, 190, 0),
      createPlanet(540, 260, 2),
    ];

    asteroids = [];
    for (let i = 0; i < 11; i += 1) {
      const [ax, ay] = spawnPointAroundShip(190, 620, false);
      asteroids.push(createAsteroid(ax, ay, 'large'));
    }

    shards = [];
    for (const pl of planets) {
      for (let i = 0; i < 3; i += 1) {
        const a = (i / 3) * Math.PI * 2 + rand(-0.3, 0.3);
        const d = pl.radius + rand(44, 88);
        shards.push(createShard(pl.x + Math.cos(a) * d, pl.y + Math.sin(a) * d));
      }
    }

    warpGates = [createWarpGate(-190, -210)];
    lasers = [];
    particles = [];
    rings = [];
    updateHud();
  }

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    width = Math.max(320, Math.floor(rect.width));
    height = Math.max(240, Math.floor(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function fireLaser(targetAngle) {
    if (fireCooldown > 0) return;
    fireCooldown = 0.16;
    const angle = typeof targetAngle === 'number' ? targetAngle : ship.angle;
    const noseX = ship.x + Math.cos(angle) * 15;
    const noseY = ship.y + Math.sin(angle) * 15;
    const boltSpeed = 560;

    lasers.push({
      x: noseX,
      y: noseY,
      vx: ship.vx * 0.35 + Math.cos(angle) * boltSpeed,
      vy: ship.vy * 0.35 + Math.sin(angle) * boltSpeed,
      angle,
      life: 1.05,
    });

    // Subtle tactile recoil
    ship.vx -= Math.cos(angle) * 10;
    ship.vy -= Math.sin(angle) * 10;
    playTone(540, 190, 0.09, 'triangle', 0.028);
  }

  /* ========================================================================
     Simulation Update
     ======================================================================== */

  function update(dt) {
    elapsed += dt;
    fireCooldown = Math.max(0, fireCooldown - dt);
    shake = Math.max(0, shake - dt * 18);
    warpBoost = Math.max(0, warpBoost - dt);
    ship.shieldTimer = Math.max(0, ship.shieldTimer - dt);

    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) {
        combo = 1;
        updateHud();
      }
    }

    // Determine control mode: Keyboard -> Mouse -> Chill Autopilot
    const keyTurnLeft = keys.has('a') || keys.has('arrowleft');
    const keyTurnRight = keys.has('d') || keys.has('arrowright');
    const keyThrust = keys.has('w') || keys.has('arrowup');
    const keyBrake = keys.has('s') || keys.has('arrowdown');
    const keyBoost = keys.has('shift');
    const keyFire = keys.has(' ');
    const anyKeyNow = keyTurnLeft || keyTurnRight || keyThrust || keyBrake || keyBoost || keyFire;

    if (anyKeyNow) {
      lastKeyActive = elapsed;
      if (!userEngaged) {
        userEngaged = true;
        updateHud();
      }
    }

    const usingKeyboard = elapsed - lastKeyActive < 1.2;
    const usingPointer = !usingKeyboard && pointer.active && elapsed - pointer.lastMoved < 8;

    ship.thrusting = false;
    const boostMult = warpBoost > 0 ? 1.85 : keyBoost ? 1.45 : 1.0;

    if (usingKeyboard) {
      if (keyTurnLeft) ship.angle -= 3.7 * dt;
      if (keyTurnRight) ship.angle += 3.7 * dt;
      if (keyThrust) {
        const accel = 310 * boostMult;
        ship.vx += Math.cos(ship.angle) * accel * dt;
        ship.vy += Math.sin(ship.angle) * accel * dt;
        ship.thrusting = true;
      }
      if (keyBrake) {
        ship.vx *= Math.pow(0.22, dt);
        ship.vy *= Math.pow(0.22, dt);
      }
      if (keyFire) {
        fireLaser(ship.angle);
      }
    } else if (usingPointer) {
      const worldMouseX = cam.x - width / 2 + pointer.x;
      const worldMouseY = cam.y - height / 2 + pointer.y;
      const dx = worldMouseX - ship.x;
      const dy = worldMouseY - ship.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 10) {
        const desired = Math.atan2(dy, dx);
        const diff = wrapAngle(desired - ship.angle);
        ship.angle += diff * Math.min(1, dt * 8.5);
      }

      if (dist > 34) {
        const pull = Math.min(1, (dist - 34) / 210);
        const accel = (120 + pull * 210) * boostMult;
        ship.vx += Math.cos(ship.angle) * accel * dt;
        ship.vy += Math.sin(ship.angle) * accel * dt;
        ship.thrusting = pull > 0.14;
      }

      if (pointer.down) {
        fireLaser(ship.angle);
      }
    } else {
      // Serene autopilot: gently cruise toward nearby starlight shards
      let target = null;
      let bestDist = Infinity;
      for (const sh of shards) {
        const d = Math.hypot(sh.x - ship.x, sh.y - ship.y);
        if (d < bestDist) {
          bestDist = d;
          target = sh;
        }
      }
      const desired = target
        ? Math.atan2(target.y - ship.y, target.x - ship.x)
        : Math.sin(elapsed * 0.25) * 0.9;
      const diff = wrapAngle(desired - ship.angle);
      ship.angle += diff * Math.min(1, dt * 2.2);
      ship.vx += Math.cos(ship.angle) * 115 * dt;
      ship.vy += Math.sin(ship.angle) * 115 * dt;
      ship.thrusting = true;
    }

    // Planet gravity slingshot & soft surface bounce
    for (const pl of planets) {
      const dx = pl.x - ship.x;
      const dy = pl.y - ship.y;
      const dist = Math.hypot(dx, dy);

      if (dist < pl.gravityRadius && dist > pl.radius + 8) {
        const strength = pl.mass / (dist * dist + 1400);
        ship.vx += (dx / dist) * strength * dt * 12;
        ship.vy += (dy / dist) * strength * dt * 12;
      }

      if (dist < pl.radius + 14) {
        const nx = (ship.x - pl.x) / (dist || 1);
        const ny = (ship.y - pl.y) / (dist || 1);
        ship.x = pl.x + nx * (pl.radius + 14);
        ship.y = pl.y + ny * (pl.radius + 14);
        const dot = ship.vx * nx + ship.vy * ny;
        if (dot < 0) {
          ship.vx -= 1.65 * dot * nx;
          ship.vy -= 1.65 * dot * ny;
        }
        ship.shieldTimer = 0.45;
        spawnRing(ship.x, ship.y, 38, false);
      }
    }

    // Gentle zero-G drag & speed cap
    const drag = Math.pow(0.58, dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const maxSpeed = warpBoost > 0 ? 520 : 340;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > maxSpeed) {
      ship.vx = (ship.vx / speed) * maxSpeed;
      ship.vy = (ship.vy / speed) * maxSpeed;
    }

    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;

    // Ship ribbon trail & thruster sparks
    ship.trail.push([ship.x, ship.y]);
    if (ship.trail.length > 36) ship.trail.shift();

    if (ship.thrusting && Math.random() < 0.7) {
      const backX = ship.x - Math.cos(ship.angle) * 12;
      const backY = ship.y - Math.sin(ship.angle) * 12;
      const spread = rand(-0.35, 0.35);
      const sp = rand(40, 110);
      particles.push({
        x: backX,
        y: backY,
        vx: ship.vx * 0.25 - Math.cos(ship.angle + spread) * sp,
        vy: ship.vy * 0.25 - Math.sin(ship.angle + spread) * sp,
        life: rand(0.18, 0.42),
        maxLife: 0.42,
        size: rand(1.0, 2.2),
        accent: true,
      });
    }

    // Smooth camera with subtle velocity look-ahead
    const targetCamX = ship.x + ship.vx * 0.24;
    const targetCamY = ship.y + ship.vy * 0.24;
    cam.x += (targetCamX - cam.x) * Math.min(1, dt * 5.5);
    cam.y += (targetCamY - cam.y) * Math.min(1, dt * 5.5);

    const maxDist = worldRadius();

    // Recycle distant planets cleanly ahead of ship
    for (let i = 0; i < planets.length; i += 1) {
      const pl = planets[i];
      if (Math.hypot(pl.x - ship.x, pl.y - ship.y) > maxDist * 1.35) {
        const [nx, ny] = spawnPointAroundShip(maxDist * 0.72, maxDist * 1.05, true);
        const fresh = createPlanet(nx, ny, pl.styleIdx + 1);
        planets[i] = fresh;
        for (let k = 0; k < 2; k += 1) {
          const a = rand(0, Math.PI * 2);
          const d = fresh.radius + rand(44, 80);
          shards.push(createShard(fresh.x + Math.cos(a) * d, fresh.y + Math.sin(a) * d));
        }
      }
    }

    // Warp gates
    for (let i = 0; i < warpGates.length; i += 1) {
      const g = warpGates[i];
      g.angle += dt * 0.55;
      g.cooldown = Math.max(0, g.cooldown - dt);
      const d = Math.hypot(g.x - ship.x, g.y - ship.y);

      if (d < g.radius + 10 && g.cooldown <= 0) {
        g.cooldown = 3;
        warpBoost = 1.35;
        ship.vx += Math.cos(ship.angle) * 240;
        ship.vy += Math.sin(ship.angle) * 240;
        spawnRing(g.x, g.y, 110, true);
        spawnBurst(g.x, g.y, 16, 180, true);
        if (userEngaged) {
          addScore(100);
          playTone(330, 880, 0.24, 'sine', 0.036);
        }
      } else if (d > maxDist * 1.25) {
        const [gx, gy] = spawnPointAroundShip(maxDist * 0.65, maxDist * 1.0, true);
        warpGates[i] = createWarpGate(gx, gy);
      }
    }

    // Update lasers & check hits against asteroids
    for (let i = lasers.length - 1; i >= 0; i -= 1) {
      const l = lasers[i];
      l.x += l.vx * dt;
      l.y += l.vy * dt;
      l.life -= dt;
      if (l.life <= 0) {
        lasers.splice(i, 1);
        continue;
      }

      let hit = false;
      for (let j = asteroids.length - 1; j >= 0; j -= 1) {
        const a = asteroids[j];
        if (Math.hypot(l.x - a.x, l.y - a.y) < a.radius + 5) {
          hit = true;
          a.hp -= 1;
          a.hitFlash = 0.12;
          spawnBurst(l.x, l.y, 6, 120, true);

          if (a.hp <= 0) {
            asteroids.splice(j, 1);
            spawnBurst(a.x, a.y, a.size === 'large' ? 16 : 10, 170, true);
            spawnRing(a.x, a.y, a.radius * 2.2, true);
            shake = Math.min(6, shake + (a.size === 'large' ? 3.2 : 1.8));
            addScore(a.size === 'large' ? 25 : 40);
            playTone(a.size === 'large' ? 180 : 280, 75, 0.16, 'triangle', 0.035);

            if (a.size === 'large') {
              for (let k = 0; k < 2; k += 1) {
                asteroids.push(
                  createAsteroid(a.x + rand(-10, 10), a.y + rand(-10, 10), 'small')
                );
              }
            } else {
              for (let k = 0; k < 2; k += 1) {
                const sa = rand(0, Math.PI * 2);
                shards.push(
                  createShard(a.x, a.y, Math.cos(sa) * rand(25, 65), Math.sin(sa) * rand(25, 65))
                );
              }
            }
          } else {
            playTone(320, 210, 0.06, 'sine', 0.02);
          }
          break;
        }
      }

      if (hit) lasers.splice(i, 1);
    }

    // Update asteroids & ship bounce
    for (let i = asteroids.length - 1; i >= 0; i -= 1) {
      const a = asteroids[i];
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.angle += a.spin * dt;
      a.hitFlash = Math.max(0, a.hitFlash - dt);

      const dShip = Math.hypot(a.x - ship.x, a.y - ship.y);
      if (dShip < a.radius + 12) {
        const nx = (ship.x - a.x) / (dShip || 1);
        const ny = (ship.y - a.y) / (dShip || 1);
        ship.x = a.x + nx * (a.radius + 13);
        ship.y = a.y + ny * (a.radius + 13);
        ship.vx = nx * 165;
        ship.vy = ny * 165;
        a.vx -= nx * 60;
        a.vy -= ny * 60;
        ship.shieldTimer = 0.55;
        shake = 4.5;
        combo = 1;
        comboTimer = 0;
        updateHud();
        spawnRing(ship.x, ship.y, 44, false);
        playTone(150, 70, 0.18, 'sine', 0.032);
      } else if (dShip > maxDist * 1.15) {
        asteroids.splice(i, 1);
      }
    }

    while (asteroids.length < 11) {
      const [ax, ay] = spawnPointAroundShip(maxDist * 0.58, maxDist * 0.96, true);
      asteroids.push(createAsteroid(ax, ay, 'large'));
    }

    // Update collectible star shards
    for (let i = shards.length - 1; i >= 0; i -= 1) {
      const sh = shards[i];
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.vx *= Math.pow(0.35, dt);
      sh.vy *= Math.pow(0.35, dt);
      sh.angle += dt * 1.8;
      sh.pulse += dt * 3.6;

      const dx = ship.x - sh.x;
      const dy = ship.y - sh.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 135) {
        const pull = (1 - dist / 135) * 420;
        sh.vx += (dx / (dist || 1)) * pull * dt;
        sh.vy += (dy / (dist || 1)) * pull * dt;
      }

      if (dist < 18) {
        shards.splice(i, 1);
        spawnRing(sh.x, sh.y, 34, true);
        spawnBurst(sh.x, sh.y, 7, 100, true);
        if (userEngaged) {
          addScore(10);
          playTone(580 + combo * 55, 880 + combo * 65, 0.14, 'sine', 0.026);
        }
        continue;
      }

      if (dist > maxDist * 1.2) {
        shards.splice(i, 1);
      }
    }

    while (shards.length < 9) {
      const [sx, sy] = spawnPointAroundShip(180, maxDist * 0.85, true);
      shards.push(createShard(sx, sy));
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.pow(0.25, dt);
      pt.vy *= Math.pow(0.25, dt);
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    // Expanding shockwave/chime rings
    for (let i = rings.length - 1; i >= 0; i -= 1) {
      const r = rings[i];
      r.r += (r.maxR - r.r) * Math.min(1, dt * 8);
      r.alpha -= dt * 1.5;
      if (r.alpha <= 0.01) rings.splice(i, 1);
    }
  }

  /* ========================================================================
     Rendering
     ======================================================================== */

  function draw() {
    const p = palette();
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, width, height);

    const shakeX = shake > 0 ? rand(-shake, shake) : 0;
    const shakeY = shake > 0 ? rand(-shake, shake) : 0;

    // 1. Subtle parallax nebulae
    for (const n of nebulae) {
      const sx = (((n.x * width - cam.x * n.depth) % (width + n.r * 2)) + width + n.r * 2) % (width + n.r * 2) - n.r;
      const sy = (((n.y * height - cam.y * n.depth) % (height + n.r * 2)) + height + n.r * 2) % (height + n.r * 2) - n.r;
      const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r);
      grad.addColorStop(0, p.nebula[n.colorIdx]);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, n.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Parallax starfield
    for (const st of stars) {
      const sx = (((st.x * width - cam.x * st.depth) % width) + width) % width;
      const sy = (((st.y * height - cam.y * st.depth) % height) + height) % height;
      const tw = 0.72 + 0.28 * Math.sin(elapsed * 1.6 + st.twinkle);
      ctx.fillStyle = p.starColors[st.layer];
      ctx.globalAlpha = tw;
      ctx.beginPath();
      ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // World-space transform
    ctx.save();
    ctx.translate(width / 2 - cam.x + shakeX, height / 2 - cam.y + shakeY);

    // 3. Planets & gravity wells
    for (const pl of planets) {
      const style = p.planets[pl.styleIdx];

      // Subtle architectural gravity ring
      ctx.strokeStyle = p.ringStroke;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(pl.x, pl.y, pl.gravityRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Whisper gravity tether when ship is inside slingshot zone
      const dShip = Math.hypot(pl.x - ship.x, pl.y - ship.y);
      if (dShip < pl.gravityRadius) {
        ctx.save();
        ctx.strokeStyle = p.tether;
        ctx.setLineDash([3, 5]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ship.x, ship.y);
        ctx.lineTo(pl.x, pl.y);
        ctx.stroke();
        ctx.restore();
      }

      // Soft planetary aura
      const glow = ctx.createRadialGradient(pl.x, pl.y, pl.radius * 0.6, pl.x, pl.y, pl.radius * 1.65);
      glow.addColorStop(0, style.ring);
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(pl.x, pl.y, pl.radius * 1.65, 0, Math.PI * 2);
      ctx.fill();

      // Planet sphere
      ctx.fillStyle = style.body;
      ctx.strokeStyle = style.rim;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(pl.x, pl.y, pl.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Optional tilted ring
      if (pl.hasRing) {
        ctx.save();
        ctx.translate(pl.x, pl.y);
        ctx.rotate(pl.ringTilt);
        ctx.strokeStyle = style.ring;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, pl.radius * 1.72, pl.radius * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 4. Warp gates
    for (const g of warpGates) {
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(g.angle);
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 1.4;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.arc(0, 0, g.radius, 0.25, Math.PI - 0.25);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, g.radius, Math.PI + 0.25, Math.PI * 2 - 0.25);
      ctx.stroke();
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.arc(0, 0, g.radius * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Collectible starlight shards
    for (const sh of shards) {
      const s = 4.6 + Math.sin(sh.pulse) * 1.1;
      ctx.save();
      ctx.translate(sh.x, sh.y);
      ctx.rotate(sh.angle);
      ctx.fillStyle = p.accentSoft;
      ctx.beginPath();
      ctx.arc(0, 0, s * 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = p.accentBright;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.65, 0);
      ctx.lineTo(0, s);
      ctx.lineTo(-s * 0.65, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 6. Geometric asteroids
    for (const a of asteroids) {
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(a.angle);
      ctx.beginPath();
      a.verts.forEach(([vx, vy], idx) => {
        if (idx === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      });
      ctx.closePath();
      ctx.fillStyle = a.hitFlash > 0 ? p.accentSoft : p.asteroidFill;
      ctx.fill();
      ctx.strokeStyle = a.hitFlash > 0 ? p.accentBright : p.asteroidStroke;
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Subtle inner facet line
      if (a.verts.length >= 6) {
        ctx.strokeStyle = p.asteroidInner;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.verts[0][0], a.verts[0][1]);
        ctx.lineTo(a.verts[3][0] * 0.45, a.verts[3][1] * 0.45);
        ctx.lineTo(a.verts[5][0], a.verts[5][1]);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 7. Expanding rings
    for (const r of rings) {
      ctx.strokeStyle = r.accent ? p.accent : p.shield;
      ctx.globalAlpha = Math.max(0, r.alpha);
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 8. Particles
    for (const pt of particles) {
      ctx.fillStyle = pt.accent ? p.accentBright : p.shipStroke;
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife) * 0.8;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 9. Pulse lasers
    ctx.strokeStyle = p.accentBright;
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.1;
    for (const l of lasers) {
      ctx.beginPath();
      ctx.moveTo(l.x, l.y);
      ctx.lineTo(l.x - Math.cos(l.angle) * 14, l.y - Math.sin(l.angle) * 14);
      ctx.stroke();
    }

    // 10. Ship ion ribbon trail
    const [tr, tg, tb] = p.trailRgb;
    if (ship.trail.length > 2) {
      ctx.lineCap = 'round';
      for (let i = 1; i < ship.trail.length; i += 1) {
        const t = i / ship.trail.length;
        ctx.strokeStyle = `rgba(${tr}, ${tg}, ${tb}, ${(t * t * 0.42).toFixed(3)})`;
        ctx.lineWidth = 0.8 + t * 1.6;
        ctx.beginPath();
        ctx.moveTo(ship.trail[i - 1][0], ship.trail[i - 1][1]);
        ctx.lineTo(ship.trail[i][0], ship.trail[i][1]);
        ctx.stroke();
      }
    }

    // 11. Ship vector hull
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);

    if (ship.shieldTimer > 0) {
      ctx.strokeStyle = p.shield;
      ctx.globalAlpha = ship.shieldTimer * 1.4;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Engine glow
    if (ship.thrusting) {
      const flicker = rand(6, 12) * (warpBoost > 0 ? 1.7 : 1);
      ctx.fillStyle = p.accent;
      ctx.beginPath();
      ctx.moveTo(-9, -3.5);
      ctx.lineTo(-9 - flicker, 0);
      ctx.lineTo(-9, 3.5);
      ctx.closePath();
      ctx.fill();
    }

    // Clean sleek delta craft
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-10, -8.5);
    ctx.lineTo(-6.5, 0);
    ctx.lineTo(-10, 8.5);
    ctx.closePath();
    ctx.fillStyle = p.shipFill;
    ctx.fill();
    ctx.strokeStyle = p.shipStroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Subtle cockpit accent dot
    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.arc(2.5, 0, 1.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    ctx.restore();
  }

  /* ========================================================================
     Loop & Event Listeners
     ======================================================================== */

  function tick(now) {
    if (!running) return;
    const dt = lastTime ? Math.min(0.04, (now - lastTime) / 1000) : 0.016;
    lastTime = now;
    if (!paused) update(dt);
    draw();
    rafId = requestAnimationFrame(tick);
  }

  function getPos(e) {
    const rect = canvas.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top];
  }

  function onPointerMove(e) {
    const [x, y] = getPos(e);
    pointer.x = x;
    pointer.y = y;
    pointer.active = true;
    pointer.lastMoved = elapsed;
    if (!userEngaged) {
      userEngaged = true;
      updateHud();
    }
  }

  function onPointerDown(e) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    unlockAudio();
    const [x, y] = getPos(e);
    pointer.x = x;
    pointer.y = y;
    pointer.active = true;
    pointer.down = true;
    pointer.lastMoved = elapsed;
    if (!userEngaged) {
      userEngaged = true;
      updateHud();
    }
    const worldX = cam.x - width / 2 + x;
    const worldY = cam.y - height / 2 + y;
    fireLaser(Math.atan2(worldY - ship.y, worldX - ship.x));
  }

  function onPointerUp() {
    pointer.down = false;
  }

  function onPointerLeave() {
    pointer.down = false;
    pointer.active = false;
  }

  function onKeyDown(e) {
    if (!running) return;
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) {
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'shift'].includes(k)) {
      if (k === ' ' || k.startsWith('arrow')) e.preventDefault();
      unlockAudio();
      keys.add(k);
    }
  }

  function onKeyUp(e) {
    keys.delete(e.key.toLowerCase());
  }

  function onBlur() {
    keys.clear();
    pointer.down = false;
  }

  function reset() {
    score = 0;
    combo = 1;
    comboTimer = 0;
    shake = 0;
    warpBoost = 0;
    ship.x = 0;
    ship.y = 0;
    ship.vx = 45;
    ship.vy = -14;
    ship.angle = -0.3;
    ship.shieldTimer = 0;
    ship.trail = [];
    cam.x = 0;
    cam.y = 0;
    initWorld();
  }

  function togglePause() {
    paused = !paused;
    if (onPauseChange) onPauseChange(paused);
  }

  function start() {
    if (running) return;
    resize();
    if (stars.length === 0) initWorld();
    running = true;
    lastTime = 0;
    rafId = requestAnimationFrame(tick);
  }

  function stop() {
    running = false;
    keys.clear();
    pointer.down = false;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointerleave', onPointerLeave);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  window.addEventListener('resize', () => {
    if (running) resize();
  });

  return { start, stop, reset, togglePause, isPaused: () => paused };
}
