/* 口コミ・マップサポート v2 — scroll, panels, HUD, cursor (3D is in reel.js) */
(function(){
var R=document.documentElement;R.classList.add('js');
var Q=new URLSearchParams(location.search),SHOT=Q.has('at')||Q.has('go')||Q.has('shot');
if(SHOT)R.classList.add('shot');
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
var fine=matchMedia('(pointer:fine)').matches;
var K=window.KMS={P:0,mx:0,my:0,shot:SHOT,reduce:reduce,front:0};

/* --- viewport unit that does not jump with the phone toolbar --- */
var vhU;function setVh(){vhU=innerHeight/100;R.style.setProperty('--vh',vhU+'px')}
setVh();var lw=innerWidth;
addEventListener('resize',function(){if(innerWidth!==lw||Math.abs(innerHeight-vhU*100)>140){lw=innerWidth;setVh();fit();measure()}dirty=true});

/* --- ghost words fit to width --- */
function fit(){document.querySelectorAll('.fit').forEach(function(el){var t=+el.dataset.fit||1,w=el.parentNode.clientWidth;el.style.fontSize='100px';el.style.display='inline-block';el.style.left='auto';el.style.right='auto';var sw=el.getBoundingClientRect().width;el.style.display='';el.style.left='';el.style.right='';var fs=100*w*t/sw;el.style.fontSize=Math.min(fs,innerHeight*.3)+'px'})}
fit();if(document.fonts)document.fonts.ready.then(function(){fit();dirty=true});

/* --- smooth scroll (desktop only, not for reduced motion) --- */
var lenis=null;
if(window.Lenis&&!reduce&&!SHOT){lenis=new Lenis({lerp:.085,wheelMultiplier:.9,anchors:{offset:0},smoothWheel:true});
 (function raf(t){lenis.raf(t);requestAnimationFrame(raf)})(performance.now());}
function goY(y,inst){if(lenis)lenis.scrollTo(y,{immediate:!!inst,duration:1.6});else scrollTo({top:y,behavior:inst||reduce?'auto':'smooth'})}

var reel=document.getElementById('reel'),stage=document.getElementById('stage'),panels=[].slice.call(stage.querySelectorAll('.panel'));
var hd=document.getElementById('hd'),pbar=document.getElementById('pbar'),mcta=document.getElementById('mcta'),contact=document.getElementById('contact');
var hn=document.getElementById('hn'),hname=document.getElementById('hname'),dots=[].slice.call(document.querySelectorAll('#dots button')),hint=document.getElementById('hint'),capn=document.getElementById('capn'),wdom=document.getElementById('wdom');
var rcap=document.getElementById('rcap'),rix=document.getElementById('rix'),rnm=document.getElementById('rnm');
var NM=['木ノ葉工務店','たい焼き しっぽまで','木ノ葉工務店','たい焼き しっぽまで','炭火串焼 ひのこ','木ノ葉工務店','たい焼き しっぽまで','Lune hair'];
var NAMES=['MAPS','FIRST VIEW','REPLY','SERVICE','HOMEPAGE'],WORDS=['MAPS','ONLY 2–3','REPLY','代行','EVERY SHOP'];
/* scene colours: [centre, mid, edge, scrim, word] */
var COL=[['#ff9a5a','#e5622b','#7c260b','#8a2c0c','#ffe7d6'],['#2a3a8a','#121a46','#04060f','#070a1c','#cfd9ff'],['#1f8a68','#0d5a43','#032219','#04261c','#c9f2de'],['#e23a4e','#a9122c','#3d030e','#4a0612','#ffd4da'],['#3f63ff','#1c36b8','#060f3d','#0a1650','#d6deff']];
var lights=[].slice.call(document.querySelectorAll('.sec:not(.dark):not(#letter):not(#contact)'));
var ghosts=[].slice.call(document.querySelectorAll('.ghost-w'));
var top0=0,L=1,vh=innerHeight;
function measure(){vh=innerHeight;var r=reel.getBoundingClientRect();top0=r.top+scrollY;L=parseFloat(getComputedStyle(R).getPropertyValue('--sl'))*vh/100}
measure();addEventListener('load',function(){measure();dirty=true});
function cl(v){return v<0?0:v>1?1:v}
function hex(h){return [parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)]}
var COLR=COL.map(function(a){return a.map(hex)});
function mix(a,b,t){return 'rgb('+Math.round(a[0]+(b[0]-a[0])*t)+','+Math.round(a[1]+(b[1]-a[1])*t)+','+Math.round(a[2]+(b[2]-a[2])*t)+')'}
function sm(t){return t*t*(3-2*t)}

var curScene=-1,front=-1,dirty=true;
function frame(){
 var y=scrollY,P=(y-top0)/L;K.raw=P;P=P<0?0:P>5?5:P;K.P=P;
 /* colour world */
 var i=Math.min(4,Math.floor(P)),f=P-i,a=i,b=i,t=0;
 if(f>.82&&i<4){b=i+1;t=sm(cl((f-.82)/.2))}
 var vars=['--c1','--c2','--c3','--sc','--wc'];
 for(var k=0;k<5;k++)stage.style.setProperty(vars[k],mix(COLR[a][k],COLR[b][k],t));
 /* panels */
 panels.forEach(function(p,j){var v;
  if(j===0)v=1-sm(cl((P-.8)/.12));
  else if(j===4)v=sm(cl((P-(j-.08))/.16));
  else v=sm(cl((P-(j-.08))/.16))*(1-sm(cl((P-(j+.8))/.12)));
  p.style.setProperty('--v',v.toFixed(3));p.classList.toggle('on',v>.002);p.classList.toggle('live',v>.5)});
 /* cover by next section */
 var c=cl((P-(5-vh/L))/(vh/L));
 stage.style.transform=c>0?'scale('+(1-c*.06).toFixed(4)+')':'';stage.style.filter=c>0?'brightness('+(1-c*.55).toFixed(3)+')':'';
 var sc=Math.min(4,Math.floor(P+.12));
 if(sc!==curScene){curScene=sc;hn.style.transform='translateY(30px)';hn.style.opacity=0;setTimeout(function(){hn.textContent='0'+(curScene+1);hn.style.transition='none';hn.style.transform='translateY(-30px)';requestAnimationFrame(function(){hn.style.transition='';hn.style.transform='';hn.style.opacity=1})},180);
  hname.textContent=NAMES[sc];dots.forEach(function(d,j){d.classList.toggle('on',j===sc)});
  wdom.textContent=WORDS[sc];wdom.classList.toggle('jp',sc===3)}
 hint.style.opacity=P<.05?.85:0;
 capn.style.opacity=(P<3.85)?.6:0;
 /* homepage ring caption */
 var t5=cl((P-4.08)/.42),fi=((Math.round(t5*7)%8)+8)%8;K.front=fi;
 if(fi!==front){front=fi;rcap.classList.add('swap');setTimeout(function(){rix.textContent=('0'+(fi+1)).slice(-2);rnm.textContent=NM[fi];rcap.classList.remove('swap')},180)}
 /* header */
 var light=false,hh2=hd.offsetHeight+2;lights.forEach(function(l){var bb=l.getBoundingClientRect();if(bb.top<hh2&&bb.bottom>hh2)light=true});
 hd.classList.toggle('light',light);hd.classList.toggle('solid',!light&&y>top0+5*L+vh*.4);
 if(mcta){var ct=contact.getBoundingClientRect();mcta.classList.toggle('hide',ct.top<vh*.85&&ct.bottom>0)}
 pbar.style.width=(y/(R.scrollHeight-vh)*100).toFixed(2)+'%';
 /* ghost words drift */
 ghosts.forEach(function(g){var r=g.parentNode.getBoundingClientRect();if(r.bottom<0||r.top>vh)return;var q=(vh-r.top)/(vh+r.height);g.style.transform='translate3d('+((.5-q)*12).toFixed(2)+'%,0,0)'});
}
addEventListener('scroll',function(){dirty=true},{passive:true});
(function loop(){if(dirty){dirty=false;frame()}requestAnimationFrame(loop)})();

/* scene navigation */
function goScene(n){n=Math.max(0,Math.min(4,n));goY(top0+(n+(n===0?0:.42))*L)}
dots.forEach(function(d,j){d.addEventListener('click',function(){goScene(j)})});
document.getElementById('prev').addEventListener('click',function(){goScene(Math.round(K.P-.42)-1)});
document.getElementById('next').addEventListener('click',function(){goScene(Math.floor(K.P+.1)+1)});
addEventListener('keydown',function(e){if(K.P>=4.9||e.target.closest('input,textarea,select'))return;if(e.key==='ArrowDown'&&K.raw>=0&&K.raw<4.6){e.preventDefault();goScene(Math.floor(K.P+.1)+1)}else if(e.key==='ArrowUp'&&K.raw>0&&K.raw<5){e.preventDefault();goScene(Math.round(K.P-.42)-1)}});

/* cursor + magnetic buttons */
var mx=innerWidth/2,my=innerHeight/2,cx=mx,cy=my,rx=mx,ry=my,cur=document.getElementById('cur'),curR=document.getElementById('curR');
if(fine&&!SHOT){
 cur.classList.add('wait');curR.classList.add('wait');
 addEventListener('mousemove',function(e){if(cur.classList.contains('wait')){cx=rx=e.clientX;cy=ry=e.clientY;cur.classList.remove('wait');curR.classList.remove('wait')}mx=e.clientX;my=e.clientY});
 document.addEventListener('mouseover',function(e){curR.classList.toggle('big',!!e.target.closest('a,button,summary,label,input,select,textarea'))});
 (function cl2(){cx+=(mx-cx)*.5;cy+=(my-cy)*.5;rx+=(mx-rx)*.16;ry+=(my-ry)*.16;
  cur.style.transform='translate3d('+cx+'px,'+cy+'px,0)';curR.style.transform='translate3d('+rx+'px,'+ry+'px,0)';
  K.mx+=((mx/innerWidth*2-1)-K.mx)*.06;K.my+=((my/innerHeight*2-1)-K.my)*.06;requestAnimationFrame(cl2)})();
 document.querySelectorAll('.btn,.hb').forEach(function(b){
  b.addEventListener('mousemove',function(e){var r=b.getBoundingClientRect();b.style.transform='translate('+((e.clientX-r.left-r.width/2)*.18).toFixed(1)+'px,'+((e.clientY-r.top-r.height/2)*.3).toFixed(1)+'px)'});
  b.addEventListener('mouseleave',function(){b.style.transition='transform .5s cubic-bezier(.2,.8,.2,1),box-shadow .25s,background .25s';b.style.transform='';setTimeout(function(){b.style.transition=''},500)})});
}

/* reveal flowing sections */
if('IntersectionObserver' in window&&!SHOT){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -12% 0px'});
 document.querySelectorAll('[data-rv]').forEach(function(el){io.observe(el)})}
else document.querySelectorAll('[data-rv]').forEach(function(el){el.classList.add('in')});

/* debug / filming hooks: ?at=2.5 jumps to scene position, ?go=price jumps to a section */
function jump(){measure();if(Q.has('at'))scrollTo(0,top0+parseFloat(Q.get('at'))*L);else if(Q.has('go')){var el=document.getElementById(Q.get('go'));if(el)scrollTo(0,el.getBoundingClientRect().top+scrollY-(+Q.get('off')||0))}dirty=true}
if(Q.has('at')||Q.has('go')){R.style.scrollBehavior='auto';jump();addEventListener('load',jump);if(document.fonts)document.fonts.ready.then(jump)}
})();
