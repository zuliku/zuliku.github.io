/* Phase currents — cut opal grains and light shuttles in two living, interlaced spatial ribbons. */
(() => {
 'use strict';
 const {sin,cos,sqrt,hypot,exp,min,max,round,abs,PI}=Math;
 const clamp=(n,a=0,b=1)=>max(a,min(b,n));
 const ease=n=>{n=clamp(n);return n*n*(3-2*n)};
 const damp=(dt,rate)=>1-exp(-dt*rate);
 const seed=(i,j,k=0)=>((i*1277+j*619+k*2831+i*j*31)%997+997)%997/997;
 const colors=(dark)=>{
   // Related optical materials: ink/cobalt, lavender, pale opal, and rare amber.
   // Their light-mode counterparts have sufficient density on paper white.
   const stops=dark?[
     [[40,61,128],[84,112,215],[100,190,226],[213,247,250]],
     [[51,47,113],[110,97,185],[160,153,219],[237,230,252]],
     [[43,78,123],[93,160,181],[147,215,206],[244,246,221]],
     [[77,61,107],[142,120,151],[191,171,146],[245,229,201]]
   ]:[
     [[35,49,103],[67,83,173],[25,112,151],[18,126,138]],
     [[54,45,112],[92,72,154],[105,83,165],[115,95,162]],
     [[39,62,96],[67,112,142],[26,130,132],[117,113,82]],
     [[79,56,94],[124,88,113],[151,115,91],[124,100,71]]
   ];
   return stops.map(scale=>Array.from({length:64},(_,i)=>{
     const t=i/63*3,k=min(2,Math.floor(t)),a=scale[k],b=scale[k+1],u=t-k;
     return 'rgb('+a.map((n,j)=>round(n+(b[j]-n)*u)).join(',')+')';
   }));
 };
 window.creation=function(canvas){
   const g=canvas.getContext('2d',{alpha:true});
   if(!g)throw Error('Canvas unavailable');
   const calm=window.matchMedia?.('(prefers-reduced-motion: reduce)');
   let W=0,H=0,S=1,points=[],last=null,yaw=0,pitch=0,ink=[],theme=null,waves=[];
   let pointer={x:0,y:0,vx:0,vy:0,power:0,on:false};
   function resize(w,h){
     W=canvas.width=w;H=canvas.height=h;S=min(w/4.28,h/3.42);
     points=[];waves=[];last=null;
     pointer={x:0,y:0,vx:0,vy:0,power:0,on:false};
     const small=(canvas.clientWidth||w)<450;
     for(let layer=0;layer<2;layer++){
       const cols=layer?(small?37:49):(small?43:57),rows=layer?(small?15:19):(small?19:25);
       for(let j=0;j<rows;j++){
        let previous=null;
        for(let i=0;i<cols;i++){
         const u=i/(cols-1)*2-1,edge=j/(rows-1)*2-1,r=seed(i,j,layer);
         const taper=(layer?.49:.62)+(layer?.51:.38)*sin((u+1)*PI*.5),v=edge*taper;
         // Material rhythms follow coherent warps, not randomized stickers.
         const band=j%7,kind=band===0||band===5?1:band===1?3:band===3||r>.94?2:0;
         const p={u,v,edge,r,kind,i,j,layer,dx:0,dy:0,h:0,vx:0,vy:0,vh:0,thread:j%7===0?previous:null};
         points.push(p);previous=p;
        }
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
     const reach=S*.70,reach2=reach*reach,xc=W*.48,yc=H*.47,far=5.9;
     const friction=exp(-.31*step),wind=t*.46;
     waves=waves.filter(w=>t>=w.t&&t-w.t<1.8);
     g.clearRect(0,0,W,H);
     for(const p of points){
       const {u,v,layer,r}=p;
       // A genuinely time-dependent surface in three dimensions: large
       // travelling waves, an opposing cross-wave and a slowly twisting fall.
       // Two offset curtains carry independent phase fronts, curved transversely
       // and rotated asymmetrically so they neither form a symbol nor a flat mesh.
       const a=3.0*u+1.25*v+wind+layer*1.17,b=3.7*v-1.6*u-t*.40+layer*1.6,c=5.5*u+2.8*v+t*.31,d=2.25*u-t*.29+layer*.8;
       const sa=sin(a),sb=sin(b),sc=sin(c),sd=sin(d);
       const angle=layer?-.53:.22,ca0=cos(angle),sa0=sin(angle);
       const L=1.65*u+.08*sin(2.45*v+t*.24)*(1-u*u),Q=.89*v+.22*sin(2.6*u+t*.29+layer*1.1)+layer*.09;
       const X=L*ca0+Q*sa0,Z=Q*ca0-L*sa0;
       let y=.42*sa+.24*sb+.105*sc+.30*v*sd-layer*.34;
       const du=1.26*cos(a)-.384*cos(b)+.5775*cos(c)+.675*v*cos(d);
       const dv=.525*cos(a)+.888*cos(b)+.294*cos(c)+.30*sd;
       const pitchU=1.65*cos(yaw+angle);
       const nx=-du/1.65,nz=-dv/.89,normal=1/sqrt(nx*nx+nz*nz+1);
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
           const q=ease(1-rr/reach)*pointer.power;
           // A local rotation vanishes at the exact center, rather than creating
           // a repulsion ring. Drag velocity
           // advects the textile, and local uplift modifies actual depth.
           tx+=(dx*.075-dy*.39)*q+pointer.vx*.043*q;
           ty+=(dy*.075+dx*.39)*q+pointer.vy*.043*q;
           th+=(layer?.066:.11)*q;heat+=q*.56;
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
       const edge=1-ease((max(abs(u),abs(p.edge))-.83)/.22)*.72;
       const near=clamp(.5+depth*.23);
       const glint=.5+.5*sin(3.1*u-1.6*v+t*.57),sheen=spec*spec*spec,grain=.5+.5*sin(8.4*v-1.6*u+t*.52);
       const shade=clamp(.13+.38*diffuse+.20*near+.13*glint+.14*sheen+.14*heat);
       p.color=round(shade*63);p.family=(!layer&&p.kind===2&&p.r>.86&&grain>.54)?3:layer?(p.j%8<6?1:0):(p.j%11<4?0:2);
       p.alpha=clamp(edge*(layer?(dark?.25+.33*near:.22+.29*near):(dark?.43+.41*diffuse+.12*near:.41+.37*diffuse+.14*near))+.13*heat);
       p.radius=S*(layer?.0098:.0142)*persp*(.74+.51*diffuse+.29*near+.24*heat+(r>.94?.17:0));
       p.angle=Math.atan2(-du*cp-1.65*sin(yaw+(layer?-.53:.22))*sp,pitchU);
       if(p.kind===3)p.alpha*=.78;
       p.grain=grain;
       p.radius=max(.45,p.radius);p.energy=heat;
     }
     points.sort((a,b)=>a.depth-b.depth);
     // Intermittent silk between the shuttles follows the actual projected
     // warps. Each segment stops at its beads and fades if a gesture strains it.
     if(g.stroke&&g.moveTo&&g.lineTo){
       for(let layer=1;layer>=0;layer--){
         g.strokeStyle=ink[layer?1:2][37];g.lineWidth=max(.40,S*.004);
         g.globalAlpha=dark?(layer?.10:.19):(layer?.09:.17);
         g.beginPath();
         for(const p of points){
           const a=p.thread;
           if(!a||p.layer!==layer||p.alpha<.33||a.alpha<.33)continue;
           const dx=p.x-a.x,dy=p.y-a.y,d=hypot(dx,dy);
           if(d<S*.019||d>S*.143)continue;
           const start=min(.42,a.radius*.92/d),end=min(.42,p.radius*.92/d);
           g.moveTo(a.x+dx*start,a.y+dy*start);g.lineTo(p.x-dx*end,p.y-dy*end);
         }
         g.stroke();
       }
     }
     for(const p of points){
       const r=p.radius;
       if(p.x+r*2<0||p.y+r*2<0||p.x-r*2>W||p.y-r*2>H)continue;
       g.fillStyle=ink[p.family][p.color];
       if(!p.layer&&p.r>.86&&p.energy>.17&&r>1.15){
         const dx=clamp(p.vx*1.4,-r*2.3,r*2.3),dy=clamp(p.vy*1.4-p.vh*S*.65,-r*2.3,r*2.3);
         if(abs(dx)+abs(dy)>r*.65){
           g.globalAlpha=p.alpha*.13*clamp(p.energy/.42);g.beginPath();
           g.arc(p.x-dx,p.y-dy,max(.42,r*.36),0,2*PI);g.fill();
         }
       }
       g.globalAlpha=p.alpha;g.beginPath();
       const angle=p.angle,cs=cos(angle),sn=sin(angle);
       let length=r;
       if(p.kind===1&&g.ellipse){
         length=r*(1.40+.68*p.grain);g.ellipse(p.x,p.y,length,r*(.34+.17*p.grain),angle,0,2*PI);
       }else if(p.kind===2&&g.lineTo){
         length=r*(1.19+.32*p.grain);
         const w=r*(.76+.11*p.grain),ax=cs*length,ay=sn*length,bx=-sn*w,by=cs*w;
         // Six-sided cut grain aligned to the projected local tangent.
         g.moveTo(p.x+ax,p.y+ay);
         g.lineTo(p.x+ax*.39+bx,p.y+ay*.39+by);
         g.lineTo(p.x-ax*.39+bx,p.y-ay*.39+by);
         g.lineTo(p.x-ax,p.y-ay);
         g.lineTo(p.x-ax*.39-bx,p.y-ay*.39-by);
         g.lineTo(p.x+ax*.39-bx,p.y+ay*.39-by);g.closePath?.();
       }else if(p.kind===3){length=r*(.40+.19*p.grain);g.arc(p.x,p.y,length,0,2*PI)}
       else if(g.ellipse){length=r*(.84+.24*p.grain);g.ellipse(p.x,p.y,length,r*(.59+.30*p.grain),angle+.72,0,2*PI)}
       else g.arc(p.x,p.y,r,0,2*PI);
       g.fill();
       // A small light facet lives only on polished grains at the bright crests.
       if(!p.layer&&r>2.0&&p.color>46&&p.r>.58&&p.kind!==3){
         g.fillStyle=dark?'#edf7ff':'#f8fcff';g.globalAlpha=p.alpha*(p.kind===2?.55:.38);
         g.beginPath();
         if(p.kind===2&&g.lineTo){
           g.moveTo(p.x+cs*length*.80,p.y+sn*length*.80);
           g.lineTo(p.x+cs*length*.31+sn*r*.66,p.y+sn*length*.31-cs*r*.66);
           g.lineTo(p.x-cs*length*.35+sn*r*.66,p.y-sn*length*.35-cs*r*.66);g.lineTo(p.x,p.y);g.closePath?.();
         }else if(p.kind===1&&g.ellipse)g.ellipse(p.x-sn*r*.12,p.y+cs*r*.12,length*.48,max(.30,r*.13),angle,0,2*PI);
         else g.arc(p.x-r*.25,p.y-r*.24,max(.37,r*.24),0,2*PI);
         g.fill();
       }
     }
     g.globalAlpha=1;
   }
   return {resize,draw,burst};
 };
})();
