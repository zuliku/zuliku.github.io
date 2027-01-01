/* A regular field braided by two currents. Displaced cells claim nearby half-grid slots. */
(() => {
 'use strict';
 const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
 const smooth=n=>(n=clamp(n),n*n*(3-2*n));
 const tau=Math.PI*2;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const schemes=[[55,111,222],[220,116,72],[42,147,163]];
 function meter(root,surface,finish=false){
  if(!surface)return;
  const ctx=surface.getContext('2d',{alpha:true});
  if(!ctx)return;
  const mouse={x:0,y:0,on:false,touch:0},trail=[],pulses=[];
  const cursor={x:0,y:0,vx:0,vy:0,power:0,on:false};
  const spots=[],pools=Array.from({length:64},()=>[]),order=[0,-1,1];
  let raster,packed,rgb=new Uint32Array(64),opacity=new Float32Array(64);
  let width=0,height=0,gap=12,cols=0,rows=0,pixel=1,originX=0,originY=0;
  let counter=0,running=false,moving=0,request=0,last=0,target=0,tint=schemes[0].slice(),signal,renderCost=0;
  let isDark,occupied,hashStride,center,detached=false;
  function palette(){
    isDark=finish||document.documentElement.dataset.light==='off';
    const start=isDark?[120,148,190]:[99,124,157];
    signal=Array.from({length:64},(_,k)=>{
      const a=k/63,amt=smooth((a-.14)/.5);
      const channel=start.map((c,j)=>Math.round(clamp(c+(tint[j]+(isDark?9:0)-c)*amt,0,255)));
      const alpha=clamp(.038+a*(isDark?.67:.60));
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
   const rect=root.getBoundingClientRect(),part=root.querySelector(finish?'.aboutIdentity':'#art')?.getBoundingClientRect();
   // The closing page no longer requires a signature panel. Put its ambient
   // wave in lower-left negative space, rather than drawing behind the biography.
   if(finish)center={x:part?.width?part.left+part.width*.48-rect.left:width*.32,y:height*.80,w:width*.76,h:Math.max(160,height*.85)};
   else center=part?.width?{x:part.left+part.width/2-rect.left,y:part.top+part.height/2-rect.top,w:part.width,h:part.height}:{x:width*.68,y:height*.45,w:width*.55,h:width*.36};
   spots.length=0;cursor.power=cursor.vx=cursor.vy=0;cursor.on=false;trail.length=pulses.length=0;
   const zones=[];
   for(const [selector,soft] of finish?[['.aboutIdentity',6],['.bio',7]]:[['.story',7],['.selector',4],['header nav',4],['.brand',4]]){
     const b=root.querySelector(selector)?.getBoundingClientRect();
     if(b?.width&&b?.height)zones.push({left:b.left-rect.left,right:b.right-rect.left,top:b.top-rect.top,bottom:b.bottom-rect.top,soft:gap*soft});
   }
   function clearText(x,y){
     let a=1;
     for(const b of zones){
       const d=Math.hypot(Math.max(0,b.left-x,x-b.right),Math.max(0,b.top-y,y-b.bottom));
       a*=smooth((d-gap*.55)/b.soft);
       if(a<=.001)return 0;
     }
     return a;
   }
   for(let i=0;i<cols;i++){
    const x=originX+i*gap;
    for(let j=0;j<rows;j++){
     const y=originY+j*gap;
     const gutter=clearText(x,y);
     const px=(x-center.x)/center.w,py=(y-center.y)/center.h;
     const a=px+.13*py,b=(py-.15*px)*.86;
     const len=Math.sqrt(a*a+b*b),theta=Math.atan2(b,a);
     const swirl=theta*3.0+len*8;
     const clear=finish?.83:smooth((len-.305)/.16),quiet=finish?.60+.40*(1-smooth((x/width-.43)/.5)):1;
     // Use the same quiet zone in every interaction, not only idle paint.
     const mask=gutter*clear*quiet*smooth((y-29)/72);
     const veil=mask*smooth((height-y)/(height*(finish?.12:.19)));
     const phase=((i*61+j*752+19*i*j)%307)/307;
     spots.push({x,y,i,j,vx:0,vy:0,dx:0,dy:0,veil,gutter:mask,len,theta,swirl,heat:0,phase,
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
    const live=mouse.on&&!reduced.matches,relax=1-Math.exp(-.30*dt);
    if(live){
      if(!cursor.on){cursor.x=mouse.x;cursor.y=mouse.y;cursor.vx=cursor.vy=0}
      const dx=mouse.x-cursor.x,dy=mouse.y-cursor.y;
      cursor.x+=dx*relax;cursor.y+=dy*relax;
      cursor.vx+=(clamp(dx,-gap*8,gap*8)-cursor.vx)*relax;
      cursor.vy+=(clamp(dy,-gap*8,gap*8)-cursor.vy)*relax;
    }else{cursor.vx*=Math.exp(-.23*dt);cursor.vy*=Math.exp(-.23*dt)}
    cursor.on=live;cursor.power+=((live?1:0)-cursor.power)*(1-Math.exp(-.22*dt));
    if(reduced.matches||forced){cursor.power=0;cursor.vx=cursor.vy=0}
    while(pulses.length&&now-pulses[0].stamp>1300)pulses.shift();
    const drifting=!reduced.matches&&cursor.power>.006,tight=!reduced.matches&&pulses.length>0;
    if(drifting||tight)moving=40;
    else if(moving>0)moving=Math.max(0,moving-dt);
    const time=reduced.matches?0:now*.00077;
    while(trail.length&&now-trail[0].stamp>460)trail.shift();
    const newTint=schemes[target];
    if(tint.some((n,i)=>Math.abs(n-newTint[i])>1)){
      tint=tint.map((n,i)=>n+(newTint[i]-n)*((reduced.matches||forced)?1:.16*dt));palette();
    }
    const r=clamp(width*.048,38,78),reach=r*2.38,limit=reach*reach;
    if(drifting)occupied.fill(0);
    const depart=counter%2===1?-1:1;
    if(packed)packed.fill(0);else ctx.clearRect(0,0,width,height);
    const ct=Math.cos(time),st=Math.sin(time),ca=Math.cos(time*1.36),sa=Math.sin(time*1.36);
    const cb=Math.cos(time*.8),sb=Math.sin(time*.8),cc=Math.cos(time*.83),sc=Math.sin(time*.83);
    let q=0;
    for(let col=0;col<cols;col++){
      const x=col*gap+originX;
      const u=x/width;
      const crest=(finish?.76:.71)+.095*Math.sin(u*6.8+time*.72)+.078*Math.cos(u*10.6-time*.45);
      const back=crest+.10*Math.sin(u*9-time*.67);
      const pulse=.65+.35*Math.cos(u*7.8-time*1.3);
      for(let row=0;row<rows;row++){
        const p=spots[q++];if(!p)continue;
        let light=0,shiftX=0,shiftY=0;
        if(p.veil>0){
          const rim=p.len-.456-.06*(p.s*ct+p.c*st)-.028*(p.b*ca+p.a*sa);
          const strip=Math.max(0,1-Math.abs(rim)*6.6);
          const arc=.47+.33*(p.m*cb-p.n*sb)+.17*(p.s*cc-p.c*sc);
          const y=p.y/height,surf=clamp(1-Math.abs(y-crest)*7.6),surf2=clamp(1-Math.abs(y-back)*12);
          const chip=p.phase>.978?Math.max(0,Math.sin(14*p.phase-time*1.4+p.swirl))*.24:0;
          light=(.035+strip*strip*(.086+.23*arc)+pulse*(surf*surf*.22+surf2*surf2*.13)+chip*(.32+surf))*p.veil;
          if(finish){const low=(.055+.13*surf*surf+.04*surf2*surf2)*p.veil*smooth((y-.52)/.26)*(1-smooth((u-.38)/.45));light=light*.72+low;}
        }
        if((drifting||tight)&&p.gutter>.001){
          const ax=p.x-cursor.x,ay=p.y-cursor.y,d2=ax*ax+ay*ay;
          if(drifting&&d2<limit){
            const d=Math.sqrt(d2)||.01,u=smooth(1-d/reach)*cursor.power,k=u*p.gutter;
            const out=r*.54*k,a=Math.atan2(ay,ax)+.21*depart*u;
            const tx=Math.cos(a)*out+cursor.vx*.25*k,ty=Math.sin(a)*out+cursor.vy*.25*k;
            [shiftX,shiftY]=freeSlot(p,tx,ty);
            const glow=(.16*u+.47*u*u)*p.gutter;
            light=Math.max(light,glow*(finish?.72:1));
          }
          // Each tap owns its original spatial centre. Moving the pointer
          // afterwards creates wind, not a floating wave origin.
          if(tight)for(const wave of pulses){
            const age=(now-wave.stamp)/1000;if(age<0||age>1.3)continue;
            const x=p.x-wave.x,y=p.y-wave.y,d=Math.hypot(x,y)||1;
            const f=smooth(1-Math.abs(d-age*(width>800?680:460))/(gap*3.8))*(1-age/1.3)*p.gutter;
            shiftX+=x/d*f*gap*1.1;shiftY+=y/d*f*gap*1.1;
            light=Math.max(light,f*.40*(finish?.72:1));
          }
        }
        if(trail.length&&!reduced.matches&&p.gutter>.1){
          for(let k=trail.length-1;k>=0;k--){
            const a=trail[k],x=p.x-a.x,y=p.y-a.y,d2=x*x+y*y;
            if(d2>r*r*2.7)continue;
            const fade=1-(now-a.stamp)/460;
            const e=Math.max(0,1-Math.abs(Math.sqrt(d2)/r-1.15)*2.4)*fade*fade;
            light=Math.max(light,.21*e*p.gutter);break;
          }
        }
        if(!forced&&moving>0&&(shiftX||shiftY||p.dx||p.dy)){
          const decay=Math.pow(.76,dt);
          p.vx=(p.vx+(shiftX-p.dx)*.115*dt)*decay;p.vy=(p.vy+(shiftY-p.dy)*.115*dt)*decay;
          p.dx+=p.vx*dt;p.dy+=p.vy*dt;
          if(Math.abs(p.dx)+Math.abs(p.dy)+Math.abs(p.vx)+Math.abs(p.vy)<.16)p.dx=p.dy=p.vx=p.vy=0;
        }else if(forced||moving<=0){p.dx=p.dy=p.vx=p.vy=0}
        light=clamp(light,0,finish?.46:.68);
        p.heat=forced?light:light+(p.heat-light)*(light>p.heat?.38:.84);
        if(p.heat<.014)continue;
        pools[Math.min(63,Math.floor(p.heat*63))].push(p);
      }
    }
    if(packed){
      const sw=raster.width,sh=raster.height;
      for(let k=0;k<64;k++){
        const group=pools[k];if(!group.length)continue;
        const r=gap*(.064+.158*k/63)*pixel,outer=r+.5,inside=(r-.5)**2,outside=outer**2;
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
      const radius=gap*(.064+.158*k/63);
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
    pulses.push({x:mouse.x,y:mouse.y,stamp:performance.now()});if(pulses.length>3)pulses.shift();
    counter++;moving=40;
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
    suspend(yes){detached=yes;if(yes){mouse.on=false;mouse.touch=0;cursor.on=false;cursor.power=0;trail.length=pulses.length=0}cycle()}};
 }
 window.createMeter=meter;
})();
