// ぺしゃんこ堂: sections under the hero — burger list that prints an order ticket, sides carousel, takeout booking.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const hd = $('.hd'), more = $('#more');
  const onScroll = () => hd.classList.toggle('solid', more.getBoundingClientRect().top < 110);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const yen = n => '¥' + n.toLocaleString('ja-JP');

  // menu -> photo smash + order ticket
  const rows = $$('#menu .row'), img = $('.show img'), nmx = $('.show .nmx'), tl = $('.tk-l'), tot = $('#tot'), stamp = $('.stamp');
  let total = 1380;
  const re = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
  rows.forEach((r, i) => r.addEventListener('click', () => {
    rows.forEach(x => x.classList.toggle('on', x === r));
    img.src = `assets/p/m${i + 1}.jpg`; re(img, 'sm'); nmx.textContent = $('strong', r).textContent;
    const pr = +$('.pr', r).textContent.replace(/,/g, ''); total += pr;
    const li = document.createElement('li'); li.className = 'new'; li.innerHTML = `<span>${$('strong', r).textContent}</span><em>${yen(pr)}</em>`; tl.appendChild(li);
    while (tl.children.length > 4) tl.firstElementChild.remove();
    tot.textContent = yen(total); re(tot, 'bump'); re(stamp, 'hit');
  }));

  // carousel
  const track = $('#course .track'), cards = $$('.cd', track), cnt = $('#course .cnt b');
  let ci = 0;
  const go = d => { ci = Math.max(0, Math.min(cards.length - 1, ci + d)); track.style.transform = `translateX(${-ci * (cards[0].offsetWidth + 24)}px)`; cnt.textContent = String(ci + 1).padStart(2, '0'); };
  $('#cnext').addEventListener('click', () => go(1)); $('#cprev').addEventListener('click', () => go(-1));

  // takeout booking (水曜休み)
  const W = ['日', '月', '火', '水', '木', '金', '土'], days = $('#days'), d0 = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i), b = document.createElement('button');
    b.innerHTML = `<b>${d.getDate()}</b><span>${i === 0 ? '今日' : W[d.getDay()]}</span>`; b.dataset.t = `${d.getMonth() + 1}/${d.getDate()}（${W[d.getDay()]}）`;
    if (d.getDay() === 3) { b.classList.add('off'); b.innerHTML = `<b>${d.getDate()}</b><span>休み</span>`; }
    days.appendChild(b);
  }
  const groups = ['#days', '#slots', '#ppl', '#seat'], sum = $('#rsum');
  const val = g => { const b = $(`${g} button.on`); return b ? (b.dataset.t || b.firstChild.textContent) : ''; };
  function upd(anim) {
    const v = groups.map(val);
    sum.textContent = (!v[0] && !v[1]) ? '日と時間をえらんでください' : v.filter(Boolean).join('・');
    if (anim) re(sum, 'fl');
  }
  groups.forEach(g => $$(`${g} button`).forEach(b => b.addEventListener('click', () => { if (b.disabled) return; $$(`${g} button`).forEach(x => x.classList.remove('on')); b.classList.add('on'); upd(true); })));
  $('#rbtn').addEventListener('click', () => { $('#rbtn').firstChild.textContent = '受けつけました（見本） '; });
  upd();
})();
