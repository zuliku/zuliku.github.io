/* Daylight, darkroom, and a small animated pixel accent. */
(() => {
 'use strict';
 const one=s=>document.querySelector(s);
 const calm=matchMedia('(prefers-reduced-motion: reduce)');
 const tau=Math.PI*2;
 let suspended=false;
 const profiles=[
   [0,0x2a,0x1c,0x3e,0x7f,0x3e,0x1c,0x2a,0],
   [0x00,0x00,0x42,0x42,0x00,0x00,0x41,0x22,0x1c],
   [0x08,0x1c,0x3e,0x08,0x2a,0x49,0x2a,0x1c,8],
   [0x7f,0x41,0x5d,0x41,0x7f,0x49,0x7f,0x22,0x41],
   [8,0x49,0x2a,0x1c,0x7f,0x1c,0x2a,0x49,8],
   [0,0x22,0x55,0x41,0x41,0x22,0x14,8,0]
 ];
 const colors=['#07c0cf','#2763fb','#35a46e','#9984fd','#fa505e','#ff5637'];
 function readout(){
  const screen=one('#blink');
  if(!screen?.getContext)return ()=>{};
  const g=screen.getContext('2d');
  if(!g)return ()=>{};
  let mode=1,timer=0;
  function draw(id,blink=false){
   g.clearRect(0,0,150,150);
   g.fillStyle=id===1&&document.documentElement.dataset.light==='off'?'#80b2ff':colors[id]||colors[0];
   const pattern=profiles[id];
   for(let y=0;y<9;y++)for(let x=0;x<7;x++){
    let bit=pattern[y]&(1<<x);
    if(blink&&y===2)bit=0;
    if(blink&&y===3)bit=1<<x&0x63;
    if(!bit)continue;
    g.beginPath();g.arc(18+x*19,9+y*16.5,7.35,0,tau);g.fill();
   }
  }
  function flash(id){
    clearTimeout(timer);mode=id;draw(id);
    if(!calm.matches&&!suspended){
      screen.animate?.([{transform:'scale(.72) rotate(-20deg)'},{transform:'scale(1.12)'},{transform:'none'}],{duration:405,easing:'cubic-bezier(.22,.7,.2,1)'});
      timer=setTimeout(()=>{mode=1;draw(1)},2100);
    }
  }
  window.addEventListener('daylight',()=>draw(mode));
  screen.addEventListener('pointerenter',()=>{if(!suspended&&!calm.matches)flash(5)});
  function blink(){if(!suspended&&!document.hidden&&!calm.matches&&mode===1){draw(1,true);setTimeout(()=>draw(mode),165)}}
  setInterval(blink,4600);
  draw(1);
  return id=>{if(id==null){mode=1;draw(mode);return}flash(id)};
 }
 function switchLight(meter){
  const button=one('#light'),root=document.documentElement;
  function apply(isDark){
    root.dataset.light=isDark?'off':'on';
    button.setAttribute('aria-pressed',String(isDark));
    button.title=isDark?'切换浅色模式':'切换深色模式';
    button.setAttribute('aria-label',button.title);
    one('meta[name=theme-color]')?.setAttribute('content',isDark?'#131416':'#f7f7f5');
    meter?.refresh();window.dispatchEvent(new Event('daylight'));
  }
  apply(root.dataset.light==='off');
  let wave=null,glow=null;
  function clearWave(){glow?.cancel();wave?.remove();glow=wave=null}
  function pulse(event){
    clearWave();if(calm.matches||!button.animate)return;
    const box=button.getBoundingClientRect(),x=event.clientX||box.left+box.width/2,y=event.clientY||box.top+box.height/2;
    const r=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
    // A decorative, non-intercepting light pulse over the live page; no snapshot or busy period.
    const el=document.createElement('span');el.className='themeWave';el.setAttribute('aria-hidden','true');
    el.style.setProperty('--pulse-x',x+'px');el.style.setProperty('--pulse-y',y+'px');document.body.append(el);wave=el;
    const clip=n=>'circle('+n+'px at '+x+'px '+y+'px)';
    glow=el.animate([{clipPath:clip(0),opacity:.7},{clipPath:clip(r*.56),opacity:.55,offset:.55},{clipPath:clip(r),opacity:0}],{duration:480,easing:'cubic-bezier(.25,.52,.18,1)'});
    glow.finished.then(()=>{if(wave===el){el.remove();wave=glow=null}},()=>{});
    button.querySelectorAll('svg').forEach(icon=>icon.animate?.([{transform:'scale(.72) rotate(-35deg)'},{transform:'scale(1.08) rotate(5deg)'},{transform:'none'}],{duration:300,easing:'cubic-bezier(.22,.7,.2,1)'}));
  }
  calm.addEventListener?.('change',()=>{if(calm.matches)clearWave()});
  button.onclick=event=>{
    const dark=root.dataset.light!=='off';
    try{localStorage.setItem('zuliku-light',dark?'off':'on')}catch{}
    apply(dark);pulse(event);
  };
 }
 window.startStudio=(meter,canDraw=true)=>{
   switchLight(meter);
   if(!canDraw)return;
   const flash=readout();
   let first=true;
   return {show(i){if(first){first=false;return}if(!suspended&&!calm.matches)flash(i)},
     suspend(on){if(on===suspended)return;suspended=on;if(on)flash(null)}};
 };
})();

/* A quiet index appears only after the landing header has left the screen. */
(() => {
 'use strict';
 const rail=document.getElementById('sectionTrack'),header=document.querySelector('#home header');
 if(!rail||!header)return;
 const links=Array.from(rail.querySelectorAll('a'));
 const sections=links.map(link=>document.querySelector(link.getAttribute('href')));
 const wide=matchMedia('(min-width:1121px)');
 let queued=false,active=-1;
 function update(){
  queued=false;
  if(!wide.matches){rail.hidden=true;return}
  const line=innerHeight*.46;
  let index=0;
  for(let i=1;i<sections.length;i++)if(sections[i]?.getBoundingClientRect().top<=line)index=i;
  if(index!==active){
   active=index;rail.dataset.section=sections[index].id;
   links.forEach((link,i)=>{if(i===index)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current')});
  }
  rail.hidden=header.getBoundingClientRect().bottom>=-8&&!rail.contains(document.activeElement);
 }
 function request(){if(queued)return;queued=true;requestAnimationFrame(update)}
 window.addEventListener('scroll',request,{passive:true});
 window.addEventListener('resize',request,{passive:true});
 window.addEventListener('hashchange',request);
 window.addEventListener('pageshow',request);
 rail.addEventListener('focusout',request);
 wide.addEventListener?.('change',request);
 if('ResizeObserver' in window)new ResizeObserver(request).observe(document.querySelector('main'));
 update();
})();
