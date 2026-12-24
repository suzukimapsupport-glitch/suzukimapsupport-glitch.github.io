/* 匠福建設 工事ごとのページ：メニュー・写真の拡大・フォーム（トップと同じ動き） */
(function(){
var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
function hdH(){return $('#hd').offsetHeight}

/* 頭の映像：見えている時だけ・節約モードでは止める */
var v=$('.ph video'),nc=navigator.connection||{};
if(v){
  if(RM||nc.saveData||/(^|-)2g/.test(nc.effectiveType||'')){v.removeAttribute('autoplay');v.pause()}
  else{v.addEventListener('playing',function(){v.classList.add('ok')},{once:true});v.src=v.dataset.src;var p=v.play();if(p&&p.catch)p.catch(function(){});
    new IntersectionObserver(function(es){if(es[0].isIntersecting){var q=v.play();if(q&&q.catch)q.catch(function(){})}else v.pause()}).observe(v)}
}

/* メニュー */
var mnav=$('#mnav'),mb=$('#menuBtn');
function menu(on){mnav.classList.toggle('on',on);mnav.setAttribute('aria-hidden',!on);mb.setAttribute('aria-expanded',on);document.body.style.overflow=on?'hidden':''}
mb.onclick=function(){menu(true)};$('#menuX').onclick=function(){menu(false)};

/* ページ内リンク（ヘッダーの高さぶんずらす） */
document.addEventListener('click',function(e){var a=e.target.closest('a[href^="#"]');if(!a)return;var id=a.getAttribute('href');if(id.length<2)return;var t=$(id);if(!t)return;e.preventDefault();
  if(mnav.classList.contains('on'))menu(false);
  var top=id==='#top'?0:t.getBoundingClientRect().top+scrollY-hdH();
  scrollTo({top:top,behavior:RM?'auto':'smooth'})});

/* 写真を大きく */
var lb=$('#lb'),lbImg=$('#lbImg'),lbCap=$('#lbCap'),lbCt=$('#lbCt'),grp=[],gi=0,lastFocus=null;
function lbShow(){var a=grp[gi];lbImg.style.opacity=0;var im=new Image();im.onload=function(){lbImg.src=im.src;lbImg.style.setProperty('--nw',im.naturalWidth+'px');lbImg.alt=a.dataset.cap;lbImg.style.opacity=1};im.src=a.getAttribute('href');
  lbCap.textContent=a.dataset.cap;if(a.dataset.sub){var sm=document.createElement('small');sm.textContent=a.dataset.sub;lbCap.appendChild(sm)}
  lbCt.textContent=(gi+1)+' / '+grp.length;$('#lbP').hidden=$('#lbN').hidden=grp.length<2}
function lbOpen(a){var box=a.closest('section')||document;grp=$$('a[data-lb]',box);gi=grp.indexOf(a);if(gi<0)gi=0;
  lastFocus=a;lb.classList.add('on');document.body.style.overflow='hidden';lbShow();$('#lbX').focus()}
function lbClose(){lb.classList.remove('on');document.body.style.overflow='';if(lastFocus)lastFocus.focus({preventScroll:true})}
function lbGo(d){gi=(gi+d+grp.length)%grp.length;lbShow()}
document.addEventListener('click',function(e){var a=e.target.closest('a[data-lb]');if(!a)return;e.preventDefault();lbOpen(a)});
$('#lbX').onclick=lbClose;$('#lbP').onclick=function(){lbGo(-1)};$('#lbN').onclick=function(){lbGo(1)};
lb.addEventListener('click',function(e){if(e.target===lb)lbClose()});
addEventListener('keydown',function(e){if(!lb.classList.contains('on'))return;if(e.key==='Escape')lbClose();if(e.key==='ArrowRight')lbGo(1);if(e.key==='ArrowLeft')lbGo(-1)});
var sx=null;lb.addEventListener('pointerdown',function(e){sx=e.clientX});lb.addEventListener('pointerup',function(e){if(sx==null)return;var dx=e.clientX-sx;sx=null;if(Math.abs(dx)>50&&grp.length>1)lbGo(dx<0?1:-1)});

/* ゴリラがのぞく・金色の字・ふわっと出る */
$$('.peek').forEach(function(el){var host=el.closest('section');new IntersectionObserver(function(es,o){if(es[0].isIntersecting){el.classList.add('shown');o.disconnect()}},{threshold:.25}).observe(host)});
new IntersectionObserver(function(es,o){if(es[0].isIntersecting){$('#fpk').classList.add('shown');$('#ftBig').classList.add('go');o.disconnect()}},{threshold:.2}).observe($('.ft'));
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('shown');io.unobserve(e.target)}})},{threshold:.12,rootMargin:'0px 0px -6% 0px'});
$$('.rv').forEach(function(el){io.observe(el)});

/* フォーム（トップと同じ送り先） */
var f=$('#contactForm'),sent=false;
f.addEventListener('submit',function(e){e.preventDefault();if(sent)return;sent=true;var b=$('.send',f);b.disabled=true;b.textContent='送信中…';
  fetch(f.action,{method:'POST',mode:'no-cors',body:new URLSearchParams(new FormData(f))})
  .then(function(){f.reset();b.disabled=false;b.textContent='送信する';sent=false;$('#thanks').classList.add('on');document.body.style.overflow='hidden';$('#thxClose').focus()})
  .catch(function(){sent=false;b.disabled=false;b.textContent='送信する';alert('送信できませんでした。お手数ですが、お電話（080-9851-1230）かLINEでご連絡ください。')})});
$('#thxClose').onclick=function(){$('#thanks').classList.remove('on');document.body.style.overflow=''};

/* ヘッダーの色・上の進みぐあいバー */
var hd=$('#hd'),bar=$('#bar'),ticking=false,docH=1;
function sizes(){docH=Math.max(1,document.documentElement.scrollHeight-innerHeight)}
sizes();addEventListener('resize',sizes);addEventListener('load',sizes);
function update(){ticking=false;var y=scrollY;hd.classList.toggle('solid',y>10);bar.style.transform='scaleX('+(y/docH).toFixed(4)+')'}
addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(update)}},{passive:true});
update();
})();
