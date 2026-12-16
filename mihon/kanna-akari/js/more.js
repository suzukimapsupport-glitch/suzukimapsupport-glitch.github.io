// 鉋と灯: sections under the hero — service list with work-days ruler, works carousel, before/after slider, estimate simulator.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const hd = $('.hd'), more = $('#more');
  const onScroll = () => hd.classList.toggle('solid', more.getBoundingClientRect().top < 110);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const re = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
  const tween = (el, to, ms = 700) => {           // count a number up/down (rAF + performance.now, so it follows the page clock)
    const from = +el.textContent || 0, t0 = performance.now();
    (function f() { const u = Math.min(1, (performance.now() - t0) / ms), e = 1 - Math.pow(1 - u, 3); el.textContent = Math.round(from + (to - from) * e); if (u < 1) requestAnimationFrame(f); })();
  };

  // service list: [days, checks]
  const S = [
    [3, ['床下の湿気・シロアリ', '根太（ねだ）のゆがみ', '家具を動かす段取り']],
    [2, ['下地のカビ・はがれ', 'コンセントまわり', 'においの少ない材料']],
    [5, ['給排水の位置', 'ガスかIHか', '使えない日の段取り']],
    [7, ['土台のくさり', '段差と手すり', '給湯器の年数']],
    [6, ['畳の下の床板', '押し入れを収納に', '天井の高さ']]
  ];
  const rows = $$('#menu .row'), imA = $('.info .a'), imB = $('.info .b'), fill = $('.rl .fill'), kanna = $('.rl .kanna'), curl = $('.rl .curl'), dn = $('#dn'), chk = $$('.chk li');
  function pick(k, first) {
    rows.forEach((r, i) => r.classList.toggle('on', i === k));
    const [d, c] = S[k], x = (d / 30 * 100) + '%';
    fill.style.width = x; kanna.style.left = x; curl.style.left = x;
    chk.forEach((li, i) => { li.textContent = c[i]; li.style.setProperty('--d', first ? '0s' : (0.35 + i * 0.22) + 's'); re(li, 'ok'); });
    if (first) { dn.textContent = d; return; }
    tween(dn, d, 800); re(curl, 'go');
    imA.src = imB.src; imB.classList.remove('in'); imB.src = `assets/p/m${k + 1}.jpg`; void imB.offsetWidth; imB.classList.add('in');
  }
  rows.forEach((r, i) => r.addEventListener('click', () => pick(i)));
  imB.classList.add('in'); pick(0, true);

  // carousel
  const track = $('#course .track'), cards = $$('.cd', track), cnt = $('#course .cnt b');
  let ci = 0;
  const go = d => { ci = Math.max(0, Math.min(cards.length - 1, ci + d)); track.style.transform = `translateX(${-ci * (cards[0].offsetWidth + 26)}px)`; cnt.textContent = String(ci + 1).padStart(2, '0'); };
  $('#cnext').addEventListener('click', () => go(1)); $('#cprev').addEventListener('click', () => go(-1));

  // before / after: follows the pointer (and a finger on phones)
  const ba = $('.ba');
  const mv = e => { const r = ba.getBoundingClientRect(), p = (e.touches ? e.touches[0] : e).clientX; ba.style.setProperty('--x', Math.max(2, Math.min(98, (p - r.left) / r.width * 100)) + '%'); };
  ba.addEventListener('mousemove', mv); ba.addEventListener('touchmove', mv, { passive: true });

  // estimate
  const G = ['#days', '#slots', '#ppl', '#seat'], e1 = $('#e1'), e2 = $('#e2'), e3 = $('#e3');
  const DAYS = { '18': 3, '8': 2, '65': 5, '90': 7, '45': 6 };
  function est(anim) {
    const a = $('#days .on').dataset.a, m = +$('#slots .on').dataset.m, g = +$('#ppl .on').dataset.g, b = +$('#seat .on').dataset.b;
    const lo = Math.round(+a * (a === '65' || a === '90' ? 1 : m) * g * b), hi = Math.round(lo * 1.28), dd = Math.round(DAYS[a] * (m > 1.2 ? 1.3 : 1) * (g > 1.3 ? 1.3 : 1));
    if (anim) { tween(e1, lo); tween(e2, hi); tween(e3, dd); } else { e1.textContent = lo; e2.textContent = hi; e3.textContent = dd; }
  }
  G.forEach(g => $$(`${g} button`).forEach(b => b.addEventListener('click', () => { $$(`${g} button`).forEach(x => x.classList.remove('on')); b.classList.add('on'); est(true); })));
  $('#rbtn').addEventListener('click', () => { $('#rbtn').firstChild.textContent = '受けつけました（見本）'; });
  est();
})();
