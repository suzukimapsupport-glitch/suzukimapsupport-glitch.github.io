// 宵灯珈琲: scroll-driven hero. One scene per 100vh; the hero video and headline change with the scene.
(() => {
  const vids = [...document.querySelectorAll('.v')];
  const hls = [...document.querySelectorAll('.hl')];
  const idxB = document.querySelector('.idx b'), idxI = document.querySelector('.idx i');
  const N = vids.length;
  const SHOT = /shot=1/.test(location.search);           // capture mode: time is driven from outside
  const now = () => performance.now();
  const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3);
  const io = t => t <= 0 ? 0 : t >= 1 ? 1 : t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  let cur = 0, prev = -1, tChange = -1e9;
  const sceneStart = new Array(N).fill(0);
  // close-up "cut": scene 2 (espresso) jumps to a tighter crop halfway through the scene
  const CLOSE = { 2: { at: 1.5, s: 1.32, ox: '58%', oy: '62%' } };

  function sceneFromScroll() {
    const vh = innerHeight;
    return Math.max(0, Math.min(N - 1, Math.floor((scrollY + vh * 0.5) / vh)));
  }

  function setScene(i) {
    if (i === cur) return;
    prev = cur; cur = i; tChange = now(); sceneStart[i] = tChange;
    if (!SHOT) { const v = vids[i]; try { v.currentTime = 0; v.play(); } catch (e) {} }
    idxB.textContent = String(i + 1).padStart(2, '0');
  }

  function render() {
    const t = now(), k = (t - tChange) / 1000;
    setScene(sceneFromScroll());
    const vh = innerHeight, frac = (scrollY / vh) - cur;   // -0.5..0.5 inside the current scene
    vids.forEach((v, i) => {
      let o = 0, s = 1;
      if (i === cur) { o = ease(k / 0.45); s = 1.06 - 0.06 * ease(k / 1.1); }
      else if (i === prev) { o = 1 - ease(k / 0.45); s = 1; }
      const cl = CLOSE[i], lt = (t - sceneStart[i]) / 1000;
      let tf = `scale(${s.toFixed(4)})`;
      if (cl && i === cur && lt >= cl.at) { tf = `scale(${(cl.s * (1 + 0.025 * (1 - ease((lt - cl.at) / .5)))).toFixed(4)})`; v.style.transformOrigin = `${cl.ox} ${cl.oy}`; }
      else v.style.transformOrigin = '50% 50%';
      v.style.opacity = o.toFixed(3); v.style.transform = tf;
    });
    hls.forEach((h, i) => {
      const sp = h.querySelectorAll('span'), sm = h.querySelector('small');
      sp.forEach((el, j) => {
        let o = 0, y = 30;
        if (i === cur) { const u = ease((k - 0.12 - j * 0.09) / 0.6); o = u; y = 30 * (1 - u); }
        else if (i === prev) { const u = io(k / 0.35); o = 1 - u; y = -24 * u; }
        y += -frac * 40;                                    // the copy drifts with the scroll
        el.style.opacity = o.toFixed(3); el.style.transform = `translateY(${y.toFixed(2)}px)`;
      });
      if (sm) { const u = i === cur ? ease((k - 0.45) / 0.6) : 0; sm.style.opacity = u.toFixed(3); sm.style.transform = `translateY(${(10 * (1 - u)).toFixed(2)}px)`; }
    });
    idxI.style.setProperty('--p', ((cur + 1) / N * 100) + '%');
    requestAnimationFrame(render);
  }

  // capture helper: seek every visible video to its scene-local time (sec offset), resolves when frames are ready
  window.YA = {
    ready: false,
    seek: () => Promise.all(vids.map((v, i) => {
      if (i !== cur && i !== prev) return null;
      const lt = Math.max(0, (now() - sceneStart[i]) / 1000);
      const tt = Math.min(lt, v.duration - 0.05);
      if (Math.abs(v.currentTime - tt) < 0.004) return null;
      return new Promise(r => { v.addEventListener('seeked', r, { once: true }); v.currentTime = tt; });
    }).filter(Boolean))
  };

  Promise.all(vids.map(v => v.readyState >= 2 ? 1 : new Promise(r => v.addEventListener('loadeddata', r, { once: true })))).then(() => {
    vids[0].style.opacity = 1; sceneStart[0] = now(); tChange = now();
    if (!SHOT) { vids.forEach(v => { v.loop = true; }); vids[0].play(); }
    window.YA.ready = true;
  });
  requestAnimationFrame(render);
})();
