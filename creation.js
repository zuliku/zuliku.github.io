/* Drift field: a living, depth-lit particle textile. No silhouette or raster texture. */
(() => {
 'use strict';
 const {sin,cos,sqrt,hypot,exp,min,max,round,abs,PI}=Math;
 const clamp=(n,a=0,b=1)=>max(a,min(b,n));
 const ease=n=>{n=clamp(n);return n*n*(3-2*n)};
 const damp=(dt,rate)=>1-exp(-dt*rate);
 const seed=(i,j,k=0)=>((i*1277+j*619+k*2831+i*j*31)%997+997)%997/997;
 const colors=(dark)=>{
   // Ink / periwinkle / opaline water, with matching density on both themes.
   const stops=dark?[[42,65,135],[104,110,222],[118,211,236],[224,251,244]]:[[40,57,131],[80,64,173],[23,127,166],[24,148,139]];
   return Array.from({length:64},(_,i)=>{
     const t=i/63*3,k=min(2,Math.floor(t)),a=stops[k],b=stops[k+1],u=t-k;
     return 'rgb('+a.map((n,j)=>round(n+(b[j]-n)*u)).join(',')+')';
   });
 };
 window.creation=function(canvas){
   const g=canvas.getContext('2d',{alpha:true});
   if(!g)throw Error('Canvas unavailable');
   const calm=window.matchMedia?.('(prefers-reduced-motion: reduce)');
   let W=0,H=0,S=1,points=[],last=null,yaw=0,pitch=0,ink=[],theme=null,waves=[];
   let pointer={x:0,y:0,vx:0,vy:0,power:0,on:false};
   function resize(w,h){
     W=canvas.width=w;H=canvas.height=h;S=min(w/4.58,h/3.65);
     points=[];waves=[];last=null;
     pointer={x:0,y:0,vx:0,vy:0,power:0,on:false};
     const small=(canvas.clientWidth||w)<450,cols=small?37:51,rows=small?29:37;
     // Two interleaved, differently illuminated fabrics; the lower one is
     // deliberately less dense so that overlapping folds never become opaque.
     for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
       const u=i/(cols-1)*2-1,v=j/(rows-1)*2-1,r=seed(i,j);
       points.push({u,v,r,layer:0,dx:0,dy:0,h:0,vx:0,vy:0,vh:0});
       if(i<cols-1&&j<rows-1&&((i+j)%3===0)){
         points.push({u:u+1/(cols-1),v:v+1/(rows-1),r:seed(i,j,1),layer:1,dx:0,dy:0,h:0,vx:0,vy:0,vh:0});
       }
     }
   }
   function burst(t,x,y){
     if(!W||!H||calm?.matches||!Number.isFinite(x+y+t))return;
     waves.push({t,x,y});
     if(waves.length>4)waves.shift();
   }
   function draw(t,mx,my,dark){
     if(!W||!H||!Number.isFinite(t))return;
     const still=!!calm?.matches;
     if(still){
       t=1.5;mx=my=-1000;waves.length=0;
       pointer.power=pointer.vx=pointer.vy=0;pointer.on=false;
       for(const p of points)p.dx=p.dy=p.h=p.vx=p.vy=p.vh=0;
     }
     const dt=last===null||still?0:clamp(t-last,0,.075);
     const initial=last===null||still||t<last;last=t;
     const step=dt*60;
     const live=Number.isFinite(mx+my)&&mx>=0&&my>=0&&mx<W&&my<H;
     pointer.power+=((live?1:0)-pointer.power)*damp(dt,8);
     if(live){
       if(!pointer.on){pointer.x=mx;pointer.y=my;pointer.vx=pointer.vy=0}
       const x=pointer.x,y=pointer.y;
       pointer.x+=(mx-x)*damp(dt,16);pointer.y+=(my-y)*damp(dt,16);
       if(dt){
         const k=damp(dt,9),limit=S*3.4;
         pointer.vx+=(clamp((pointer.x-x)/dt,-limit,limit)-pointer.vx)*k;
         pointer.vy+=(clamp((pointer.y-y)/dt,-limit,limit)-pointer.vy)*k;
       }
     }else{pointer.vx*=exp(-dt*6);pointer.vy*=exp(-dt*6)}
     pointer.on=live;
     // Small camera drift accompanies the textile; pitch reveals the near and far folds.
     const wantYaw=.24+.11*sin(t*.24)+(live?(mx/W-.5)*.14:0);
     const wantPitch=.65+.07*cos(t*.21)+(live?(my/H-.5)*.10:0);
     if(initial){yaw=wantYaw;pitch=wantPitch}
     else{yaw+=(wantYaw-yaw)*damp(dt,3.1);pitch+=(wantPitch-pitch)*damp(dt,3.1)}
     const cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch);
     if(theme!==dark){theme=dark;ink=colors(dark)}
     const reach=S*.70,reach2=reach*reach,xc=W*.48,yc=H*.445,far=5.9;
     const friction=exp(-.31*step),wind=t*.46;
     waves=waves.filter(w=>t>=w.t&&t-w.t<1.8);
     g.clearRect(0,0,W,H);
     for(const p of points){
       const {u,v,layer,r}=p;
       // A genuinely time-dependent surface in three dimensions: large
       // travelling waves, an opposing cross-wave and a slowly twisting fall.
       const a=2.65*u+1.36*v+wind,b=3.72*v-1.24*u-t*.36,c=4.90*u+2.40*v+t*.29,d=2.5*u-t*.24;
       const sa=sin(a),sb=sin(b),sc=sin(c),sd=sin(d);
       const X=1.65*u+.10*sin(2.45*v+1.4*u+t*.22)*(1-u*u);
       const Z=1.18*v+.12*cos(3.2*u+v-t*.22)*(1-v*v)+layer*.035;
       let y=.47*sa+.30*sb+.13*sc+.21*v*sd-layer*.29;
       const du=1.2455*cos(a)-.372*cos(b)+.637*cos(c)+.525*v*cos(d);
       const dv=.6392*cos(a)+1.116*cos(b)+.312*cos(c)+.21*sd;
       const nx=-du/1.65,nz=-dv/1.18,normal=1/sqrt(nx*nx+nz*nz+1);
       const diffuse=clamp((-.48*nx+.77+.35*nz)*normal);
       const spec=clamp((-.25*nx+.67+.69*nz)*normal);
       const x=X*cy+Z*sy,z=Z*cy-X*sy;
       let depth=z*cp+(y+p.h)*sp,persp=far/(far-depth);
       const ox=xc+x*S*persp,oy=yc+(-y*cp-p.h*cp+z*sp)*S*persp;
       let tx=0,ty=0,th=0,heat=0;
       if(pointer.power>.002){
         let dx=ox-pointer.x,dy=oy-pointer.y,d2=dx*dx+dy*dy;
         if(d2<reach2){
           let rr=sqrt(d2);if(rr<.001){dx=1;dy=0;rr=1}
           const q=ease(1-rr/reach)*pointer.power,k=q/rr;
           // A gentle curl rather than a hard repulsion ring. Drag velocity
           // advects the textile, and local uplift modifies actual depth.
           tx+=(dx*.15-dy*.19)*reach*k+pointer.vx*.046*q;
           ty+=(dy*.15+dx*.19)*reach*k+pointer.vy*.046*q;
           th+=(layer?.15:.25)*q;heat+=q*.56;
         }
       }
       for(const w of waves){
         const age=t-w.t,dx=ox-w.x,dy=oy-w.y,r0=hypot(dx,dy),ring=age*S*1.7;
         const q=1-abs(r0-ring)/(S*.32);
         if(q>0){
           const k=ease(q)*(1-age/1.8);
           th+=(layer?.13:.25)*k;
           if(r0>.01){tx+=dx/r0*S*.075*k;ty+=dy/r0*S*.075*k}
           heat+=k*.58;
         }
       }
       if(step){
         p.vx=(p.vx+(tx-p.dx)*.13*step)*friction;
         p.vy=(p.vy+(ty-p.dy)*.13*step)*friction;
         p.vh=(p.vh+(th-p.h)*.12*step)*friction;
         p.dx=clamp(p.dx+p.vx*step,-reach*.7,reach*.7);
         p.dy=clamp(p.dy+p.vy*step,-reach*.7,reach*.7);
         p.h=clamp(p.h+p.vh*step,-.19,.72);
       }
       y+=p.h;depth=z*cp+y*sp;persp=far/(far-depth);
       p.x=xc+x*S*persp+p.dx;p.y=yc+(-y*cp+z*sp)*S*persp+p.dy;p.depth=depth;
       const edge=1-ease((max(abs(u),abs(v))-.82)/.23)*.77;
       const near=clamp(.5+depth*.23);
       const glint=.5+.5*sin(2.1*u-1.8*v+t*.57);
       const sheen=spec*spec*spec;
       const shade=clamp(.15+.47*diffuse+.18*near+.12*glint+.11*sheen+.15*heat);
       p.color=round(shade*63);
       p.alpha=clamp(edge*(layer?(dark?.13+.25*near:.11+.23*near):(dark?.39+.46*diffuse+.12*near:.38+.39*diffuse+.13*near))+ .13*heat);
       p.radius=S*(layer?.0085:.0125)*persp*(.75+.54*diffuse+.34*near+ .26*heat+(r>.97?.12:0));
       p.radius=max(.45,p.radius);p.energy=heat;
     }
     points.sort((a,b)=>a.depth-b.depth);
     for(const p of points){
       const r=p.radius;
       if(p.x+r<0||p.y+r<0||p.x-r>W||p.y-r>H)continue;
       g.fillStyle=ink[p.color];
       // At a moving crest, a rare little afterglow follows the bead. It
       // expires with its motion and never adds ornament to the static view.
       if(!p.layer&&p.r>.86&&p.energy>.17&&r>1.15){
         const dx=clamp(p.vx*1.4,-r*2.3,r*2.3),dy=clamp(p.vy*1.4-p.vh*S*.65,-r*2.3,r*2.3);
         if(abs(dx)+abs(dy)>r*.65){
           g.globalAlpha=p.alpha*.14*clamp(p.energy/.42);g.beginPath();
           g.arc(p.x-dx,p.y-dy,max(.42,r*.39),0,2*PI);g.fill();
         }
       }
       g.globalAlpha=p.alpha;
       g.beginPath();g.arc(p.x,p.y,r,0,2*PI);g.fill();
       // A restrained glint on a few close, well-lit grains suggests light
       // catching each tiny bead instead of indiscriminate full-canvas glow.
       if(!p.layer&&r>2.6&&p.color>47&&p.r>.76){
         g.fillStyle=dark?'#d8f8ff':'#fafaff';g.globalAlpha=p.alpha*.49;
         g.beginPath();g.arc(p.x-r*.24,p.y-r*.26,max(.45,r*.24),0,2*PI);g.fill();
       }
     }
     g.globalAlpha=1;
   }
   return {resize,draw,burst};
 };
})();
