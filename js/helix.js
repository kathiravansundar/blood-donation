/* ============================================================
   helix.js – the glowing 3D "blood helix" behind the home hero.

   How it works (no libraries, just <canvas>):
   1. Two spiral strands are worked out as points in 3D
      (x = along the helix, y/z = around it).
   2. Each point is turned and squashed onto the flat screen
      with a simple perspective (far things look smaller).
   3. Everything is sorted far → near and drawn in that order,
      so the near strand covers the far one.
   4. The "rungs" between the strands glow like hot lava,
      and small ember sparks float around the helix.

   Motion: it spins slowly by itself, spins faster and drifts
   up when you scroll, and leans towards the mouse.
   ============================================================ */
(() => {
  const canvas = document.getElementById('helix');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const PERSPECTIVE = 700;     // bigger = flatter 3D
  const BASE_ANGLE = 1.15;     // tilt of the helix on screen (radians, ~66°)
  const SAMPLE = 7;            // px between points along a strand
  const RUNG_GAP = 21;         // px between glowing rungs
  const SPARK_COUNT = 70;

  let W = 0, H = 0, scale = 1;
  let spin = 0;                // turning angle
  let mouseX = 0, mouseY = 0;  // -1 … 1
  let leanX = 0, leanY = 0;    // smoothed mouse lean
  let running = false;
  let sparks = [];

  /* ---------- canvas size (sharp on high-DPI screens) ---------- */
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scale = Math.max(0.6, Math.min(1.3, Math.min(W, H) / 760));
    if (!sparks.length) sparks = Array.from({ length: SPARK_COUNT }, () => newSpark(true));
    if (reduceMotion) draw();
  }

  function newSpark(randomLife) {
    return {
      s: (Math.random() - 0.5) * 1.6,      // position along the helix (−0.8 … 0.8 of its length)
      turn: Math.random() * Math.PI * 2,   // angle around the helix
      dist: 1.05 + Math.random() * 0.9,    // distance from the centre (× radius)
      life: randomLife ? Math.random() : 0,
      speed: 0.002 + Math.random() * 0.004,
      size: 0.6 + Math.random() * 1.8,
    };
  }

  /* ---------- one frame ---------- */
  function draw() {
    ctx.clearRect(0, 0, W, H);

    const scroll = window.scrollY;
    leanX += (mouseX - leanX) * 0.05;
    leanY += (mouseY - leanY) * 0.05;

    const angle = BASE_ANGLE + leanX * 0.08;
    const cosA = Math.cos(angle), sinA = Math.sin(angle);
    const cx = W * (W < 760 ? 0.55 : 0.64) + leanX * 24;
    const cy = H * 0.5 - scroll * 0.35 + leanY * 16;   // drifts up while scrolling
    const R = 92 * scale;                               // helix radius
    const twist = (Math.PI * 2) / (340 * scale);        // one full turn every 340 px
    const turn = spin + scroll * 0.004;                 // spins faster with scroll
    const half = Math.hypot(W, H) * 0.62;               // long enough to cross the screen

    // 3D point (s along the helix, y/z around it) → screen point
    const project = (s, y, z) => {
      const p = PERSPECTIVE / (PERSPECTIVE + z);
      return {
        x: cx + (s * cosA - y * sinA) * p,
        y: cy + (s * sinA + y * cosA) * p,
        z,
        p,
      };
    };
    const strandPoint = (s, strand) => {
      const t = s * twist + turn + strand * Math.PI;
      return project(s, R * Math.cos(t), R * Math.sin(t));
    };
    const onScreen = (a, b) => !((a.x < -80 && b.x < -80) || (a.x > W + 80 && b.x > W + 80) || (a.y < -80 && b.y < -80) || (a.y > H + 80 && b.y > H + 80));

    // Collect everything to draw, with its depth
    const items = [];
    for (let strand = 0; strand < 2; strand++) {
      let prev = strandPoint(-half, strand);
      for (let s = -half + SAMPLE; s <= half; s += SAMPLE) {
        const pt = strandPoint(s, strand);
        if (onScreen(prev, pt)) items.push({ kind: 'strand', a: prev, b: pt, z: (prev.z + pt.z) / 2 });
        prev = pt;
      }
    }
    for (let s = -half; s <= half; s += RUNG_GAP) {
      const a = strandPoint(s, 0), b = strandPoint(s, 1);
      if (onScreen(a, b)) items.push({ kind: 'rung', a, b, z: (a.z + b.z) / 2 });
    }
    items.sort((m, n) => n.z - m.z); // far first

    ctx.lineCap = 'round';
    for (const it of items) {
      const near = (R - it.z) / (2 * R); // 0 = far, 1 = near
      const p = (it.a.p + it.b.p) / 2;
      if (it.kind === 'strand') drawStrand(it.a, it.b, near, p);
      else drawRung(it.a, it.b, near, p);
    }

    drawSparks(project, R, turn, half);
  }

  // Dark metal tube with a thin hot line inside
  // (solid colours + flat line ends, so the tube looks smooth, not dashed)
  function drawStrand(a, b, near, p) {
    const w = (9 + 6 * near) * scale * p;
    const shade = (base, extra) => Math.round(base + extra * near);
    line(a, b, w, `rgb(${shade(22, 46)}, ${shade(17, 34)}, ${shade(16, 30)})`, 'butt');
    line(a, b, w * 0.45, `rgb(${shade(40, 90)}, ${shade(32, 72)}, ${shade(30, 64)})`, 'butt');
    line(a, b, w * 0.16, `rgb(${shade(70, 150)}, ${shade(36, 50)}, ${shade(24, 16)})`, 'butt');
  }

  // Rung: dark casing + glowing molten core (deep red → orange)
  function drawRung(a, b, near, p) {
    const k = scale * p;
    line(a, b, 8 * k, `rgba(26, 18, 16, ${0.7 + 0.3 * near})`, 'round');
    ctx.globalCompositeOperation = 'lighter';
    const fade = 0.25 + 0.75 * near;
    line(a, b, 22 * k, `rgba(255, 30, 10, ${0.06 * fade})`, 'round');
    line(a, b, 10 * k, `rgba(255, 45, 15, ${0.28 * fade})`, 'round');
    line(a, b, 5 * k, `rgba(255, 85, 20, ${0.7 * fade})`, 'round');
    line(a, b, 2 * k, `rgba(255, 160, 70, ${0.85 * fade})`, 'round');
    ctx.globalCompositeOperation = 'source-over';
  }

  function line(a, b, width, color, cap = 'round') {
    ctx.lineCap = cap;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  // Embers floating around the helix
  function drawSparks(project, R, turn, half) {
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < sparks.length; i++) {
      const sp = sparks[i];
      if (!reduceMotion) {
        sp.life += sp.speed;
        sp.dist += 0.0025;
        if (sp.life >= 1) { sparks[i] = newSpark(false); continue; }
      }
      const t = sp.turn + turn * 0.6;
      const pt = project(sp.s * half, R * sp.dist * Math.cos(t), R * sp.dist * Math.sin(t));
      const alpha = Math.sin(sp.life * Math.PI) * 0.9;
      const r = sp.size * pt.p * scale;
      const glow = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, r * 4);
      glow.addColorStop(0, `rgba(255, 200, 120, ${alpha})`);
      glow.addColorStop(0.35, `rgba(255, 90, 30, ${alpha * 0.5})`);
      glow.addColorStop(1, 'rgba(255, 40, 20, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  /* ---------- animation loop (only while the hero is on screen) ---------- */
  function loop() {
    if (!running) return;
    spin += 0.006;
    draw();
    requestAnimationFrame(loop);
  }
  function start() { if (!running && !reduceMotion) { running = true; requestAnimationFrame(loop); } }
  function stop() { running = false; }

  new IntersectionObserver((entries) => (entries[0].isIntersecting ? start() : stop())).observe(canvas);
  addEventListener('resize', resize);
  addEventListener('pointermove', (e) => {
    mouseX = (e.clientX / innerWidth - 0.5) * 2;
    mouseY = (e.clientY / innerHeight - 0.5) * 2;
  }, { passive: true });
  if (reduceMotion) addEventListener('scroll', draw, { passive: true });

  resize();
  draw();
})();
