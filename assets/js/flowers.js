(function () {
  var canvas = document.getElementById('petals');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var statusEl = document.getElementById('status');
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 0, H = 0;

  function resize() {
    var r = canvas.getBoundingClientRect();
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  /* ---------- flower sprites, drawn once ---------- */
  function sprite(size, draw) {
    var c = document.createElement('canvas');
    c.width = c.height = Math.ceil(size * dpr * 2);
    var g = c.getContext('2d');
    g.scale(dpr, dpr); g.translate(size, size);
    draw(g, size);
    return { img: c, size: size * 2 };
  }
  function petalPath(g, len, wid) {
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(wid, -len * 0.25, wid * 0.9, -len * 0.85, 0, -len);
    g.bezierCurveTo(-wid * 0.9, -len * 0.85, -wid, -len * 0.25, 0, 0);
    g.closePath();
  }
  function bloom(g, n, len, wid, fill, stroke, rot) {
    for (var i = 0; i < n; i++) {
      g.save(); g.rotate((i / n) * Math.PI * 2 + (rot || 0));
      petalPath(g, len, wid); g.fillStyle = fill; g.fill();
      if (stroke) { g.strokeStyle = stroke; g.lineWidth = 0.6; g.stroke(); }
      g.restore();
    }
  }

  var SPRITES = {
    rose: ['#B3122E', '#D81E3A', '#9E0F27', '#E03552', '#C2183A'].map(function (col) {
      return sprite(9, function (g) {
        var gr = g.createLinearGradient(0, -8, 0, 8);
        gr.addColorStop(0, col); gr.addColorStop(1, '#5E0716');
        g.beginPath(); g.moveTo(0, 8);
        g.bezierCurveTo(9, 3, 7, -8, 0, -7); g.bezierCurveTo(-7, -8, -9, 3, 0, 8);
        g.fillStyle = gr; g.fill();
        g.beginPath(); g.moveTo(-4, -5); g.quadraticCurveTo(0, -3, 4, -5);
        g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1; g.stroke();
      });
    }),
    white: [0, 1, 2].map(function (k) {
      return sprite(11, function (g) {
        bloom(g, 5, 10, 5.4, '#FFFFFF', 'rgba(150,130,100,.55)', k * 0.3);
        g.beginPath(); g.arc(0, 0, 2.6, 0, Math.PI * 2); g.fillStyle = '#F5C518'; g.fill();
      });
    }),
    jasmine: [0, 1, 2, 3].map(function (k) {
      return sprite(8, function (g) {
        if (k === 3) { // bud
          g.beginPath(); g.ellipse(0, 0, 2.4, 6, 0, 0, Math.PI * 2);
          g.fillStyle = '#FBF6E2'; g.fill(); g.strokeStyle = 'rgba(150,140,100,.6)'; g.lineWidth = 0.6; g.stroke();
          g.beginPath(); g.moveTo(0, 6); g.lineTo(0, 8); g.strokeStyle = '#7FA05A'; g.lineWidth = 1; g.stroke();
          return;
        }
        bloom(g, 6, 7, 2.3, '#FFFEF6', 'rgba(150,140,100,.6)', k * 0.25);
        g.beginPath(); g.arc(0, 0, 1.6, 0, Math.PI * 2); g.fillStyle = '#E9DFA6'; g.fill();
      });
    }),
    marigold: [0, 1, 2, 3].map(function (k) {
      if (k === 3) return sprite(6, function (g) { // loose petal
        petalPath(g, 6, 3); g.fillStyle = '#F08A12'; g.fill();
      });
      var outer = ['#E8730C', '#F29A12', '#E86A0A'][k], inner = ['#F5A623', '#FFC229', '#F7B02D'][k];
      return sprite(13, function (g) {
        bloom(g, 18, 12, 3, outer, 'rgba(150,60,0,.35)', 0);
        bloom(g, 14, 9, 2.8, inner, 'rgba(150,60,0,.3)', 0.2);
        bloom(g, 10, 5.5, 2.4, outer, 'rgba(150,60,0,.3)', 0.1);
        g.beginPath(); g.arc(0, 0, 2.4, 0, Math.PI * 2); g.fillStyle = '#B5530A'; g.fill();
      });
    })
  };
  var NAMES = {
    rose: 'Roses are falling at Hanumanji’s feet',
    white: 'White flowers offered to Hanumanji',
    jasmine: 'Jasmine offered to Hanumanji',
    marigold: 'Marigolds offered to Hanumanji'
  };
  var SCALE = { rose: [0.9, 1.4], white: [0.9, 1.3], jasmine: [0.9, 1.3], marigold: [0.85, 1.35] };

  /* ---------- particles ---------- */
  var parts = [], queue = [], MAX = 700;
  function spawn(type) {
    var list = SPRITES[type], s = list[(Math.random() * list.length) | 0];
    var sc = SCALE[type], k = sc[0] + Math.random() * (sc[1] - sc[0]);
    var size = s.size * k * Math.max(0.8, Math.min(1.25, W / 360));
    parts.push({
      s: s, size: size, x: Math.random() * W, y: -size - Math.random() * 40,
      vy: 45 + Math.random() * 55, sway: 18 + Math.random() * 30, phase: Math.random() * 6.3,
      rot: Math.random() * 6.3, spin: (Math.random() - 0.5) * 3, flip: Math.random() * 6.3, flipV: 1.5 + Math.random() * 3,
      rest: H - size * 0.35 - Math.random() * H * 0.07, landed: false, age: 0, alpha: 1
    });
    if (parts.length > MAX) {
      for (var i = 0; i < parts.length; i++) if (parts[i].landed) { parts.splice(i, 1); break; }
    }
  }
  var timer;
  function say(t) { statusEl.textContent = t; clearTimeout(timer); timer = setTimeout(function () { statusEl.textContent = ''; }, 3500); }

  /* soft temple chime */
  var ac;
  function chime() {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      var t = ac.currentTime;
      [0, 0.18, 0.36].forEach(function (d, i) {
        var o = ac.createOscillator(), g = ac.createGain();
        o.frequency.value = [1568, 2093, 1760][i] * (0.98 + Math.random() * 0.04);
        g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.05, t + d + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 1.6);
        o.connect(g).connect(ac.destination); o.start(t + d); o.stop(t + d + 1.7);
      });
    } catch (e) {}
  }

  function offer(type) {
    resize();
    for (var i = 0; i < 48; i++) queue.push({ type: type, at: performance.now() + i * 28 + Math.random() * 60 });
    say(NAMES[type]);
    chime();
    start();
  }
  document.querySelectorAll('[data-offer]').forEach(function (b) {
    b.addEventListener('click', function () { offer(b.dataset.offer); });
  });

  /* ---------- loop ---------- */
  var running = false, last = 0;
  function start() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  function frame(now) {
    var dt = Math.min((now - last) / 1000, 0.05); last = now;
    while (queue.length && queue[0].at <= now) spawn(queue.shift().type);
    ctx.clearRect(0, 0, W, H);
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.age += dt;
      if (!p.landed) {
        p.y += p.vy * dt;
        p.x += Math.sin(p.age * 1.6 + p.phase) * p.sway * dt;
        p.rot += p.spin * dt; p.flip += p.flipV * dt;
        if (p.y >= p.rest) { p.y = p.rest; p.landed = true; p.age = 0; p.flip = 0.2 + Math.random() * 0.4; }
      } else if (p.age > 30) {
        p.alpha -= dt * 0.5;
        if (p.alpha <= 0) { parts.splice(i, 1); continue; }
      }
      var fy = p.landed ? 0.55 + p.flip * 0.3 : Math.abs(Math.cos(p.flip)) * 0.75 + 0.25;
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, fy);
      ctx.drawImage(p.s.img, -p.size / 2, -p.size / 2, p.size, p.size);
      ctx.restore();
    }
    if (parts.length || queue.length) requestAnimationFrame(frame);
    else running = false;
  }
  window.__offer = offer;
})();
