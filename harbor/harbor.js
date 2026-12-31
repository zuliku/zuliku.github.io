/* LATENT · 回湾纪事 / 晴昼，1966. Native 960 x 540 postcard. */
(() => {
  'use strict';
  const names = ('sky2 silk2 water2 far2_0 land2_0 span2 train2 parapet2 boat2 bird2 quay2_0 ' +
    'lane2_0 shed2_0 apron2_0 slope2 fig2_0 grass2 branch2 bell2 bunting liner2 people2').split(' ');
  const grass = [[484,548,2],[526,526,4],[582,510,1],[629,504,0],[684,495,4],
    [712,498,1],[838,483,2],[878,462,4],[925,449,0],[970,434,3]];
  const {sin, cos, PI, round, floor, min, max} = Math;
  const smooth = (x,a,b) => {const u = min(1,max(0,(x-a)/(b-a))); return u*u*(3-2*u)};
  const instances = new WeakMap();
  window.initHarbor = function initHarbor(canvas) {
    if (instances.has(canvas)) return instances.get(canvas);
    const c = canvas.getContext('2d',{alpha:false});
    if(!c)return null;
    canvas.width=960; canvas.height=540;
    c.imageSmoothingEnabled=false;
    const art=Object.create(null);
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    const hover=window.matchMedia('(hover:hover) and (pointer:fine)');
    let enabled=false, visible=true, loaded=false, dead=false, motion=true, front=true, parallax=true;
    let raf=0, t=0, last=-1, due=0, mx=0, my=0, px=0, py=0, listening=false;
    const place=(name,x,y)=>c.drawImage(art[name],round(x),round(y));
    const cell=(name,sx,sy,w,h,x,y)=>c.drawImage(art[name],sx,sy,w,h,round(x),round(y),w,h);
    const dash=(x,y,w,color,a,h=1)=>{
      c.globalAlpha=a;c.fillStyle=color;c.fillRect(round(x),round(y),round(w),h);c.globalAlpha=1;
    };
    const glow=(x,y,r,opacity)=>{
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,'rgba(255,250,189,'+opacity+')');g.addColorStop(1,'rgba(255,212,113,0)');
      c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
    };
    function sea(){
      for(let i=0;i<132;i++){
        const y=232+(i*67)%251, a=.5+.5*sin(t*(2+.1*(i%8))+i*2.98);
        if(a<.21)continue;
        const x=i%3 ? 698+sin(531*i)*(.3*(y-226)+31)+sin(t*(.7+.13*(i%5))+i*3)*5
          : 435+(i*817)%548+4*sin(1.3*t+i);
        dash(x,y,2+(y-225)*.074*a,'#e7f8ff',.4*a);
        if(i%16===0&&a>.91)dash(x+3,y-2,1,'#fff',a*.46,5);
      }
      const phase=(t+29)%109, turn=min(1,max(0,(phase-34)/32)), yaw=turn*PI;
      const x=round(phase<34 ? 388+3.5*phase : phase>66 ? 507-119*(phase-66)/43 : 507+35*sin(yaw));
      const y=round(243-4.5*(1-cos(yaw))*(1-smooth(phase,107.5,109)));
      if(x>394){
        for(let j=0;j<9;j++){
          const u=((j+.5)*.322+t*.45)%1, lag=15+3*j+2*u;
          dash(x-cos(yaw)*lag+sin(t*2+j)*2-2,y+lag*sin(yaw)*.1+j%2,3+u*2,'#e7f8ff',(1-u)*.57);
        }
        cell('liner2',round(turn*32)*46,0,46,24,x-23,y-19);
      }
    }
    function train(){
      const x=round(174+(308+32*t)%1069), left=max(438,x), right=min(x+264,796);
      if(right>left){
        cell('train2',left-x,0,right-left,29,left,254);
        for(let i=0;i<22;i++){
          const u=(t*.54+i*.043)%1, a=x+255-u*68+sin(i*7)*u*14;
          if(a<443||a>790)continue;
          const b=256-u*(26+(i%7)*1.4)+cos(2*i)*4*u, r=1+round(3*u+2*Math.abs(sin(i*37)));
          dash(a-r,b-1,r*2+2,'#efdda4',.5*(1-u),r);
          dash(a-r+2,b+r-1,r*2-1,'#685e6c',.32*(1-u),2);
        }
      }
      place('parapet2',418,236);
    }
    function boats(){
      for(let i=0;i<2;i++){
        const x=round(i?556+2.8*cos(.36*t+.97):313+(186+5.98*t)%692);
        const y=round(i?395+1.15*sin(t*1.43+.63):343+smooth(x,638,802)*33+.87*sin(2.58*t));
        const left=x+(i?18:16), w=i?36:47, h=y+(i?43:45);
        dash(left+1,h-1,w-3,'#0a2136',.56,3);
        for(let j=0;j<12;j++){
          const u=1-j/13, drift=sin(2*t+j*.63)*3;
          dash(left+(j*13+2)%21+drift,h+j,w*u*.58,'#0a2136',u*.36);
          dash(left+drift+(17*j)%w,h+j+1,3+j%4,'#e7f8ff',u*.38);
          if(!i)dash(left-6-j*3,h+j*.4,7,'#e7f8ff',u*.47);
        }
        cell('boat2',80*i,0,80,48,x,y);
        if(!i)cell('bunting',14*(floor(t*9)%8),0,14,12,x+31,y+3);
      }
    }
    function person(row,k,x,y){
      dash(x-4,y-1,8,'#152138',.32,2);
      cell('people2',36*(k%16),36*(row+floor(k/16)),36,36,x-14,y-32);
    }
    function town(){
      place('quay2_0',0,146);
      const u=(t+2.1)%23,r=t%6.4;
      person(0,r>3.5?[1,2,3,4,5,5,5,5,5,5,4,7,0][min(12,floor((r-3.5)*5))]:0,147,277);
      if(u<17.8){
        const x=round(u<5.7?212-91*u/5.7 : u<10.6?121: u<13?121+39*(u-10.6)/2.4:u<14.7?160:160+52*(u-14.7)/3.1);
        const k=u<5.7?floor((212-x)/1.5)%8:u<10.6?16+(floor(u*4)%5):u>=13&&u<14.7?16:8+floor((x-121)/1.5)%8;
        person(1,k,x,283+round(4*sin((x-121)*PI/91)));
      }
      place('lane2_0',0,235);
      person(3,[0,1,1,2,1,0,0,1,2,3,4,3,2,1,0,0,0,1,2,3,4,3,2,1][floor(t*3)%24],83,372);
      place('shed2_0',0,340);
      place('apron2_0',0,310);
      dash(387+sin(t*PI),205,1,'#e3a958',1,3);
    }
    function closeUp(){
      c.save();
      c.translate(round(-px*3),round(-py));
      const k=floor(t*6)%24;
      for(let i=0;i<28;i++)dash(732+i*.11,464+i,46+i*.4,'#08132a',.41*(1-i/28));
      cell('fig2_0',(k%8)*144,floor(k/8)*184,144,184,683,291);
      for(const [x,y,row] of grass){
        const wind=.32+.68*(.5+.5*cos(t*PI*.5-1.6-.002*(x-756)))**3;
        const f=min(8,max(0,round(3.6+3.1*wind+sin(t*2.71+x)*.84)));
        cell('grass2',128*f,80*row,128,80,x-55,y-76);
      }
      c.restore();
      const shift=round(-4*px), swing=round(8+1.56*sin(t*3.57)+.77*cos(t*5.35)+px);
      c.drawImage(art.branch2,650+shift,0,310-shift,125);
      cell('bell2',60*swing,0,60,47,844+shift*.37,75);
    }
    function paint(){
      if(!loaded||dead)return;
      place('sky2',0,0);
      place('silk2',323+25*sin(.078*t)+3*px,1+py);
      place('water2',0,227);place('far2_0',0,143);
      sea();
      place('land2_0',0,100);place('span2',0,128);
      const pulse=(.5+.5*cos(1.32*t))**9;
      glow(647,157,14+14*pulse,.14+.25*pulse);glow(647,157,4+pulse*4,.72);
      if(pulse>.75)dash(637,157,21,'#fff3a6',(pulse-.75)*1.65);
      train();boats();
      c.globalAlpha=.88;
      for(let i=0;i<6;i++){
        const x=445+(67+27*t)%970-32*i,y=88+8*i+19*sin(.85*i+.46*t);
        if(x<960)cell('bird2',min(9,floor((t+.39*i)*9.2)%14)*24,0,23,16,x,y);
      }
      c.globalAlpha=1;
      town();place('slope2',0,353);
      if(front)closeUp();
    }
    const active=()=>enabled&&visible&&!document.hidden&&loaded&&!dead;
    const animated=()=>active()&&motion&&!reduced.matches;
    function tick(ms){
      raf=0;
      if(!animated())return;
      if(ms>=due){
        t+=last<0?0:min(.09,(ms-last)*.001);
        last=ms;due=ms+(1000/30)-1;
        px+=(mx-px)*.12;py+=(my-py)*.12;
        paint();
      }
      raf=requestAnimationFrame(tick);
    }
    function point(e){
      const r=canvas.getBoundingClientRect();
      if(!r.width||!r.height||e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){mx=my=0;return}
      mx=2*(e.clientX-r.left)/r.width-1;my=2*(e.clientY-r.top)/r.height-1;
    }
    function sync(){
      if(raf)cancelAnimationFrame(raf);
      raf=0;due=0;last=-1;
      const follow=animated()&&parallax&&hover.matches;
      if(listening!==follow){
        if(follow)window.addEventListener('pointermove',point,{passive:true});
        else window.removeEventListener('pointermove',point);
        listening=follow;
      }
      if(!follow)px=py=mx=my=0;
      if(active())paint();
      if(animated())raf=requestAnimationFrame(tick);
    }
    const observer='IntersectionObserver' in window ? new IntersectionObserver(([e])=>{
      visible=e.isIntersecting;sync();
    }):null;
    function start(){
      if(enabled||dead)return;
      enabled=true;visible=true;
      observer?.observe(canvas);
      document.addEventListener('visibilitychange',sync);
      reduced.addEventListener?.('change',sync);hover.addEventListener?.('change',sync);
      sync();
    }
    function stop(){
      if(!enabled)return;
      enabled=false;observer?.disconnect();
      document.removeEventListener('visibilitychange',sync);
      reduced.removeEventListener?.('change',sync);hover.removeEventListener?.('change',sync);
      sync();
    }
    const ready=Promise.all(names.map(name=>new Promise((resolve,reject)=>{
      const image=art[name]=new Image();
      image.onload=()=>resolve(true);image.onerror=reject;
      image.src='harbor/look_'+name+'.png';
    }))).then(()=>{
      if(dead)return false;
      loaded=true;sync();return true;
    }).catch(()=>false);
    const controller={start,stop,ready,
      setMotion(on){motion=!!on;sync()},
      setForeground(on){front=!!on;sync()},
      setParallax(on){parallax=!!on;sync()},
      destroy(){stop();dead=true;instances.delete(canvas)}
    };
    instances.set(canvas,controller);
    return controller;
  };
})();
