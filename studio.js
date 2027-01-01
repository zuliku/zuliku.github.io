/* Daylight and darkroom. */
(() => {
 'use strict';
 const one=s=>document.querySelector(s);
 const calm=matchMedia('(prefers-reduced-motion: reduce)');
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
 window.startStudio=meter=>switchLight(meter);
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
