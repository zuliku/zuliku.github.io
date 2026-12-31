'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)'), fine=matchMedia('(hover: hover) and (pointer:fine)');
const hero=$('.stage'),scenery=$('#scenery'),scene=$('#screen'),strip=$('#rail'),grid=$('#collection'),detail=$('#detail'),printDlg=$('#print'),photos=projects.slice(0,5);
const device=$('#device'),finder=$('#finder'),canvas=$('#harbor'),frameBox=$('#frame'),slot=$('#slot'),live=$('#liveView');
const path=file=>'assets/'+file;
const animate=(el,frames,duration,delay=0)=>!reduce.matches&&el.animate?.(frames,{duration,delay,easing:'cubic-bezier(.18,.76,.18,1)',fill:'backwards'});
const categoryNames=['全部','游戏','影像','交互','软件'];
let current=0,seq=0,shooting=false,filter='全部',lastFocused=null;
let focal=1,dx=0,dy=0,drag=null,harborOK=false,tiltRaf=0,zoomHome=1,angle=0,rolling=false;
const titleOf=p=>p.id==='hello'?'HELLO, WORLD! · '+p.name:p.name;
const durations=['00:45','00:33','WebGL','00:15','Web'];
const tiles='IntersectionObserver' in window?new IntersectionObserver(entries=>{
 for(const entry of entries){
   if(!entry.isIntersecting)continue;
   const el=entry.target;
   tiles.unobserve(el);
   animate(el,[{opacity:0,transform:'translateY(38px)'},{opacity:1,transform:'none'}],750,entry.boundingClientRect.left>innerWidth/2?70:0);
 }
},{rootMargin:'0px 0px 40px 0px'}):null;
function showTile(el,i){
 if(!tiles||reduce.matches)return;
 if(i===0)tiles.disconnect();
 tiles.observe(el);
}
const art=window.initHarbor?.(canvas);
function wake(){
 const show=current===0&&harborOK;
 canvas.hidden=!show;scene.hidden=show;
 if(show&&!detail.open&&!printDlg.open)art.start();else art?.stop();
}
if(art){art.start();art.ready.then(ok=>{harborOK=ok;wake()})}
strip.innerHTML=photos.map((p,i)=>'<button type="button" class="thumb" title="'+p.name+'" aria-label="'+p.name+'" aria-pressed="'+(!i)+'"><img src="'+path(p.poster)+'" alt="" draggable="false"></button>').join('');
const thumbs=all('.thumb');
function label(){
 const p=photos[current];$('#caption').textContent=p.name;$('#kind').textContent=p.kind;$('#time').textContent=durations[current];
 $('#legend').setAttribute('aria-label',p.name+'，查看介绍');$('#open').setAttribute('aria-label',p.action+'，'+p.name);
 $('#hoverAction').textContent=p.action;$('#vfName').textContent=p.head;
 thumbs.forEach((x,j)=>x.setAttribute('aria-pressed',String(j===current)));
}
label();
function enter(){
 if(reduce.matches)return;
 all('.welcome,.name,.story p,.heroActions,.dock').forEach((el,i)=>animate(el,[{opacity:0,transform:'translateY(18px)',filter:'blur(5px)'},{opacity:1,transform:'none',filter:'blur(0)'}],660,95*i));
 animate($('.plinth'),[{opacity:0,transform:'translateY(25px) rotate(6deg) scale(.94)'},{opacity:1,transform:'none'}],940);
}
enter();
function motion(){
 if(!fine.matches||reduce.matches||shooting||detail.open||scrollY>=hero.clientHeight){device.style.transform='';return}
 if(!tiltRaf)tiltRaf=requestAnimationFrame(()=>{
   tiltRaf=0;
   const p=Math.min(1,scrollY/Math.max(1,hero.offsetHeight));
   device.style.transform='translateY('+(p*34)+'px) rotate('+(-5.8+p*6+tilt.x*.8)+'deg) rotateY('+(-6+tilt.x*9)+'deg) rotateX('+(3-tilt.y*10)+'deg)';
 });
}
const tilt={x:0,y:0};
hero.addEventListener('pointermove',e=>{
 const r=hero.getBoundingClientRect();tilt.x=e.clientX/r.width-.5;tilt.y=(e.clientY-r.top)/r.height-.5;motion()
});
hero.addEventListener('pointerleave',()=>{tilt.x=tilt.y=0;motion()});
addEventListener('scroll',motion,{passive:true});reduce.addEventListener?.('change',motion);
function pulse(){
 animate($('.focusing'),[{opacity:0,transform:'scale(1.55)'},{opacity:1,offset:.45,transform:'scale(1)'},{opacity:0,transform:'scale(1)'}],610)
}
async function choose(n){
 if(shooting)return;
 const i=(n+photos.length)%photos.length,token=++seq;
 if(i===current){pulse();return}
 const p=photos[i],im=thumbs[i].querySelector('img');
 try{await im.decode()}catch(e){if(!im.naturalWidth)return}
 if(token!==seq||shooting)return;
 const dir=(i-current+photos.length)%photos.length<=2?1:-1;
 angle+=dir*62;$('.tooth').style.transform='rotate('+angle+'deg)';
 current=i;scene.src=im.src;scene.alt=p.name;zoomHome=1;
 frameBox.style.transform='';wake();label();
 animate(frameBox,[{transform:'translateX('+(8*dir)+'%) scale(1.24)',opacity:.05,filter:'blur(6px)'},{transform:'none',opacity:1,filter:'blur(0px)'}],460);
 animate($('#legend'),[{opacity:.1,transform:'translateY(6px)'},{opacity:1,transform:'none'}],360);
 pulse();
}
thumbs.forEach((t,i)=>t.onclick=()=>choose(i));
function launch(){
 if(rolling||shooting)return;
 const p=photos[current];
 if(p.url)window.open(p.url,'_blank','noopener,noreferrer');else visit(p.id);
}
$('#legend').onclick=()=>visit(photos[current].id);
$('.play').onclick=launch;$('#open').onclick=launch;
$('.prev').onclick=()=>choose(current-1);$('.nextFilm').onclick=()=>choose(current+1);
$('.hardwareIndex').onclick=()=>{$('#work').scrollIntoView();$('#filters button').focus({preventScroll:true})};
function stepZoom(d){
 if(d<0&&zoomHome===1){camera(true);return}
 zoomHome=Math.min(1.85,Math.max(1,zoomHome+d));
 frameBox.style.transition=reduce.matches?'':'transform .4s var(--curve)';frameBox.style.transform='scale('+zoomHome+')';pulse()
}
$('.up').onclick=()=>stepZoom(.22);
$('.down').onclick=()=>{if(zoomHome===1){zoomHome=1.22;frameBox.style.transform='scale(1.22)';requestAnimationFrame(()=>stepZoom(-.22))}else stepZoom(-.22)};
let swipeStart=null,lastStep=0;
function watchDrag(el){
 el.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  swipeStart={x:e.clientX,y:e.clientY,kind:el};rolling=false;
  (e.target.closest('button')||el).setPointerCapture?.(e.pointerId);
 });
 el.addEventListener('pointerup',e=>{
   if(!swipeStart||swipeStart.kind!==el)return;
   const x=e.clientX-swipeStart.x,y=e.clientY-swipeStart.y;
   swipeStart=null;
   if(Math.abs(x)>25&&Math.abs(x)>Math.abs(y)*1.3){
    rolling=true;choose(current-Math.sign(x));setTimeout(()=>rolling=false,340)
   }
 });
 el.addEventListener('pointercancel',()=>swipeStart=null);
 el.addEventListener('lostpointercapture',()=>swipeStart=null);
}
watchDrag($('#open'));watchDrag($('.thumbWheel'));watchDrag($('#command'));
$('.thumbWheel').onclick=()=>{if(!rolling)choose(current+1)};
$('#command').addEventListener('click',e=>{if(rolling)e.stopPropagation()},true);
for(const el of [$('#command'),$('.thumbWheel')]){
 el.addEventListener('wheel',e=>{
   if(e.ctrlKey||Math.abs(e.deltaY)+Math.abs(e.deltaX)<2)return;
   e.preventDefault();if(performance.now()-lastStep<385)return;
   lastStep=performance.now();choose(current+Math.sign(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY))
 },{passive:false});
}
function frame(reset=false){
 const w=live.clientWidth,h=live.clientHeight,clamp=(x,b)=>Math.max(-b,Math.min(b,x));
 const source=canvas.hidden?scene:canvas;
 const aspect=source.naturalWidth?source.naturalWidth/source.naturalHeight:16/9;
 const fullWidth=Math.max(w,h*aspect),fullHeight=Math.max(h,w/aspect);
 if(reset){dx=current===0?-.29*(fullWidth-w):0;dy=0}
 dx=clamp(dx,(fullWidth*focal-w)/2);dy=clamp(dy,(fullHeight*focal-h)/2);
 frameBox.style.width=fullWidth+'px';frameBox.style.height=fullHeight+'px';
 frameBox.style.transform='translate('+(dx+(w-fullWidth)/2)+'px,'+(dy+(h-fullHeight)/2)+'px) scale('+focal+')';
 $('#zoom').value=Math.round(focal*100);
 $('#ticks').style.transform='translateX('+((1-focal)*270)+'px)';
 $('#magnify').textContent=focal.toFixed(1)+'×';
 all('[data-mag]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mag===$('#zoom').value?'true':'false'));
}
function finderMove(r1,r2){
 if(reduce.matches||!r1.width||!r2.width)return;
 const x=r1.left-r2.left,y=r1.top-r2.top;
 animate(scenery,[{transformOrigin:'0 0',transform:'translate('+x+'px,'+y+'px) scale('+(r1.width/r2.width)+','+(r1.height/r2.height)+')',borderRadius:'10px'},{transformOrigin:'0 0',transform:'none',borderRadius:'0px'}],560);
}
let lensOpener=null;
function camera(on){
 if(on===shooting||detail.open||printDlg.open)return;
 seq++;drag=null;const old=scenery.getBoundingClientRect();shooting=on;
 all('main,footer,.skip').forEach(x=>x.inert=on);
 frameBox.getAnimations?.().forEach(x=>x.cancel());frameBox.style.transition='none';
 if(on){
  lensOpener=document.activeElement;finder.hidden=false;live.append(scenery);
  $('#vfName').textContent=photos[current].head;dx=dy=0;focal=zoomHome;
  $('#snap').focus({preventScroll:true});frame(true);finderMove(old,live.getBoundingClientRect());
  art?.setParallax(false);
 }else{
  scenery.getAnimations?.().forEach(a=>a.cancel());frameBox.style.width='';frameBox.style.height='';slot.prepend(scenery);finder.hidden=true;frameBox.style.transform=zoomHome===1?'':'scale('+zoomHome+')';
  lensOpener?.focus({preventScroll:true});art?.setParallax(true);motion();wake();pulse();
 }
}
all('#photo,.red,.shutterTop,.hardwareMax').forEach(x=>x.onclick=()=>camera(true));
$('#leave').onclick=()=>camera(false);
function changeMag(n){dx*=n/focal;dy*=n/focal;focal=n;frame()}
$('#zoom').oninput=e=>changeMag(+e.target.value/100);
all('[data-mag]').forEach(x=>x.onclick=()=>changeMag(Number(x.dataset.mag)/100));
$('#guides').onclick=e=>e.currentTarget.setAttribute('aria-pressed',String(!$('.vf').classList.toggle('hide')));
$('#reset').onclick=()=>{focal=1;frame(true);pulse()};
live.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,dx,dy};live.setPointerCapture(e.pointerId)};
live.onpointermove=e=>{if(!drag)return;dx=drag.dx+e.clientX-drag.x;dy=drag.dy+e.clientY-drag.y;frame()};
live.onlostpointercapture=()=>drag=null;
live.onwheel=e=>{if(e.ctrlKey)return;e.preventDefault();changeMag(Math.max(1,Math.min(2.5,focal-Math.sign(e.deltaY)*.1)))}; 
addEventListener('resize',()=>{if(shooting)frame()});
$('#snap').onclick=()=>{
 const source=canvas.hidden?scene:canvas,iw=source.naturalWidth||source.width,ih=source.naturalHeight||source.height;
 if(!iw||!ih||(source===scene&&!scene.naturalWidth))return;
 scenery.getAnimations?.().forEach(a=>a.finish());
 const view=$('.vf').getBoundingClientRect(),box=source.getBoundingClientRect();
 const s=Math.max(box.width/iw,box.height/ih)||1;
 const position=getComputedStyle(source).objectPosition.split(' ').map(n=>parseFloat(n)/100);
 const ax=Number.isFinite(position[0])?position[0]:.5,ay=Number.isFinite(position[1])?position[1]:.5;
 const sx=(view.left-box.left-(box.width-iw*s)*ax)/s,sy=(view.top-box.top-(box.height-ih*s)*ay)/s;
 const sw=view.width/s,sh=view.height/s;
 const output=document.createElement('canvas');output.width=Math.max(1,Math.round(sw));output.height=Math.max(1,Math.round(sh));
 const g=output.getContext('2d');g.imageSmoothingEnabled=current!==0;
 g.drawImage(source,sx,sy,sw,sh,0,0,output.width,output.height);
 let out;try{out=output.toDataURL('image/png')}catch{out=scene.src}
 const p=photos[current];$('#save').href=out;$('#save').download='zuliku-'+p.id+(out===scene.src?'.'+p.poster.split('.').pop():'.png');
 $('#label').textContent=p.name;$('#printImg').src=out;printDlg.showModal();wake();
 animate($('.flash'),[{opacity:1},{opacity:0}],300);animate($('.paper'),[{transform:'translateY(9vh) rotate(4deg)',opacity:0},{transform:'rotate(-3deg)',opacity:1}],650);
 animate($('#printImg'),[{filter:'brightness(2.5) saturate(.24)'},{filter:'none'}],1050);
};
$('#back').onclick=()=>printDlg.close();printDlg.addEventListener('close',wake);
printDlg.addEventListener('click',e=>{if(e.target===printDlg)printDlg.close()});
document.addEventListener('keydown',e=>{
 if(printDlg.open||detail.open||e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
 if(shooting){if(e.key==='Escape'||e.key.toLowerCase()==='c')camera(false);return}
 if(scrollY>hero.clientHeight*.65)return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();choose(current+(e.key==='ArrowRight'?1:-1))}
 else if(e.key.toLowerCase()==='c')camera(true);
});

function clearClip(el){
 const v=el.querySelector('video');if(!v)return;
 v.pause();v.removeAttribute('src');v.load();v.remove();
}
function preview(el,p){
 if(!fine.matches||reduce.matches||!p.video||p.tall||!grid.classList.contains('gallery')||navigator.connection?.saveData||el.querySelector('video'))return;
 const v=document.createElement('video');v.defaultMuted=v.muted=v.loop=v.playsInline=true;
 v.onplaying=()=>v.classList.add('ready');v.src=path(p.video);
 el.querySelector('.poster').append(v);v.play().catch(()=>v.remove());
}
function showGroup(){
 const list=projects.filter(p=>filter==='全部'||p.category===filter);
 $('#total').textContent=String(list.length).padStart(2,'0');
 all('#filters button').forEach(x=>x.setAttribute('aria-pressed',String(x.textContent===filter)));
 all('.item').forEach(clearClip);
 const shortcuts={nova:'在线试玩',valley:'进入花海',snow:'打开网站',luma:'拖动对比',photo:'打开网站'};
 grid.innerHTML=list.map(p=>{
  const direct=shortcuts[p.id];
  return '<div class="itemSlot '+(direct?'withShortcut':'')+'"><a href="#/work/'+p.id+'" class="item" data-key="'+p.id+'"><div class="poster"><img loading="lazy" alt="" src="'+path(p.poster)+'"><span class="cta">详情</span></div><div class="info"><h3>'+titleOf(p)+'</h3><small>'+p.kind+'</small></div></a>'+(direct?'<a class="shortcut" href="'+p.url+'" aria-label="'+p.name+'，'+direct+'" rel="noopener noreferrer" target="_blank">'+direct+'</a>':'')+'</div>';
 }).join('');
 all('.item').forEach((x,i)=>{
  const p=list[i]; x.onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();clearClip(x);visit(p.id)};
  x.onpointerenter=()=>preview(x,p);x.onpointerleave=()=>clearClip(x);
  x.onpointermove=e=>{if(!fine.matches)return;let r=x.getBoundingClientRect();x.style.setProperty('--tx',(e.clientX-r.left-r.width/2)*.55+'px');x.style.setProperty('--ty',(e.clientY-r.top-r.height/2)*.5+'px')};
  showTile(x,i);
 });
}
categoryNames.forEach(name=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>{filter=name;showGroup()};$('#filters').append(b)});
all('[data-mode]').forEach(b=>b.onclick=()=>{
 const move=()=>{grid.className=b.dataset.mode;all('[data-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));showGroup()};
 if(document.startViewTransition&&!reduce.matches){all('.item').forEach(x=>x.style.viewTransitionName='art-'+x.dataset.key);document.startViewTransition(()=>{move();all('.item').forEach(x=>x.style.viewTransitionName='art-'+x.dataset.key)})}else move();
});
showGroup();

function visit(id){
 lastFocused=document.activeElement;
 history.pushState({work:true},'','#/work/'+id);route();
}
const outbound=(url,txt)=>'<a class="primary" href="'+url+'" target="_blank" rel="noopener noreferrer">'+txt+'</a>';
function showProject(p){
 let media='<img src="'+path(p.poster)+'" alt="'+p.name+'">';
 if(p.video)media='<video aria-label="'+p.name+'，静音预览" src="'+path(p.video)+'" poster="'+path(p.poster)+'" playsinline muted controls preload="metadata"></video>';
 if(p.id==='classflow')media='<div class="classPlate">'+media+'</div>';
 const more=p.still?'<div class="more">'+p.still.map(([src,txt])=>'<figure><img src="'+path(src)+'" loading="lazy" alt="'+txt+'"><figcaption>'+txt+'</figcaption></figure>').join('')+'</div>':'';
 const next=projects[(projects.indexOf(p)+1)%projects.length];
 let demo='';
 if(p.id==='moji')demo='<label id="sampleLabel" for="sample">在纸上试写</label><textarea rows="2" id="sample" spellcheck="false" maxlength="180">见字如面。今天的风很温柔，海边有光。</textarea><a class="note" id="smallprint" href="fonts/moji-OFL.txt" target="_blank" rel="noopener">字形来源与许可</a>';
 if(p.id==='bering')demo='<a id="smallprint" class="note" href="assets/bering-credits.md" target="_blank" rel="noopener">查看完整地形与影像署名</a>';
 if(p.id==='classflow')demo='<div class="mini"><strong>今日任务 <output id="done">1 / 3</output></strong>'+['计量经济学 · 整理回归结果','农业政策学 · 读案例材料','摄影选修 · 提交一组街景'].map((s,i)=>'<label><input type="checkbox" '+(i?'':'checked')+'><span>'+s+'</span></label>').join('')+'</div>';
 clearClip(detail);
 $('article').innerHTML='<div class="keyart '+(p.tall?'tall':'')+'">'+media+'</div><div class="bodycopy"><div class="kicker">'+p.kind+'<i></i>'+p.tech+'</div><h2 id="detailTitle">'+titleOf(p)+'</h2>'+(p.url?'<div class="tools">'+outbound(p.url,p.action)+(p.extra?outbound(p.extra[1],p.extra[0]):'')+'</div>':'')+p.description.map(s=>'<p class="description">'+s+'</p>').join('')+(p.note?'<p class="note">'+p.note+'</p>':'')+demo+more+'<button class="next"><span>下一件作品</span><strong>'+titleOf(next)+'</strong></button></div>';
 if(!detail.open)detail.showModal();wake();
 detail.scrollTop=0;$('.close').focus({preventScroll:true});
 $('article video')?.play().catch(()=>{});
 $('.next').onclick=()=>{history.replaceState(history.state,'','#/work/'+next.id);route()};
 if(p.id==='classflow')$('.mini').onchange=()=>$('#done').textContent=all('.mini :checked').length+' / 3';
 animate($('.shell'),[{opacity:.35,transform:'translateY(42px) scale(.97)'},{opacity:1,transform:'none'}],470);
}
function route(){
 if(shooting&&!printDlg.open)camera(false);const p=projects.find(x=>location.hash==='#/work/'+x.id);
 if(p){if(shooting)camera(false);showProject(p);document.title=titleOf(p)+' / zuliku'}
 else if(detail.open){clearClip(detail);detail.close();$('article').replaceChildren();document.title='zuliku — 叶铭伟的 AI 作品集';lastFocused?.focus({preventScroll:true});wake()}
}
function dismiss(){if(history.state?.work)history.back();else{history.replaceState(null,'','#work');route();$('#work').scrollIntoView({behavior:'instant'})}}
detail.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
detail.onclick=e=>{if(e.target===detail)dismiss()};$('.close').onclick=dismiss;
window.addEventListener('hashchange',route);route();
