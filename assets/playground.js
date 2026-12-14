/**
 * Ascendo — Quiet Interactive Math & Physics Canvas
 *
 * Four self-contained, HiDPI, theme-aware generative modes:
 *  - orbits:    Newtonian slingshot gravity with live trajectory prediction
 *  - harmonics: Damped musical-ratio harmonograph plotter
 *  - waves:     2D multi-source wave interference lattice
 *  - life:      Conway's Game of Life with subtle afterglow
 */

const MODES = ['orbits', 'harmonics', 'waves', 'life'];

const PALETTES = {
  dark: {
    bg: '#0c0c0b',
    ink: 'rgba(241, 240, 236, 0.9)',
    inkSoft: 'rgba(241, 240, 236, 0.35)',
    inkFaint: 'rgba(241, 240, 236, 0.09)',
    grid: 'rgba(241, 240, 236, 0.045)',
    sunCore: '#f4f2ea',
    sunGlow: 'rgba(214, 184, 141, 0.2)',
    accents: ['#d6b88d', '#7ea6d8', '#6fb0b2', '#8db08f', '#c7c2b8'],
    preview: 'rgba(214, 184, 141, 0.55)',
    cellAlive: 'rgba(241, 240, 236, 0.85)',
    cellTrail: [214, 184, 141],
  },
  light: {
    bg: '#f7f7f5',
    ink: 'rgba(20, 20, 19, 0.86)',
    inkSoft: 'rgba(20, 20, 19, 0.36)',
    inkFaint: 'rgba(20, 20, 19, 0.08)',
    grid: 'rgba(20, 20, 19, 0.05)',
    sunCore: '#141413',
    sunGlow: 'rgba(140, 109, 67, 0.16)',
    accents: ['#8c6d43', '#3f6396', '#356d6f', '#4e6f50', '#5e5c57'],
    preview: 'rgba(140, 109, 67, 0.55)',
    cellAlive: 'rgba(20, 20, 19, 0.82)',
    cellTrail: [140, 109, 67],
  },
};

const HARMONIC_RATIOS = [
  [3, 2],
  [4, 3],
  [5, 4],
  [5, 3],
  [7, 5],
  [8, 5],
  [9, 7],
  [7, 4],
];

export function createPlayground({ canvas, readoutEl, onModeChange, onPauseChange }) {
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let dpr = 1;
  let running = false;
  let paused = false;
  let rafId = null;
  let lastTime = 0;
  let mode = 'orbits';

  // Pointer state
  const pointer = {
    down: false,
    x: 0,
    y: 0,
    startX: 0,
    startY: 0,
    inside: false,
  };

  // Mode states
  let orbitState = null;
  let harmonicState = null;
  let waveState = null;
  let lifeState = null;

  function palette() {
    const isDark = document.documentElement.dataset.theme === 'dark';
    return isDark ? PALETTES.dark : PALETTES.light;
  }

  function setReadout(text) {
    if (readoutEl) readoutEl.textContent = text;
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

    if (mode === 'harmonics' && harmonicState) {
      resetHarmonics(harmonicState.ratioIndex);
    } else if (mode === 'life' && lifeState) {
      resetLife();
    } else if (mode === 'orbits' && orbitState) {
      orbitState.cx = width / 2;
      orbitState.cy = height / 2;
    } else if (mode === 'waves' && waveState) {
      resetWaves();
    }
  }

  /* ========================================================================
     Mode 1: Orbits (Newtonian Slingshot Gravity)
     ======================================================================== */

  function resetOrbits() {
    const cx = width / 2;
    const cy = height / 2;
    const G = 360000;
    const scale = Math.min(width, height);
    const radii = [scale * 0.145, scale * 0.235, scale * 0.335];
    const angles = [-0.6, 1.9, 3.85];
    const sizes = [3.6, 4.4, 3.2];

    const bodies = radii.map((r, i) => {
      const a = angles[i];
      const speed = Math.sqrt(G / r) * (i === 1 ? 0.94 : 1.0);
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      const vx = -Math.sin(a) * speed;
      const vy = Math.cos(a) * speed;
      return {
        x,
        y,
        vx,
        vy,
        mass: sizes[i] * 0.9,
        radius: sizes[i],
        colorIdx: i,
        trail: [],
      };
    });

    // Warm up trails so luminous orbital arcs are visible on first frame
    orbitState = {
      cx,
      cy,
      G,
      bodies,
      launched: false,
      colorCounter: bodies.length,
      stars: Array.from({ length: 48 }, () => ({
        x: Math.random(),
        y: Math.random(),
        r: Math.random() * 1.1 + 0.4,
        a: Math.random() * 0.35 + 0.1,
      })),
    };

    for (let step = 0; step < 120; step += 1) {
      stepOrbitsPhysics(0.022);
    }

    updateOrbitReadout();
  }

  function updateOrbitReadout() {
    if (!orbitState) return;
    const count = orbitState.bodies.length;
    const label = `${count} ${count === 1 ? 'body' : 'bodies'}`;
    setReadout(orbitState.launched ? label : `${label} · drag to launch`);
  }

  function computeOrbitAccel(x, y, cx, cy, G, bodies, skipIndex = -1) {
    let dx = cx - x;
    let dy = cy - y;
    let distSq = dx * dx + dy * dy + 320;
    let inv = G / (distSq * Math.sqrt(distSq));
    let ax = dx * inv;
    let ay = dy * inv;

    // Gentle mutual attraction between orbiting bodies
    for (let j = 0; j < bodies.length; j += 1) {
      if (j === skipIndex) continue;
      const other = bodies[j];
      dx = other.x - x;
      dy = other.y - y;
      distSq = dx * dx + dy * dy + 420;
      inv = (other.mass * 900) / (distSq * Math.sqrt(distSq));
      ax += dx * inv;
      ay += dy * inv;
    }
    return [ax, ay];
  }

  function stepOrbitsPhysics(dt) {
    const s = orbitState;
    if (!s) return;
    const substeps = 2;
    const h = dt / substeps;
    const maxDist = Math.max(width, height) * 2.2;

    for (let step = 0; step < substeps; step += 1) {
      for (let i = 0; i < s.bodies.length; i += 1) {
        const b = s.bodies[i];
        const [ax, ay] = computeOrbitAccel(b.x, b.y, s.cx, s.cy, s.G, s.bodies, i);
        b.vx += ax * h;
        b.vy += ay * h;
        b.x += b.vx * h;
        b.y += b.vy * h;
      }
    }

    let pruned = false;
    for (let i = s.bodies.length - 1; i >= 0; i -= 1) {
      const b = s.bodies[i];
      const dist = Math.hypot(b.x - s.cx, b.y - s.cy);
      if (dist < 10 || dist > maxDist) {
        s.bodies.splice(i, 1);
        pruned = true;
        continue;
      }
      b.trail.push([b.x, b.y]);
      if (b.trail.length > 150) b.trail.shift();
    }

    if (pruned) updateOrbitReadout();
  }

  function drawOrbits(dt) {
    const p = palette();
    const s = orbitState;
    if (!s) return;

    if (!paused) {
      stepOrbitsPhysics(Math.min(dt, 0.032));
    }

    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, width, height);

    // Subtle faint reference rings & star dust
    ctx.fillStyle = p.inkFaint;
    for (const star of s.stars) {
      ctx.beginPath();
      ctx.arc(star.x * width, star.y * height, star.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = p.grid;
    ctx.lineWidth = 1;
    const baseR = Math.min(width, height) * 0.145;
    for (let k = 1; k <= 3; k += 1) {
      ctx.beginPath();
      ctx.arc(s.cx, s.cy, baseR * k * 0.88, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Central sun glow + core
    const grad = ctx.createRadialGradient(s.cx, s.cy, 2, s.cx, s.cy, 38);
    grad.addColorStop(0, p.sunGlow);
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(s.cx, s.cy, 38, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = p.sunCore;
    ctx.beginPath();
    ctx.arc(s.cx, s.cy, 6.5, 0, Math.PI * 2);
    ctx.fill();

    // Bodies & silky fading trails
    for (const b of s.bodies) {
      const accent = p.accents[b.colorIdx % p.accents.length];
      const len = b.trail.length;
      if (len > 2) {
        ctx.lineCap = 'round';
        for (let i = 1; i < len; i += 1) {
          const t = i / len;
          ctx.strokeStyle = accent;
          ctx.globalAlpha = t * t * 0.72;
          ctx.lineWidth = 0.75 + t * 1.35;
          ctx.beginPath();
          ctx.moveTo(b.trail[i - 1][0], b.trail[i - 1][1]);
          ctx.lineTo(b.trail[i][0], b.trail[i][1]);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.18;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius * 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Live predicted trajectory while dragging
    if (pointer.down) {
      const vx = (pointer.x - pointer.startX) * 0.78;
      const vy = (pointer.y - pointer.startY) * 0.78;

      // Launch anchor & vector
      ctx.strokeStyle = p.preview;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(pointer.startX, pointer.startY, 4.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(pointer.startX, pointer.startY);
      ctx.lineTo(pointer.x, pointer.y);
      ctx.stroke();

      // Forward-integrated dotted trajectory preview
      let px = pointer.startX;
      let py = pointer.startY;
      let pvx = vx;
      let pvy = vy;
      const ph = 0.025;

      ctx.fillStyle = p.preview;
      for (let i = 0; i < 120; i += 1) {
        const [ax, ay] = computeOrbitAccel(px, py, s.cx, s.cy, s.G, s.bodies, -1);
        pvx += ax * ph;
        pvy += ay * ph;
        px += pvx * ph;
        py += pvy * ph;
        if (Math.hypot(px - s.cx, py - s.cy) < 10) break;
        if (i % 3 === 0) {
          ctx.globalAlpha = (1 - i / 120) * 0.65;
          ctx.beginPath();
          ctx.arc(px, py, 1.35, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  function launchOrbitBody() {
    const s = orbitState;
    if (!s) return;
    const dx = pointer.x - pointer.startX;
    const dy = pointer.y - pointer.startY;
    const dragDist = Math.hypot(dx, dy);

    let vx;
    let vy;
    if (dragDist < 6) {
      // Quick click: inject into a clean circular orbit at click point
      const rx = pointer.startX - s.cx;
      const ry = pointer.startY - s.cy;
      const r = Math.max(40, Math.hypot(rx, ry));
      const speed = Math.sqrt(s.G / r);
      vx = (-ry / r) * speed;
      vy = (rx / r) * speed;
    } else {
      vx = dx * 0.78;
      vy = dy * 0.78;
    }

    if (s.bodies.length >= 24) {
      s.bodies.shift();
    }

    s.bodies.push({
      x: pointer.startX,
      y: pointer.startY,
      vx,
      vy,
      mass: 3.4,
      radius: 3.6,
      colorIdx: s.colorCounter++,
      trail: [[pointer.startX, pointer.startY]],
    });
    s.launched = true;
    updateOrbitReadout();
  }

  /* ========================================================================
     Mode 2: Harmonics (Damped Harmonograph Plotter)
     ======================================================================== */

  function resetHarmonics(nextIndex) {
    const idx =
      typeof nextIndex === 'number'
        ? nextIndex % HARMONIC_RATIOS.length
        : Math.floor(Math.random() * HARMONIC_RATIOS.length);
    const [f1, f2] = HARMONIC_RATIOS[idx];
    harmonicState = {
      ratioIndex: idx,
      f1,
      f2,
      f3: f1 * 0.5 + 0.008,
      f4: f2 * 0.5 - 0.006,
      p1: Math.PI * 0.25,
      p2: Math.PI * 0.65,
      p3: Math.PI * 0.1,
      p4: Math.PI * 0.9,
      detune: 0.009,
      damping: 0.011,
      t: 18,
      maxT: 115,
      points: [],
    };
    setReadout(`ratio ${f1}:${f2} · move to morph · click to cycle`);
  }

  function sampleHarmonograph(s, t, phaseShift) {
    const scale = Math.min(width, height) * 0.34;
    const env = Math.exp(-s.damping * t);
    const x =
      width / 2 +
      scale *
        env *
        (0.68 * Math.sin((s.f1 + s.detune) * t + s.p1 + phaseShift) +
          0.32 * Math.sin(s.f3 * t + s.p3));
    const y =
      height / 2 +
      scale *
        env *
        (0.68 * Math.sin(s.f2 * t + s.p2) +
          0.32 * Math.sin(s.f4 * t + s.p4 - phaseShift * 0.5));
    return [x, y];
  }

  function drawHarmonics(dt) {
    const p = palette();
    const s = harmonicState;
    if (!s) return;

    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, width, height);

    // Subtle hairline crosshair axes
    ctx.strokeStyle = p.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(width / 2, height * 0.12);
    ctx.lineTo(width / 2, height * 0.88);
    ctx.moveTo(width * 0.16, height / 2);
    ctx.lineTo(width * 0.84, height / 2);
    ctx.stroke();

    const phaseShift = pointer.inside ? ((pointer.x / width) - 0.5) * 1.4 : 0;
    const liveDetune = pointer.inside ? 0.004 + (pointer.y / height) * 0.018 : 0.009;
    s.detune += (liveDetune - s.detune) * 0.08;

    if (!paused) {
      s.t = Math.min(s.maxT, s.t + Math.min(dt, 0.032) * 14);
      if (s.t >= s.maxT) {
        s.p1 += 0.004;
      }
    }

    const totalSteps = Math.max(80, Math.floor(s.t * 28));
    const stepDt = s.t / totalSteps;
    const accent = p.accents[s.ratioIndex % p.accents.length];

    ctx.beginPath();
    for (let i = 0; i <= totalSteps; i += 1) {
      const [x, y] = sampleHarmonograph(s, i * stepDt, phaseShift);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 1.05;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Drawing pen tip
    const [tipX, tipY] = sampleHarmonograph(s, s.t, phaseShift);
    ctx.fillStyle = p.ink;
    ctx.beginPath();
    ctx.arc(tipX, tipY, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  /* ========================================================================
     Mode 3: Waves (2D Interference Lattice)
     ======================================================================== */

  function resetWaves() {
    const spread = Math.min(width, height) * 0.2;
    waveState = {
      time: 0,
      sources: [
        { x: width / 2 - spread, y: height / 2 },
        { x: width / 2 + spread, y: height / 2 },
      ],
    };
    setReadout('2 sources · click to add ripple');
  }

  function drawWaves(dt) {
    const p = palette();
    const s = waveState;
    if (!s) return;

    if (!paused) {
      s.time += Math.min(dt, 0.032) * 3.1;
    }

    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, width, height);

    const spacing = Math.max(22, Math.min(30, Math.round(Math.min(width, height) / 28)));
    const cols = Math.floor(width / spacing);
    const rows = Math.floor(height / spacing);
    const offsetX = (width - (cols - 1) * spacing) / 2;
    const offsetY = (height - (rows - 1) * spacing) / 2;

    const k = 0.075;
    const activeSources = pointer.inside
      ? [...s.sources, { x: pointer.x, y: pointer.y, cursor: true }]
      : s.sources;
    const denom = Math.max(1, activeSources.length * 0.75);
    const accent = p.accents[2];

    for (let r = 0; r < rows; r += 1) {
      const y = offsetY + r * spacing;
      for (let c = 0; c < cols; c += 1) {
        const x = offsetX + c * spacing;
        let sum = 0;
        for (let i = 0; i < activeSources.length; i += 1) {
          const src = activeSources[i];
          const d = Math.hypot(x - src.x, y - src.y);
          const weight = src.cursor ? 0.65 : 1;
          sum += (Math.sin(d * k - s.time) * weight) / (1 + d * 0.0024);
        }
        const amp = sum / denom; // roughly -1..1
        const radius = Math.max(0.8, 1.9 + amp * 2.1);
        const alpha = Math.max(0.08, Math.min(0.88, 0.32 + amp * 0.45));

        ctx.fillStyle = amp > 0.28 ? accent : p.ink;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // Subtle emitter markers
    ctx.strokeStyle = p.inkSoft;
    ctx.lineWidth = 1;
    for (const src of s.sources) {
      ctx.beginPath();
      ctx.arc(src.x, src.y, 6, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  /* ========================================================================
     Mode 4: Life (Minimalist Conway's Game of Life)
     ======================================================================== */

  function resetLife() {
    const cell = 14;
    const cols = Math.max(20, Math.floor(width / cell));
    const rows = Math.max(16, Math.floor(height / cell));
    const grid = new Uint8Array(cols * rows);
    const glow = new Float32Array(cols * rows);

    // Seed an airy symmetric cluster in the center
    const cx = Math.floor(cols / 2);
    const cy = Math.floor(rows / 2);
    const rx = Math.max(8, Math.floor(cols * 0.16));
    const ry = Math.max(6, Math.floor(rows * 0.2));

    for (let dy = 0; dy <= ry; dy += 1) {
      for (let dx = 0; dx <= rx; dx += 1) {
        if (Math.random() < 0.26) {
          const pts = [
            [cx + dx, cy + dy],
            [cx - dx, cy + dy],
            [cx + dx, cy - dy],
            [cx - dx, cy - dy],
          ];
          for (const [gx, gy] of pts) {
            if (gx >= 0 && gx < cols && gy >= 0 && gy < rows) {
              grid[gy * cols + gx] = 1;
              glow[gy * cols + gx] = 1;
            }
          }
        }
      }
    }

    lifeState = {
      cell,
      cols,
      rows,
      offsetX: Math.floor((width - cols * cell) / 2),
      offsetY: Math.floor((height - rows * cell) / 2),
      grid,
      next: new Uint8Array(cols * rows),
      glow,
      gen: 0,
      accum: 0,
    };
    setReadout('gen 0 · drag to draw');
  }

  function stepLife() {
    const s = lifeState;
    if (!s) return;
    const { cols, rows, grid, next, glow } = s;

    for (let y = 0; y < rows; y += 1) {
      const yUp = (y - 1 + rows) % rows;
      const yDn = (y + 1) % rows;
      for (let x = 0; x < cols; x += 1) {
        const xL = (x - 1 + cols) % cols;
        const xR = (x + 1) % cols;
        const n =
          grid[yUp * cols + xL] +
          grid[yUp * cols + x] +
          grid[yUp * cols + xR] +
          grid[y * cols + xL] +
          grid[y * cols + xR] +
          grid[yDn * cols + xL] +
          grid[yDn * cols + x] +
          grid[yDn * cols + xR];

        const idx = y * cols + x;
        const alive = grid[idx] === 1;
        const nextAlive = alive ? n === 2 || n === 3 : n === 3;
        next[idx] = nextAlive ? 1 : 0;
        glow[idx] = nextAlive ? 1 : Math.max(0, glow[idx] - 0.22);
      }
    }

    s.grid = next;
    s.next = grid;
    s.gen += 1;
    setReadout(`gen ${s.gen} · drag to draw`);
  }

  function paintLifeAt(px, py) {
    const s = lifeState;
    if (!s) return;
    const gx = Math.floor((px - s.offsetX) / s.cell);
    const gy = Math.floor((py - s.offsetY) / s.cell);
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        if (Math.abs(dx) + Math.abs(dy) > 1 && Math.random() > 0.35) continue;
        const x = gx + dx;
        const y = gy + dy;
        if (x >= 0 && x < s.cols && y >= 0 && y < s.rows) {
          const idx = y * s.cols + x;
          s.grid[idx] = 1;
          s.glow[idx] = 1;
        }
      }
    }
  }

  function drawLife(dt) {
    const p = palette();
    const s = lifeState;
    if (!s) return;

    if (!paused) {
      s.accum += Math.min(dt, 0.05);
      if (s.accum >= 0.1) {
        s.accum = 0;
        stepLife();
      }
    }

    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, width, height);

    const { cell, cols, rows, offsetX, offsetY, grid, glow } = s;
    const [tr, tg, tb] = p.cellTrail;
    const pad = 2.5;
    const size = cell - pad * 2;

    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const idx = y * cols + x;
        const g = glow[idx];
        if (g <= 0.02) continue;
        const rx = offsetX + x * cell + pad;
        const ry = offsetY + y * cell + pad;

        if (grid[idx] === 1) {
          ctx.fillStyle = p.cellAlive;
        } else {
          ctx.fillStyle = `rgba(${tr}, ${tg}, ${tb}, ${(g * 0.28).toFixed(3)})`;
        }
        ctx.fillRect(rx, ry, size, size);
      }
    }
  }

  /* ========================================================================
     Loop, Pointer Input & Public API
     ======================================================================== */

  function tick(now) {
    if (!running) return;
    const dt = lastTime ? (now - lastTime) / 1000 : 0.016;
    lastTime = now;

    if (mode === 'orbits') drawOrbits(dt);
    else if (mode === 'harmonics') drawHarmonics(dt);
    else if (mode === 'waves') drawWaves(dt);
    else if (mode === 'life') drawLife(dt);

    rafId = requestAnimationFrame(tick);
  }

  function getPointerPos(e) {
    const rect = canvas.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top];
  }

  function handlePointerDown(e) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    canvas.setPointerCapture(e.pointerId);
    const [x, y] = getPointerPos(e);
    pointer.down = true;
    pointer.inside = true;
    pointer.startX = x;
    pointer.startY = y;
    pointer.x = x;
    pointer.y = y;

    if (mode === 'harmonics' && harmonicState) {
      resetHarmonics(harmonicState.ratioIndex + 1);
    } else if (mode === 'waves' && waveState) {
      if (waveState.sources.length >= 6) waveState.sources.shift();
      waveState.sources.push({ x, y });
      const count = waveState.sources.length;
      setReadout(`${count} ${count === 1 ? 'source' : 'sources'} · click to add ripple`);
    } else if (mode === 'life') {
      paintLifeAt(x, y);
    }
  }

  function handlePointerMove(e) {
    const [x, y] = getPointerPos(e);
    pointer.x = x;
    pointer.y = y;
    pointer.inside = true;
    if (pointer.down && mode === 'life') {
      paintLifeAt(x, y);
    }
  }

  function handlePointerUp(e) {
    if (!pointer.down) return;
    const [x, y] = getPointerPos(e);
    pointer.x = x;
    pointer.y = y;
    pointer.down = false;

    if (mode === 'orbits') {
      launchOrbitBody();
    }
  }

  function handlePointerLeave() {
    pointer.inside = false;
  }

  function ensureModeReady(m) {
    if (m === 'orbits' && !orbitState) resetOrbits();
    else if (m === 'harmonics' && !harmonicState) resetHarmonics(0);
    else if (m === 'waves' && !waveState) resetWaves();
    else if (m === 'life' && !lifeState) resetLife();
  }

  function setMode(nextMode) {
    if (!MODES.includes(nextMode)) return;
    mode = nextMode;
    pointer.down = false;
    if (width === 0 || height === 0) resize();
    ensureModeReady(mode);
    if (mode === 'orbits') updateOrbitReadout();
    else if (mode === 'harmonics' && harmonicState) {
      setReadout(`ratio ${harmonicState.f1}:${harmonicState.f2} · move to morph · click to cycle`);
    } else if (mode === 'waves' && waveState) {
      const c = waveState.sources.length;
      setReadout(`${c} ${c === 1 ? 'source' : 'sources'} · click to add ripple`);
    } else if (mode === 'life' && lifeState) {
      setReadout(`gen ${lifeState.gen} · drag to draw`);
    }
    if (onModeChange) onModeChange(mode);
  }

  function resetCurrent() {
    if (mode === 'orbits') resetOrbits();
    else if (mode === 'harmonics') resetHarmonics((harmonicState?.ratioIndex ?? -1) + 1);
    else if (mode === 'waves') resetWaves();
    else if (mode === 'life') resetLife();
  }

  function togglePause() {
    paused = !paused;
    if (onPauseChange) onPauseChange(paused);
  }

  function cycleMode(delta) {
    const idx = MODES.indexOf(mode);
    setMode(MODES[(idx + delta + MODES.length) % MODES.length]);
  }

  function start() {
    if (running) return;
    resize();
    ensureModeReady(mode);
    running = true;
    lastTime = 0;
    rafId = requestAnimationFrame(tick);
  }

  function stop() {
    running = false;
    pointer.down = false;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  canvas.addEventListener('pointerdown', handlePointerDown);
  canvas.addEventListener('pointermove', handlePointerMove);
  canvas.addEventListener('pointerup', handlePointerUp);
  canvas.addEventListener('pointercancel', handlePointerUp);
  canvas.addEventListener('pointerleave', handlePointerLeave);
  window.addEventListener('resize', () => {
    if (running) resize();
  });

  return {
    start,
    stop,
    setMode,
    cycleMode,
    resetCurrent,
    togglePause,
    getMode: () => mode,
    isPaused: () => paused,
    modes: MODES,
  };
}
