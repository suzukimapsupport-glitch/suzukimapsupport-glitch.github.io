// 鉋と灯: scroll-driven hero. One scene per 100vh: a clip, a giant kanji behind it, floating dust, and a short headline.
// Scenes 4 and 5 share the "after" clip (the headline changes, the room keeps playing).
(() => {
  const vids = [...document.querySelectorAll('.v')];
  const hls = [...document.querySelectorAll('.hl')];
  const words = [...document.querySelectorAll('.word span')];
  const shade = document.querySelector('.shade');
  const cv = document.querySelector('.dust'), cx = cv.getContext('2d');
  const NS = hls.length, NV = vids.length;
  const vOf = s => Math.min(s, NV - 1);
  const SHOT = /shot=1/.test(location.search);           // capture mode: time is driven from outside
  const now = () => performance.now();
  const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3);
  const io = t => t <= 0 ? 0 : t >= 1 ? 1 : t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const CUT = { 1: true, 3: true, 4: true };               // plane, bulb and the reveal hit as hard cuts
  const DUST = [1, 0.8, 0.25, 0.1, 0.12, 0.12];             // floating dust per scene

  let cur = 0, prev = -1, tChange = -1e9;
  const vStart = new Array(NV).fill(0);
  const sceneFromScroll = () => Math.max(0, Math.min(NS - 1, Math.floor((scrollY + innerHeight * 0.5) / innerHeight)));

  function setScene(i) {
    if (i === cur) return;
    const vNew = vOf(i), vOld = vOf(cur);
    prev = cur; cur = i; tChange = now();
    if (vNew !== vOld) { vStart[vNew] = tChange; if (!SHOT) { const v = vids[vNew]; try { v.currentTime = 0; v.play(); } catch (e) {} } }
  }

  // dust: slow warm motes drifting through the light (deterministic, additive)
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const P = []; let amt = DUST[0], lastT = 0;
  function dust(t) {
    if (cv.width !== innerWidth) { cv.width = innerWidth; cv.height = innerHeight; }
    const dt = Math.min(0.05, Math.max(0, (t - lastT) / 1000)); lastT = t;
    amt += (DUST[cur] - amt) * Math.min(1, dt * 4);
    const n = amt * 60 * dt;
    for (let k = 0; k < n + (rnd() < (n % 1) ? 1 : 0); k++)
      P.push({ x: innerWidth * (0.35 + 0.65 * rnd()), y: innerHeight * rnd(), vx: 6 + 18 * rnd(), vy: -4 - 14 * rnd(), life: 0, max: 2.5 + 3 * rnd(), r: 0.6 + 1.8 * rnd() * rnd(), w: rnd() * 6.28 });
    cx.clearRect(0, 0, cv.width, cv.height); cx.globalCompositeOperation = 'lighter';
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i]; p.life += dt; if (p.life > p.max) { P.splice(i, 1); continue; }
      p.w += dt * 1.3; p.x += (p.vx + Math.sin(p.w) * 8) * dt; p.y += (p.vy + Math.cos(p.w * 0.7) * 6) * dt;
      const a = Math.sin(Math.PI * p.life / p.max) * 0.8, g = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
      g.addColorStop(0, `rgba(255,232,196,${a})`); g.addColorStop(0.35, `rgba(255,190,120,${0.35 * a})`); g.addColorStop(1, 'rgba(255,160,80,0)');
      cx.fillStyle = g; cx.beginPath(); cx.arc(p.x, p.y, p.r * 4, 0, 6.283); cx.fill();
    }
  }

  function render() {
    setScene(sceneFromScroll());
    const t = now(), k = (t - tChange) / 1000;
    const frac = (scrollY / innerHeight) - cur;
    const vc = vOf(cur), vp = prev < 0 ? -1 : vOf(prev);
    vids.forEach((v, i) => {
      let o = 0, s = 1;
      const lk = (t - vStart[i]) / 1000;
      if (i === vc) {
        if (vp === vc) { o = 1; s = 1.0 + 0.006 * lk; }
        else if (CUT[cur]) { o = 1; s = (i === 4 ? 1.10 : 1.06) - (i === 4 ? 0.10 : 0.06) * ease(k / 0.5) + 0.006 * lk; }
        else { o = ease(k / 0.3); s = 1.035 - 0.035 * ease(k / 1.4); }
      } else if (i === vp) { o = CUT[cur] ? 0 : 1 - ease(k / 0.3); s = 1 + 0.01 * lk; }
      v.style.opacity = o.toFixed(3); v.style.transform = `scale(${s.toFixed(4)})`;
    });
    // the lights come on: a short warm bloom on the reveal
    const fl = cur === 4 ? Math.max(0, 1 - k / 0.55) : 0;
    shade.style.opacity = (fl * 0.9).toFixed(3);
    words.forEach((w, i) => {
      let o = 0, x = 0;
      if (i === vc) { const u = vp === vc ? 1 : ease((k - 0.05) / 0.7); o = u; x = 60 * (1 - u); }
      else if (i === vp) { const u = CUT[cur] ? 1 : io(k / 0.3); o = 1 - u; x = -40 * u; }
      w.style.opacity = o.toFixed(3); w.style.transform = `translate(${(x - frac * 50).toFixed(1)}px,-50%)`;
    });
    hls.forEach((h, i) => {
      const sp = h.querySelectorAll('span'), em = h.querySelector('em'), sm = h.querySelector('small');
      sp.forEach((el, j) => {
        let o = 0, y = 40;
        const d = j * 0.09;
        if (i === cur) { const u = ease((k - (CUT[i] ? 0.03 : 0.08) - d) / 0.5); o = u; y = 40 * (1 - u); }
        else if (i === prev) { const u = CUT[cur] ? 1 : io(k / 0.24); o = 1 - u; y = -26 * u; }
        y += -frac * 40;
        el.style.opacity = o.toFixed(3); el.style.transform = `translateY(${y.toFixed(2)}px)`;
      });
      const ue = i === cur ? ease(k / 0.4) : 0; em.style.opacity = ue.toFixed(3);
      if (sm) { const u = i === cur ? ease((k - 0.6) / 0.6) : 0; sm.style.opacity = u.toFixed(3); sm.style.transform = `translateY(${(12 * (1 - u)).toFixed(2)}px)`; }
    });
    dust(t);
    requestAnimationFrame(render);
  }

  window.AM = {
    ready: false,
    seek: () => Promise.all(vids.map((v, i) => {
      if (i !== vOf(cur) && (prev < 0 || i !== vOf(prev))) return null;
      const lt = Math.max(0, (now() - vStart[i]) / 1000);
      const tt = Math.min(lt, v.duration - 0.04);
      if (Math.abs(v.currentTime - tt) < 0.004) return null;
      return new Promise(r => { v.addEventListener('seeked', r, { once: true }); v.currentTime = tt; });
    }).filter(Boolean))
  };

  Promise.all(vids.map(v => v.readyState >= 2 ? 1 : new Promise(r => v.addEventListener('loadeddata', r, { once: true })))).then(() => {
    vids[0].style.opacity = 1; vStart[0] = now(); tChange = now();
    if (!SHOT) { vids.forEach(v => { v.loop = true; }); vids[0].play(); }
    window.AM.ready = true;
  });
  requestAnimationFrame(render);
})();
