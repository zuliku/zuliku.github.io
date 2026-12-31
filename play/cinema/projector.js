/* Adaptation for the portfolio. The face masks, title pen routes, original
   palette and uneven table legs come from the author's HELLO_WORLD production
   files draw.py, early.py and returntype.py. The gesture is new to this page. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const G='#5cff8c', B='#8be4ff', Y='#ffde72', TAU=2*Math.PI;
  const clamp = x => Math.max(0,Math.min(1,x));
  const ease = t => t*t*(3-2*t);
  const lowMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const strokes=[
    [[4,0,1,9,7,9],[0,3,7,3],[4,6,4,18],[0,15,7,13],[13,0,11,4,8,7],[13,1,16,5,18,6],[10,8,10,17,11,18,17,18,18,17,18,15],[10,13,17,9]],
    [[0,1,12,1],[5,1,1,7,10,6],[8,4,12,8],[6,7,6,16],[1,11,11,11],[0,17,12,15],[14,4,14,13],[18,0,18,17,17,18,15,18]],
    [[5,0,3,5,0,9],[3,6,3,18],[10,0,8,5,6,8],[9,4,18,4,17,8],[12,7,12,17,11,18,9,18],[8,10,6,15],[15,10,18,15]],
    [[1,1,17,1,10,7,9,7,9,17,8,18,5,18]]
  ];
  const title = $('type').getContext('2d');
  title.fillStyle='#caffdd';
  for(const [i,letter] of strokes.entries()) for(const path of letter) {
    for(let j=0;j+3<path.length;j+=2){
      const [x,y,a,b]=path.slice(j,j+4),n=Math.max(Math.abs(x-a),Math.abs(y-b));
      for(let k=0;k<=n;k++)title.fillRect(26*i+Math.round(x+(a-x)*k/n),Math.round(y+(b-y)*k/n),2,2);
    }
  }
  title.fillStyle=G; title.fillRect(101,18,8,2);
  const masks={
    ':':[0,12,12,0,12,12,0],'-':[0,0,0,31,0,0,0],
    '(':[2,4,8,8,8,4,2],')':[8,4,2,2,2,4,8],
    '^':[4,10,17,0,0,0,0],'_':[0,0,0,0,0,0,31],
    'o':[0,0,14,17,17,17,14],'>':[0,16,4,2,4,16,0],
    '<':[0,1,4,8,4,1,0],'D':[30,17,17,17,17,17,30],
    ';':[0,12,12,0,12,4,8]
  };
  const court=$('court'), canvas=$('faces'), g=canvas.getContext('2d');
  const film=$('film'), projection=$('projection'), status=$('status'), scrub=$('scrub');
  const reels=[
    {name:'断线',src:'carrier.mp4',start:0,end:10.79},
    {name:'军阵',src:'../../assets/hello.mp4',start:13.375,end:23.5},
    {name:'回信',src:'echo.mp4',start:0,end:16.95},
    {name:'选段',src:'../../assets/hello.mp4',start:0,end:32.75}
  ];
  const buttons=Array.from(document.querySelectorAll('[data-reel]'));
  let w=0,h=0,drag=null,flight=null,p=0,mode=-1,projectId=0,frame=0,prev=-100;
  let eyeX=0,eyeY=0,lit=false,canPlay=false,completed=false;
  const home=()=>mode===-1;
  function resize(){
    const rect=court.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    w=rect.width;h=rect.height;
    const ratio=Math.min(2,window.devicePixelRatio||1);
    canvas.width=Math.round(w*ratio); canvas.height=Math.round(h*ratio);
    g.setTransform(ratio,0,0,ratio,0,0);
    draw(performance.now());
  }
  function face(text,x,y,d,color,tilt=0){
    g.save();g.translate(Math.round(x),Math.round(y));g.rotate(tilt);
    g.fillStyle=color; g.shadowColor=color+'5a'; g.shadowBlur=d*1.85;
    const x0=-Math.round((6*text.length-1)*d/2),y0=-Math.round(3.5*d);
    for(let i=0;i<text.length;i++){
      const shape=masks[text[i]];if(!shape)continue;
      for(let j=0;j<7;j++)for(let k=0;k<5;k++)
        if(shape[j]&(16>>k))g.fillRect(x0+(i*6+k)*d,y0+j*d,d,d);
    }
    g.restore();
  }
  function desk(x,y,size,r,color,alpha=1){
    g.save();g.translate(x,y);g.rotate(r);g.scale(size/120,size/120);
    g.globalAlpha=alpha;g.fillStyle=color;g.shadowColor=color+'64';g.shadowBlur=14;
    g.fillRect(-60,-24,120,6);g.fillRect(-50,-30,110,6);
    g.fillRect(-50,-18,9,48);g.fillRect(41,-18,9,38);
    g.fillStyle=Y;g.fillRect(31,23,29,6);
    g.restore();
  }
  function draw(now){
    if(!w||!h||!home())return;
    const still=lowMotion.matches,t=still?0:now*.001;
    const d=Math.max(2,Math.floor(Math.min(w/127,h/22,9)));
    const sy=h*.612,tx=w*.50,ty=h*.603,size=Math.min(w*.185,h*.31,178);
    const rise=Math.min(w*.119,h*.127),rock=still?0:Math.sin(t*2.1);
    const center=a=>[tx+w*.284*a,ty-rise*3*a*(1-a)-rock*size*.018*(1-a)-size*.49*a];
    g.clearRect(0,0,w,h);
    // Faint grid, then the two endpoints of the original terminal.
    g.fillStyle='#9effcf16';
    const step=Math.max(16,Math.floor(Math.min(w/28,h/8)));
    for(let ox=-Math.ceil(w/2/step);ox<=Math.ceil(w/2/step);ox++)
      for(let y=step*.7;y<h;y+=step)g.fillRect(Math.round(tx+ox*step),Math.round(y),1.3,1.3);
    g.fillStyle='#6cdbc332';
    for(let y=h*.04;y<h*.965;y+=7)if(y<h*.25||y>h*.76)g.fillRect(tx,y,1.3,3);
    const blinkA=t%4.8>4.63,blinkB=(t+1.11)%5.88>5.69;
    const facesA=p>.16?':-D':drag?';-)':blinkA?'--)':':-)';
    const facesB=p>.82?'(>_<)':(p>.16||lit)?'(o_o)':blinkB?'(-_-)':'(^_^)';
    face(facesA,.18*w+eyeX*d,sy+rock*2+eyeY*d,d*1.23,G,p*.085);
    face(facesB,.82*w+eyeX*d,sy-rock*2+eyeY*d,d,B,-p*.09);
    if(p<.98){
      g.save();g.lineWidth=1.1;g.setLineDash([2,6]);
      g.strokeStyle=drag?'#ffde72bb':'#ffde7260';
      g.beginPath();
      for(let i=0;i<=34;i++){
        const a=.07+(i/34)*.72,[x,y]=center(a);
        if(i)g.lineTo(x,y);else g.moveTo(x,y);
      }
      g.stroke();g.setLineDash([]);
      const q=still ? .54 : .09+.66*((t*.57)%1), dot=center(q);
      g.fillStyle=Y;g.globalAlpha=.7;g.fillRect(dot[0]-2,dot[1]-2,4,4);g.restore();
    }
    const [x,y]=center(p);
    if(p>.04&&!still){
      for(let i=3;i>0;i--){
        const a=Math.max(0,p-i*.032),at=center(a);
        desk(...at,size*(1-a*.30),TAU*ease(a),G,(4-i)*.045);
      }
    }
    const theta=still?0:TAU*ease(p)+(1-p)*(-.058+.038*rock);
    desk(x,y,size*(1-p*.30),theta,p>.51?B:G);
    if(flight&&p>=.95&&!still){
      const a=clamp((now-flight.start-flight.duration+54)/345);
      g.fillStyle=Y;g.globalAlpha=1-a;
      for(let i=0;i<21;i++){
        const r=i*2.399,b=size*(.3+(i%7)*.082)*a;
        g.fillRect(x+Math.cos(r)*b,y+Math.sin(r)*b+22*a*a,3,3);
      }
      g.globalAlpha=1;
    }
  }
  function animate(now){
    frame=0;
    if(!home()||document.hidden)return;
    if(flight){
      const dt=now-flight.start;
      p=flight.from+(1-flight.from)*ease(clamp(dt/flight.duration));
      const pct=Math.round(54+p*46);
      $('story').textContent=pct===100?'四十年后，对方接住了。':'正在续传 · '+pct+'%';
      if(p>.95)$('signal').classList.add('ok');
      if(dt>=flight.duration+(lowMotion.matches?40:400)){
        flight=null;openReel(2);return;
      }
    }
    if(now-prev>(flight||drag?12:38)||lowMotion.matches){draw(now);prev=now}
    if(flight||!lowMotion.matches)wake();
  }
  function wake(){if(home()&&!frame&&!document.hidden)frame=requestAnimationFrame(animate)}
  function send(){
    if(flight||!home())return;
    drag=null;flight={start:performance.now(),from:p,duration:lowMotion.matches?45:Math.max(260,880*(1-p))};
    $('hint').textContent='第四下，终于等到了。';
    status.textContent='正在续传。';
    wake();
  }
  function idle(){
    drag=null;flight=null;p=0;eyeX=eyeY=0;lit=false;
    $('story').textContent='最后一球传到 54%，就断了线。';
    $('signal').classList.remove('ok');
    $('hint').textContent='也可以向右拖动桌子';
    resize();wake();
  }
  court.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary||flight||!home())return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
    court.setPointerCapture(e.pointerId);draw(performance.now());
  });
  court.addEventListener('pointermove',e=>{
    if(flight||!home())return;
    const rect=court.getBoundingClientRect();
    if(!lowMotion.matches){
      eyeX=(e.clientX-rect.left)/w*1.6-.8;eyeY=(e.clientY-rect.top)/h*1.6-.8;
    }
    lit=Math.abs(e.clientX-rect.left-w*.50)<w*.145;
    if(drag&&drag.id===e.pointerId){
      p=clamp((e.clientX-drag.x)/(w*.258));
      $('story').textContent='正在续传 · '+Math.min(99,Math.round(54+46*p))+'%';
    }
    draw(performance.now());
  });
  court.addEventListener('pointerleave',()=>{lit=false;eyeX=eyeY=0;if(lowMotion.matches)draw(0)});
  court.addEventListener('pointerup',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const tap=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8;
    if(tap||p>.30)send();
    else {idle();$('hint').textContent='再向右拖一点，或直接点一下。'}
  });
  for(const ev of ['pointercancel','lostpointercapture'])court.addEventListener(ev,e=>{if(drag&&e.pointerId===drag.id)idle()});
  court.addEventListener('click',e=>{if(!e.detail||!window.PointerEvent)send()});
  $('send').onclick=send;
  function select(i){
    mode=i;
    $('terminal').hidden=!home();projection.hidden=home();
    $('mode').textContent=home()?'互动番外':reels[i].name+' · 静音';
    $('swap').querySelector('span').textContent=home()?'看 33 秒选段':'回到互动';
    $('swap').querySelector('.triangle').toggleAttribute('hidden',!home());
    $('swap').querySelector('.again').toggleAttribute('hidden',home());
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  }
  const stamp=s=>Math.floor(s/60)+':'+String(Math.floor(s)%60).padStart(2,'0');
  const endTime=()=>Math.min(reels[mode].end,Number.isFinite(film.duration)?film.duration:Infinity);
  const length=()=>endTime()-reels[mode].start;
  function time(){
    if(home())return;
    const reel=reels[mode],len=canPlay?length():reel.end-reel.start;
    const position=completed?len:canPlay?clamp((film.currentTime-reel.start)/len)*len:0;
    scrub.value=Math.round(position/len*1000);
    scrub.style.setProperty('--played',Number(scrub.value)/10+'%');
    $('clock').textContent=stamp(completed?Math.round(len):position)+' / '+stamp(Math.round(len));
    scrub.setAttribute('aria-valuetext',$('clock').textContent);
  }
  function sync(){
    const paused=film.paused||completed;
    projection.classList.toggle('paused',paused);
    const label=completed?'重播':paused?'播放':'暂停';
    $('toggle').setAttribute('aria-label',label+'影片');$('transport').setAttribute('aria-label',label);
  }
  function finish(){
    if(home()||completed)return;
    completed=true;film.pause();time();sync();status.textContent='片段结束。可重播，或选择其他镜头。';
  }
  async function play(){
    const id=projectId;
    try{await film.play()}catch{if(id===projectId)sync()}
  }
  function openReel(i){
    const id=++projectId, reel=reels[i];
    drag=flight=null;canPlay=completed=false;
    if(frame)cancelAnimationFrame(frame);frame=0;
    film.pause();select(i);$('error').hidden=true;$('toggle').hidden=false;
    film.muted=true;film.setAttribute('aria-label',reel.name+'，原片静音选段');
    film.onloadedmetadata=()=>{
      if(id!==projectId)return;
      canPlay=true;film.currentTime=reel.start;time();
    };
    film.onerror=()=>{
      if(id!==projectId)return;
      $('error').hidden=false;$('toggle').hidden=true;
    };
    film.src=reel.src+(reel.start?'#t='+reel.start+','+reel.end:'');
    film.load();time();sync();play();
    status.textContent='播放原片镜头，'+reel.name;
    if(!$('terminal').contains(document.activeElement))return;
    $('transport').focus({preventScroll:true});
  }
  function reset(){
    projectId++;film.onloadedmetadata=film.onerror=null;
    film.pause();film.removeAttribute('src');film.load();select(-1);idle();
    status.textContent='已回到互动终端。';
  }
  function playPause(){
    if(home())return;
    if(!$('error').hidden){openReel(mode);return}
    if(completed||film.ended){completed=false;film.currentTime=reels[mode].start;play()}
    else if(film.paused)play();else film.pause();
  }
  $('toggle').onclick=$('transport').onclick=playPause;
  $('swap').onclick=()=>home()?openReel(3):reset();
  buttons.forEach((b,i)=>b.onclick=()=>openReel(i));
  scrub.oninput=()=>{
    if(!canPlay||home())return;
    completed=false;
    film.currentTime=reels[mode].start+(length()-.012)*Number(scrub.value)/1000;
    time();sync();
  };
  film.ontimeupdate=()=>{
    if(home()||!canPlay||completed)return;
    if(film.currentTime>=endTime()-.015)finish();else time();
  };
  film.onended=finish;film.onplay=sync;
  film.onpause=()=>{
    if(!home()&&canPlay&&!completed&&film.currentTime>=endTime()-.08)finish();
    else sync();
  };
  $('full').hidden=!((document.fullscreenEnabled&&projection.requestFullscreen)||film.webkitEnterFullscreen);
  $('full').onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else if(document.fullscreenEnabled&&projection.requestFullscreen)await projection.requestFullscreen();
      else if(film.webkitEnterFullscreen)film.webkitEnterFullscreen();
    }catch{$('full').hidden=true}
  };
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){if(!home())film.pause()}
    else wake();
  });
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
    if(e.key==='Escape'&&!home()&&!document.fullscreenElement){e.preventDefault();reset();return}
    if(e.target instanceof HTMLInputElement)return;
    if(e.key==='Enter'&&e.target instanceof HTMLButtonElement)return;
    if(e.code==='Space'&&e.target instanceof HTMLButtonElement)return;
    if(e.key==='Enter'||e.code==='Space'){e.preventDefault();home()?send():playPause()}
    else if(['1','2','3'].includes(e.key))openReel(Number(e.key)-1);
  });
  window.addEventListener('resize',resize);
  if('ResizeObserver'in window)new ResizeObserver(resize).observe(court);
  lowMotion.addEventListener?.('change',()=>{draw(0);wake()});
  resize();wake();
})();
