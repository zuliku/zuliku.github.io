/* Daylight, darkroom, and an editable LED panel. */
(() => {
 'use strict';
 const one=s=>document.querySelector(s),many=s=>Array.from(document.querySelectorAll(s));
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
 function lightBoard(){
  const panel=one('#panel'),g=panel.getContext('2d');if(!g)return;
  const cols=84,rows=33,n=cols*rows;
  const pads=many('[data-sign]'),info=one('#panelInfo'),clear=one('#wipe'),download=one('#saveArt');
  const phases=['签名','小横','心跳','涂鸦：拖动绘制，再画一次擦除'];
  const frame=new Float32Array(n),offset=new Float32Array(n*2);
  const dots=Array.from({length:4},()=>new Float32Array(n));
  const sig=dots[0],face=dots[1],heart=dots[2],ink=dots[3];
  const set=(a,x,y,value=1)=>{if(x>=0&&y>=0&&x<cols&&y<rows)a[y*cols+x]=value};
  const mask=(a,m,x,y,k)=>m.forEach((v,j)=>{for(let i=0;i<5;i++)if(v&(1<<(4-i)))for(let p=0;p<k;p++)for(let q=0;q<k;q++)set(a,x+i*k+p,y+j*k+q)});
  [[31,1,2,4,8,16,31],[17,17,17,17,17,17,14],[16,16,16,16,16,16,31],[31,4,4,4,4,4,31],[17,18,20,24,20,18,17],[17,17,17,17,17,17,14]].forEach((m,i)=>mask(sig,m,7+12*i,9,2));
  [[0,12,12,0,12,12,0],[0,0,0,31,0,0,0],[8,4,2,2,2,4,8]].forEach((m,i)=>mask(face,m,17+i*18,6,3));
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    const u=(x-41.5)/13,v=(16.5-y)/12;
    const z=(u*u+v*v-1)**3-u*u*v*v*v;
    if(z<0)set(heart,x,y,x<39&&y<11&&u*u+v*v<1.03?.6:1);
  }
  let mode=0,raf=0,live=false,hover=false,dragging=false,paint=1,lastTime=0,kbd=false,ax=41,ay=16,hx=41,hy=16,lastX=0,lastY=0,brush=0,dirty=true;
  const tints=[[85,169,255],[106,253,168],[255,90,110],[255,168,72]];let tint=tints[0].slice();
  const img=new Image();
  img.onload=()=>{
    try{
      const buffer=document.createElement('canvas');buffer.width=cols*4;buffer.height=rows*4;
      const b=buffer.getContext('2d',{willReadFrequently:true});
      b.imageSmoothingQuality='high';
      b.drawImage(img,263,363,1024,306,8,18,320,96);
      const pixels=b.getImageData(0,0,buffer.width,buffer.height).data;
      sig.fill(0);
      for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
        let sum=0;
        for(let j=y*4;j<y*4+4;j++)for(let i=x*4;i<x*4+4;i++)sum+=pixels[(j*cols*4+i)*4];
        if(sum>280)set(sig,x,y,Math.min(1,sum/1720));
      }
      dirty=true;wake();
    }catch{}
  };
  img.src='assets/signature.webp';
  function choose(i){
    mode=i;dirty=true;lastTime=0;
    if(mode===3)hover=false;
    pads.forEach((btn,j)=>btn.setAttribute('aria-pressed',String(i===j)));
    panel.classList.toggle('drawing',mode===3);clear.hidden=i!==3;
    panel.setAttribute('role',mode===3?'application':'button');
    panel.setAttribute('aria-label',mode===3?'涂鸦画板。方向键移动，空格或回车点亮或擦除，Tab 离开画板。':'点阵画板，'+phases[i]+'。按空格或回车切换图案，也可使用下方的涂鸦按钮。');
    info.textContent=phases[i];
    wake();
  }
  function announceCursor(){
    const label='第 '+(ay+1)+' 行，第 '+(ax+1)+' 列，'+(ink[ay*cols+ax]?'已点亮':'未点亮');
    if(info.textContent!==label)info.textContent=label;
  }
  function draw(force=false){
    const active=dots[mode],target=tints[mode],fixed=force||suspended||calm.matches||mode===3;
    const dt=Math.max(.35,Math.min(2.5,(performance.now()-lastTime)/16.67||1));
    const blend=1-Math.pow(.76,dt);
    tint=tint.map((v,k)=>fixed?target[k]:v+(target[k]-v)*blend);
    const rgb=tint.map(Math.round);
    const beat=mode===2&&!fixed?Math.pow(Math.max(0,Math.sin(performance.now()*.005)),8):0;
    let unsettled=!fixed&&(mode===2||tint.some((v,k)=>Math.abs(v-target[k])>.6));g.clearRect(0,0,840,330);
    const groups=Array.from({length:15},()=>[]);
    for(let k=0;k<n;k++){
      const x=k%cols,y=Math.floor(k/cols);
      let vx=0,vy=0,intensity=active[k];
      if(!fixed&&hover){
        const dx=x-hx,dy=y-hy,r=Math.hypot(dx,dy);
        if(r<10){const a=Math.atan2(dy,dx),f=(10-r)**2*.053;vx=f*Math.cos(a);vy=f*Math.sin(a);intensity=Math.max(intensity,f*.125)}
      }
      const u=k*2;
      frame[k]=fixed?intensity:frame[k]+(intensity-frame[k])*blend;
      offset[u]=fixed?0:offset[u]+(vx-offset[u])*(1-Math.pow(.72,dt));offset[u+1]=fixed?0:offset[u+1]+(vy-offset[u+1])*(1-Math.pow(.72,dt));
      if(Math.abs(frame[k]-intensity)+Math.abs(offset[u]-vx)+Math.abs(offset[u+1]-vy)>.01)unsettled=true;
      groups[Math.round(frame[k]*14)].push(k);
    }
    for(let i=0;i<groups.length;i++){
      const spot=groups[i];if(!spot.length)continue;
      g.beginPath();const r=2.3+1.28*(i/14);
      g.fillStyle=i?'rgba('+rgb.join(',')+','+(.12+.88*i/14)+')':'#2a2e34';
      for(const k of spot){
        const scale=i?1+beat*.09:1;
        const x=420+(k%cols+offset[k*2]-41.5)*10*scale,y=165+(Math.floor(k/cols)+offset[k*2+1]-16)*10*scale;
        g.moveTo(x+r,y);g.arc(x,y,r,0,tau);
      }
      g.fill();
    }
    if(mode===3&&kbd&&!force){g.strokeStyle='white';g.lineWidth=2;g.strokeRect(ax*10-1,ay*10-1,12,12)}
    dirty=unsettled;
  }
  function tick(now){
    raf=0;
    if(!live||document.hidden||!dirty)return;
    if(now-lastTime>18){draw();lastTime=now}
    if(dirty)wake();
  }
  function wake(){if(!raf&&live&&!document.hidden&&dirty)raf=requestAnimationFrame(tick)}
  function move(e){
    const rect=panel.getBoundingClientRect();
    const bound=(n,min,max)=>Math.max(min,Math.min(n,max));
    if(!rect.width||!rect.height)return;
    hx=bound((e.clientX-rect.left)*cols/rect.width-.5,0,cols-1);
    hy=bound((e.clientY-rect.top)*rows/rect.height-.5,0,rows-1);
    ax=bound(Math.round(hx),0,cols-1);ay=bound(Math.round(hy),0,rows-1);
    hover=true;kbd=false;dirty=true;wake();
  }
  function trace(){
    const steps=Math.max(1,Math.abs(ax-lastX),Math.abs(ay-lastY));
    for(let s=0;s<=steps;s++){
      const x=Math.round(lastX+(ax-lastX)*s/steps),y=Math.round(lastY+(ay-lastY)*s/steps);
      for(let dy=-brush;dy<=brush;dy++)for(let dx=-brush;dx<=brush;dx++)if(dx*dx+dy*dy<=brush*brush)set(ink,x+dx,y+dy,paint);
    }
    lastX=ax;lastY=ay;dirty=true;wake();
  }
  panel.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return;
    move(e);if(mode!==3)return;
    brush=e.pointerType==='touch'&&panel.getBoundingClientRect().width<560?1:0;
    dragging=true;panel.setPointerCapture?.(e.pointerId);
    lastX=ax;lastY=ay;paint=ink[ay*cols+ax]?0:1;trace();
  };
  panel.onpointermove=e=>{if(e.isPrimary&&(e.pointerType!=='touch'||dragging)){move(e);if(dragging&&mode===3)trace()}};
  panel.onpointerup=e=>{dragging=false;if(e.pointerType==='touch')hover=false;dirty=true;wake()};
  panel.onpointercancel=panel.onlostpointercapture=()=>{dragging=false;hover=false;dirty=true;wake()};
  panel.onpointerleave=()=>{hover=false;dirty=true;wake()};
  panel.onclick=()=>{if(mode!==3)choose((mode+1)%3)};
  panel.onkeydown=e=>{
    const key=e.key; if(e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Enter'].includes(key))return;
    e.preventDefault();
    if(mode!==3){choose((mode+(key==='ArrowLeft'?2:1))%3);return}
    kbd=true;
    ax=Math.min(cols-1,Math.max(0,ax+(key==='ArrowRight')-(key==='ArrowLeft')));
    ay=Math.min(rows-1,Math.max(0,ay+(key==='ArrowDown')-(key==='ArrowUp')));
    if((key===' '||key==='Enter')&&!e.repeat)ink[ay*cols+ax]=1-ink[ay*cols+ax];
    announceCursor();dirty=true;wake();
  };
  panel.addEventListener('focus',()=>{if(mode===3&&panel.matches(':focus-visible')){kbd=true;announceCursor();dirty=true;wake()}});
  panel.addEventListener('blur',()=>{kbd=false;dirty=true;wake()});
  pads.forEach((b,i)=>b.onclick=e=>{
    choose(i);
    // Keyboard/assistive activation intentionally enters the drawing surface.
    // Physical pointer selection never moves or scrolls focus away from its button.
    if(i===3&&e.detail===0){kbd=true;panel.focus();announceCursor();dirty=true;wake()}
  });
  clear.onclick=()=>{ink.fill(0);info.textContent='涂鸦已清空';dirty=true;wake()};
  download.href='#save';
  download.onclick=()=>{
    draw(true);
    const paper=document.createElement('canvas');paper.width=920;paper.height=410;
    const b=paper.getContext('2d');b.fillStyle='#101214';b.fillRect(0,0,paper.width,paper.height);b.drawImage(panel,40,40);
    download.href=paper.toDataURL('image/png');dirty=true;wake();
  };
  if('IntersectionObserver' in window){
    const io=new IntersectionObserver(entries=>{live=entries[entries.length-1].isIntersecting;if(live){dirty=true;wake()}});io.observe(panel);
  }else{live=true;wake()}
  document.addEventListener('visibilitychange',wake);
  choose(0);
  return ()=>{if(suspended&&live&&!document.hidden){draw(true);return}dirty=true;wake()};
 }
 window.startStudio=(meter,canDraw=true)=>{
   switchLight(meter);
   if(!canDraw)return;
   const flash=readout();
   const refresh=lightBoard();
   calm.addEventListener?.('change',()=>refresh?.());
   let first=true;
   return {show(i){if(first){first=false;return}if(!suspended&&!calm.matches)flash(i)},
     suspend(on){if(on===suspended)return;suspended=on;if(on)flash(null);refresh?.()}};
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
