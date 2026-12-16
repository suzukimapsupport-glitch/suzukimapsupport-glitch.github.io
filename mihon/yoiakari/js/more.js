// 宵灯珈琲: the sections under the hero — bean picker with taste meter, carousel, reservation panel.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const hd = $('.hd'), more = $('#more');
  const onScroll = () => hd.classList.toggle('solid', more.getBoundingClientRect().top < 90);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // 今夜の豆: [roast 0-100, 酸味, 甘み, 苦味, コク, liquid colour, ひとこと]
  const B = [
    [82, 2, 3, 4, 4, '#2a170b', '迷ったらこれ。夜の一杯目に、ちょうどいい苦さです。'],
    [18, 5, 3, 1, 2, '#9a5a24', '花みたいな香り。冷めてから、もう一度おいしくなります。'],
    [48, 3, 4, 2, 3, '#6b3a18', 'チョコみたいな甘さ。ミルクとも仲よしです。'],
    [90, 1, 3, 5, 5, '#1d1008', 'どっしり重め。甘いものと一緒にどうぞ。'],
    [64, 3, 5, 3, 3, '#4e2a12', 'りんごとキャラメル。今夜いちばんの、やさしい味。']
  ];
  const rows = $$('#menu .row'), imA = $('.taste .ph .a'), imB = $('.taste .ph .b'), cap = $('.taste .cap');
  const mk = $('.roast .mk'), dots = $$('.dots'), liq = $('.memo .liq'), say = $('.memo .say'), memo = $('.memo');
  function pick(k, first) {
    rows.forEach((r, i) => r.classList.toggle('on', i === k));
    const b = B[k];
    mk.style.left = b[0] + '%';
    dots.forEach((d, j) => $$('i', d).forEach((el, n) => { el.classList.toggle('f', n < b[j + 1]); el.style.transitionDelay = (n * 0.06 + j * 0.05) + 's'; }));
    liq.style.fill = b[5]; say.textContent = b[6]; cap.textContent = $('strong', rows[k]).textContent;
    if (first) return;
    imA.src = imB.src; imB.classList.remove('in'); imB.src = `assets/p/m${k + 1}.jpg`; void imB.offsetWidth; imB.classList.add('in');
    memo.classList.remove('pop'); void memo.offsetWidth; memo.classList.add('pop');
  }
  rows.forEach((r, i) => r.addEventListener('click', () => pick(i)));
  imB.classList.add('in'); pick(0, true);

  // carousel
  const track = $('#course .track'), cards = $$('.cd', track), cnt = $('#course .cnt b'), bar = $('#course .prog i');
  let ci = 0;
  function go(d) {
    const max = cards.length - 1; ci = Math.max(0, Math.min(max, ci + d));
    const step = cards[0].offsetWidth + 26;
    track.style.transform = `translateX(${-ci * step}px)`;
    cnt.textContent = String(ci + 1).padStart(2, '0'); bar.style.left = (ci / cards.length * 100) + '%';
  }
  $('#cnext').addEventListener('click', () => go(1)); $('#cprev').addEventListener('click', () => go(-1));

  // reservation
  const W = ['日', '月', '火', '水', '木', '金', '土'], days = $('#days'), d0 = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i + 1), b = document.createElement('button');
    b.innerHTML = `<b>${d.getDate()}</b><span>${d.getMonth() + 1}月・${W[d.getDay()]}</span>`;
    b.dataset.t = `${d.getMonth() + 1}/${d.getDate()}（${W[d.getDay()]}）`;
    if (d.getDay() === 2) { b.classList.add('off'); b.innerHTML = `<b>${d.getDate()}</b><span>定休</span>`; }
    days.appendChild(b);
  }
  const groups = ['#days', '#slots', '#ppl', '#seat'], sum = $('#rsum');
  const val = g => { const b = $(`${g} button.on`); return b ? (b.dataset.t || b.firstChild.textContent) : ''; };
  function upd() {
    const v = groups.map(val); if (!v[0] && !v[1]) { sum.textContent = '日にちと時間を選んでください'; return; }
    sum.textContent = [v[0], v[1], v[2], v[3]].filter(Boolean).join('・');
    sum.classList.remove('fl'); void sum.offsetWidth; sum.classList.add('fl');
  }
  groups.forEach(g => $$(`${g} button`).forEach(b => b.addEventListener('click', () => { if (b.disabled) return; $$(`${g} button`).forEach(x => x.classList.remove('on')); b.classList.add('on'); upd(); })));
  $('#rbtn').addEventListener('click', () => { const b = $('#rbtn'); b.firstChild.textContent = '受けつけました（見本）'; });
  upd();
})();
