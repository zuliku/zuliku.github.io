/* LATENT · Return 3.0.0.2 — 海风站
   A focused web port of the first photographic exercise. See ORIGINS.md. */
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const game = byId('game'), screen = byId('view'), ctx = screen.getContext('2d');
  const makeCanvas = () => {
    const c = document.createElement('canvas');
    c.width = 960;
    c.height = 540;
    return c;
  };
  const exposure = makeCanvas(), film = exposure.getContext('2d');
  const scratch = makeCanvas(), mirror = scratch.getContext('2d');
  const action = name => game.querySelector('[data-action="' + name + '"]');
  const sound = byId('sound'), prompt = byId('prompt'), speech = byId('speech');
  const ticks = Array.from({length:11}, () => byId('ticks').appendChild(document.createElement('i')));
  const compactMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const assets = {}, audio = {};
  const atlas = ('actors0 a_crew a_hill ilandingridge ilandingsky inlet_fleet inlet_sampan ' +
    's2_arm s2_dials s2_plate s2_rewind sampan sea0 shore21_stationpink station_bench ' +
    'station_day station_lips station_mast station_track').split(' ');
  const distance = ['0.9 m','1.2 m','1.7 m','2.5 m','3 m','4 m','6 m','8 m','12 m','20 m','远处'];
  const dialogue = {
    intro: [
      ['父亲','等那条小船从蓝柱子后头开出来，你就拍。'],
      ['林','那得等到什么时候？人家绳子都拴着呢。'],
      ['父亲','我还想照那面小红旗呢。你给想个办法。']
    ],
    outro: [
      ['林','出来了！你看我才挪了多少！'],
      ['父亲','我看着呢。'],
      ['林','你一直低着头，哪有看？'],
      ['父亲','我看的是你的脚。']
    ],
    retry: [['父亲','']],
    timetable: [['林','又晚半个钟头啊？'],['父亲','嗯。底下那张的浆糊还没干呢。']],
    pendulum: [['林','又停啦！刚还嗒嗒响的。'],['父亲','来，耳朵贴这儿。'],['林','咦！里头还走着呢。'],['父亲','刚才风大，给盖过去了。']],
    stub: [['林','你坐。两只脚都抬起来试试。'],['父亲','稳了。哎，别把票踢出来。']]
  };
  const spots=[
    {name:'timetable',title:'看晚点告示',x:185,y:142,radius:29},
    {name:'pendulum',title:'听一会儿',x:294,y:105,radius:14},
    {name:'stub',title:'看看凳脚',x:332,y:157,radius:18}
  ];

  const {sin,cos,PI,abs,round,floor,min,max} = Math;
  const clamp = (n,lo,hi) => max(lo,min(hi,n));
  const mod = (n,d) => ((n%d)+d)%d;
  const pad = n => String(n).padStart(2,'0');
  let mode='loading', elapsed=0, t=0, pointerDrag=null, turn=0;
  let x=390, facing=-1, stride=0, moving=false, walkTo=null, destination=null;
  let dad=350, dadDir=1, dadWalking=false, dadStride=0;
  let focus=2, frame=1, outcome='', line=0, lastStep=-1, soundOn=false;
  let amount=0, target=0, returning=0, pushAge=0;
  let time=0, request=0, loaded=false, active=true;
  let url='', take=0;
  const held = new Map();
  const isHeld = key => [...held.values()].includes(key);
  const inFrame = () => abs(x-390)>=21 && abs(x-390)<64;
  const aligned = () => inFrame() && focus===6;
  const speaking = () => Object.hasOwn(dialogue,mode);
  const nearby = () => spots.find(s=>abs(x-s.x)<=s.radius);
  const pan = () => max(0,round(x-218));
  const cue = name => {
    if(!audio[name]) {
      const a = new Audio('material/'+name+(name==='sea'?'.ogg':'.wav'));
      a.volume = name==='sea' ? .26 : name==='step_tile_0' ? .18 : .43;
      a.loop = name==='sea';
      audio[name]=a;
    }
    return audio[name];
  };
  function play(name) {
    if(!soundOn || document.hidden || !active) return;
    const a=cue(name);
    if(name!=='sea') a.currentTime=0;
    a.play().catch(()=>{});
  }
  function silence() { for(const a of Object.values(audio)) a.pause(); }
  sound.addEventListener('click',()=>{
    soundOn=!soundOn;
    sound.setAttribute('aria-pressed', String(soundOn));
    const label = soundOn ? '静音' : '开启环境音';
    sound.title=label;
    sound.setAttribute('aria-label',label);
    soundOn ? play('sea') : silence();
  });

  // The same 480 × 270 stage as Station.gd, rendered at twice the resolution.
  ctx.scale(2,2);
  ctx.imageSmoothingEnabled=false;
  mirror.imageSmoothingEnabled=false;
  film.imageSmoothingEnabled=false;
  const sprite = (name,...args) => ctx.drawImage(assets[name], ...args);
  function rect(x,y,w,h,color) {
    ctx.fillStyle=color;ctx.fillRect(round(x),round(y),round(w),round(h));
  }
  function stroke(x0,y0,x1,y1,color) {
    const steps=Math.ceil(max(abs(x1-x0),abs(y1-y0),1));
    for(let j=0;j<=steps;j++) rect(x0+(x1-x0)*j/steps,y0+(y1-y0)*j/steps,1,1,color);
  }
  function flip(name,k,x,y,w,h) {
    ctx.save();ctx.translate(round(x)+w,round(y));ctx.scale(-1,1);
    sprite(name,k*w,0,w,h,0,0,w,h);
    ctx.restore();
  }
  let tide;
  function ocean(h) {
    if(!tide || tide.height!==h) {
      const wash=ctx.createLinearGradient(0,h,0,h+150);
      wash.addColorStop(0,'#f9e9ba');wash.addColorStop(.15,'#65dfdb');
      wash.addColorStop(.5,'#2697aa');wash.addColorStop(1,'#145576');
      tide={height:h,wash};
    }
    rect(0,h,480,270-h,tide.wash);
    ctx.globalAlpha=.35;
    sprite('sea0',0,h);
    ctx.globalAlpha=1;
    for(let n=0;n<370;n++) {
      const y=(13.63*n)%155;
      const glow=n%2===0;
      const spread=glow ? (24+y*.58) : 480;
      const px=(glow?316:228)+((n*47.21)%1-.5)*spread+sin(t*1.5+n)*6;
      const alpha=(.65+.35*sin(t*3+n*4.18))*(glow?.8:.37);
      ctx.globalAlpha=alpha;
      rect(px,h+y+sin(1.7*t+n),3+((n*7.38)%12),n%7===1?2:1,glow?'#fff6d7':'#b1eee9');
    }
    ctx.globalAlpha=1;
  }
  function bay(p,lens) {
    const h=lens?117:146;
    sprite('ilandingsky',-round(p*.08+28+sin(t*.019)*10),0,726,h);
    ocean(h);
    sprite('ilandingridge',-round(12+p*.089),h-117);
    sprite('a_hill',round(260-clamp(p*.07,0,66)),h-102);
    for(let i=0;i<4;i++) {
      const phase=i*5.24+t*.91, size=i%3?1:2;
      const cx=round(mod(470+i*37-t*5.5-p*.16,660)-75),cy=round(38+i*7+sin(phase)*4);
      const dy=round(1+3*sin(phase*4.6))*size;
      for(const side of [-1,1]) {
        stroke(cx,cy,cx+3*size*side,cy-dy,'#fff6d9');
        rect(cx+3*size*side-1,cy-dy,3,1,'#fff6d9');
      }
    }
    const ft=mod(t+34,90);
    if((ft>=24 && ft<55)||(ft>=65 && ft<88)) {
      const left=ft<55, rel=left?(ft-24)/31:(88-ft)/23;
      const pos=round(705-rel*760-p*.28), y=h-(lens?8:5)+round(sin(2.6*t));
      const w=lens?60:40, crop=lens?31:21;
      sprite('inlet_fleet',left?0:w,lens?38:0,w,crop,pos-w/2,y-crop+12,w,crop);
      for(let j=0;j<11;j++) {
        const a=mod(j+t*4,11);
        rect(pos+(left?1:-1)*(a+2),y-crop+(lens?16:14)-a*.9,2+a*.32,2,'rgba(74,80,96,'+(.56-a*.05)+')');
        rect(pos+(left?1:-1)*(w*.43+j*2),y+12+sin(t*4+j),3,1,'rgba(207,247,255,'+(.8-.067*j)+')');
      }
    }
    const k=floor(t*6.8)%6, q=x-390;
    if(lens) {
      const mast=round(247-q*.34), y=143+round(sin(t*2.7));
      flip('inlet_sampan',k,mast-54,y-64,112,80);
      stroke(mast-38,y-1,mast-57,y+6,'#674846');
      stroke(mast-57,y+6,mast-80,y+8,'#433748');
      stroke(mast-80,y+8,mast-92,y+4,'#372b41');
      rect(mast-97,y+2,10,6,'#3a3041');rect(mast-96,y,8,6,'#dd4534');rect(mast-95,y,5,1,'#ffe9b9');
      for(let j=0;j<14;j++)rect(mast-35+sin(t*3.8+j*5.1)*j*.62,y+14+j*2,73-j*4,1,'rgba(30,66,87,'+(.36-j*.016)+')');
      const post=round(247-q*2.58), rail=round(247-q*2.17);
      sprite('station_mast',0,0,1752,152,mod(rail-127,146)-146,194,876,76);
      sprite('station_mast',0,152,352,540,post-88,0,176,270);
    } else {
      const mast=round(412-(p-172)*.31), y=164+round(sin(t*2.4)*1.2), bx=mast-29;
      flip('sampan',k,bx+2,y-34,56,40);
      stroke(bx+10,y,bx-6,y+4,'#654959');
      rect(bx-8,y+2,6,3,'#483547');rect(bx-7,y+1,4,2,'#eb6044');
      for(let j=0;j<5;j++)rect(bx+7+sin(j*5.1+t*3)*j,y+6+j,39-j*4,1,'rgba(18,38,59,'+(.46-j*.065)+')');
    }
  }
  function person(row,frame,px,dir) {
    rect(px-9,204,18,3,'#241a2960');
    ctx.save();ctx.translate(round(px),206);ctx.scale(dir,1);
    sprite('actors0',frame*96,row*96,96,96,-24,-44,48,48);
    ctx.restore();
  }
  function station() {
    const p=pan();
    bay(p,false);
    sprite('station_day',-p,0,1440,222);
    const seconds=floor(t)*PI*2;
    for(const [a,r,ink] of [[4.28+seconds/43200,6,'#18304d'],[seconds/3600,9,'#18304d'],[seconds/60,9,'#d26946']]) {
      stroke(294-p,133,294-p+sin(a)*r,133-cos(a)*r,ink);
    }
    rect(293-p,132,3,3,'#392331');rect(294-p,133,1,1,'#f8b754');
    const k=floor(t*3.2)%22;
    sprite('a_crew',(k>5?0:k)*128+28,36,68,52,194-p,150,34,26);
    sprite('station_lips',0,0,72,52,194-p,150,36,26);
    sprite('station_bench',0,0,256,88,316-p,166,128,44);
    sprite('shore21_stationpink',0,(floor(4.55*t)%4)*100,342,100,114-round(p*1.01),0,342,100);
    for(let i=0;i<25;i++) {
      const span=8.6+.1*(i%17),s=mod(t+i*6.72,span)/span;
      const sx=222+(i*57.2)%145+s*101+sin(t*.83+i)*8-p;
      const sy=13+(i*17.6)%62+s*192+sin(i+t*2)*4;
      rect(sx,sy,1+i%2,1,i%3?'#ffafad':'#ffdbde');
    }
    person(2,dadWalking?3+floor(dadStride/3.95)%8:t%4.7<.16?2:floor(t*.7)%2,dad-p,dadWalking?dadDir:1);
    const pose=mode==='raise'?15+min(3,floor(elapsed*12)):moving?3+floor(stride/3.5)%8:mod(t+2.3,4.1)<.15?2:floor(t*.8)%2;
    person(0,pose,x-p,facing);
    sprite('station_track',0,0,2880,100,-p,220,1440,50);
    if(mode==='walk' && walkTo==null) {
      for(const spot of spots) {
        const px=spot.x-p,py=spot.y+round(sin(3*t+spot.x)*1.4);
        if(px<0 || px>480) continue;
        circle(px,py,5,'#121723cd');
        const color=spot===nearby()?'#adffc0':'#ffdc97';
        for(let i=-3;i<=3;i++)rect(px-3+abs(i),py+i,7-abs(i)*2,1,color);
        rect(px-1,py-1,3,3,'#453946');
      }
    }
  }

  // The second image in the rangefinder disappears at six metres.
  function viewfinder(capture=false) {
    bay(172,true);
    const mast=round(247-(x-390)*.34), offset=(focus-6)*3;
    if(offset!==0) {
      mirror.drawImage(screen,0,0);
      ctx.save();
      if(!capture) {
        ctx.beginPath();ctx.rect(mast-53,88,106,55);ctx.clip();
      }
      ctx.globalAlpha=.45;
      ctx.drawImage(scratch,offset,0,480,270);
      ctx.restore();
    }
    if(capture) return;
    const color=aligned()?'#ecffcf':'#fff4cd';
    rect(mast-53,88,106,55,aligned()?'#e2f77815':'#efe97d20');
    for(const dir of [-1,1]) for(const edge of [-1,1]) {
      const a=mast+dir*53, b=edge===1?143:88;
      rect(a,b,-dir*9,1,color);rect(a,b,1,-edge*8,color);
    }
    ctx.save();
    ctx.beginPath();ctx.rect(0,0,480,270);
    ctx.moveTo(46,8);ctx.lineTo(434,8);ctx.lineTo(446,20);ctx.lineTo(446,228);
    ctx.lineTo(434,240);ctx.lineTo(46,240);ctx.lineTo(34,228);ctx.lineTo(34,20);ctx.closePath();
    ctx.fillStyle='#10101af0';ctx.fill('evenodd');
    ctx.strokeStyle='#806e58';ctx.lineWidth=1;ctx.stroke();
    ctx.restore();
  }
  function circle(ax,ay,r,color) {
    ctx.beginPath();ctx.arc(ax,ay,r,0,PI*2);ctx.fillStyle=color;ctx.fill();
  }
  function windScene() {
    ctx.drawImage(exposure,0,0,480,270);
    rect(0,0,480,270,'#081525bc');
    sprite('s2_plate',56,37);
    sprite('s2_dials',112,0,56,56,242,103,56,56);
    ctx.save();ctx.translate(99,128);ctx.rotate(-.85*amount);
    sprite('s2_rewind',-27,-27);ctx.restore();
    ctx.save();ctx.translate(366,143);ctx.rotate(-.028-amount*2.54);
    sprite('s2_arm',-88,-13);ctx.restore();
    for(const [r,c] of [[14,'#272536'],[13,'#656371'],[11,'#efe3be'],[9,'#b3a99b']])circle(366,143,r,c);
    ctx.fillStyle='#392c37';ctx.font='bold 9px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(pad(frame),366,143);
    const [a,b]=thumb();
    ctx.beginPath();ctx.arc(a,b,13+sin(t*4)*1.4,0,PI*2);ctx.lineWidth=1.2;
    ctx.strokeStyle='#ffd081';ctx.stroke();
    if(!returning && amount<.9) {
      ctx.beginPath();ctx.arc(366,143,75,.56,PI-.33-amount*2.54);ctx.strokeStyle='#ffd081bb';
      ctx.setLineDash([2,3]);ctx.stroke();ctx.setLineDash([]);
      stroke(424,189,430,183,'#ffe1a6');stroke(430,183,430,189,'#ffe1a6');stroke(430,183,423,183,'#ffe1a6');
    }
  }
  function printPhoto() {
    rect(0,0,480,270,'#13212d');
    const opacity=compactMotion?1:min(1,elapsed/.88);
    ctx.save();
    ctx.translate(240,127);ctx.rotate(-.025*opacity);
    rect(-164,-104,328,206,'#080c18');
    rect(-165,-106,328,206,'#fff1d3');
    ctx.globalAlpha=opacity;
    ctx.drawImage(exposure,-158,-99,314,177);
    ctx.fillStyle='#564944';ctx.font='8px monospace';ctx.textAlign='left';ctx.textBaseline='middle';
    ctx.fillText('LATENT   /   1966',-157,90);
    ctx.textAlign='right';ctx.fillText('S2   50 mm    F8    1/250    '+pad(frame),156,90);
    ctx.restore();
  }
  function render() {
    if(mode==='aim') viewfinder();
    else if(mode==='wind') windScene();
    else if(mode==='photo') printPhoto();
    else station();
  }
  function hint() {
    if(mode==='walk') return walkTo!=null ? destination?destination.title+'…':'走向长凳…' : '点 ◆ 探索站台，或举机拍小船。';
    if(mode==='aim') {
      if(!inFrame()) return '左右挪步，让小红旗露出来。';
      if(focus===6) return '桅杆合上了。可以按快门了。';
      return elapsed<7 ? '调焦，让两根桅杆合成一根。' :
        focus<6 ? '按「远」调焦，让两根桅杆合成一根。' : '往「近」处调一点。';
    }
    if(mode==='wind') return '沿弧线拖动扳手，或按「过片」。';
    return '';
  }
  function updatePrompt() {
    const message=hint();
    if(prompt.textContent!==message) prompt.textContent=message;
    prompt.hidden=!message;
    prompt.classList.toggle('ready',mode==='aim'&&aligned());
    const spot=mode==='walk' && walkTo==null && nearby();
    action('inspect').hidden=!spot;
    if(spot) action('inspect').firstChild.nodeValue=spot.title;
    if(mode==='aim') {
      byId('distance').textContent=distance[focus];
      ticks.forEach((a,i)=>a.classList.toggle('on',i===focus));
    }
  }
  function say() {
    const [who,what]=dialogue[mode][line];
    byId('speaker').textContent=who;
    byId('line').textContent=what;
  }
  function release() {
    pointerDrag=null;held.clear();moving=false;dadWalking=false;
    for(const a of game.querySelectorAll('.held')) a.classList.remove('held');
  }
  function enter(next) {
    mode=next;elapsed=0;line=0;walkTo=null;destination=null;release();
    game.dataset.mode=mode;
    const aim=mode==='aim', live=aim||mode==='walk', photo=mode==='photo';
    speech.hidden=!speaking();
    if(speaking()) say();
    byId('move').hidden=!live;
    byId('focal').hidden=!aim;
    byId('focusMeter').hidden=!aim;
    action('assist').hidden=!aim;
    action('shoot').hidden=!aim;
    action('wind').hidden=mode!=='wind';
    action('reset').hidden=!photo;
    action('camera').hidden=!live;
    action('camera').firstChild.nodeValue=aim?'收起':'举机';
    action('camera').classList.toggle('accent',!aim);
    byId('save').hidden=!photo || !url;
    byId('count').textContent=pad(frame)+' / 36';
    screen.setAttribute('aria-label',aim?'取景器中的帆船和蓝柱':photo?'洗出的海风站小船照片':
      mode==='wind'?'沿弧线拖动相机的过片扳手':'1966 年，林和父亲在海风站的站台上。');
    updatePrompt();
    if(loaded) render();
    start();
  }
  function next() {
    if(!speaking()) return;
    if(++line<dialogue[mode].length) return say();
    if(mode==='retry') enter('aim');
    else if(mode==='outro') enter('photo');
    else enter('walk');
  }
  function explore(spot) {
    if(mode!=='walk' || !spot) return;
    if(abs(x-spot.x)>spot.radius) {
      destination=spot;walkTo=spot.x;updatePrompt();return;
    }
    facing=-1;
    enter(spot.name);
  }
  function camera() {
    if(mode==='aim') {play('camera_open');enter('walk');return;}
    if(mode!=='walk') return;
    if(x<348 || x>447) {
      walkTo=390;destination=null;updatePrompt();return;
    }
    play('camera_open');enter(compactMotion?'aim':'raise');
  }
  function assist() {
    if(mode!=='aim') return;
    if(!inFrame()) { x=x>=390?416:363;dad=clamp(dad,x-62,x-27);play('step_tile_0'); }
    else if(focus!==6) {focus=6;play('ring_0');}
    updatePrompt();
  }
  function adjust(step) {
    if(mode!=='aim') return;
    const old=focus;
    focus=clamp(focus+step,0,10);
    if(old!==focus) play('ring_0');
    updatePrompt();
  }
  function shoot() {
    if(mode!=='aim') return;
    outcome=!inFrame()?'post':!aligned()?'soft':'clear';
    play('s2_0');
    viewfinder(true);
    film.drawImage(screen,0,0);
    if(outcome==='clear') {
      const id=++take;
      exposure.toBlob(blob=>{
        if(id!==take || !blob) return;
        url=URL.createObjectURL(blob);
        byId('save').href=url;
        byId('save').hidden=mode!=='photo';
      },'image/png');
    }
    amount=0;target=0;returning=0;pushAge=0;
    enter('wind');
    if(!compactMotion) byId('flash').animate?.([{opacity:.74},{opacity:0}],{duration:235,easing:'ease-out'});
  }
  function thumb() {
    const a=PI-.028-amount*2.54;
    return [366+cos(a)*75,143+sin(a)*75];
  }
  function advance(to) {
    if(mode!=='wind' || returning || to<=target) return;
    if(target<.05) play('wind_0');
    target=to>.91?1:to;
  }
  function wind(dt) {
    if(returning) {
      returning+=dt;
      const u=clamp((returning-.095)/.195,0,1);
      amount=1-u*u*(3-2*u);
      if(returning<.315) return;
      if(outcome==='clear') {
        facing=-1;enter('outro');
      } else {
        frame=frame%36+1;
        dialogue.retry[0][1]=outcome==='post'?'这格也洗。再挪两步，让红旗露出来。':'这格也洗。转转调焦轮，让两根桅杆合成一根。';
        enter('retry');
      }
      return;
    }
    if(isHeld('push') && (pushAge+=dt)>.36) advance(1);
    const old=floor(amount*6);
    amount=min(target,amount+dt*(pointerDrag==null?2.47:3.7));
    const tooth=floor(amount*6);
    if(tooth!==old && [2,4,5].includes(tooth)) play('ring_0');
    if(amount>=1) returning=dt;
  }
  function reset() {
    if(mode!=='photo') return;
    if(url) URL.revokeObjectURL(url);
    url='';take++;byId('save').removeAttribute('href');
    focus=2;frame=frame%36+1;x=390;dad=350;facing=-1;
    enter('walk');
  }

  function move(dx) {
    const prev=x, framed=inFrame(), spot=nearby();
    const lens=mode==='aim';
    x=clamp(x+dx,lens?331:168,lens?449:570);
    const before=dad;
    dad=clamp(dad,x-62,x-27);
    dadWalking=before!==dad;
    if(dadWalking) {
      dadDir=dad>before?1:-1;
      dadStride+=abs(dad-before);
    }
    if(prev!==x) {
      facing=dx>0?1:-1;
      stride+=abs(x-prev);
      if(floor(stride/14)!==lastStep) {play('step_tile_0');lastStep=floor(stride/14);}
    }
    moving=prev!==x;
    if((lens && framed!==inFrame())||(!lens && spot!==nearby())) updatePrompt();
  }
  function step(dt) {
    const before=elapsed;
    elapsed+=dt;
    if(!compactMotion)t+=dt;
    if(mode==='walk'||mode==='aim') {
      const dir=Number(isHeld('right'))-Number(isHeld('left'));
      if(dir) move(dir*dt*(mode==='aim'?38:70));
      else if(walkTo!=null) {
        const delta=walkTo-x;
        move(Math.sign(delta)*min(abs(delta),dt*95));
        if(abs(walkTo-x)<.05) destination ? explore(destination) : camera();
      } else moving=dadWalking=false;
      if(mode==='aim' && before<7 && elapsed>=7) updatePrompt();
    } else if(mode==='wind') wind(dt);
    else if(mode==='raise' && elapsed>=.32) enter('aim');
  }
  function tick(now) {
    request=0;
    const dt=min(.075,(now-time)/1000);
    if(time && dt<1/45) {start();return;}
    step(time?dt:0);time=now;
    render();
    if(mode!=='photo'||elapsed<1) start();
  }
  function start() {
    if(!request && loaded && active && !document.hidden) request=requestAnimationFrame(tick);
  }
  function pause() {
    release();silence();
    if(request) cancelAnimationFrame(request);
    time=0;request=0;
  }
  function resume() { if(!document.hidden && active) {start();play('sea');} }
  document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());
  window.addEventListener('pagehide',pause);
  window.addEventListener('pageshow',resume);
  window.addEventListener('blur',()=>{release();silence();});
  window.addEventListener('focus',resume);
  if('IntersectionObserver' in window) {
    new IntersectionObserver(([entry])=>{
      active=entry.isIntersecting;
      active?resume():pause();
    }).observe(game);
  }
  function press(name,id) {
    switch(name) {
      case 'left': case 'right':
        if(mode!=='walk' && mode!=='aim') return;
        if(walkTo!=null) {walkTo=null;destination=null;updatePrompt();}
        held.set(id,name);
        move((name==='left'?-1:1)*(mode==='aim'?3:5));
        action(name).classList.add('held');
        break;
      case 'near': adjust(-1);break;
      case 'far': adjust(1);break;
      case 'assist': assist();break;
      case 'inspect': explore(nearby());break;
      case 'camera': camera();break;
      case 'shoot': shoot();break;
      case 'wind': advance(1);break;
      case 'push': held.set(id,name);pushAge=0;advance(target>.16?1:.53);break;
      case 'next': next();break;
      case 'reset': reset();break;
    }
  }
  function unhold(id) {
    const name=held.get(id);
    held.delete(id);
    if(name && !isHeld(name)) action(name)?.classList.remove('held');
  }
  const bindings={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',
    KeyW:'far',ArrowUp:'far',KeyS:'near',ArrowDown:'near',KeyC:'camera',KeyF:'assist',KeyR:'reset',KeyE:'inspect'};
  window.addEventListener('keydown',event=>{
    if(event.metaKey||event.ctrlKey||event.altKey||!loaded)return;
    let name=bindings[event.code];
    if(event.code==='Enter' || event.code==='Space') {
      if(event.code==='Enter' && event.target.closest?.('button,a')) return;
      name=speaking()?'next':mode==='wind'?'push':mode==='aim'?'shoot':mode==='walk'?'camera':null;
    }
    if(!name) return;
    event.preventDefault();
    if(!event.repeat || (name==='near'||name==='far')) press(name,event.code);
  });
  window.addEventListener('keyup',e=>unhold(e.code));
  game.addEventListener('wheel',e=>{
    if(mode!=='aim' && mode!=='wind') return;
    e.preventDefault();
    if(mode==='wind') advance(min(1,target+.2));
    else if(e.deltaY!==0 && e.timeStamp-turn>75) {
      adjust(e.deltaY>0?-1:1);turn=e.timeStamp;
    }
  },{passive:false});
  game.addEventListener('contextmenu',e=>e.preventDefault());
  for(const button of game.querySelectorAll('[data-action]')) {
    const name=button.dataset.action, continuous=name==='left'||name==='right';
    if(continuous) button.addEventListener('pointerdown',e=>{
      if(e.button!==0) return;
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      press(name,e.pointerId);
    });
    button.addEventListener('click',e=>{
      if(!continuous || e.detail===0) {
        press(name,'click');unhold('click');
      }
    });
  }
  function xy(e) {
    const r=screen.getBoundingClientRect();
    return [(e.clientX-r.left)*480/r.width,(e.clientY-r.top)*270/r.height];
  }
  screen.addEventListener('pointerdown',e=>{
    if(e.button===2) {camera();return;}
    if(e.button!==0||!loaded)return;
    if(speaking()) {next();return;}
    if(mode==='aim') {shoot();return;}
    const [a,b]=xy(e);
    if(mode==='walk') {
      const hit=spots.find(s=>Math.hypot(s.x-pan()-a,s.y-b)<18);
      if(hit){explore(hit);return;}
      walkTo=null;destination=null;updatePrompt();
      press(a<x-pan()?'left':'right',e.pointerId);
      screen.setPointerCapture(e.pointerId);
    } else if(mode==='wind') {
      const [px,py]=thumb();
      if(Math.hypot(a-px,b-py)<48 && !returning) {
        pointerDrag=e.pointerId;
        screen.setPointerCapture(e.pointerId);
      } else advance(1);
    }
  });
  screen.addEventListener('pointermove',e=>{
    if(mode!=='wind' || e.pointerId!==pointerDrag) return;
    const [a,b]=xy(e);
    if(b<140 && a<=366)return;
    const angle=clamp(Math.atan2(b-143,a-366),.05,PI);
    advance(clamp((PI-.028-angle)/2.54,0,1));
  });
  function lift(e) {
    if(e.pointerId===pointerDrag) {
      if(amount<.04 && target<.1) advance(1);
      pointerDrag=null;
    }
    unhold(e.pointerId);
  }
  window.addEventListener('pointerup',lift);
  window.addEventListener('pointercancel',lift);

  Promise.all(atlas.map(name=>new Promise((resolve,reject)=>{
    const image=new Image();
    image.onload=()=>{assets[name]=image;resolve();};
    image.onerror=reject;
    image.src='material/'+name+'.png';
  }))).then(()=>{
    loaded=true;enter('intro');
  }).catch(()=>{
    prompt.hidden=false;
    prompt.textContent='未能装入场景，请刷新后重试。';
  });
})();
