// ぺしゃんこ堂: scroll-driven hero. One scene per 100vh: the burger clip, a giant word behind it, sparks, and a two-line headline.
(() => {
  const vids = [...document.querySelectorAll('.v')];
  const hls = [...document.querySelectorAll('.hl')];
  const words = [...document.querySelectorAll('.word span')];
  const cv = document.querySelector('.sparks'), cx = cv.getContext('2d');
  const N = vids.length;
  const SHOT = /shot=1/.test(location.search);           // capture mode: time is driven from outside
  const now = () => performance.now();
  const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3);
  const io = t => t <= 0 ? 0 : t >= 1 ? 1 : t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const CUT = { 1: true, 4: true };                        // fire and the final reveal hit as hard cuts with a punch-in
  const HEAT = [0.25, 1, 0.3, 0.12, 1];                    // how many sparks per scene

  let cur = 0, prev = -1, tChange = -1e9;
  const sceneStart = new Array(N).fill(0);
  const sceneFromScroll = () => Math.max(0, Math.min(N - 1, Math.floor((scrollY + innerHeight * 0.5) / innerHeight)));

  function setScene(i) {
    if (i === cur) return;
    prev = cur; cur = i; tChange = now(); sceneStart[i] = tChange;
    if (!SHOT) { const v = vids[i]; try { v.currentTime = 0; v.play(); } catch (e) {} }
  }

  // sparks: deterministic (seeded) embers rising from the lower right, additive
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const P = []; let heat = HEAT[0], lastT = 0;
  function sparks(t) {
    if (cv.width !== innerWidth) { cv.width = innerWidth; cv.height = innerHeight; }
    const dt = Math.min(0.05, Math.max(0, (t - lastT) / 1000)); lastT = t;
    heat += (HEAT[cur] - heat) * Math.min(1, dt * 6);
    const n = heat * 90 * dt * 2.2;
    for (let k = 0; k < n + (rnd() < (n % 1) ? 1 : 0); k++) {
      P.push({ x: innerWidth * (0.52 + 0.42 * rnd()), y: innerHeight * (0.62 + 0.4 * rnd()), vx: (rnd() - 0.4) * 60, vy: -(120 + 260 * rnd()),
               life: 0, max: 0.9 + 1.6 * rnd(), r: 0.8 + 2.2 * rnd() * rnd(), w: rnd() * 6.28 });
    }
    cx.clearRect(0, 0, cv.width, cv.height);
    cx.globalCompositeOperation = 'lighter';
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i]; p.life += dt; if (p.life > p.max) { P.splice(i, 1); continue; }
      p.w += dt * 3; p.vx += Math.sin(p.w) * 40 * dt; p.vy *= (1 - 0.35 * dt);
      p.x += p.vx * dt; p.y += p.vy * dt;
      const a = Math.sin(Math.PI * p.life / p.max), g = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
      g.addColorStop(0, `rgba(255,236,190,${0.95 * a})`); g.addColorStop(0.25, `rgba(255,140,40,${0.55 * a})`); g.addColorStop(1, 'rgba(255,60,0,0)');
      cx.fillStyle = g; cx.beginPath(); cx.arc(p.x, p.y, p.r * 5, 0, 6.283); cx.fill();
    }
  }

  function render() {
    setScene(sceneFromScroll());
    const t = now(), k = (t - tChange) / 1000;
    const frac = (scrollY / innerHeight) - cur;
    vids.forEach((v, i) => {
      let o = 0, s = 1;
      const lk = (t - sceneStart[i]) / 1000;
      if (i === cur) {
        if (CUT[i]) { o = 1; s = 1.0 + 0.08 * (1 - ease(k / 0.45)) + 0.012 * lk; }
        else { o = ease(k / 0.32); s = 1.035 - 0.035 * ease(k / 1.4); }
      } else if (i === prev) { o = CUT[cur] ? 0 : 1 - ease(k / 0.32); s = 1 + 0.01 * lk; }
      v.style.opacity = o.toFixed(3); v.style.transform = `scale(${s.toFixed(4)})`;
    });
    words.forEach((w, i) => {
      let o = 0, x = 0;
      if (i === cur) { const u = ease((k - 0.05) / 0.7); o = u; x = 60 * (1 - u); }
      else if (i === prev) { const u = CUT[cur] ? 1 : io(k / 0.3); o = 1 - u; x = -40 * u; }
      w.style.opacity = o.toFixed(3); w.style.transform = `translate(${(x - frac * 50).toFixed(1)}px,-52%)`;
    });
    hls.forEach((h, i) => {
      const sp = h.querySelectorAll('span'), em = h.querySelector('em'), sm = h.querySelector('small');
      sp.forEach((el, j) => {
        let o = 0, y = 40;
        const d = j * 0.09;
        if (i === cur) { const u = ease((k - (CUT[i] ? 0.03 : 0.08) - d) / 0.5); o = u; y = 40 * (1 - u); }
        else if (i === prev) { const u = CUT[cur] ? 1 : io(k / 0.26); o = 1 - u; y = -26 * u; }
        y += -frac * 40;
        el.style.opacity = o.toFixed(3); el.style.transform = `translateY(${y.toFixed(2)}px)`;
      });
      const ue = i === cur ? ease(k / 0.4) : 0; em.style.opacity = ue.toFixed(3);
      if (sm) { const u = i === cur ? ease((k - 1.0) / 0.6) : 0; sm.style.opacity = u.toFixed(3); sm.style.transform = `translateY(${(12 * (1 - u)).toFixed(2)}px)`; }
    });
    sparks(t);
    requestAnimationFrame(render);
  }

  window.AM = {
    ready: false,
    seek: () => Promise.all(vids.map((v, i) => {
      if (i !== cur && i !== prev) return null;
      const lt = Math.max(0, (now() - sceneStart[i]) / 1000);
      const tt = Math.min(lt, v.duration - 0.04);
      if (Math.abs(v.currentTime - tt) < 0.004) return null;
      return new Promise(r => { v.addEventListener('seeked', r, { once: true }); v.currentTime = tt; });
    }).filter(Boolean))
  };

  Promise.all(vids.map(v => v.readyState >= 2 ? 1 : new Promise(r => v.addEventListener('loadeddata', r, { once: true })))).then(() => {
    vids[0].style.opacity = 1; sceneStart[0] = now(); tChange = now();
    if (!SHOT) { vids.forEach(v => { v.loop = true; }); vids[0].play(); }
    window.AM.ready = true;
  });
  requestAnimationFrame(render);
})();
