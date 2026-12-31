'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)'), fine=matchMedia('(hover: hover) and (pointer:fine)');
const hero=$('.stage'), scenery=$('#scenery'), scene=$('#screen'), strip=$('#rail'), grid=$('#collection'), detail=$('#detail'), printDlg=$('#print'), photos=projects.slice(0,5);
const path=file=>'assets/'+file;
const animate=(el,frames,duration,delay=0)=>!reduce.matches&&el.animate?.(frames,{duration,delay,easing:'cubic-bezier(.18,.76,.18,1)',fill:'backwards'});
const categoryNames=['全部','游戏','影像','交互','软件'];
let current=0,seq=0,shooting=false,filter='全部',lastFocused=null;
let focal=1.15,dx=0,dy=0,drag=null;
const posterObject=(p)=>'<img src="'+path(p.poster)+'" alt="">';
const titleOf=p=>p.id==='hello'?'HELLO, WORLD! · '+p.name:p.name;
strip.innerHTML=photos.map((p,i)=>'<button type="button" class="thumb" aria-label="'+p.name+'" aria-pressed="'+(!i)+'">'+posterObject(p)+'</button>').join('');
const thumbs=all('.thumb');
thumbs.forEach((t,i)=>{
 t.onclick=()=>{choose(i);$('#hint').textContent='精选作品'};
 t.onpointerenter=()=>$('#hint').textContent=photos[i].name;
 t.onpointerleave=()=>$('#hint').textContent='精选作品';
});
const revealTitle=()=>all('#legend>*').forEach((el,i)=>animate(el,[{opacity:0,transform:'translateY(24px)',filter:'blur(7px)'},{opacity:1,transform:'translateY(0)',filter:'blur(0)'}],640,48*i));
revealTitle();
async function choose(n){
 if(shooting)return;
 let i=(n+photos.length)%photos.length;
 let token=++seq;
 if(i===current)return;
 const p=photos[i],im=thumbs[i].querySelector('img');
 try{await im.decode()}catch(e){if(!im.naturalWidth)return}
 if(token!==seq||shooting)return;
 const old=scene.cloneNode(false);
 old.removeAttribute('id');old.alt='';old.className='scene transition';
 old.style.objectPosition=getComputedStyle(scene).objectPosition;
 old.style.imageRendering=getComputedStyle(scene).imageRendering;
 scenery.insertBefore(old,$('#atmos'));
 const forward=(i-current+5)%5<=2;
 current=i;hero.dataset.id=p.id;
 scene.src=im.src;scene.alt=p.name;scene.style.objectPosition=p.pos+'% 50%';
 if(!reduce.matches && scene.animate){
   const left=forward?'0 0 0 100%':'0 100% 0 0';
   const a=old.animate([{clipPath:'inset(0 0 0 0)',transform:'scale(1)'},{clipPath:'inset('+left+')',transform:'scale(1.08)'}],{duration:760,easing:'cubic-bezier(.75,0,.18,1)',fill:'forwards'});
   a.onfinish=()=>old.remove();
   animate(scene,[{transform:'scale(1.12)',filter:'brightness(.68)'},{transform:'scale(1)',filter:'brightness(1)'}],1100);
 }else old.remove();
 $('#kind').textContent=p.kind;$('#big').textContent=p.head;$('#big').classList.toggle('compact',p.head.length>7);$('#caption').textContent=p.name;
 $('#count b').textContent='0'+(i+1);$('#open span').textContent=p.action;$('#open svg').style.display=p.url?'none':'block';
 thumbs.forEach((x,j)=>x.setAttribute('aria-pressed',String(j===i)));
 revealTitle();resize();
}
$('#open').onclick=()=>{let p=photos[current]; if(p.url)window.open(p.url,'_blank','noopener,noreferrer');else visit(p.id)};
hero.addEventListener('pointerdown',e=>{
 if(e.target.closest('button,a,nav,.adjust'))return;
 drag={x:e.clientX,y:e.clientY,dx,dy};
 if(shooting)hero.setPointerCapture(e.pointerId);
});
hero.addEventListener('pointermove',e=>{
 if(!drag||!shooting)return;
 dx=drag.dx+e.clientX-drag.x;dy=drag.dy+e.clientY-drag.y;frame();
});
hero.addEventListener('pointerup',e=>{
 if(!drag)return;
 let x=e.clientX-drag.x,y=e.clientY-drag.y;drag=null;
 if(!shooting&&Math.abs(x)>46&&Math.abs(x)>Math.abs(y)*1.5)choose(current-Math.sign(x));
});
hero.onpointercancel=()=>drag=null;

// The small pixels follow the original frame through center crops.
const air=$('#atmos'),ctx=air.getContext('2d');
let W,H,last=0,airOn=true,loop=0;
function resize(){
 const sc=Math.max(1,scenery.clientWidth/920);
 W=air.width=Math.round(scenery.clientWidth/sc);H=air.height=Math.round(scenery.clientHeight/sc);
 if(shooting)frame();if(reduce.matches)ctx.clearRect(0,0,W,H);
}
window.addEventListener('resize',resize);resize();
function draw(ms){
 loop=0;if(!airOn||document.hidden||reduce.matches||shooting||detail.open)return;
 loop=requestAnimationFrame(draw);
 if(ms-last<40)return;last=ms;
 ctx.clearRect(0,0,W,H);
 const t=ms/1000,unit=Math.max(W/960,H/540),ox=(W-960*unit)/2,oy=(H-540*unit)/2;
 ctx.fillStyle='#fffff6';
 if(!current){
  for(let i=0;i<6;i++){
   const x=((t*14+W*.34+i*18+Math.sin(i*3)*12)%(W+190))-70,y=H*(.2+.029*Math.cos(i*3.7)+.023*Math.sin(t*.7+i*.34));
   const h=Math.round(2.4*Math.sin(t*3.1+i));ctx.globalAlpha=.9;
   for(let j=-5;j<=5;j++){ctx.fillRect(Math.round(x+j),Math.round(y+Math.sin(Math.abs(j/5)*2.25)*h),1,Math.abs(j)<3?2:1)}
  }
  for(let i=0;i<90;i++){
   const x=38+(i*73)%543,y=287+(i*31)%59;
   const z=Math.max(0,Math.sin(t*1.9+i*17.3))**8;
   ctx.globalAlpha=z*.83;
   ctx.fillRect(ox+unit*(x+Math.sin(i+t)*4),oy+y*unit,1+z*4,1);
  }
 }else{
  ctx.fillStyle=current===2?'#fff8bc':current===1?'#ffe099':'white';
  for(let i=0;i<90;i++){
   const s=.4+(i*7%13)/9;
   const x=(W+(i*97+Math.sin(t*.65+i*11)*15-t*(current===3?-38:6))%W)%W;
   const y=(H+(i*173+(current<3?-1:1)*t*s*(current===3?57:13))%H)%H;
   ctx.globalAlpha=.35+.3*Math.sin(i*13+t);
   ctx.fillRect(x,y,s,s);
  }
 }
 ctx.globalAlpha=1;
}
function wake(){if(!loop)loop=requestAnimationFrame(draw)}
document.addEventListener('visibilitychange',wake);reduce.addEventListener?.('change',()=>{resize();wake()});
if('IntersectionObserver'in window)new IntersectionObserver(([entry])=>{airOn=entry.isIntersecting;wake()}).observe(hero);
wake();
function scrollDepth(){
 if(shooting||!airOn||reduce.matches){scenery.style.transform='';return}
 const s=Math.min(scrollY/hero.clientHeight,1);
 scenery.style.transform=s>0?'translateY('+s*17+'%) scale('+(1+.08*s)+')':'';
}
addEventListener('scroll',scrollDepth,{passive:true});

// Camera framing remains client-side. The crop matches the visible finder.
function frame(){
 const w=hero.clientWidth,h=hero.clientHeight;
 const bound=(a,b)=>Math.max(-b,Math.min(b,a));
 dx=bound(dx,w*(focal/2-.4));dy=Math.max(h*(.82-.5-focal/2),Math.min(h*(focal/2-.41),dy));
 scene.style.transform='translate('+dx+'px,'+dy+'px) scale('+focal+')';
}
function camera(on){
 shooting=on;seq++;hero.classList.toggle('camera',on);
 all('header,.presentation,.shelf,#work,#about,footer,.skip').forEach(x=>x.inert=on);
 $('.cameraUI').hidden=!on;drag=null;
 if(on){
  window.scrollTo({top:0,behavior:'instant'});scenery.style.transform='';ctx.clearRect(0,0,W,H);
  scene.getAnimations?.().forEach(a=>a.cancel());all('.transition').forEach(el=>el.remove());
  $('#vfName').textContent=photos[current].head;dx=dy=0;focal=1.15;$('#zoom').value=115;
  $('#snap').focus({preventScroll:true});frame();
 }else{
  scene.style.transform='';$('#photo').focus({preventScroll:true});wake();scrollDepth();
 }
}
$('#photo').onclick=()=>camera(true);$('#leave').onclick=()=>camera(false);$('#zoom').oninput=e=>{focal=+e.target.value/100;frame()};
$('#snap').onclick=()=>{
 if(!scene.naturalWidth)return;
 const w=hero.clientWidth,h=hero.clientHeight,iw=scene.naturalWidth,ih=scene.naturalHeight,p=photos[current];
 const s=Math.max(w/iw,h/ih)*focal,sw=w*.8/s,sh=h*.73/s;
 const sx=(w*.1-w/2-dx)/s+(w/2-(w-iw*s/focal)*(current?p.pos/100:.5))*focal/s;
 const sy=(h*.09-h/2-dy)/s+ih/2;
 const c=document.createElement('canvas');c.width=Math.max(1,Math.round(sw));c.height=Math.max(1,Math.round(sh));
 c.getContext('2d').drawImage(scene,sx,sy,sw,sh,0,0,c.width,c.height);
 let out;try{out=c.toDataURL('image/jpeg',.96)}catch{out=scene.src}
 $('#save').href=out;$('#save').download='zuliku-'+p.id+(out===scene.src?'.'+p.poster.split('.').pop():'.jpg');
 $('#label').textContent=p.name;$('#printImg').src=out;printDlg.showModal();
 animate($('.flash'),[{opacity:1},{opacity:0}],420);animate($('.paper'),[{transform:'translateY(6vh) rotate(6deg)',opacity:0},{transform:'rotate(-3deg)',opacity:1}],650);
};
$('#back').onclick=()=>printDlg.close();
printDlg.addEventListener('click',e=>{if(e.target===printDlg)printDlg.close()});
document.addEventListener('keydown',e=>{
 if(printDlg.open||detail.open||e.ctrlKey||e.altKey||e.metaKey)return;
 if(shooting){if(e.key==='Escape'||e.key.toLowerCase()==='c')camera(false);return}
 if(scrollY>hero.clientHeight*.55)return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault();choose(current+(e.key==='ArrowRight'?1:-1));
 }else if(e.key.toLowerCase()==='c')camera(true);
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
 $('#total').textContent='('+list.length+')';
 all('#filters button').forEach(x=>x.setAttribute('aria-pressed',String(x.textContent===filter)));
 all('.item').forEach(clearClip);
 grid.innerHTML=list.map(p=>'<a href="#/work/'+p.id+'" class="item" data-key="'+p.id+'"><div class="poster"><img loading="lazy" alt="" src="'+path(p.poster)+'"><span class="cta">查看</span></div><div class="info"><h3>'+titleOf(p)+'</h3><small>'+p.kind+'</small><em>2026</em></div></a>').join('');
 all('.item').forEach((x,i)=>{
  const p=list[i]; x.onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();clearClip(x);visit(p.id)};
  x.onpointerenter=()=>preview(x,p);x.onpointerleave=()=>clearClip(x);
  x.onpointermove=e=>{if(!fine.matches)return;let r=x.getBoundingClientRect();x.style.setProperty('--tx',(e.clientX-r.left-r.width/2)*.55+'px');x.style.setProperty('--ty',(e.clientY-r.top-r.height/2)*.5+'px')};
  animate(x,[{transform:'translateY(15px)',opacity:.35},{transform:'none',opacity:1}],390,Math.min(i,5)*42);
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
 if(p.id==='moji')demo='<label for="sample">在纸上试写</label><textarea rows="2" id="sample" spellcheck="false" maxlength="180">见字如面。今天的风很温柔，海边有光。</textarea><a class="note" id="smallprint" href="fonts/moji-OFL.txt" target="_blank" rel="noopener">字形来源与许可</a>';
 if(p.id==='bering')demo='<a id="smallprint" class="note" href="assets/bering-credits.md" target="_blank" rel="noopener">查看完整地形与影像署名</a>';
 if(p.id==='classflow')demo='<div class="mini"><strong>今日任务 <output id="done">1 / 3</output></strong>'+['计量经济学 · 整理回归结果','农业政策学 · 读案例材料','摄影选修 · 提交一组街景'].map((s,i)=>'<label><input type="checkbox" '+(i?'':'checked')+'><span>'+s+'</span></label>').join('')+'</div>';
 clearClip(detail);
 $('article').innerHTML='<div class="keyart '+(p.tall?'tall':'')+'">'+media+'</div><div class="bodycopy"><div class="kicker">'+p.kind+'<i></i>'+p.tech+'</div><h2 id="detailTitle">'+titleOf(p)+'</h2>'+(p.url?'<div class="tools">'+outbound(p.url,p.action)+(p.extra?outbound(p.extra[1],p.extra[0]):'')+'</div>':'')+p.description.map(s=>'<p class="description">'+s+'</p>').join('')+(p.note?'<p class="note">'+p.note+'</p>':'')+demo+more+'<button class="next"><span>下一件作品</span><strong>'+titleOf(next)+'</strong></button></div>';
 if(!detail.open)detail.showModal();
 detail.scrollTop=0;$('.close').focus({preventScroll:true});
 $('article video')?.play().catch(()=>{});
 $('.next').onclick=()=>{history.replaceState(history.state,'','#/work/'+next.id);route()};
 if(p.id==='classflow')$('.mini').onchange=()=>$('#done').textContent=all('.mini :checked').length+' / 3';
 animate($('.shell'),[{opacity:.35,transform:'translateY(42px) scale(.97)'},{opacity:1,transform:'none'}],470);
}
function route(){
 const p=projects.find(x=>location.hash==='#/work/'+x.id);
 if(p){if(shooting)camera(false);showProject(p);document.title=titleOf(p)+' / zuliku'}
 else if(detail.open){clearClip(detail);detail.close();$('article').replaceChildren();document.title='zuliku — 叶铭伟的 AI 作品集';lastFocused?.focus({preventScroll:true});wake()}
}
function dismiss(){if(history.state?.work)history.back();else{history.replaceState(null,'','#work');route();$('#work').scrollIntoView({behavior:'instant'})}}
detail.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
detail.onclick=e=>{if(e.target===detail)dismiss()};$('.close').onclick=dismiss;
window.addEventListener('hashchange',route);route();
