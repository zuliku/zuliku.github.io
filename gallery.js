'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)'), fine=matchMedia('(hover: hover) and (pointer:fine)');
const hero=$('.stage'),grid=$('#collection'),detail=$('#detail'),reel=$('#reel');
const path=file=>file.startsWith('play/')?file:'assets/'+file;
const animate=(el,frames,duration,delay=0)=>!reduce.matches&&el.animate?.(frames,{duration,delay,easing:'cubic-bezier(.18,.76,.18,1)',fill:'backwards'});
const categoryNames=['全部','游戏','影像','交互','软件'];
let filter='全部',lastFocused=null;
const titleOf=p=>p.id==='hello'?'HELLO, WORLD! · '+p.name:p.name;
const tiles='IntersectionObserver' in window?new IntersectionObserver(entries=>{
 for(const entry of entries){
   if(!entry.isIntersecting)continue;
   const el=entry.target;
   tiles.unobserve(el);
   if(!reduce.matches&&entry.boundingClientRect.bottom>0){
    const phase=Math.floor(entry.boundingClientRect.left/Math.max(innerWidth,1)*3);
    animate(el,[{opacity:0,transform:'translateY(26px)'},{opacity:1,transform:'none'}],690,phase*47);
   }
 }
},{rootMargin:'0px 0px 40px 0px'}):null;
function showTile(el,i){
 if(!tiles||reduce.matches)return;
 tiles.observe(el);
}
if(tiles&&!reduce.matches){
 for(const el of all('.indexhead,#filters,#about .bio,#about .aboutIdentity'))tiles.observe(el);
}

/* The three works share a single live surface. During a change, only a coarse
   colour sample of each frame travels across the intervening space. */
const canDraw=(()=>{try{return !!document.createElement('canvas').getContext('2d')}catch{return false}})();
let meter,studio,undersea,exhibit,shoreline;
let paused=false;
function wake(){
 const frozen=detail.open||reel.open||document.hidden;
 meter?.suspend(frozen||paused);
 undersea?.suspend(frozen||paused);
 exhibit?.suspend(frozen||paused);
 studio?.suspend(frozen||paused);
 shoreline?.suspend(frozen||paused);
}
function fallback(){
 document.body.classList.add('hiddenEffects');
 if(!$('#art .sceneless'))$('#art').insertAdjacentHTML('beforeend','<a href="#work"><img class="sceneless" src="assets/flow-still.webp?v=prism35" alt="悬浮粒子流场，浏览作品"></a>');
}
function pointStudy(){
 const canvas=$('#wave'),echo=$('#echo'),surface=$('#art'),port=$('#harbor');
 const controls=all('[data-scene]'),status=$('.loadingArt'),shortcut=$('#toHarbor');
 const context=echo.getContext('2d'),names=controls.map(b=>b.dataset.scene);
 let active=-1,selected=0,version=0,renderer=null,portControl=null,loaded=false;
 let visible=true,held=false,request=0,animation=0,time=1.5,old=0,cost=0;
 let width=0,height=0,px=-1000,py=-1000,touchUntil=0,drag=null,stillUntil=0;
 const dark=()=>document.documentElement.dataset.light==='off';
 const playing=()=>!held&&!document.hidden&&visible&&!reduce.matches;
 const inactive=()=>{if(px>=0)stillUntil=Math.max(stillUntil,performance.now()+550);px=py=-1000;touchUntil=0};
 function draw(){
   if(renderer&&width&&height)renderer.draw(time,px,py,dark());
 }
 function tick(now){
   request=0;if(!playing())return;
   if(now>touchUntil&&touchUntil)inactive();
   const lively=px>=0||now<stillUntil||time<2.25;
   const interval=cost>25?48:cost>13?31:lively&&!animation?15:31;
   if(!old||now-old>=interval){
     const start=performance.now();
     if(old)time+=Math.min(.075,(now-old)*.001);
     old=now;draw();cost=cost*.935+(performance.now()-start)*.065;
   }
   request=requestAnimationFrame(tick);
 }
 function sync(){
   if(request)cancelAnimationFrame(request);
   request=0;old=0;
   if(portControl&&active===2){
     portControl.setMotion(playing());
     if(visible)portControl.start();else portControl.stop();
   }else portControl?.stop();
   if(!playing()){inactive();finish();if(visible)draw();return}
   request=requestAnimationFrame(tick);
 }
 function resize(){
   const w=surface.clientWidth,h=surface.clientHeight;
   if(!w||!h)return;
   const ratio=Math.min(devicePixelRatio||1,w>640?1.6:2,Math.sqrt(976000/(w*h)));
   const x=Math.max(1,Math.round(ratio*w)),y=Math.max(1,Math.round(ratio*h));
   if(x===width&&y===height)return;
   width=x;height=y;finish();inactive();
   if(renderer){renderer.resize(width,height);draw()}
 }
 function finish(){
   cancelAnimationFrame(animation);animation=0;echo.hidden=true;
   canvas.style.opacity='';
 }
 function capture(){
   const mini=document.createElement('canvas'),w=mini.width=Math.min(128,Math.round(width/4)),h=mini.height=Math.max(2,Math.round(w*height/width));
   const g=mini.getContext('2d',{willReadFrequently:true});
   g.drawImage(canvas,0,0,w,h);
   let a=g.getImageData(0,0,w,h).data;
   const clouds=Array.from({length:64},()=>[]);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const k=4*(x+y*w);if(a[k+3]<15)continue;
     const i=(a[k]>>6)*16+(a[k+1]>>6)*4+(a[k+2]>>6);
     const xx=(x+.5)*width/w,yy=(y+.5)*height/h;
     clouds[i].push([xx,yy,(((k*1337)%331)/331)*.32+x/w*.29,a[k+3]/255]);
   }
   return clouds;
 }
 function scatter(start,end){
   const dot=width/128;
   echo.width=width;echo.height=height;echo.hidden=false;
   const began=performance.now();
   const colors=start.map((_,i)=>'rgb('+[i>>4,(i>>2)%4,i%4].map(n=>n*66+23).join(',')+')');
   function run(now){
     const p=Math.min(1,Math.max(0,(now-began)/830));
     if(p>=1||!playing()){finish();return}
     canvas.style.opacity=String(Math.max(0,Math.min(1,(p-.51)/.47)));
     context.clearRect(0,0,width,height);
     const amount=Math.sin(Math.PI*p);
     context.globalAlpha=.92*(1-p*p*p);
     for(let i=0;i<colors.length;i++){
       context.fillStyle=colors[i];context.beginPath();
       const a=start[i],b=end[i];
       for(let k=0;k<Math.max(a.length,b.length);k++){
        const left=a[k],right=b[k],o=left||right,e=right||left;
        const f=Math.max(0,Math.min(1,p*1.57-o[2]*.89));
        const s=f*f*(3-2*f),jet=(o[2]-.28)*amount;
        const x=o[0]+(e[0]-o[0])*s+width*jet*.28;
        const y=o[1]+(e[1]-o[1])*s-height*jet*(x/width-.32);
        const alpha=left&&right?1:left?1-s:s;
        const r=dot*(.24+.42*(o[3]+s*(e[3]-o[3])))*alpha*(1-.47*amount);
        if(r<.26)continue;
        context.moveTo(x+r,y);context.arc(x,y,r,0,Math.PI*2);
       }
       context.fill();
     }
     animation=requestAnimationFrame(run);
   }
   run(began);
 }
 function locate(e){
   if(!playing())return;
   const r=canvas.getBoundingClientRect();
   px=(e.clientX-r.left)*width/r.width;py=(e.clientY-r.top)*height/r.height;
   if(e.pointerType==='touch')touchUntil=performance.now()+420;
 }
 function burst(x=width*.5,y=height*.5){
   if(!playing())return;
   renderer?.burst?.(time,x,y);stillUntil=Math.max(stillUntil,performance.now()+1500);
 }
 function mark(i){
   selected=i;
   controls.forEach((btn,k)=>btn.setAttribute('aria-pressed',String(k===i)));
 }
 async function choose(i){
   const ticket=++version;mark(i);status.hidden=true;
   if(active===i){burst();return}
   if(i===2&&!loaded){
     status.textContent='载入回湾';status.hidden=false;
     try{
       if(!portControl)portControl=window.initHarbor(port);
       loaded=!!(await portControl.ready);
     }catch{loaded=false}
     if(ticket!==version)return;
     if(!loaded){
       portControl?.destroy();portControl=null;
       status.textContent='港口加载失败，轻点帆船重试';mark(active);
       setTimeout(()=>{if(ticket===version)status.hidden=true},3200);return;
     }
   }
   status.hidden=true;
   const name=names[i],oldFrame=active>=0&&width&&playing()?capture():null;
   finish();inactive();
   renderer=window[name](canvas,port);active=i;cost=0;
   hero.dataset.scene=name;meter?.recolor(i);studio?.show([1,4,2][i]);
   shortcut.hidden=i!==2;
   canvas.setAttribute('aria-label',controls[i].textContent+'，移动指针或轻触互动，方向键切换画面');
   if(width)renderer.resize(width,height);
   sync();draw();
   if(oldFrame&&playing())scatter(oldFrame,capture());
 }
 function advance(dir){choose((selected+dir+names.length)%names.length)}
 controls.forEach((b,i)=>{
   b.onclick=()=>choose(i);
   b.onkeydown=e=>{
     if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
     e.preventDefault();advance(e.key==='ArrowRight'?1:-1);controls[selected].focus({preventScroll:true});
   };
 });
 canvas.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight',' ','Enter'].includes(e.key))return;
   e.preventDefault();
   if(e.key==='ArrowLeft'||e.key==='ArrowRight')advance(e.key==='ArrowRight'?1:-1);
   else if(playing()){burst();meter?.pulse()}else advance(1);
 };
 canvas.onpointerdown=e=>{
   if(e.isPrimary===false||e.button!==0)return;
   drag={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture?.(e.pointerId);
   locate(e);burst(px,py);
 };
 canvas.onpointermove=locate;
 canvas.onpointerleave=inactive;
 canvas.onpointercancel=()=>{drag=null;inactive()};
 canvas.onpointerup=e=>{
   if(!drag||e.pointerId!==drag.id)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag=null;
   if(Math.abs(dx)>Math.max(45,surface.clientWidth*.13)&&Math.abs(dx)>1.45*Math.abs(dy))advance(dx>0?-1:1);
   if(e.pointerType==='touch')touchUntil=performance.now()+330;
 };
 window.addEventListener('blur',inactive);
 window.addEventListener('daylight',()=>{undersea?.refresh();draw()});
 shortcut.onclick=e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();visit('latent')}};
 reduce.addEventListener?.('change',sync);
 if('ResizeObserver' in window)new ResizeObserver(resize).observe(surface);
 else window.addEventListener('resize',resize);
 if('IntersectionObserver' in window)new IntersectionObserver(list=>{visible=list.at(-1).isIntersecting;sync()}).observe(surface);
 resize();choose(0).catch(fallback);
 return {suspend(on){held=on;sync()}};
}
if(canDraw){
 meter=window.createMeter?.(hero,$('#meter'));
 undersea=window.createMeter?.($('#about'),$('#outro'),true);
 shoreline=window.drawShore?.($('#shore'));
}
studio=window.startStudio?.(meter,canDraw);
if(canDraw&&window.creation){try{exhibit=pointStudy()}catch{fallback()}}else fallback();
const still=$('#still');
still.onclick=()=>{
 paused=!paused;
 still.setAttribute('aria-pressed',String(paused));still.title=paused?'继续点阵动画':'暂停点阵动画';still.setAttribute('aria-label',still.title);
 document.body.classList.toggle('paused',paused);wake();
};
const motionPreference=()=>{still.hidden=reduce.matches;wake()};
motionPreference();reduce.addEventListener?.('change',motionPreference);
document.addEventListener('visibilitychange',wake);
window.addEventListener('pageshow',wake);

const montage=$('#montage'),atTime=$('#atTime'),chapters=$('.sequences'),reelPoster=$('#reelPoster');
let chapterPreview=null;
function prepareReel(){
 if(!reelPoster.getAttribute('src'))reelPoster.src=montage.dataset.poster;
 if(!chapterPreview){chapterPreview=new Image();chapterPreview.fetchPriority='low';chapterPreview.src='assets/chapters.jpg'}
}
$('#showReel').addEventListener('pointerenter',prepareReel,{once:true});
$('#showReel').addEventListener('focus',prepareReel,{once:true});
window.addEventListener('load',()=>{
 if(navigator.connection?.saveData)return;
 if(window.requestIdleCallback)window.requestIdleCallback(prepareReel,{timeout:2400});else setTimeout(prepareReel,1900);
},{once:true});
const cuts=[[0,'latent'],[5.625,'bering'],[8.25,'train'],[13.25,'valley'],[17.75,'hello'],[23.5,'nova'],[26.3541667,'hello']];
let chapter=-1,linkChapter=-1,linkLocked=false,pendingSeek=null,reelEnter=null;
function revealChapter(button){
 if(!button||chapters.scrollWidth<=chapters.clientWidth+1)return;
 const a=chapters.getBoundingClientRect(),b=button.getBoundingClientRect();
 const dx=b.left<a.left+3?b.left-a.left-3:b.right>a.right-3?b.right-a.right+3:0;
 if(dx)chapters.scrollTo({left:Math.max(0,chapters.scrollLeft+dx),behavior:reduce.matches?'auto':'smooth'});
}
chapters.addEventListener('keydown',event=>{
 if(event.ctrlKey||event.altKey||event.metaKey)return;
 const buttons=[...chapters.children],i=buttons.indexOf(event.target.closest?.('button'));if(i<0)return;
 const n=({ArrowLeft:Math.max(0,i-1),ArrowRight:Math.min(buttons.length-1,i+1),Home:0,End:buttons.length-1})[event.key];
 if(n===undefined)return;event.preventDefault();if(n!==i){buttons[n].focus({preventScroll:true});revealChapter(buttons[n])}
});
function showReelLink(i){
 if(i===linkChapter||i<0)return;
 linkChapter=i;
 const current=projects.find(p=>p.id===cuts[i][1]);
 atTime.href='#/work/'+current.id;
 atTime.querySelector('span').textContent=current.name;
 atTime.setAttribute('aria-label','打开 '+current.name);
 animate(atTime,[{opacity:.28,transform:'translateY(4px)'},{opacity:1,transform:'none'}],285);
}
function cue(forced){
 if(!reel.open||(pendingSeek!==null&&!Number.isInteger(forced)))return;
 const i=Number.isInteger(forced)?forced:cuts.reduce((n,[start],k)=>montage.currentTime>=start?k:n,0);
 if(i===chapter)return;
 chapter=i;
 if(!linkLocked)showReelLink(i);
 Array.from(chapters.children).forEach((el,k)=>el.setAttribute('aria-pressed',String(k===i)));
 if(Number.isInteger(forced)||!chapters.contains(document.activeElement))revealChapter(chapters.children[i]);
}
// The destination announced to a keyboard visitor must remain the actual link,
// even if they explicitly resume the video while that link is still focused.
atTime.addEventListener('focus',()=>{
 if(!reel.open||!atTime.matches(':focus-visible'))return;
 linkLocked=true;
 if(!montage.paused)montage.pause();
});
atTime.addEventListener('blur',()=>{
 if(!linkLocked)return;
 linkLocked=false;
 if(reel.open)showReelLink(chapter);
});
function startReel(){
 if(reel.open)return;
 if(!chapters.children.length){
   cuts.forEach(([s,id],i)=>{
    const p=projects.find(t=>t.id===id),b=document.createElement('button');
    b.title=fmt(s)+' '+p.name;
    b.setAttribute('aria-label','跳至 '+b.title);
    b.style.setProperty('--frame',String(i*100/(cuts.length-1))+'%');
    b.onclick=()=>{
      if(montage.readyState<1){pendingSeek={time:s+.02,index:i};cue(i)}
      else{pendingSeek=null;montage.currentTime=s+.02;cue(i)}
      montage.play().catch(()=>{});
    };
    chapters.append(b);
   });
 }
 $('#reelError').hidden=true;
 document.title='作品集锦 / zuliku';
 clearClip(grid);prepareReel();reelPoster.hidden=false;reelPoster.classList.remove('ready');montage.poster=montage.dataset.poster;pendingSeek=null;reel.showModal();$('#endReel').focus({preventScroll:true});wake();
 montage.src='assets/showreel.mp4';chapter=linkChapter=-1;linkLocked=false;cue(0);
 montage.play().catch(()=>{});
 reelEnter?.cancel?.();reelEnter=animate($('.cinema'),[{opacity:.45},{opacity:1}],330);
}
function restoreReelFocus(){
 requestAnimationFrame(()=>{if(!reel.open&&!detail.open&&!location.hash.startsWith('#/work/'))$('#showReel').focus({preventScroll:true})});
}
function stopReel(restore=true){
 if(!reel.open)return;
 reelEnter?.cancel?.();reelEnter=null;pendingSeek=null;linkLocked=false;linkChapter=-1;montage.pause();montage.removeAttribute('src');montage.load();reelPoster.hidden=true;reelPoster.classList.remove('ready');
 document.title='zuliku — 叶铭伟的 AI 作品集';
 reel.close();wake();if(restore)restoreReelFocus();
}
function closeReel(){
 stopReel();
 if(history.state?.reel){window.addEventListener('popstate',restoreReelFocus,{once:true});history.back()}
 else if(location.hash==='#/reel')history.replaceState(null,'','#home');
}
$('#showReel').onclick=()=>{
 if(location.hash!=='#/reel')history.pushState({reel:true},'','#/reel');
 startReel();
};
$('#endReel').onclick=closeReel;
reel.onclick=e=>{if(e.target===reel)closeReel()};
reel.addEventListener('cancel',e=>{e.preventDefault();closeReel()});
montage.addEventListener('timeupdate',()=>cue());
montage.addEventListener('loadeddata',()=>{if(reel.open)reelPoster.classList.add('ready')});
montage.addEventListener('loadedmetadata',()=>{
 if(!reel.open||pendingSeek===null)return;const seek=pendingSeek;pendingSeek=null;
 montage.currentTime=Math.min(seek.time,Math.max(0,montage.duration-.02));cue(seek.index);
});
montage.addEventListener('error',()=>{if(reel.open)$('#reelError').hidden=false});
atTime.onclick=e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
 e.preventDefault();if(linkChapter<0)return;const key=cuts[linkChapter][1],fromHome=history.state?.reel;stopReel(false);
 lastFocused=$('#showReel');
 history.replaceState(fromHome?{work:true}:null,'','#/work/'+key);route();
};

/* Original stills and frame-accurate seeking in the viewer. */
function horizontalSwipe(el,step){
 let start=null;
 el.onpointerdown=e=>{if(e.isPrimary===false||e.button!==0)return;start={id:e.pointerId,x:e.clientX,y:e.clientY};el.setPointerCapture?.(e.pointerId)};
 el.onpointercancel=()=>{start=null};el.onlostpointercapture=()=>{start=null};
 el.onpointerup=e=>{if(!start||start.id!==e.pointerId)return;const dx=start.x-e.clientX,dy=start.y-e.clientY;start=null;
   if(Math.abs(dx)>=34&&Math.abs(dx)>Math.abs(dy)*1.3)step(Math.sign(dx));
 };
}
const contactPrints=[['梦','2025','#4b616f'],['山水慢信','庐山 · 2025','#827e69'],['残荷','温州 · 2025','#3b4633'],['云染','温州 · 2025','#256a9e'],['梦','南昌 · 2024','#c49c73'],['西湾海岸','温州 · 2025','#7f8183'],['噬天','庐山 · 2025','#2d3955'],['半月','南昌 · 2025','#18191d']];
function contactSheet(host,p,initial=0){
 const scenes=contactPrints;
 const url=i=>'assets/contact/'+(i+1)+'.webp',pad=n=>String(n).padStart(2,'0');
 host.innerHTML='<div class="photoAlbum"><div class="imageWell"><img id="negative" draggable="false" alt=""><button class="photoBack" id="stillPrev" aria-label="上一张照片">'+icon('arrow')+'</button><button class="photoForward" id="stillNext" aria-label="下一张照片">'+icon('arrow')+'</button></div><div class="photoCaption" aria-live="polite" aria-atomic="true"><span id="shotNo"></span><strong id="shotName"></strong><span id="shotYear"></span></div><div class="contactStrip" role="group" aria-label="选择照片">'+scenes.map(([name,year],i)=>'<button aria-label="第 '+(i+1)+' 张，'+name+'，'+year+'" aria-pressed="false"><img loading="lazy" decoding="async" src="'+url(i)+'" alt=""></button>').join('')+'</div></div>';
 const img=$('#negative'),album=host.querySelector('.photoAlbum'),strip=host.querySelector('.contactStrip'),keys=[...strip.children];
 let current=-1;
 function show(n){
   const len=scenes.length,i=(n+len)%len;if(current===i)return;
   const first=current<0,dir=first?0:(i===(current+1)%len?1:i===(current+len-1)%len?-1:Math.sign(i-current));
   const [name,year,tone]=scenes[i];current=i;rememberFrame(p,'live',i);album.style.setProperty('--print-tone',tone);
   img.src=url(i);img.alt=name+'，'+year;
   $('#shotNo').textContent=pad(i+1)+' / '+pad(len);$('#shotName').textContent=name;$('#shotYear').textContent=year;
   keys.forEach((key,j)=>{const selected=i===j;key.setAttribute('aria-pressed',String(selected));key.tabIndex=selected?0:-1});
   if(strip.scrollWidth>strip.clientWidth+1){
     const a=strip.getBoundingClientRect(),b=keys[i].getBoundingClientRect();
     if(b.left<a.left+3||b.right>a.right-3)strip.scrollTo({left:strip.scrollLeft+b.left-a.left+(b.width-a.width)/2,behavior:reduce.matches?'auto':'smooth'});
   }
   if(!first)animate(img,[{opacity:.34,transform:'translateX('+(9*dir)+'px)'},{opacity:1,transform:'none'}],320);
 }
 keys.forEach((button,i)=>button.onclick=()=>show(i));
 strip.onkeydown=e=>{
   const delta={ArrowLeft:-1,ArrowRight:1,Home:-current,End:keys.length-1-current}[e.key];
   if(delta===undefined||e.altKey||e.ctrlKey||e.metaKey)return;e.preventDefault();if(e.repeat)return;show(current+delta);keys[current].focus({preventScroll:true});
 };
 $('#stillPrev').onclick=()=>show(current-1);$('#stillNext').onclick=()=>show(current+1);
 horizontalSwipe(img,d=>show(current+d));show(initial);
}
function projector(host,film){
 // The original train film is constant 24 fps: 360 distinct frames in exactly 15 s.
 const fps=24,reel=document.createElement('div');
 reel.className='reel';
 reel.innerHTML='<div class="filmStrip"><picture aria-hidden="true"><source media="(max-width: 600px)" srcset="assets/train-strip-compact.webp" width="800" height="72"><img id="filmCells" src="assets/train-strip.webp" width="1600" height="72" decoding="async" alt=""></picture><div class="filmPin"></div><input id="seekFilm" aria-label="逐帧浏览" type="range" min="0" max="359" value="0" step="1"></div><div class="rates"><output for="seekFilm" id="timeCode" aria-label="时间码，分、秒、帧" aria-live="off">00:00:00</output><div role="group" aria-label="播放速度"><button data-speed="0.25">0.25×</button><button data-speed="0.5">0.5×</button><button data-speed="1" aria-pressed="true">1×</button></div></div>';
 host.append(reel);
 const seek=reel.querySelector('#seekFilm'),read=reel.querySelector('#timeCode'),pin=reel.querySelector('.filmPin'),speeds=[...reel.querySelectorAll('[data-speed]')];
 let count=360,shown=-1,pending=null,stopped=false,raf=0,vfc=0;
 function paint(n,force=false){
   if(stopped||!Number.isFinite(n))return;
   n=Math.max(0,Math.min(count-1,n));if(n===shown&&!force)return;shown=n;
   read.textContent=fmt(Math.floor(n/fps))+':'+String(n%fps).padStart(2,'0');
   seek.value=String(n);seek.setAttribute('aria-valuetext','第 '+(n+1)+' 帧，共 '+count+' 帧');
   pin.style.left=100*n/Math.max(1,count-1)+'%';
 }
 function sync(time){if(pending===null)paint(Math.floor(time*fps+1e-7))}
 function select(n){
   n=Math.min(count-1,Math.max(0,n));pending=n;
   film.pause();paint(n);
   if(film.readyState<1)return;
   pending=null;
   // The middle of the chosen frame is stable even when decoder timestamps round.
   film.currentTime=n===0?0:(n+.5)/fps;
 }
 function metadata(){
   if(stopped||!Number.isFinite(film.duration)||film.duration<=0)return;
   count=Math.max(1,Math.round(film.duration*fps));seek.max=String(count-1);
   if(pending!==null)select(pending);else paint(Math.floor(film.currentTime*fps+1e-7),true);
 }
 function cancelTicks(){if(raf)cancelAnimationFrame(raf);if(vfc)film.cancelVideoFrameCallback?.(vfc);raf=vfc=0}
 function tick(){
   if(stopped||film.paused)return;
   if(typeof film.requestVideoFrameCallback==='function'){
     vfc=film.requestVideoFrameCallback((_,meta)=>{vfc=0;sync(meta.mediaTime);tick()});
   }else raf=requestAnimationFrame(()=>{raf=0;sync(film.currentTime);tick()});
 }
 paint(0);if(film.readyState>=1)metadata();else film.addEventListener('loadedmetadata',metadata,{once:true});
 film.onplay=()=>{cancelTicks();sync(film.currentTime);tick()};
 film.onpause=()=>{cancelTicks();sync(film.currentTime)};
 film.ontimeupdate=()=>{if(film.paused||!film.requestVideoFrameCallback)sync(film.currentTime)};
 seek.oninput=()=>select(Number(seek.value));
 speeds.forEach(b=>b.onclick=()=>{film.playbackRate=Number(b.dataset.speed);speeds.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));film.play().catch(()=>{})});
 if(!film.paused)tick();
 unbind.push(()=>{stopped=true;cancelTicks();film.removeEventListener('loadedmetadata',metadata);film.onplay=film.onpause=film.ontimeupdate=null});
}
function letterpress(host){
 const examples=['见字如面。\n今天的风很温柔，海边有光。','平平安安，岁岁年年。\n新年快乐！','清晨，薄雾。\n几只白鸭游过石桥。','你好，世界。\n很高兴和你相遇。'];
 const colors=['#25292d','#244c82','#2b6255','#a03829'];
 const repertoire=new Set(" !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~·×—‘’“”…　、。〈〉《》「」『』【】一七万三上下不与世业丛东两个中为主久么义之乐九也乡了事二于云五些产亮亲人亿今从他代以们会伟似但体何作你使停健元先光党入全八公六关其内再写军农冬几出分切创利别到制前力加动化北区十千午南卧原去又及友反发变叠口只可台右叶各合吉同后向吗吧吴呀周命和品哈啊喜四回因国图圣在地墨处夏外多夜大天太她好如子字学它宇安宙定实家对小少就层屋展山屿岁峦工左己已巷希常平年并幸应店度康建开式张当形影很徐得心快怎性总情想意感愿慢成我或所手把拾提政故散数文新方旁无日旦早时明昏星春昨是晚晨晴晶更最月有朋朗望期未本朵机李条来杨林柔样桂桥梦檐次欢欣欧正此步比民气水永江没法波泪活浪海润清渐温游湾满滴漫漾潜点热然照爱片物猫王现珠球理生用由电界白百的皆盈直相看真眶着知石社祝祥福秋种秒程空窗立笔第等类系纪纸纹线组经结给美者而能自色节芦花苇落蒙蓝薄行表西要见解计记设试诞说请谢谷负质资赵起路身轻边过迎运还这进远送通逢遇道那部郭都里重量钻铭锦长问间阳阵阻陈集雨雪零雾面革顺颗题风飘香高鸭黄！％（）＋，－０１２３４５６７８９：；＝？＠～￥");
 host.innerHTML='<div class="writing"><div class="slip"><canvas id="message" width="1440" height="850" role="img" aria-label="手写纸笺预览"></canvas></div><div class="typeControls"><div class="handTitle"><label for="sample" id="sampleLabel">写一张纸笺</label><button id="another">换一句</button></div><textarea maxlength="72" id="sample" rows="3" spellcheck="false" aria-label="输入试写内容"></textarea><div id="glyphHint" aria-live="polite"></div><div class="swatches"><div class="pigmentChoices" role="group" aria-label="墨色">'+colors.map((color,i)=>'<button data-pigment="'+i+'" style="--swatch:'+color+'" aria-label="'+['墨黑','深蓝','松绿','朱砂'][i]+'" aria-pressed="'+(i===0)+'"></button>').join('')+'</div><div class="typeSize"><label for="em">字号</label><input type="range" id="em" value="86" min="54" max="128" aria-label="字号"></div></div><div class="handActions"><button id="rewrite">换个写法</button><a id="keep" download="zuliku-note.png" href="#keep">'+icon('saveIcon')+'存为图片</a></div></div></div>';
 const canvas=$('#message'),context=canvas.getContext('2d'),sample=$('#sample'),size=$('#em'),hint=$('#glyphHint');
 // Keep only one normal-size sheet while this writing desk is open.
 let paper=null,cachePaper=!!context?.drawImage;
 function releasePaper(){if(paper){paper.width=paper.height=0;paper=null}}
 const faces=['Ink','InkSecond','InkThird'];
 const swatches=all('[data-pigment]'),forms=[];
 let letters=[],selected=0,card=0,ready=false,pending=false,dead=false;
 sample.value=examples[0];
 function nextForm(seq,pos,old=-1){
   const choices=[0,1,2].filter(k=>!(seq[pos]===seq[pos-1]&&k===forms[pos-1])&&!(seq[pos]===seq[pos-1]&&seq[pos]===seq[pos-2]&&k===forms[pos-2]));
   if(choices.length>1&&choices.includes(old))choices.splice(choices.indexOf(old),1);
   return choices[Math.floor(Math.random()*choices.length)];
 }
 function update(all=false){
   const seq=[...sample.value];
   for(let i=0;i<seq.length;i++)if(seq[i]!==letters[i]||forms[i]===undefined||all)forms[i]=nextForm(seq,i,forms[i]);
   forms.length=seq.length;letters=seq;queue();
 }
 function queue(){
  if(pending||!ready||dead)return;pending=true;
  requestAnimationFrame(()=>{pending=false;if(!dead)draw()});
 }
 function flow(q){
   const rows=[[]];let x=0;
   for(let i=0;i<letters.length;i++){
     const ch=letters[i];
     if(ch==='\n'){rows.push([]);x=0;continue}
     const face=q+'px '+faces[forms[i]]+', "Kaiti SC","KaiTi",serif';context.font=face;
     const space=Math.max(context.measureText(ch).width,q*(ch.codePointAt(0)<128?.25:.86));
     if(x+space>1240&&x>0){rows.push([]);x=0}
     rows[rows.length-1].push({ch,face,x,i});x+=space;
   }
   return rows;
 }
 function paintPaper(c,h){
   const bg=c.createLinearGradient(0,0,1440,h);bg.addColorStop(0,'#fffdf2');bg.addColorStop(.52,'#fcf8ec');bg.addColorStop(1,'#f8f3e4');
   c.fillStyle=bg;c.fillRect(0,0,1440,h);
   let seed=47;
   for(let i=0;i<32000;i++){
     seed=seed*16807%2147483647;const x=(seed%1440);
     seed=seed*16807%2147483647;c.fillStyle=i%2?'#76533209':'#ffffff35';c.fillRect(x,seed%h,2,1);
   }
 }
 function background(h){
   // Long multiline notes still render at full size; never keep a second oversized bitmap.
   if(!cachePaper||h>1200){releasePaper();paintPaper(context,h);return}
   if(!paper||paper.height!==h){
     if(!paper)paper=document.createElement('canvas');
     paper.width=1440;paper.height=h;
     let c;
     try{c=paper.getContext('2d')}catch{}
     if(!c){cachePaper=false;releasePaper();paintPaper(context,h);return}
     paintPaper(c,h);
   }
   context.drawImage(paper,0,0);
 }
 function draw(){
   if(!context?.measureText)return;
   const missing=[...new Set(letters.filter(c=>!repertoire.has(c)&&c.trim()))];
   let q=Number(size.value),rows=flow(q);
   while(q>26&&rows.length*q*1.54>682){q-=2;rows=flow(q)}
   const h=Math.max(850,Math.ceil(rows.length*q*1.54+195));
   if(canvas.height!==h)canvas.height=h;
   background(h);
   const start=h/2-(rows.length-1)*q*.77+q*.26;
   rows.forEach((line,j)=>{
     const y=start+j*q*1.54;
     for(const t of line){
       const jitter=(forms[t.i]-1)*q*.024;
       context.fillStyle=colors[selected];context.font=t.face;context.fillText(t.ch,100+t.x,y+jitter);
     }
   });
   hint.textContent=missing.length?'「'+missing.slice(0,6).join('')+'」等字暂用系统字体。':q<Number(size.value)?'已自动缩小字号以容纳全文。':'同一个字，有三种写法。';
   canvas.setAttribute('aria-label','纸笺上的字，'+sample.value);
 }
 sample.oninput=()=>update();size.oninput=queue;
 $('#another').onclick=()=>{card=(card+1)%examples.length;sample.value=examples[card];update(true)};
 $('#rewrite').onclick=()=>{update(true);animate(canvas,[{opacity:.6,transform:'translateY(4px)'},{opacity:1,transform:'none'}],310)};
 swatches.forEach((b,i)=>b.onclick=()=>{selected=i;swatches.forEach(x=>x.setAttribute('aria-pressed',String(b===x)));queue()});
 const keep=$('#keep');
 keep.onclick=e=>{if(!ready||!sample.value.trim()){e.preventDefault();sample.focus();return}draw();keep.href=canvas.toDataURL('image/png')};
 update();
 const enable=()=>{if(!dead){ready=true;draw()}};
 if(document.fonts?.load)Promise.all(faces.map(f=>document.fonts.load('72px '+f,'见字如面'))).then(enable).catch(()=>{enable();hint.textContent='字库加载失败，暂用系统字体。'});else enable();
 unbind.push(()=>{dead=true;releasePaper()});
}

/* Each work opens in the same stage. Only the active scene is mounted. */
const archive={
 latent:{route:'latent',play:'试玩',label:'第一格底片',movie:'实机',runtime:'00:45',tip:'举起相机，挪步露出小红旗，再调焦使两根桅杆合一。按 F 可辅助对焦。'},
 hello:{route:'cinema',play:'接球',label:'接住最后一球',movie:'动画',runtime:'00:33',tip:'把桌子向右送过 54%，接住四十年前断开的那一局。'},
 valley:{route:'valley',play:'漫游',label:'走进花海',movie:'实机',runtime:'00:12',tip:'WASD 行走，拖动环视，按 P 拍照。手机左手移动、右手环视。'},
 train:{movie:'短片',runtime:'00:15',tip:'拖动胶片，观察车灯穿过雪幕的那几帧。'},
 snow:{route:'snow',play:'点灯',label:'点亮小镇',tip:'轻触雪花，滚两颗雪球，再拍拍它叫醒小满。右上角可以写一封信。'},
 nova:{route:'nova',play:'开局',label:'开始游戏',movie:'实机',tip:'单人用 WASD 或在屏幕上拖动，轻触技能键释放招式。双人共用一副键盘。'},
 luma:{route:'luma',play:'对比',label:'蒙版对比',tip:'拖动分界线，对比两版蒙版。试试放大树隙和发丝。'},
 classflow:{route:'flow',play:'体验',label:'示例看板',tip:'选一门课，安排今天的进度。这里使用虚构数据。'},
 moji:{custom:'hand',play:'试写',label:'试写台',tip:'输入一句想写的话，调整字号和墨色，再把它存成一张纸笺。'},
 bering:{route:'bering',play:'拨动时钟',label:'跨年时钟',movie:'短片',runtime:'01:00',tip:'拖动时间，看看两座岛在什么时候分别跨入新年。'},
 photo:{custom:'contact',play:'翻阅',label:'照片集',tip:'点选底片或左右滑动浏览照片。'}
};
const fmt=s=>String(Math.max(0,Math.floor(s/60))).padStart(2,'0')+':'+String(Math.max(0,Math.floor(s%60))).padStart(2,'0');
const icon=id=>'<svg class="icon" aria-hidden="true"><use href="#'+id+'"/></svg>';
const modeFor=p=>{const a=archive[p.id];return a.route||a.custom?'live':p.video?'film':'still'};
const modesFor=p=>[...((archive[p.id].route||archive[p.id].custom)?['live']:[]),...(p.video?['film']:[]),...(p.still?.length?['still']:[])];
const unbind=[];
let activeWork=null,activeMode='',activeFrame=0,group=projects,clickedAt=0,session=0;
function clearClip(el){
 for(const v of el.querySelectorAll('video')){v.pause();v.removeAttribute('src');v.load();v.remove()}
}
// Three-second, silent excerpts from the existing original films. Full films stay in the work viewer.
const hoverFilm={latent:'assets/previews/latent.mp4',hello:'assets/previews/hello.mp4',train:'assets/previews/train.mp4',nova:'assets/previews/nova.mp4'};
function preview(el,p){
 const connection=navigator.connection;
 if(!fine.matches||reduce.matches||!hoverFilm[p.id]||!grid.classList.contains('gallery')||connection?.saveData||['slow-2g','2g'].includes(connection?.effectiveType)||el.querySelector('video')||detail.open)return;
 const v=document.createElement('video');v.defaultMuted=v.muted=v.playsInline=true;v.preload='metadata';
 v.setAttribute('aria-hidden','true');v.tabIndex=-1;v.onplaying=()=>v.classList.add('ready');v.src=hoverFilm[p.id];
 const discard=()=>{if(!v.isConnected)return;v.onerror=v.onended=null;v.removeAttribute('src');v.load();v.remove()};
 v.onended=()=>{v.classList.remove('ready');setTimeout(discard,420)};
 v.onerror=discard;el.querySelector('.poster').append(v);v.play().catch(discard);
}
function plate(id){
 const parts={photo:'<span class="albumStack">'+[4,1,2].map(i=>'<span><img src="assets/contact/'+i+'.webp" alt="" loading="lazy"></span>').join('')+'</span>',
 classflow:'<span class="flowScene"><b><img src="assets/classflow.png" alt="" loading="lazy">ClassFlow</b><span class="calendarSlips">'+('<i></i>'.repeat(15))+'</span><span class="dueCard"><small>课程日历</small><b>OCT 26</b></span></span>',
 moji:'<span class="notePaper"><strong>见字如面。<br>海边有光。</strong><em>墨记</em></span>'};
 return parts[id]?'<span class="posterArt" aria-hidden="true">'+parts[id]+'</span>':''
}
/* One link and one stable node per work, in both layouts. */
const cards=new Map(),filterBar=$('#filters'),total=$('#total'),modeButtons=all('[data-mode]');
const groupStatus=document.createElement('span');
groupStatus.className='archiveStatus';groupStatus.setAttribute('role','status');groupStatus.setAttribute('aria-atomic','true');filterBar.after(groupStatus);
filterBar.setAttribute('aria-controls',grid.id);
modeButtons.forEach(b=>b.setAttribute('aria-controls',grid.id));
let view=grid.classList.contains('rows')?'rows':'gallery';
const flights=new Set();
// Smaller artwork for the collection and next-work thumbnails; the viewer keeps the full original.
const posterDimensions={"latent":[960,540,[480,720]],"hello":[1920,1080,[480,960]],"valley":[1440,860,[480,960]],"train":[1920,868,[480,960]],"snow":[1536,864,[480,960]],"nova":[1280,720,[480,960]],"luma":[1800,1149,[480,960]],"classflow":[512,512,[]],"moji":[1456,1800,[480,960]],"bering":[810,1440,[480]],"photo":[1200,750,[480,960]]};
function posterSizes(index,count){
 if(view==='rows')return 'auto, (max-width:710px) 16vw, (max-width:1100px) 84px, 130px';
 const small=count===3||(count===11&&index>=2&&index<=4),wide=count%2===1&&index===count-1;
 // Lazy auto sizes follows the rendered slot; older browsers use the same gallery breakpoints.
 return 'auto, (max-width:720px) 88vw, (max-width:1120px) '+(wide?'88vw':'42vw')+', '+(small?'(max-width:2200px) 27vw, 580px':wide&&count!==11?'(max-width:2200px) 88vw, 1940px':'(max-width:2200px) 42vw, 910px');
}
function cardPoster(p,index,count){
 const entry=posterDimensions[p.id];if(!entry)return '';
 const [w,h,widths]=entry;
 if(!widths.length)return ' width="'+w+'" height="'+h+'"';
 const candidates=widths.map(n=>'assets/thumbs/'+p.id+'-'+n+'.webp '+n+'w');
 if(!widths.includes(w))candidates.push(path(p.poster)+' '+w+'w');
 return ' width="'+w+'" height="'+h+'" srcset="'+candidates.join(', ')+'" sizes="'+posterSizes(index,count)+'"';
}
function cardFor(p,index=0,count=projects.length){
 if(cards.has(p.id))return cards.get(p.id);
 const a=archive[p.id],m=modeFor(p),live=m==='live',action=live?a.play:'播放';
 const slot=document.createElement('div'),link=document.createElement('a'),extra=plate(p.id);
 slot.className='itemSlot';link.className='item'+(extra&&p.id!=='moji'?' hasArt':'');link.dataset.key=p.id;
 link.href='#/work/'+p.id;link.setAttribute('aria-label',titleOf(p)+'，'+p.kind+'，'+action);
 const clip=a.runtime?'<span class="runtime" aria-hidden="true">'+icon('play')+a.runtime+'</span>':'';
 const number=String(projects.indexOf(p)+1).padStart(2,'0');
 link.innerHTML='<span class="archiveNo" aria-hidden="true">'+number+'</span><div class="poster"><img loading="lazy" decoding="async" alt="" src="'+path(p.poster)+'"'+cardPoster(p,index,count)+'>'+extra+clip+'</div><div class="info"><h3>'+titleOf(p)+'</h3><small>'+p.kind+'</small></div><span class="cardCue" aria-hidden="true"><span>'+action+'</span>'+icon(live?'arrow':'play')+'</span>';
 link.onclick=e=>{if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();visit(p.id,'',link)};
 let intent=0,frame=0,dx=0,dy=0;
 link.onpointerenter=e=>{
   if(e.pointerType==='touch'||!fine.matches||reduce.matches||paused||!p.video||p.tall||view!=='gallery')return;
   clearTimeout(intent);intent=setTimeout(()=>{if(link.isConnected&&link.matches(':hover')&&!reel.open&&!paused&&!document.hidden)preview(link,p)},240);
 };
 function rest(){clearTimeout(intent);if(frame)cancelAnimationFrame(frame);frame=0;link.style.removeProperty('--xt');link.style.removeProperty('--yt');clearClip(link)}
 link.onpointerleave=rest;
 // Only the layered print reacts to pointer position; regular posters need no per-move layout work.
 if(p.id==='photo'){
   link.onpointermove=e=>{
     if(e.pointerType==='touch'||!fine.matches||reduce.matches||paused||view!=='gallery')return;
     dx=e.clientX;dy=e.clientY;if(frame)return;
     frame=requestAnimationFrame(()=>{frame=0;if(!link.isConnected)return;
       const box=link.querySelector('.poster').getBoundingClientRect();
       if(!box.width||!box.height)return;
       const norm=(v,a,w)=>Math.max(-1,Math.min(1,2*(v-a)/w-1));
       link.style.setProperty('--xt',(norm(dx,box.left,box.width)*7).toFixed(1)+'px');link.style.setProperty('--yt',(norm(dy,box.top,box.height)*5).toFixed(1)+'px');
     });
   };
 }
 const card={slot,link,rest};slot.append(link);cards.set(p.id,card);return card;
}
function showGroup(moving=false,announce=true){
 const list=projects.filter(p=>filter==='全部'||p.category===filter),kept=new Set(list.map(p=>p.id));
 const count=String(list.length).padStart(2,'0'),changed=total.textContent!==count;
 grid.className=view;total.textContent=count;
 if(changed)animate(total,[{opacity:.3,transform:'translateY(.3em)'},{opacity:1,transform:'none'}],260);
 for(const b of filterBar.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.textContent===filter));
 modeButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===view)));
 for(const [key,{slot,rest}] of cards)if(!kept.has(key)&&slot.parentElement===grid){rest();tiles?.unobserve(slot);slot.remove()}
 list.forEach((p,i)=>{
   const {slot,link}=cardFor(p,i,list.length);
   const poster=link.querySelector('.poster > img[srcset]');if(poster)poster.sizes=posterSizes(i,list.length);
   if(grid.children[i]!==slot){grid.insertBefore(slot,grid.children[i]||null);if(!moving)showTile(slot,i)}
 });
 if(announce)groupStatus.textContent=filter+'，'+list.length+' 件作品，'+(view==='rows'?'列表':'画廊')+'视图';
}
/* Animate the actual cards rather than a full-page snapshot: the filter bar must
   remain a real hit target even when two choices are tapped a fraction of a second apart. */
function stopFlights(){for(const a of flights)a.cancel();flights.clear()}
function trackFlight(el,frames,duration,delay=0){
 const a=el.animate(frames,{duration,delay,easing:'cubic-bezier(.2,.76,.2,1)',fill:'backwards'});
 flights.add(a);a.finished.then(()=>flights.delete(a),()=>flights.delete(a));
}
function rearrange(name=filter,layout=view){
 if(name===filter&&layout===view)return;
 const moving=!reduce.matches&&!paused&&!document.hidden&&typeof grid.animate==='function';
 const oldView=view,before=new Map(),near=r=>r.width>0&&r.height>0&&r.bottom>-48&&r.top<innerHeight+48;
 if(moving)for(const slot of grid.children){const r=slot.getBoundingClientRect();if(near(r))before.set(slot,r)}
 stopFlights();filter=name;view=layout;clearClip(grid);showGroup(moving);
 if(!moving)return;
 // Batch all final reads before starting compositor animations. Text never stretches.
 const plans=[];for(const slot of grid.children){const box=slot.getBoundingClientRect();if(near(box))plans.push([slot,before.get(slot),box])}
 const bound=(v,m)=>Math.min(m,Math.max(-m,v));
 plans.forEach(([slot,from,to],i)=>{
   const layoutChanged=oldView!==view;
   const x=from?bound(from.left-to.left,Math.min(140,innerWidth*.15)):0;
   const y=from?bound(from.top-to.top,Math.min(180,innerHeight*.22)):10;
   if(from&&Math.abs(x)<1&&Math.abs(y)<1&&!layoutChanged)return;
   const opacity=from?(layoutChanged ? .55 : .83):.15;
   trackFlight(slot,[{transform:'translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)',opacity},{transform:'none',opacity:1}],from?345:280,from?0:Math.min(i,3)*15);
 });
}
categoryNames.forEach(name=>{
 const b=document.createElement('button');b.type='button';b.textContent=name;b.setAttribute('aria-controls',grid.id);b.onclick=()=>rearrange(name);filterBar.append(b);
});
modeButtons.forEach(b=>b.onclick=()=>rearrange(filter,b.dataset.mode));
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopFlights();for(const card of cards.values())card.rest()}});
reduce.addEventListener?.('change',()=>{if(reduce.matches){stopFlights();for(const card of cards.values())card.rest()}});
showGroup(false,false);
function frameCount(p,mode){return mode==='still'?(p.still?.length||0):mode==='live'&&archive[p.id].custom==='contact'?contactPrints.length:0}
function address(p,choice='',frame=0){
 const main=modeFor(p),mode=choice||main,number=frame>0&&frame<frameCount(p,mode)?'/'+(frame+1):'';
 return '#/work/'+p.id+(mode!==main?'/'+mode:'')+number;
}
function rememberFrame(p,mode,index){
 activeFrame=index;const hash=address(p,mode,index);
 // Updating the displayed print must not turn Back into a walk through the entire album.
 if(location.hash!==hash){try{history.replaceState(history.state,'',hash)}catch{}}
}
// Only genuine index-card entries need a viewport bookmark. Keep it on the
// work's existing history entry so Back/Forward still mean ordinary navigation.
let indexReturn=null;
function indexBookmark(trigger){
 const card=trigger?.closest?.('#collection .item'),r=card?.getBoundingClientRect();
 if(!r?.height)return null;
 return {key:card.dataset.key,hash:location.hash,top:r.top,width:innerWidth,x:window.scrollX};
}
function returnToIndex(bookmark,card){
 if(!bookmark||!card||bookmark.key!==card.dataset.key||!Number.isFinite(bookmark.top))return;
 const start=performance.now();
 function place(){
   if(detail.open||reel.open||!card.isConnected||document.activeElement!==card||location.hash!==bookmark.hash)return;
   const r=card.getBoundingClientRect();if(!r.height)return;
   const sameLayout=Math.abs(innerWidth-bookmark.width)<24&&bookmark.top<innerHeight-12&&bookmark.top+r.height>12;
   const top=sameLayout?bookmark.top:Math.max(12,(innerHeight-r.height)/2);
   window.scrollTo({left:bookmark.x||0,top:Math.max(0,window.scrollY+r.top-top),behavior:'instant'});
 }
 // History traversal may start its native smooth fragment scroll after hashchange.
 // Cancel it now and once after layout; never poll, change global scroll policy, or
 // pull the reader back after they have focused another control or opened a work.
 place();requestAnimationFrame(()=>{if(performance.now()-start<250)place()});
}
// The artwork, not the live dialog or its controls, travels from the index into the work.
let mediaFlight=null;
function clearMediaFlight(){if(mediaFlight){const f=mediaFlight;mediaFlight=null;f.motion?.cancel();f.node.remove()}}
function captureMedia(trigger){
 if(reduce.matches||!fine.matches||innerWidth<940)return null;
 const poster=trigger?.closest?.('#collection .item')?.querySelector('.poster');
 const img=poster?.querySelector('img');
 if(!img?.complete||!img.naturalWidth||poster.querySelector('video.ready'))return null;
 const r=poster.getBoundingClientRect();
 if(r.width<80||r.height<80||r.top<100||r.top>innerHeight*.83||Math.min(r.bottom,innerHeight)-r.top<r.height*.55)return null;
 const style=getComputedStyle(poster),art=getComputedStyle(img);
 return {rect:r,src:img.currentSrc||img.src,radius:style.borderRadius||'18px',position:art.objectPosition||'50% 50%'};
}
function showMediaFlight(from){
 if(!from||!detail.open)return;
 const player=$('#player');if(!player)return;
 const to=player.getBoundingClientRect(),r=from.rect;
 if(to.width<160||to.height<120||to.top<100||to.top>innerHeight*.8||Math.abs(Math.log((r.width/r.height)/(to.width/to.height)))>.5)return;
 const node=document.createElement('span');if(!node.animate)return;
 node.className='mediaFlight';node.setAttribute('aria-hidden','true');
 Object.assign(node.style,{left:to.left+'px',top:to.top+'px',width:to.width+'px',height:to.height+'px',borderRadius:getComputedStyle(player).borderRadius||'18px'});
 const img=document.createElement('img');img.src=from.src;img.alt='';img.style.objectPosition=from.position;node.append(img);
 detail.append(node);const translate=`translate3d(${r.left-to.left}px,${r.top-to.top}px,0) scale(${r.width/to.width},${r.height/to.height})`;
 const motion=node.animate([{transform:translate,opacity:1,borderRadius:from.radius},{transform:'none',opacity:1,offset:.74,borderRadius:node.style.borderRadius},{transform:'none',opacity:0}],{duration:470,easing:'cubic-bezier(.26,.76,.2,1)',fill:'both'});
 mediaFlight={node,motion};motion.finished.then(()=>{if(mediaFlight?.node===node){node.remove();mediaFlight=null}},()=>{});
}
function visit(id,choice='',trigger=document.activeElement){
 const p=projects.find(x=>x.id===id);if(!p)return;
 stopFlights();const flight=captureMedia(trigger);
 lastFocused=trigger;
 const bookmark=indexBookmark(trigger);history.pushState(bookmark?{work:true,indexReturn:bookmark}:{work:true},'',address(p,choice));route();showMediaFlight(flight);
}
function cleanup(){
 clearMediaFlight();session++;for(const stop of unbind.splice(0)){try{stop()}catch{}}
 const frame=$('.player iframe');if(frame)frame.remove();
 clearClip(detail);$('.player')?.replaceChildren();
}
function modeName(p,m){
 const a=archive[p.id];return m==='live'?a.label:m==='film'?(a.movie||'影片'):'剧照';
}
function setTitle(p){
 const position=group.indexOf(p)+1;
 $('#position').textContent=String(position).padStart(2,'0')+' / '+String(group.length).padStart(2,'0');
 $('#detailTitle').textContent=titleOf(p);
 document.title=titleOf(p)+' / zuliku';
}
function closeFull(){
 if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});
 detail.classList.remove('theater');
 const full=$('#expand');if(full){full.setAttribute('aria-pressed','false');full.setAttribute('aria-label','放大体验');full.innerHTML=icon('full')}
}
function toggleFull(){
 clearMediaFlight();
 const b=$('#expand');
 if(detail.classList.contains('theater')||document.fullscreenElement){closeFull();return}
 detail.classList.add('theater');
 b.setAttribute('aria-pressed','true');b.setAttribute('aria-label','退出放大');b.innerHTML=icon('close');
 if($('#viewer').requestFullscreen&&document.fullscreenEnabled){
   $('#viewer').requestFullscreen().catch(()=>{});
 }
}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&detail.classList.contains('theater'))closeFull()});
function nextProject(dir){
 if(!activeWork)return;
 const p=group[(group.indexOf(activeWork)+dir+group.length)%group.length];
 history.replaceState(history.state,'',address(p));route();
}
const outbound=(url,txt)=>'<a class="primary" href="'+url+'" target="_blank" rel="noopener noreferrer">'+txt+icon('launch')+'</a>';
// Contact prints belong to the current work: moving focus must not advance the exhibition.
const stillThumbs={
 'latent-desk.png':[960,480],'latent-camera.png':[960,480],'latent-rain.png':[960,480],
 'latent-screen.png':[960,480],'latent-cablecar.png':[960,480],'latent-title.png':[960,480],
 'hello-type.webp':[1920,480,960],'hello-world.webp':[1920,480,960],
 'hello-army.webp':[1920,480,960],'hello-light.webp':[1920,480,960]
};
function contactArtwork(img,count){
 const entry=stillThumbs[img];if(!entry)return '';
 const [full,...widths]=entry,stem=img.replace(/\.[^.]+$/,'');
 const sources=widths.map(w=>'assets/still-thumbs/'+stem+'-'+w+'.webp '+w+'w');sources.push(path(img)+' '+full+'w');
 return ' width="'+full+'" height="'+Math.round(full*9/16)+'" srcset="'+sources.join(', ')+'" sizes="auto, (max-width:710px) 76vw, (max-width:949px) 40vw, '+(count===4?'(max-width:1520px) 21vw, 310px':'(max-width:1520px) 27vw, 400px')+'"';
}
function stillIndex(stills){
 if(!stills?.length)return '';
 const sheet=stills.length>=3,pad=n=>String(n).padStart(2,'0');
 const cards=stills.map(([img,caption],i)=>{
   const label=sheet?'<span class="frameLegend"><small class="frameIndex" aria-hidden="true">'+pad(i+1)+'</small><b class="frameName">'+caption+'</b></span>':'<span>'+caption+'</span>';
   return '<button class="stillLink" data-index="'+i+'"><img loading="lazy" decoding="async" src="'+path(img)+'" alt=""'+contactArtwork(img,stills.length)+'>'+label+'</button>';
 }).join('');
 const rail='<div class="more" role="group" aria-label="选择剧照">'+cards+'</div>';
 return sheet?'<section class="frameSheet" data-count="'+stills.length+'" aria-labelledby="frameHeading"><div class="sheetHeading"><h3 id="frameHeading">剧照</h3><span class="sheetCount" aria-hidden="true">'+pad(stills.length)+'</span></div>'+rail+'</section>':rail;
}
function bindStillIndex(p){
 const rail=$('.more');if(!rail)return;
 const buttons=[...rail.querySelectorAll('.stillLink')];
 rail.onkeydown=e=>{
   if(e.altKey||e.metaKey||e.ctrlKey)return;
   const i=buttons.indexOf(e.target.closest?.('.stillLink'));if(i<0)return;
   const n=({ArrowLeft:Math.max(0,i-1),ArrowRight:Math.min(i+1,buttons.length-1),Home:0,End:buttons.length-1})[e.key];
   if(n===undefined)return;e.preventDefault();if(n===i)return;
   const next=buttons[n];next.focus(); // Native focus also brings a different desktop row into view.
   if(rail.scrollWidth>rail.clientWidth+1){
     const a=rail.getBoundingClientRect(),b=next.getBoundingClientRect();
     const dx=b.left<a.left+3?b.left-a.left-3:b.right>a.right-3?b.right-a.right+3:0;
     if(dx)rail.scrollTo({left:rail.scrollLeft+dx,behavior:reduce.matches?'auto':'smooth'});
   }
 };
 rail.onclick=e=>{
   const btn=e.target.closest?.('.stillLink');if(!btn)return;
   const n=Number(btn.dataset.index);
   if(activeMode!=='still'||activeFrame!==n){history.replaceState(history.state,'',address(p,'still',n));mount(p,'still',n)}
   detail.scrollTo({top:0,behavior:reduce.matches?'auto':'smooth'});
   const next=$('#stillNext');(next&&!next.hidden?next:$('[data-tab="still"]'))?.focus({preventScroll:true});
 };
}
function markStill(index){
 const rail=$('.more');if(!rail)return;
 rail.querySelector('[aria-current="true"]')?.removeAttribute('aria-current');
 if(index>=0)rail.querySelector('[data-index="'+index+'"]')?.setAttribute('aria-current','true');
}
function showProject(p,choice,index=0){
 const modes=modesFor(p),first=!detail.open,keepNav=!first&&document.activeElement?.closest('.pageNav')?document.activeElement:null;
 if(!modes.includes(choice))choice=modes[0];
 if(p===activeWork&&detail.open){if(choice!==activeMode||index!==activeFrame)mount(p,choice,index);return}
 group=projects.filter(z=>filter==='全部'||z.category===filter);if(!group.includes(p))group=projects;
 closeFull();cleanup();clearClip(grid);activeWork=p;
 const dest=archive[p.id],next=group[(group.indexOf(p)+1)%group.length];
 const smallNext=posterDimensions[next.id]?.[2]?.includes(480)?'assets/thumbs/'+next.id+'-480.webp':path(next.poster);
 const toolbar=modes.map(m=>'<button class="selectScene" data-tab="'+m+'" aria-pressed="false">'+modeName(p,m)+'</button>').join('');
 let src='';
 if(p.url&&!p.url.startsWith('play/'))src=outbound(p.url,p.id==='snow'?'雪花篇原站':p.action)+(p.extra?outbound(p.extra[1],p.extra[0]):'');
 const credits=p.id==='bering'?'<a id="smallprint" class="note" href="assets/bering-credits.md" target="_blank" rel="noopener">地形与影像署名</a>':p.id==='moji'?'<a id="smallprint" class="note" href="fonts/moji-OFL.txt" target="_blank" rel="noopener">字形来源与许可</a>':'';
 const strip=stillIndex(p.still);
 $('article').innerHTML='<div id="viewer" data-id="'+p.id+'"><div class="viewBar"><div class="chooseMedia" role="group" aria-label="切换作品内容">'+toolbar+'</div><div class="mediaTools"><a id="pop" href="#" target="_blank" rel="noopener noreferrer" title="在新窗口打开" aria-label="在新窗口打开">'+icon('launch')+'</a><button id="expand" aria-pressed="false" title="放大或还原" aria-label="放大体验">'+icon('full')+'</button></div></div><div class="player" id="player"></div></div><div class="bodycopy"><p class="tip"></p><div class="copyColumns"><div><div class="kicker"><strong>'+p.kind+'</strong><span>'+p.tech+'</span></div>'+(src?'<div class="tools">'+src+'</div>':'')+'</div><div class="textBlock">'+p.description.map(s=>'<p class="description">'+s+'</p>').join('')+(p.note?'<p class="note">'+p.note+'</p>':'')+credits+'</div></div>'+strip+'<button class="next"><img class="nextThumb" loading="lazy" decoding="async" alt="" src="'+smallNext+'"><span>下一件作品</span><strong>'+titleOf(next)+'</strong>'+icon('arrow')+'</button></div>';
 setTitle(p);
 if(first)detail.showModal();
 detail.scrollTop=0;
 const focus=keepNav||(first?$('.close'):$('#detailTitle'));if(focus.id==='detailTitle')focus.tabIndex=-1;focus.focus({preventScroll:true});wake();
 $('#expand').onclick=toggleFull;
 all('.selectScene').forEach(btn=>btn.onclick=()=>{
   const mode=btn.dataset.tab;if(activeMode===mode)return;
   history.replaceState(history.state,'',address(p,mode));mount(p,mode);
 });
 bindStillIndex(p);
 $('.next').onclick=()=>nextProject(1);
 mount(p,choice,index);
 // Project-navigation targets stay put. On a tall article, scaling the whole shell
 // used to displace the close button by more than its own height.
 if(first)animate($('.shell'),[{opacity:.45},{opacity:1}],245);
 else animate($('.bodycopy'),[{opacity:.48},{opacity:1}],240);
}
// An explicit missing scene keeps the original artwork and an existing alternate
// instead of presenting a 404 page as the project. A slow load remains retryable.
function recoverScene(frame,player,p,stamp,message){
 if(session!==stamp||!frame.isConnected)return;
 const focused=document.activeElement===frame,uri=frame.getAttribute('src');
 frame.onload=frame.onerror=null;frame.remove();player.classList.remove('in','loadError');player.classList.add('sceneUnavailable');
 player.querySelector('.loading')?.remove();player.querySelector('.externalFallback')?.remove();
 const slate=document.createElement('div'),note=document.createElement('p'),watch=document.createElement('a');
 slate.className='sceneRecovery';note.setAttribute('role','status');note.textContent=message;
 watch.className='recoverFilm';const mode=p.video?'film':p.still?.length?'still':'';
 if(mode){
   watch.href=address(p,mode);watch.innerHTML=icon(mode==='film'?'play':'grid')+(mode==='film'?(archive[p.id].movie==='实机'?'看实机片段':'看片段'):'浏览剧照');
   watch.onclick=e=>{
     if(e.button!==0||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
     e.preventDefault();if(!detail.open||activeWork!==p||session!==stamp)return;
     history.replaceState(history.state,'',address(p,mode));mount(p,mode);detail.scrollTop=0;$('[data-tab="'+mode+'"]')?.focus({preventScroll:true});
   };
 }else{watch.href=uri;watch.target='_blank';watch.rel='noopener noreferrer';watch.innerHTML=icon('launch')+'在新窗口打开'}
 slate.append(note,watch);player.append(slate);$('.tip').textContent='';if(focused)watch.focus({preventScroll:true});
}
// The valley itself reports an unavailable WebGL2 renderer. Do not guess from the
// device name or treat a recoverable context loss as failure.
function offerValleyFilm(child,frame,player,p,stamp){
 const loading=child.getElementById('loading'),status=child.getElementById('loadtext');
 if(p.id!=='valley'||!p.video||!loading||loading.hidden||status?.textContent.trim()!=='请用开启了硬件加速的 Chrome 或 Edge 打开。')return false;
 recoverScene(frame,player,p,stamp,'当前浏览器未能启动 3D 漫游。');return true;
}
function mount(p,mode,index=0){
 cleanup();const stamp=session,player=$('.player'),a=archive[p.id];
 activeMode=mode;activeFrame=0;$('#viewer').dataset.mode=mode;if(mode!=='still')markStill(-1);
 all('[data-tab]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.tab===mode)));
 const pop=$('#pop');pop.hidden=mode==='live'&&!!a.custom;
 $('.tip').textContent=((mode==='live'&&a.custom!=='contact')||(mode==='film'&&p.id==='train'))?a.tip:'';
 if(mode==='live'&&a.route){
   const uri='play/'+a.route+'/index.html';pop.href=uri;
   player.innerHTML='<img class="coverShot" alt="" src="'+path(p.poster)+'"><div class="loading" role="status">正在载入场景</div>';
   const f=document.createElement('iframe');f.title=p.name+' · '+a.label;f.tabIndex=0;f.allowFullscreen=true;f.allow='fullscreen; autoplay';f.src=uri;
   let slow=0;
   f.onload=()=>{
    if(session!==stamp)return;
    clearTimeout(slow);player.classList.remove('loadError');player.classList.add('in');
    try{
     const child=f.contentDocument,cw=f.contentWindow;
     if(child&&/404|site not found/i.test(child.title)){recoverScene(f,player,p,stamp,'暂时无法载入场景。');return}
     if(!child)throw Error('Scene unavailable');
     if(p.id==='valley'&&offerValleyFilm(child,f,player,p,stamp))return;
     if(p.id==='nova')child.addEventListener('visibilitychange',()=>{
       if(child.hidden&&cw.game?.state==='PLAYING')cw.game.pauseGame?.();
     });
     cw?.addEventListener('keydown',e=>{
       if(e.key!=='Escape'||e.defaultPrevented||child.fullscreenElement||child.querySelector('dialog[open]')||p.id==='nova')return;
       if(detail.classList.contains('theater'))closeFull();else $('.close').focus({preventScroll:true});
     });
    }catch{player.classList.add('loadError')}
   };
   slow=setTimeout(()=>{if(!player.classList.contains('in')&&session===stamp)player.classList.add('loadError')},14000);
   f.onerror=()=>{clearTimeout(slow);recoverScene(f,player,p,stamp,'暂时无法载入场景。')};
   unbind.push(()=>{clearTimeout(slow);f.onload=f.onerror=null});
   const help=document.createElement('a');help.className='externalFallback';help.href=uri;help.target='_blank';help.rel='noopener noreferrer';help.textContent='在新窗口打开';player.append(f,help);
 }else if(mode==='film'){
   pop.href=path(p.video);
   player.innerHTML='<div class="screening '+(p.tall?'vertical':'')+'"><video aria-label="'+p.name+'，静音预览" src="'+path(p.video)+'" poster="'+path(p.poster)+'" playsinline muted controls preload="metadata"></video></div>';
   const video=$('.screening video');video.play().catch(()=>{});
   if(p.id==='train')projector(player,video);
 }else if(mode==='still')photographs(player,p.still,index);
 else if(a.custom==='hand'&&canDraw)letterpress(player);
 else if(a.custom==='hand')player.innerHTML='<img src="assets/moji.webp" alt="墨记手写体样张" style="max-width:100%;max-height:60vh;margin:auto">';
 else if(a.custom==='contact')contactSheet(player,p,index);
 animate(player,[{opacity:.42},{opacity:1}],225);
 unbind.push(()=>{player.className='player'});
}
function photographs(host,stills,initial=0){
 host.innerHTML='<div class="stills"><img id="stillPhoto" alt="" draggable="false"><div class="stillCaption"><button aria-label="前一张" id="stillPrev">'+icon('arrow')+'</button><div aria-live="polite" aria-atomic="true"><span id="stillNumber"></span><strong id="stillName"></strong></div><button aria-label="后一张" id="stillNext">'+icon('arrow')+'</button></div></div>';
 let i=0;const photo=$('#stillPhoto'),next=$('#stillNext'),prev=$('#stillPrev');
 function change(n){
  i=(n+stills.length)%stills.length;rememberFrame(activeWork,'still',i);markStill(i);
  const [file,caption]=stills[i];photo.alt=caption;photo.src=path(file);$('#pop').href=photo.src;$('#stillNumber').textContent=(i+1)+' / '+stills.length;$('#stillName').textContent=caption;
  animate(photo,[{opacity:.22,transform:'scale(1.02)'},{opacity:1,transform:'none'}],445);
 }
 horizontalSwipe(photo,d=>change(i+d));
 next.onclick=()=>change(i+1);prev.onclick=()=>change(i-1);
 next.hidden=prev.hidden=stills.length===1;
 change(initial);
}
function route(){
 const [,key,choice,page]=location.hash.match(/^#\/work\/([a-z0-9]+)(?:\/(live|film|still))?(?:\/(-?\d+))?\/?$/)||[];
 const isReel=location.hash==='#/reel';
 if(!isReel&&reel.open)stopReel();
 const p=projects.find(x=>x.id===key);
 if(p){
  if(!detail.open){
   indexReturn=history.state?.work?history.state.indexReturn||null:null;
   if(indexReturn&&!lastFocused)lastFocused=cards.get(indexReturn.key)?.link||null;
  }
  const mode=modesFor(p).includes(choice)?choice:modeFor(p),n=Number(page),count=frameCount(p,mode);
  const index=page!==undefined&&Number.isInteger(n)&&n>=1&&n<=count?n-1:0;
  if(page!==undefined){const canonical=address(p,mode,index);if(canonical!==location.hash)history.replaceState(history.state,'',canonical)}
  showProject(p,mode,index);return;
 }
 if(detail.open){
  const fallbackCard=cards.get(activeWork?.id)?.link,trigger=lastFocused?.isConnected?lastFocused:fallbackCard?.isConnected?fallbackCard:filterBar.querySelector('[aria-pressed=true]');
  const bookmark=indexReturn;indexReturn=null;
  closeFull();cleanup();detail.close();$('article').replaceChildren();activeWork=null;activeMode='';activeFrame=0;lastFocused=null;
  document.title='zuliku — 叶铭伟的 AI 作品集';trigger?.focus({preventScroll:true});returnToIndex(bookmark,trigger);wake();
 }
 if(isReel)startReel();
}
let leaving=false;
function dismiss(){
 clearMediaFlight();
 if(detail.classList.contains('theater')){closeFull();return}
 if(leaving||!detail.open)return;
 const original=location.hash;
 const done=()=>{
   detail.classList.remove('leaving');leaving=false;
   if(!detail.open||location.hash!==original)return;
   if(history.state?.work){history.back();return}
   indexReturn=null;history.replaceState(null,'','#work');route();
   // A shared frame has no previous index scroll position. Reveal its restored
   // card, not the top of an eleven-work index while keyboard focus is far below.
   const restored=document.activeElement,card=restored?.closest?.('#collection .item');
   const filterKey=restored?.closest?.('#filters button');
   (card||filterKey||$('#work')).scrollIntoView({block:card?'center':filterKey?'nearest':'start',inline:'nearest',behavior:'instant'});
 };
 if(reduce.matches||!detail.animate){done();return}
 leaving=true;detail.classList.add('leaving');
 const outro=$('.shell').animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(14px) scale(.986)'}],{duration:185,easing:'ease-in',fill:'forwards'});
 outro.finished.then(()=>{done();requestAnimationFrame(()=>outro.cancel())},done);
}
$('.previous').onclick=()=>nextProject(-1);$('.forward').onclick=()=>nextProject(1);
detail.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
detail.onclick=e=>{if(e.target===detail)dismiss()};$('.close').onclick=dismiss;
document.addEventListener('keydown',e=>{
 if(!detail.open||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||e.repeat||e.defaultPrevented)return;
 if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
 const step=e.key==='ArrowRight'?1:-1,focus=e.target;
 // Local controls own their keys. The header arrows explicitly navigate works;
 // the frame arrows explicitly navigate images, without changing the work.
 if(focus.closest?.('.pageNav .previous,.pageNav .forward')){
  if(!detail.classList.contains('theater')){e.preventDefault();nextProject(step)}return;
 }
 const frameKey=focus.closest?.('#stillPrev,#stillNext');
 if(!frameKey&&focus.closest?.('button,a,input,textarea,video,select,[contenteditable],[role="button"],[role="slider"]'))return;
 if($('#stillNext')&&!$('#stillNext').hidden){e.preventDefault();(step===1?$('#stillNext'):$('#stillPrev')).click()}
 else if(!detail.classList.contains('theater')){e.preventDefault();nextProject(step)}
});
window.addEventListener('hashchange',route);
route();
