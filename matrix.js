/* A regular field braided by two currents. Displaced cells claim nearby half-grid slots. */
(() => {
 'use strict';
 const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
 const smooth=n=>(n=clamp(n),n*n*(3-2*n));
 const tau=Math.PI*2;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const schemes=[[35,113,250],[248,89,31],[8,152,161]];
 function meter(root,surface,finish=false){
  if(!surface)return;
  const ctx=surface.getContext('2d',{alpha:true});
  if(!ctx)return;
  const mouse={x:0,y:0,on:false,touch:0},trail=[];
  const spots=[],pools=Array.from({length:64},()=>[]),order=[0,-1,1];
  let raster,packed,rgb=new Uint32Array(64),opacity=new Float32Array(64);
  let width=0,height=0,gap=12,cols=0,rows=0,pixel=1,originX=0,originY=0;
  let counter=0,running=false,moving=0,request=0,last=0,epoch=0,target=0,tint=schemes[0].slice(),signal,renderCost=0;
  let isDark,occupied,hashStride,center,detached=false;
  function palette(){
    isDark=finish||document.documentElement.dataset.light==='off';
    const start=isDark?[125,160,218]:[92,126,166];
    signal=Array.from({length:64},(_,k)=>{
      const a=k/63,amt=smooth((a-.14)/.5);
      const channel=start.map((c,j)=>Math.round(clamp(c+(tint[j]+(isDark?9:0)-c)*amt,0,255)));
      const alpha=clamp(.075+a*(isDark?.90:.84));
      rgb[k]=channel[0]+(channel[1]<<8)+(channel[2]<<16);
      opacity[k]=Math.round(alpha*255);
      return 'rgba('+channel.join(',')+','+alpha.toFixed(2)+')';
    });
  }
  function resize(){
   width=root.clientWidth;height=root.clientHeight;
   if(!width||!height)return;
   pixel=Math.min(devicePixelRatio||1,width<650?1.7:1.6,Math.sqrt(2500000/(width*height)));
   surface.width=Math.round(width*pixel);surface.height=Math.round(height*pixel);
   ctx.setTransform(pixel,0,0,pixel,0,0);
   if(ctx.createImageData&&ctx.putImageData&&new Uint8Array(new Uint32Array([1]).buffer)[0]){
     raster=ctx.createImageData(surface.width,surface.height);
     packed=new Uint32Array(raster.data.buffer);
   }
   gap=clamp(width/110,8.8,16);if(finish)gap=clamp(width/126,8,16);
   gap=Math.max(gap,Math.sqrt(width*height/11500));
   cols=Math.ceil(width/gap)+1;rows=Math.ceil(height/gap)+1;
   originX=(width-(cols-1)*gap)/2;originY=(height-(rows-1)*gap)/2;
   hashStride=cols*2+12;occupied=new Uint8Array(hashStride*(rows*2+12));
   const rect=root.getBoundingClientRect(),part=root.querySelector(finish?'.lightbox':'#art')?.getBoundingClientRect();
   center=part?.width?{x:part.left+part.width/2-rect.left,y:part.top+part.height/2-rect.top,w:part.width,h:part.height}:{x:width*.68,y:height*.45,w:width*.55,h:width*.36};
   spots.length=0;
   const zone=root.querySelector(finish?'.bio':'.story')?.getBoundingClientRect();
   const shelf=finish?null:root.querySelector('.selector')?.getBoundingClientRect();
   const left=(zone?.left||0)-rect.left,top=(zone?.top||0)-rect.top;
   const right=left+(zone?.width||0),bottom=top+(zone?.height||0);
   for(let i=0;i<cols;i++){
    const x=originX+i*gap;
    for(let j=0;j<rows;j++){
     const y=originY+j*gap;
     const gutter=zone?smooth((Math.hypot(Math.max(0,left-x,x-right),Math.max(0,top-y,y-bottom))+6)/(gap*8)):1;
     const px=(x-center.x)/center.w,py=(y-center.y)/center.h;
     const a=px+.13*py,b=(py-.15*px)*.86;
     const len=Math.sqrt(a*a+b*b),theta=Math.atan2(b,a);
     const swirl=theta*3.0+len*8;
     const dock=shelf?.top?smooth((Math.max(shelf.top-rect.top-y,shelf.left-rect.left-x,x-shelf.right+rect.left)-1)/(gap*5)):1;
     const clear=finish?.74:smooth((len-.305)/.16);
     const veil=gutter*dock*smooth((y-41)/80)*smooth((height-y)/(height*.19))*clear;
     const phase=((i*61+j*752+19*i*j)%307)/307;
     spots.push({x,y,i,j,vx:0,vy:0,dx:0,dy:0,veil,gutter:gutter*dock*clear,len,theta,swirl,heat:0,phase,
       s:Math.sin(swirl),c:Math.cos(swirl),a:Math.sin(theta*5),b:Math.cos(theta*5),
       m:Math.cos(theta*2),n:Math.sin(theta*2)});
    }
   }
   palette();paint(performance.now(),true);
  }
  // A radial displacement preserves area. A second, denser lattice picks a unique
  // location at the edge of the gap so neighboring lights cannot merge.
  function freeSlot(p,dx,dy){
    const a=Math.round(2*dx/gap),b=Math.round(2*dy/gap);
    const dot=(2*p.j+6+b)*hashStride+2*p.i+6+a;
    for(let j=0;j<3;j++)for(let i=0;i<3;i++){
      const ox=order[i],oy=order[j],index=dot+ox+oy*hashStride;
      if(occupied[index]===0){occupied[index]=1;return [dx*.68+(a+ox)*gap*.16,dy*.68+(b+oy)*gap*.16]}
    }
    return [dx,dy];
  }
  function paint(now,forced=false){
    const dt=clamp((now-last)*.06,.3,2.25);last=now;
    if(mouse.touch&&now>mouse.touch){mouse.touch=0;mouse.on=false}
    const live=mouse.on&&!reduced.matches;
    const elapsed=!reduced.matches?(now-epoch)/1000:0;
    const tight=elapsed>=0&&elapsed<1.1&&epoch>0&&!reduced.matches;
    if(live||tight)moving=40;
    else if(moving>0)moving=Math.max(0,moving-dt);
    const time=reduced.matches?0:now*.00077;
    while(trail.length&&now-trail[0].stamp>360)trail.shift();
    const newTint=schemes[target];
    if(tint.some((n,i)=>Math.abs(n-newTint[i])>1)){
      tint=tint.map((n,i)=>n+(newTint[i]-n)*((reduced.matches||forced)?1:.16*dt));palette();
    }
    const r=clamp(width*.062,53,110),reach=r*2.7,limit=reach*reach;
    if(live)occupied.fill(0);
    const depart=counter%2===1?-1:1;
    if(packed)packed.fill(0);else ctx.clearRect(0,0,width,height);
    const ct=Math.cos(time),st=Math.sin(time),ca=Math.cos(time*1.36),sa=Math.sin(time*1.36);
    const cb=Math.cos(time*.8),sb=Math.sin(time*.8),cc=Math.cos(time*.83),sc=Math.sin(time*.83);
    let q=0;
    for(let col=0;col<cols;col++){
      const x=col*gap+originX;
      const u=x/width;
      const crest=(finish?.54:.71)+.12*Math.sin(u*6.8+time*.72)+.1*Math.cos(u*10.6-time*.45);
      const back=crest+.12*Math.sin(u*9-time*.67);
      const pulse=.65+.35*Math.cos(u*7.8-time*1.3);
      for(let row=0;row<rows;row++){
        const p=spots[q++];if(!p)continue;
        let light=0,shiftX=0,shiftY=0;
        if(p.veil>0){
          const rim=p.len-.456-.06*(p.s*ct+p.c*st)-.028*(p.b*ca+p.a*sa);
          const strip=Math.max(0,1-Math.abs(rim)*6.6);
          const arc=.47+.33*(p.m*cb-p.n*sb)+.17*(p.s*cc-p.c*sc);
          const y=p.y/height,surf=clamp(1-Math.abs(y-crest)*7.6),surf2=clamp(1-Math.abs(y-back)*12);
          const chip=p.phase>.972?Math.max(0,Math.sin(14*p.phase-time*1.4+p.swirl))*.42:0;
          light=(.056+strip*strip*(.118+.36*arc)+pulse*(surf*surf*.29+surf2*surf2*.18)+chip*(.38+surf))*p.veil;
          if(finish)light*=.48;
        }
        if(live||tight){
          const ax=p.x-mouse.x,ay=p.y-mouse.y,d2=ax*ax+ay*ay;
          if(live&&d2<limit){
            const d=Math.sqrt(d2)||.01,u=1-d2/limit;
            const reachOut=Math.sqrt(d2+r*r*u*u),a=Math.atan2(ay,ax)+.075*u*depart;
            [shiftX,shiftY]=freeSlot(p,Math.cos(a)*reachOut-ax,Math.sin(a)*reachOut-ay);
            light=Math.max(light,(.10+.9*u*u)*(.12+.88*p.gutter));
          }
          if(tight){
            const d=Math.sqrt(d2)||1;
            const f=Math.max(0,1-Math.abs(d-elapsed*(width>800?800:515))/(gap*5))*(1-elapsed/1.1);
            shiftX+=ax/d*f*gap*1.8;shiftY+=ay/d*f*gap*1.8;
            light=Math.max(light,Math.min(1,f*1.33)*(.25+.75*p.gutter));
          }
        }
        if(trail.length&&!reduced.matches&&p.gutter>.1){
          for(let k=trail.length-1;k>=0;k--){
            const a=trail[k],x=p.x-a.x,y=p.y-a.y,d2=x*x+y*y;
            if(d2>r*r*2.7)continue;
            const fade=1-(now-a.stamp)/360;
            const e=Math.max(0,1-Math.abs(Math.sqrt(d2)/r-1.15)*2.4)*fade*fade;
            light=Math.max(light,.56*e*p.gutter);break;
          }
        }
        if(!forced&&moving>0&&(shiftX||shiftY||p.dx||p.dy)){
          const decay=Math.pow(.76,dt);
          p.vx=(p.vx+(shiftX-p.dx)*.115*dt)*decay;p.vy=(p.vy+(shiftY-p.dy)*.115*dt)*decay;
          p.dx+=p.vx*dt;p.dy+=p.vy*dt;
          if(Math.abs(p.dx)+Math.abs(p.dy)+Math.abs(p.vx)+Math.abs(p.vy)<.16)p.dx=p.dy=p.vx=p.vy=0;
        }else if(forced||moving<=0){p.dx=p.dy=p.vx=p.vy=0}
        p.heat=forced?light:light+(p.heat-light)*(light>p.heat?.3:.78);
        if(p.heat<.014)continue;
        pools[Math.min(63,Math.floor(p.heat*63))].push(p);
      }
    }
    if(packed){
      const sw=raster.width,sh=raster.height;
      for(let k=0;k<64;k++){
        const group=pools[k];if(!group.length)continue;
        const r=gap*(.075+.215*k/63)*pixel,outer=r+.5,inside=(r-.5)**2,outside=outer**2;
        const color=rgb[k],a=opacity[k],solid=color|(a<<24);
        for(let j=0;j<group.length;j++){
          const p=group[j],cx=(p.x+p.dx)*pixel-.5,cy=(p.y+p.dy)*pixel-.5;
          const l=Math.max(0,Math.ceil(cx-outer)),u=Math.max(0,Math.ceil(cy-outer)),endX=Math.min(sw-1,cx+outer),endY=Math.min(sh-1,cy+outer);
          for(let y=u;y<=endY;y++){
            const yd=(y-cy)*(y-cy),base=y*sw;
            for(let x=l;x<=endX;x++){
              const d=yd+(x-cx)*(x-cx);
              if(d<outside)packed[base+x]=d<inside?solid:color|((a*(outer-Math.sqrt(d)))<<24);
            }
          }
        }
        group.length=0;
      }
      ctx.putImageData(raster,0,0);return;
    }
    for(let k=0;k<64;k++){
      const group=pools[k]; if(!group.length)continue;
      const radius=gap*(.075+.215*k/63);
      ctx.fillStyle=signal[k];ctx.beginPath();
      for(let j=0;j<group.length;j++){
        const p=group[j],cx=p.x+p.dx,cy=p.y+p.dy;
        ctx.moveTo(cx+radius,cy);ctx.arc(cx,cy,radius,0,tau);
      }
      ctx.fill();group.length=0;
    }
  }
  function tick(now){
    request=0;
    if(!running||document.hidden||detached||reduced.matches)return;
    // Keep the background quieter when drawing is expensive, reserving time for the foreground sculpture and input.
    const interval=moving>0?(renderCost>18?48:renderCost>8?31:12):finish?62:48;
    if(now-last>interval){
      const start=performance.now();paint(now);const cost=performance.now()-start;
      renderCost=renderCost?renderCost*.88+cost*.12:cost;
    }
    request=requestAnimationFrame(tick);
  }
  function cycle(){
    if(request)cancelAnimationFrame(request);request=0;
    if(!running||document.hidden||detached)return;
    if(reduced.matches){paint(performance.now(),true);return}
    request=requestAnimationFrame(tick);
  }
  function point(e){
    if(reduced.matches||!running||detached||e.pointerType==='touch'&&e.type==='pointermove')return;
    const b=root.getBoundingClientRect();
    const a=trail.at(-1);
    if(mouse.on&&(!a||Math.hypot(a.x-mouse.x,a.y-mouse.y)>gap*3)){
       trail.push({x:mouse.x,y:mouse.y,stamp:performance.now()});
       if(trail.length>5)trail.shift();
    }
    mouse.x=e.clientX-b.left;mouse.y=e.clientY-b.top;mouse.on=true;
    mouse.touch=e.pointerType==='touch'?performance.now()+460:0;moving=40;
  }
  function away(){if(!mouse.touch)mouse.on=false}
  function ripple(e){
    if(reduced.matches||!running||detached)return;
    if(e?.target?.closest?.('a,button,input,textarea,select'))return;
    if(e&&Number.isFinite(e.clientX))point(e);
    else{mouse.x=center.x;mouse.y=center.y;mouse.on=false}
    counter++;epoch=performance.now();moving=40;
  }
  root.addEventListener('pointermove',point,{passive:true});
  root.addEventListener('pointerleave',away);root.addEventListener('pointercancel',away);
  root.addEventListener('pointerdown',ripple,{passive:true});
  window.addEventListener('blur',away);
  document.addEventListener('visibilitychange',cycle);
  reduced.addEventListener?.('change',cycle);
  const ro='ResizeObserver' in window?new ResizeObserver(resize):null;
  ro?.observe(root);if(!ro)window.addEventListener('resize',resize);
  const io='IntersectionObserver' in window?new IntersectionObserver(entries=>{running=entries[entries.length-1].isIntersecting;cycle()}):null;
  resize();io?.observe(root);if(!io){running=true;cycle()}
  return {recolor(i){target=i%schemes.length;if(reduced.matches)paint(performance.now(),true)},
    pulse:ripple,refresh(){palette();paint(performance.now(),true)},
    suspend(yes){detached=yes;if(yes){mouse.on=false;trail.length=0}cycle()}};
 }
 window.createMeter=meter;
})();
