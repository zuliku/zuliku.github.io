/* Creation field. Original geometry, deterministic lattice, shared gallery clock. */
(() => {
 'use strict';
 const {sin,cos,sqrt,hypot,PI,min,max,round,exp}=Math;
 const clamp=(v,a=0,b=1)=>max(a,min(b,v));
 const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
 const palette=(dark,i)=> {
   const t=i/47;
   const a=dark?[62,101,211]:[27,60,168],b=dark?[149,224,255]:[38,175,236];
   return 'rgb('+a.map((v,k)=>round(v+(b[k]-v)*t)).join(',')+')';
 };
 const seed=(i,j,k=0)=>((i*1277+j*619+k*2831+i*j*31)%997+997)%997/997;
 // Three strokes, aligned to the lattice rather than rendered with a font.
 function letter(x,y){
   const u=x/1.08,v=y/.80;
   if(Math.abs(u)>1||Math.abs(v)>1)return false;
   const bar=Math.abs(v)>.73;
   const diagonal=Math.abs(u+v*.94)<.205;
   return bar||diagonal;
 }
 window.creation=function(canvas){
   const g=canvas.getContext('2d',{alpha:true});
   if(!g)throw new Error('Canvas unavailable');
   const calm=window.matchMedia?.('(prefers-reduced-motion: reduce)');
   let W=0,H=0,S=1,pts=[],frame=[],last=0,yaw=0,pitch=0,pointer={x:0,y:0,power:0,vx:0,vy:0,on:false},waves=[],colors=[],isDark=null;
   function resize(w,h){
     W=canvas.width=w;H=canvas.height=h;S=min(w/3.39,h/2.88);
     pts=[];frame=[];waves=[];last=0;pointer={x:0,y:0,power:0,vx:0,vy:0,on:false};
     const logical=canvas.clientWidth||w,cols=logical<450?31:39,rows=logical<450?25:31;
     const step=2.70/(cols-1),vstep=2.16/(rows-1);
     for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
       const x=(i-(cols-1)/2)*step,y=(j-(rows-1)/2)*vstep;
       const p=seed(i,j),edge=max(Math.abs(x)/1.35,Math.abs(y)/1.08);
       // Quiet surrounding field, open at its corners.
       if(edge>.95&&p<.38)continue;
       pts.push({x,y,z:-.16,k:0,p,dx:0,dy:0,vx:0,vy:0});
       if(letter(x,y)){
         for(let k=1;k<=3;k++)pts.push({x,y,z:-.16+k*.17,k,p:seed(i,j,k),dx:0,dy:0,vx:0,vy:0});
       }
     }
     for(const p of pts)frame.push({p,x:0,y:0,z:0,r:0,light:0,alpha:0});
   }
   function burst(t,x,y){
     if(!W||!H||calm?.matches||!Number.isFinite(x+y+t))return;
     waves.push({t,x,y});
     if(waves.length>5)waves.shift();
   }
   function draw(t,mx,my,dark){
     if(!W||!H)return;
     const staticView=!!calm?.matches;
     if(staticView){
       t=1.5;mx=my=-1000;waves=[];pointer.power=pointer.vx=pointer.vy=0;pointer.on=false;
       for(const p of pts)p.dx=p.dy=p.vx=p.vy=0;
     }
     const elapsed=last&&!staticView?t-last:0,dt=clamp(elapsed,0,.085);last=t;
     const step=dt?clamp(dt*60,.1,2.5):0;
     // Clamp absent pointers, use a damped local response instead of hard jumps.
     const live=mx>=0&&my>=0&&mx<W&&my<H;
     const target=live?1:0,blend=1-exp(-dt*8.3);
     pointer.power+=(target-pointer.power)*blend;
     if(live){
       if(!pointer.on){pointer.x=mx;pointer.y=my;pointer.vx=pointer.vy=0}
       const px=pointer.x,py=pointer.y;
       pointer.x+=(mx-pointer.x)*(1-exp(-dt*14));pointer.y+=(my-pointer.y)*(1-exp(-dt*14));
       if(dt){const velocity=1-exp(-dt*9);pointer.vx+=(clamp((pointer.x-px)/dt,-S*.95,S*.95)-pointer.vx)*velocity;pointer.vy+=(clamp((pointer.y-py)/dt,-S*.95,S*.95)-pointer.vy)*velocity}
     }else{pointer.vx*=exp(-dt*7);pointer.vy*=exp(-dt*7)}
     pointer.on=live;
     const gy=.34+sin(t*.36)*.14+(live?(mx/W-.5)*.14:0);
     const gx=-.34+cos(t*.31)*.072+(live?(my/H-.5)*.11:0);
     yaw+= (gy-yaw)*(1-exp(-dt*3.8));
     pitch+=(gx-pitch)*(1-exp(-dt*3.8));
     if(!elapsed){yaw=gy;pitch=gx}
     if(isDark!==dark){isDark=dark;colors=Array.from({length:48},(_,i)=>palette(dark,i))}
     const cy=cos(yaw),sy=sin(yaw),cx=cos(pitch),sx=sin(pitch);
     const reach=clamp(W*.13,28,S*.58),reachSq=reach*reach;
     const glint=t*.82,centerX=W*.50,centerY=H*.50;
     waves=waves.filter(w=>t-w.t<1.45&&t>=w.t);
     g.clearRect(0,0,W,H);
     for(const f of frame){
       const p=f.p;
       const breathing=.026*sin(p.x*3.0+p.y*2.2+t*.85);
       const lift=p.z+breathing*(p.k?.60:1);
       const X=p.x*cy+lift*sy,z1=lift*cy-p.x*sy;
       const Y=p.y*cx-z1*sx,Z=p.y*sx+z1*cx;
       const persp=4.8/(4.8-Z);
       const ox=centerX+X*S*persp,oy=centerY+Y*S*persp;
       let tx=0,ty=0,energy=0;
       if(pointer.power>.001){
         let dx=ox-pointer.x,dy=oy-pointer.y,d2=dx*dx+dy*dy;
         if(d2<reachSq){
           let d=sqrt(d2);if(d<.01){dx=1;dy=0;d=1}
           const a=ease(1-d/reach)*pointer.power;
           const force=reach*.50*a;
           tx+=dx/d*force;ty+=dy/d*force;
           // Tiny curl keeps neighboring cells from collapsing into a hard ring.
           tx-=dy/d*reach*.095*a;ty+=dx/d*reach*.095*a;
           // A very small, damped wake follows fast horizontal or vertical gestures.
           tx+=pointer.vx*.037*a;ty+=pointer.vy*.037*a;
           energy+=a*.79;
         }
       }
       for(const w of waves){
         const age=t-w.t,dx=ox-w.x,dy=oy-w.y,d=hypot(dx,dy),ring=age*S*1.65;
         const q=1-Math.abs(d-ring)/(S*.23);
         if(q>0&&d>.01){
           const a=ease(q)*(1-age/1.45),impulse=S*.095*a;
           tx+=dx/d*impulse;ty+=dy/d*impulse;energy+=a*.66;
         }
       }
       // Stable, bounded spring. Time comes from the gallery loop, so pausing
       // or leaving the screen freezes both travel and ripple progress.
       if(step){
         const damping=exp(-.24*step);
         p.vx=(p.vx+(tx-p.dx)*.15*step)*damping;
         p.vy=(p.vy+(ty-p.dy)*.15*step)*damping;
         p.dx=clamp(p.dx+p.vx*step,-reach*.85,reach*.85);
         p.dy=clamp(p.dy+p.vy*step,-reach*.85,reach*.85);
       }
       const sweep=.5+.5*sin(glint+p.x*2.1-p.y*2.6+p.k*.25);
       const shine=clamp(.28+.45*sweep+.27*energy);
       f.x=ox+p.dx;f.y=oy+p.dy;f.z=Z;
       f.r=S*(p.k===3?.0195:p.k===2?.0145:p.k===1?.0105:p.p>.90?.0105:.0068)*persp*(1+.28*energy);
       f.light=round(clamp(shine+p.k*.035)*47);
       f.alpha=p.k===0?(.12+.20*sweep+.42*energy):(.12+.21*p.k+.16*sweep+.11*energy);
     }
     frame.sort((a,b)=>a.z-b.z);
     for(const f of frame){
       if(f.x+f.r<0||f.y+f.r<0||f.x-f.r>W||f.y-f.r>H)continue;
       if(f.p.k===0){
         g.fillStyle=dark?'#93b9e1':'#7799c2';
         g.globalAlpha=clamp(f.alpha);
       }else {
         g.fillStyle=colors[f.light];
         g.globalAlpha=clamp(f.alpha);
       }
       const r=f.r;
       // A minuscule border glint on the face of each chip gives the
       // sculpture texture at desktop resolution; mobile remains crisp.
       g.fillRect(f.x-r,f.y-r,r*2,r*2);
       if(f.p.k===3&&r>3.1&&f.light>32){
         g.globalAlpha=dark?.38:.24;g.fillStyle=dark?'#d6f7ff':'#e5f4ff';
         g.fillRect(f.x-r,f.y-r,r*2,max(.65,r*.19));
       }
     }
     g.globalAlpha=1;
   }
   return {resize,draw,burst};
 };
})();
