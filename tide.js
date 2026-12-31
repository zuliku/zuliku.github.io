/* Interwoven toroidal orbit. An indexed surface of independent light cells. */
(() => {
 'use strict';
 const {cos,sin,hypot,max,min,floor,pow,atan2}=Math,tau=2*Math.PI;
 const clamp=x=>min(1,max(0,x)),smooth=x=>(x=clamp(x),x*x*(3-2*x));
 const mix=(a,b,f)=>a+(b-a)*f;
 const small=[['#171a22','#373b48','#637079','#abb2b9'],['#ac270a','#f14810','#ff7436','#ffb35e']];
 const dim=[['#62717c','#a2b0bc','#e1ebf1','#fffdf7'],['#dc350b','#ff601f','#ff9459','#ffefc3']];
 const palette=mode=>(mode?dim:small).flatMap(r=>Array.from({length:28},(_,i)=>{
    const f=i/27*2.9999,id=floor(f),read=(c,p)=>parseInt(c.substring(p,p+2),16);
    return 'rgb('+[1,3,5].map(k=>Math.round(mix(read(r[id],k),read(r[id+1],k),f-id))).join(',')+')'
 }));
 const colors=[palette(false),palette(true)];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const sub=(a,b)=>a.map((n,i)=>n-b[i]);
 const norm=a=>{const d=hypot(...a)||1;return a.map(x=>x/d)};
 function point(t){
    const f=2+.99*cos(3*t);
    return [f*cos(t*2),f*sin(t*2),1.19*sin(3*t)];
 }
 window.orbit=function orbit(canvas){
   const g=canvas.getContext('2d');
   if(!g)return null;
   const buckets=Array.from({length:56*7},()=>[]);
   let W,H,a,b,root,dx,dy,longs,rings,space,active=0,px=0,py=0,vx=0,vy=0,tPrev=0;
   let burstTime=-10,bx=0,by=0;
   const trail=[];
   function resize(w,h){
     W=canvas.width=w;H=canvas.height=h;
     // Pixel ratio sharpens the canvas, but should not multiply its independent cells on small touchscreens.
     const logical=canvas.clientWidth||w/(window.devicePixelRatio||1);
     longs=logical>470?402:315;rings=logical>470?54:42;
     a=Array.from({length:longs},(_,i)=>{
       const u=tau*i/longs,center=point(u),tan=norm(sub(point(u+.001),point(u-.001)));
       const left=norm(cross(tan,[0,0,1])),up=norm(cross(left,tan));
       return {center,tan,left,up,u};
     });
     b=Array.from({length:rings},(_,j)=>[sin(tau*j/rings),cos(tau*j/rings)]);
     dx=new Float32Array(longs*rings);dy=new Float32Array(longs*rings);
     space=Float32Array.from({length:longs*rings*4});
     root=min(w*.146,h*.146);
   }
   function burst(t,x,y){burstTime=t;bx=x;by=y}
   function draw(t,mx=-1000,my=-1000,dark=false){
     if(!W||!H)return;
     const dt=min(2.3,max(.15,(t-tPrev)*60));tPrev=t;
     const hot=mx>=0&&my>=0&&mx<=W&&my<=H;
     if(hot){
       const last=trail[trail.length-1];
       if(!last||hypot(last[0]-mx,last[1]-my)>root*.14)trail.push([mx,my,t]);
     }
     while(trail.length&&(trail.length>6||t-trail[0][2]>.62))trail.shift();
     const smoothAmt=1-pow(.905,dt);
     px+=((hot?clamp(mx/W)*2-1:0)-px)*smoothAmt;
     py+=((hot?clamp(my/H)*2-1:0)-py)*smoothAmt;
     active+=((hot?1:0)-active)*smoothAmt;
     const ax=-.52+.145*cos(.65*t)-py*.21,ay=-.24+.125*sin(.5*t)+px*.38,az=.35+.18*sin(.28*t);
     const cx=cos(ax),sx=sin(ax),cy=cos(ay),sy=sin(ay),cz=cos(az),sz=sin(az);
     function turn(X,Y,Z){
       const y=Y*cx-Z*sx,z=Y*sx+Z*cx,x=X*cy+z*sy;
       return [x*cz-y*sz,x*sz+y*cz,z*cy-X*sy]
     }
     const ux=turn(1,0,0),uy=turn(0,1,0),uz=turn(0,0,1);
     const d=t-burstTime,focus=d>=0&&d<1.35,reach=root*1.33,limit=reach*reach;
     let lowX=Infinity,highX=-Infinity,lowY=Infinity,highY=-Infinity;
     for(let i=0;i<longs;i++){
       const {center,left,up,u}=a[i],q=i*rings;
       const phase=t*.49+u*3.0,rotate=.27*sin(u*3+.42*t)+t*.215;
       const v1=cos(rotate),v2=sin(rotate);
       const power=.675+.07*sin(phase)+.042*cos(7*u-t);
       const bend=.11*sin(phase*.84+sin(t*.42));
       const tick=cos(u*3-t*.72),stripe=cos(2*u+.44*t);
       for(let j=0;j<rings;j++){
         const id=q+j,col=b[j],c=col[0]*v1+col[1]*v2,s=col[1]*v1-col[0]*v2;
         const nx=left[0]*c+up[0]*s,ny=left[1]*c+up[1]*s,nz=left[2]*c+up[2]*s;
         const zx=nx*ux[2]+ny*uy[2]+nz*uz[2];
         if(zx<-.075){space[id*4+2]=0;continue}
         const X=center[0]+nx*power,Y=center[1]+ny*power,Z=center[2]+nz*power+bend;
         const z=X*ux[2]+Y*uy[2]+Z*uz[2];
         const dist=10.6/(10.6-z);
         const x=(X*ux[0]+Y*uy[0]+Z*uz[0])*dist,y=(X*ux[1]+Y*uy[1]+Z*uz[1])*dist;
         lowX=min(x,lowX);highX=max(x,highX);lowY=min(y,lowY);highY=max(y,highY);
         const L=-.37*(nx*ux[0]+ny*uy[0]+nz*uz[0])-.64*(nx*ux[1]+ny*uy[1]+nz*uz[1])+.51*zx;
         const value=.29+.38*L+.122*z+.057*tick;
         const band=cos(u*2-.3*t+.47*s+.31*tick);
         const warm=band<-.1||j%rings===0||j===rings-1;
         const radius=(.017+.012*clamp(zx)+.006*clamp(-L+.36))*dist*(402/longs)*(.86+.16*(cos(3*u)+1));
         space[id*4]=x;space[id*4+1]=y;space[id*4+2]=radius;
         space[id*4+3]=(warm?28:0)+floor(clamp(value+.065*stripe)*27);
       }
     }
     const scale=min(W*.911/(highX-lowX),H*.92/(highY-lowY));
     const midX=W*.506-(highX+lowX)*.5*scale,midY=H*(.5+.014*sin(t*.85))-(highY+lowY)*.5*scale;
     g.clearRect(0,0,W,H);
     const pad=root*.1,blend=1-pow(.735,dt);
     for(let i=0;i<space.length;i+=4){
       const size=space[i+2];if(!size)continue;
       const ox=midX+space[i]*scale,oy=midY+space[i+1]*scale,id=i/4;
       let padX=0,padY=0,col=space[i+3],zoom=1;
       const x=ox-mx,y=oy-my,d2=x*x+y*y;
       if(hot&&d2<limit){
         const f=1-d2/limit,a=atan2(y,x)+f*.29;
         const radius=Math.sqrt(d2+reach*reach*.25*f*f);
         padX=cos(a)*radius-x;padY=sin(a)*radius-y;
         zoom=1+f*.23;
         col=28+floor((.36+.54*f)*27);
       }
       for(let z=0;z<trail.length;z++){
         const item=trail[z],x=ox-item[0],y=oy-item[1],k=x*x+y*y;
         if(k>limit*.92)continue;
         const man=(t-item[2])/.62,force=(1-k/limit)*Math.sin(man*Math.PI)*.035;
         padX-=y*force;padY+=x*force;
       }
       if(focus){
         const ex=ox-bx,ey=oy-by,len=hypot(ex,ey)||1;
         const pulse=clamp(1-Math.abs(len-d*W*1.03)/(W*.119))*(1-d/1.35);
         padX+=ex/len*pulse*root*.61;padY+=ey/len*pulse*root*.61;
         if(pulse>.06){col=28+floor(14+13*pulse);zoom=1+.45*pulse}
       }
       dx[id]+=(padX-dx[id])*blend;dy[id]+=(padY-dy[id])*blend;
       const X=ox+dx[id],Y=oy+dy[id],r=size*zoom*scale;
       const layer=min(6,floor(r/(scale*.055)*7));
       buckets[layer*56+col].push(X,Y,r);
     }
     const shades=colors[+!!dark];
     for(let j=0;j<buckets.length;j++){
       const list=buckets[j];if(list.length===0)continue;
       g.fillStyle=shades[j%56];g.beginPath();
       for(let i=0;i<list.length;i+=3){const x=list[i],y=list[i+1],r=list[i+2];g.moveTo(x+r,y);g.arc(x,y,r,0,tau)}
       g.fill();list.length=0;
     }
   }
   return {draw,resize,burst};
 };
})();

/* A live, halftone window onto the harbor. All measurements are backing pixels. */
(() => {
  'use strict';
  const {abs,sin,cos,sqrt,max,min,round,ceil,floor,PI}=Math, tau=2*PI;
  const clamp=x=>min(1,max(0,x));
  const smooth=x=>(x=clamp(x),x*x*(3-2*x));
  const union=(a,b,r=.18)=>max(a,b)+max(0,r-abs(a-b))**2/(4*r);
  const colors=[
    ['#185699','#338bcc','#72bbdc','#154e74','#158893','#16788a','#69b9b8','#e98647','#e3b168','#465f8a','#a1cfe8','#83b6c5','#fffced','#a4edf4'],
    ['#76aff3','#409cfc','#9cdbff','#87c8f6','#56e3df','#48b6ce','#a5f0e9','#ff884d','#ffd593','#b8ceef','#9cc9f2','#85c8dd','#fffced','#a4edf4']
  ];
  // Dimensional profile of the cloud, clock tower, bridge and foreground.
  function relief(u,v){
    const island=(a,b,c,d)=>1-sqrt(((u-a)/c)**2+((v-b)/d)**2);
    let f=union(island(.457,.556,.433,.302),island(.249,.402,.229,.247));
    f=union(f,island(.624,.348,.309,.329));
    f=union(f,island(.743,.647,.193,.334));
    f=union(f,island(.345,.624,.201,.277));
    f+=.029*sin(u*22+v*4)+.031*sin(u*8-v*11)+.009*cos(38*u+v*29);
    f=union(f,island(.787,.763,.131,.201));
    const fadeY=.158+.064*cos(u*17+.4)+.031*sin(u*28);
    const extent=min(u/.113,(1-u)/.097,v/fadeY,(1-v)/.111);
    return smooth((f+.127)/.538)*smooth(extent);
  }
  window.coast=function coast(canvas,source){
    const g=canvas.getContext('2d',{alpha:true});
    const mask=document.createElement('canvas'),mat=mask.getContext('2d',{alpha:true});
    let W,H,w,h,left,top,unit,gap,nx,ny,scatter,catchment,bands,profile;
    const spray=document.createElement('canvas'),brush=spray.getContext('2d',{alpha:true,willReadFrequently:true});
    if(!g||!mat||!brush)return {resize(){},draw(){},burst(){}};
    let image,pixels,scale,stride,limit;
    const tints=colors.map(set=>set.map(color=>{
      const rgb=parseInt(color.slice(1),16);
      return (rgb>>16)|(rgb&65280)|((rgb&255)<<16);
    }));
    let palette=tints[0];
    let seed=7028;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const point=(ctx,x,y,r)=>{ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,tau)};
    // The static aperture is built only on resize. Each frame needs one scene
    // blit and one alpha composite, irrespective of the scene's animation.
    function resize(width,height){
      width=max(1,round(width));height=max(1,round(height));
      if(W===width&&H===height)return;
      canvas.width=mask.width=W=width;canvas.height=mask.height=H=height;
      scale=min(1,1100/W,880/H);
      stride=spray.width=max(1,round(W*scale));limit=spray.height=max(1,round(H*scale));
      image=brush.createImageData(stride,limit);pixels=new Uint32Array(image.data.buffer);
      w=min(W*.973,H*1.58);
      h=w*9/16;
      left=(W-w)/2;top=(H-h)/2+.006*H;unit=w/710;
      const logical=canvas.clientWidth||W/(window.devicePixelRatio||1);
      const across=min(149,max(95,logical*.139+44));
      gap=w/across;nx=round(w/gap);ny=round(h/gap);
      seed=7028;
      profile=new Float32Array((nx+1)*(ny+1));
      scatter=[];catchment=[];bands=[];
      mat.fillStyle='#000';mat.beginPath();
      for(let row=0;row<=ny;row++){
        const v=row/ny,y=top+h*v;
        let band=-1;
        for(let col=0;col<=nx;col++){
          const u=col/nx,x=left+w*u;
          const amount=profile[col*(ny+1)+row]=relief(u,v);
          if(amount>.998&&band<0)band=x;
          if(band>=0&&(amount<=.998||col===nx)){
            mat.rect(band-gap*.515,y-gap*.515,x-band+gap*.03,gap*1.03);band=-1;
          }
          if(amount<.025)continue;
          const tint=(v<.36?(u>.74?9:1):v>.57?(u>.47?5:3):u<.32?8:4);
          const d=gap*(.028+.755*amount);
          if(amount<=.998)point(mat,x,y,d);
          catchment.push({x,y,d,tint,i:rand()});
          if(amount>.05&&amount<.83&&rand()<.117){
            const angle=Math.atan2(v-.5,u-.5)+(rand()-.5)*1.35;
            const drift=(.017+.097*rand()**1.5)*w;
            const rx=x+cos(angle)*drift,ry=y+sin(angle)*drift;
            if(rx<1||rx>W-1||ry<1||ry>H-1||relief((rx-left)/w,(ry-top)/h)>.06)continue;
            scatter.push({x:rx,y:ry,tint:rand()<.09?7:tint,r:gap*(.11+.24*rand()**2),a:rand()*tau,s:.3+rand()*.57});
          }
        }
      }
      mat.fill();
      // Sample and smooth the contour. The ribbons share that contour but
      // travel in opposite directions, like wind above a returning tide.
      const hi=[],lo=[];
      for(let i=0;i<=nx;i++){
        const begin=i*(ny+1);
        let j=0,k=ny;
        while(j<ny&&profile[begin+j]<.49)j++;
        while(k>0&&profile[begin+k]<.49)k--;
        hi[i]=j===ny?NaN:top+j*h/ny;
        lo[i]=k===0?NaN:top+k*h/ny;
      }
      const filter=(line,x,level)=>{
        let y=0,n=0;
        for(let j=max(0,x-15);j<=min(nx,x+15);j++){
          if(isNaN(line[j]))continue;
          const amount=(16-abs(x-j))**2;
          n+=amount;y+=line[j]*amount;
        }
        return n?y/n:top+h*level;
      };
      const columns=round(W/(gap*1.218));
      for(let col=0;col<=columns;col++){
        const p=col/columns,x=p*W,key=min(nx,max(0,round((x-left)*nx/w)));
        const side=1-smooth(min(p,1-p)*5.6);
        const upper=filter(hi,key,.39)-side*h*.167;
        const lower=filter(lo,key,.55)+side*h*.116;
        bands.push({p,x,upper,lower,alpha:smooth(min(p,1-p)*7.4)});
      }
    }
    // Stamp subpixel discs into a shared RGBA buffer. The animated fringe
    // needs one upload per frame, with no paths or bitmap calls per dot.
    function push(tint,x,y,r,opacity=1){
      if(r<.295*unit||x-r<0||y-r<0||x+r>W||y+r>H)return;
      x=x*scale-.5;y=y*scale-.5;r*=scale;
      const rgb=palette[tint],alpha=(tint===7?210:tint>=10?190:220)*opacity;
      const ra=r+.433,s2=ra*ra,d=alpha/(r*1.732+.0001);
      const left=max(0,ceil(x-ra)),right=min(stride-1,floor(x+ra));
      const hi=max(0,ceil(y-ra)),lo=min(limit-1,floor(y+ra));
      for(let i=hi;i<=lo;i++){
        const base=i*stride,b=s2-(i-y)*(i-y);
        for(let j=left;j<=right;j++){
          const a=min(alpha,(b-(j-x)*(j-x))*d);
          if(a>(pixels[base+j]>>>24))pixels[base+j]=rgb|(a<<24);
        }
      }
    }
    let mx,my,power;
    let onset=-100,originX=.5,originY=.5,waterX,waterY,reach=0,amplitude=0;
    // One outward-moving wavefront. A second tap seeds a fresh ripple, without
    // accumulating timers or allocating an animation loop.
    function burst(t,x,y){
      if(!w||x<0||y<0||x>W||y>H)return;
      originX=x/W;originY=y/H;onset=t;
    }
    function wavefront(t){
      const u=(t-onset)/1.08;
      amplitude=0;
      if(u<0||u>=1)return;
      waterX=originX*W;waterY=originY*H;
      reach=w*(.011+.181*(1-(1-u)**2.3));
      amplitude=smooth(u*14)*(1-smooth((u-.18)/.82));
      const width=gap*(.16+.135*amplitude);
      for(let i=0;i<78;i++){
        const angle=tau*i/78;
        const a=cos(angle),b=sin(angle);
        const radius=reach+sin(angle*5+u*7)*unit*1.38+cos(angle*7-u*4)*unit;
        const x=waterX+a*radius,y=waterY+b*radius;
        const center=relief((x-left)/w,(y-top)/h)>.42;
        const size=width*(.79+.19*cos(3*angle-u*3.1)+.16*sin(11*angle+u));
        const tint=center?(i%4===0?13:12):i%3===0?1:4;
        push(tint,x,y,size,amplitude);
        if(i%3===0){
          const tail=unit*(4+8*u)*(1.2+.5*cos(i*11.5));
          push(tint,x-tail*a,y-tail*b,size*.73,amplitude*.59);
        }
      }
    }
    function repel(x,y,r,tint){
      if(amplitude){
        const a=x-waterX,b=y-waterY,d=sqrt(a*a+b*b);
        const hit=1-abs(d-reach)/(.05*w);
        if(hit>0){
          const drift=amplitude*smooth(hit)*gap*1.72/(d+.01);
          x+=a*drift;y+=b*drift;r*=1+.23*hit*amplitude;
        }
      }
      const a=x-mx,b=y-my;
      if(abs(a)<power&&abs(b)<power){
        const far=sqrt(a*a+b*b),force=power*.328*(1-smooth(far/power))/(far+.015*power);
        x+=a*force;y+=b*force;
      }
      push(tint,x,y,r);
    }
    function waves(t){
      for(const q of bands){
        const {x,p,upper,lower,alpha}=q;
        const tilt=sin(p*12-t*.47),wind=cos(p*16+t*.53);
        const swell=sin(p*10.1+t*.46);
        for(let layer=0;layer<2;layer++){
          const sign=layer?1:-1;
          const drift=layer ? wind : tilt;
          const breadth=layer ? .97+.2*swell : 1.19-.29*wind;
          const edge=layer?lower:upper;
          const base=edge+sign*gap*(1.75+drift*2.15+1.92*swell);
          const bend=(layer?tilt:wind)*.18;
          const strength=(layer ? .88 : .97)*alpha;
          const energy=(.178+.182*smooth(.37+.54*drift+.21*wind))*(layer?1.045:.91);
          for(let i=-1;i<=12;i++){
            const y=base+sign*(i*gap*breadth+gap*bend*(i*i/15-1.1*i));
            if(y<=2||y>=H-2)continue;
            const sx=x+i*bend*gap;
            const col=round((sx-left)*nx/w),row=round((y-top)*ny/h);
            const outer=col<0||col>nx||row<0||row>ny?1:1-smooth(profile[col*(ny+1)+row]*2.5);
            if(!outer)continue;
            const volume=.36+.64*smooth(1-abs(i-3)*.096);
            const factor=volume*strength*outer*smooth(min(y,H-y)/(gap*8));
            const radius=gap*factor*energy*(1-smooth((i-7)/6));
            if(radius<.32*unit)continue;
            const color=layer?(i===3?5:i<6?6:11):(i===3?0:i<6?1:10);
            repel(sx,y,radius,color);
          }
        }
      }
    }
    function loosen(t){
      if(mx<0||my<0||mx>W||my>H)return;
      const vis=relief((mx-left)/w,(my-top)/h);
      const erase=g.createRadialGradient(mx,my,0,mx,my,power);
      const peak=.18+.79*(1-vis);
      erase.addColorStop(0,'rgba(0,0,0,'+peak+')');erase.addColorStop(.74,'rgba(0,0,0,'+(peak*.29)+')');erase.addColorStop(1,'rgba(0,0,0,0)');
      g.globalCompositeOperation='destination-out';g.fillStyle=erase;g.fillRect(mx-power,my-power,power*2,power*2);
      g.globalCompositeOperation='source-over';
      for(const p of catchment){
        if(p.y<my-power)continue;
        if(p.y>my+power)break;
        const a=p.x-mx,b=p.y-my;
        if(abs(a)>power||abs(b)>power)continue;
        const d=sqrt(a*a+b*b);
        if(d>power)continue;
        const k=1-d/power;
        const r=p.d*(.36+.5*p.i)*k*(1-.32*vis);
        repel(p.x+gap*sin(t*2+p.i*7)*k,p.y+gap*cos(t+p.i*8)*k,r,p.i>.85?8:p.tint);
      }
    }
    function draw(t,pointerX=-1000,pointerY=-1000,dark=false){
      if(!w||!source.width||!source.height)return;
      palette=tints[dark?1:0];
      pixels.fill(0);
      mx=pointerX;my=pointerY;power=.143*w;
      g.clearRect(0,0,W,H);
      g.imageSmoothingEnabled=true;g.imageSmoothingQuality='low';
      g.drawImage(source,left,top,w,h);
      g.globalCompositeOperation='destination-in';g.drawImage(mask,0,0);
      g.globalCompositeOperation='source-over';
      wavefront(t);
      loosen(t);
      waves(t);
      for(const p of scatter){
        const a=t*p.s+p.a;
        const x=p.x+7*unit*cos(a),y=p.y+4*unit*sin(a*1.07);
        const fade=smooth(min(x,y,W-x,H-y)/(unit*41));
        repel(x,y,p.r*(.85+.25*cos(a))*fade,p.tint);
      }
      brush.putImageData(image,0,0);
      g.drawImage(spray,0,0,W,H);
    }
    return {resize,draw,burst};
  };
})();

/* Connect the white gallery and night board with a continuous halftone edge.
   Only redraw it while scrolling; it has no free-running clock. */
(() => {
 'use strict';
 const limit=x=>Math.min(1,Math.max(0,x));
 const smooth=x=>(x=limit(x),x*x*(3-2*x));
 function shore(canvas){
  const g=canvas?.getContext('2d',{alpha:true});
  if(!g)return;
  let w=0,h=0,rows=0,cols=0,pitch=0,scale=1,last=-1,queued=0,enabled=false,still=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const colors=['#101217','#1559de','#75ccff','#2683ff'];
  const layers=Array.from(colors,()=>[]);
  const sin=Math.sin,cos=Math.cos;
  function paint(s){
   g.clearRect(0,0,w,h);
   const night=document.documentElement.dataset.light==='off';
   const delta=night?.7:1;
   const n=Math.max(1,rows);
   for(let i=0;i<=cols;i++){
     const x=i*pitch,u=x/w;
     const crest=.46+delta*(.123*sin(u*7.4+s*3.4)+.051*cos(u*16.2-s*4.8)+.038*sin(u*4.2-s*1.5));
     for(let j=0;j<=n;j++){
      const y=j*pitch;
      const a=((i*17+j*107+47*i*j)%127)/127;
      const level=y/h-crest+(a-.5)*.063;
      const area=smooth((level+.23)/.514);
      const active=a>.938&&level<.01;
      if(night&&level<.14){
        const k=smooth((level+.26)/.28)*smooth((.17-level)/.24);
        if((i+j)%3===0&&k>.04)layers[a>.96?2:1].push(x,y,pitch*k*(.052+a*.126));
      }
      const r=pitch*Math.min(.81,Math.sqrt(area)*(.42+.39*area));
      if(r>.19)layers[active?1+(i%3):0].push(x,y,r);
      else if(!night&&a>.926&&level>-.4&&y>pitch&&j%3)layers[2].push(x,y,pitch*.08);
     }
   }
   for(let k=0;k<layers.length;k++){
    const points=layers[k];g.beginPath();g.fillStyle=colors[k];
    for(let i=0;i<points.length;i+=3){
      const x=points[i],y=points[i+1],r=points[i+2];
      g.moveTo(x+r,y);g.arc(x,y,r,0,Math.PI*2);
    }
    g.fill();points.length=0;
   }
  }
  function tick(){
   queued=0;
   const p=reduced.matches||still?.45:limit((innerHeight-canvas.getBoundingClientRect().top)/(innerHeight+h));
   if(Math.abs(p-last)>.002&&w&&h){paint(p);last=p}
  }
  function request(){if(enabled&&!queued&&!still&&!document.hidden&&!reduced.matches)queued=requestAnimationFrame(tick)}
  function measure(){
   w=canvas.clientWidth;h=canvas.clientHeight;
   if(!w||!h)return;
   scale=Math.min(2,devicePixelRatio||1);
   canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
   g.setTransform(scale,0,0,scale,0,0);
   pitch=Math.min(15,Math.max(7.7,w/116));
   cols=Math.ceil(w/pitch);rows=Math.ceil(h/pitch);
   last=-1;tick();
  }
  function refresh(){last=-1;tick()}
  if('ResizeObserver' in window)new ResizeObserver(measure).observe(canvas);
  else window.addEventListener('resize',measure);
  if('IntersectionObserver' in window)new IntersectionObserver(v=>{enabled=v.at(-1).isIntersecting;request()},{rootMargin:'100px'}).observe(canvas);
  else enabled=true;
  window.addEventListener('scroll',request,{passive:true});
  window.addEventListener('daylight',refresh);
  reduced.addEventListener?.('change',refresh);
  measure();
  return {suspend(yes){still=yes;if(!yes)request()},paint};
 }
 window.drawShore=shore;
})();
