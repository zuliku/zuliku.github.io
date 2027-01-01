/* Screenprint halftone for the home collage; responsive grains, fixed idle positions. */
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
  const spots=[],pools=Array.from({length:192},()=>[]),order=[0,-1,1];
  const stampCache=new Map();
  let raster,packed,rgb=new Uint32Array(192),opacity=new Float32Array(192);
  let width=0,height=0,gap=12,cols=0,rows=0,pixel=1,originX=0,originY=0;
  let counter=0,running=false,moving=0,request=0,last=0,lastInput=0,target=0,tint=schemes[0].slice(),signal,renderCost=0;
  let isDark,occupied,hashStride,center,detached=false;
  function palette(){
    isDark=finish||document.documentElement.dataset.light==='off';
    const start=isDark?[115,146,189]:[94,121,155];
    // Three related colour channels, mixed with the selected scene colour.
    // The secondary lights are deliberately more mineral than neon.
    const warm=smooth((tint[0]-tint[2]+25)/140);
    const accent1=[65+149*warm,181-18*warm,179-72*warm];
    const accent2=[145+51*warm,127+22*warm,208-46*warm];
    const lanes=finish?[tint,tint.map((v,i)=>v*.43+accent1[i]*.57),tint.map((v,i)=>v*.48+accent2[i]*.52)]
      :[tint.map((v,i)=>v*.62+[41,73,158][i]*.38),[186,99,67],[112,110,103]];
    const paperBase=finish?null:(isDark?[[110,137,181],[170,125,109],[142,137,124]]:[[100,119,156],[164,120,102],[122,118,108]]);
    signal=Array.from({length:192},(_,k)=>{
      const a=(k%64)/63,amt=smooth((a-.08)/.52),lane=lanes[Math.floor(k/64)];
      const channel=(paperBase?.[Math.floor(k/64)]||start).map((c,j)=>Math.round(clamp(c+(lane[j]+(isDark?15:0)-c)*amt,0,255)));
      const alpha=clamp(.044+a*(isDark?.78:.70));
      rgb[k]=channel[0]+(channel[1]<<8)+(channel[2]<<16);
      opacity[k]=Math.round(alpha*255);
      return 'rgba('+channel.join(',')+','+alpha.toFixed(2)+')';
    });
  }
  function resize(){
   width=root.clientWidth;height=root.clientHeight;
   if(!width||!height)return;
   pixel=Math.min(devicePixelRatio||1,width<650?1.7:1.6,Math.sqrt(2500000/(width*height)));
   surface.width=Math.round(width*pixel);surface.height=Math.round(height*pixel);stampCache.clear();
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
   const rect=root.getBoundingClientRect(),part=finish?root.querySelector('.aboutIdentity')?.getBoundingClientRect():null;
   // The closing page no longer requires a signature panel. Put its ambient
   // wave in lower-left negative space, rather than drawing behind the biography.
   if(finish)center={x:part?.width?part.left+part.width*.48-rect.left:width*.32,y:height*.80,w:width*.76,h:Math.max(160,height*.85)};
   else center=part?.width?{x:part.left+part.width/2-rect.left,y:part.top+part.height/2-rect.top,w:part.width,h:part.height}:{x:width*.68,y:height*.45,w:width*.55,h:width*.36};
   spots.length=0;cursor.power=cursor.vx=cursor.vy=0;cursor.on=false;trail.length=pulses.length=0;
   const zones=[];
   for(const [selector,soft] of finish?[['.aboutIdentity',6],['.bio',7]]:[['.heroKicker',2],['.heroName',3],['.heroAlias',2],['.heroDescription',2],['.heroActions',2],['header nav',4],['.brand',4]]){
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
     const clear=finish?.89:1,quiet=finish?.69+.31*(1-smooth((x/width-.43)/.5)):.83+.17*smooth((x/width-.25)/.65);
     // Use the same quiet zone in every interaction, not only idle paint.
     const mask=gutter*clear*quiet*smooth((y-29)/72);
     const veil=mask*smooth((height-y)/(height*(finish?.12:.19)));
     const phase=((i*61+j*752+19*i*j)%307)/307;
     const va=tau*(y/height*3.65+x/width*.82),vb=tau*(y/height*2.2-x/width*1.8)+theta*.5;
     spots.push({x,y,i,j,vx:0,vy:0,dx:0,dy:0,wx:0,wy:0,stretch:1,angle:0,co:1,si:0,facet:false,veil,gutter:mask,len,theta,swirl,heat:0,phase,
       ac:Math.cos(va),as:Math.sin(va),bc:Math.cos(vb),bs:Math.sin(vb),lane:finish?(phase<.50?0:phase<.84?1:2):(phase>.92&&y/height>.36&&x/width<.66?1:phase>.80?2:0),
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
    const dt=clamp((now-last)*.06,.3,2.25),springDecay=Math.pow(.76,dt);last=now;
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
    const time=reduced.matches||!finish?0:now*.00077;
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
      const aa=1.30*Math.sin(u*9.5+time*.72)+.63*Math.cos(u*15-time*.46)-time*1.13;
      const bb=1.4*Math.sin(u*6.1-time*.52)+time*.87;
      const c1=Math.cos(aa),s1=Math.sin(aa),c2=Math.cos(bb),s2=Math.sin(bb);
      const slope=(.26+ .27*Math.cos(u*9.5+time*.72)-.14*Math.sin(u*15-time*.46))*1.1;
      const az=Math.atan2(slope,1);
      for(let row=0;row<rows;row++){
        const p=spots[q++];if(!p||p.gutter<=.001&&p.heat<.014)continue;
        let light=0,shiftX=0,shiftY=0,lane=p.lane;
        // Long wavefronts split and intersect as two local phases move in
        // opposite directions. Continuous anisotropy turns selected beads
        // into oriented filaments, without replacing the underlying lattice.
        const field1=p.ac*c1-p.as*s1,field2=p.bc*c2-p.bs*s2;
        const ridge1=Math.max(0,field1),ridge2=Math.max(0,field2);
        const fil=ridge1*ridge1*ridge1,inter=ridge2*ridge2*ridge2,mix=fil*inter;
        const lift=p.gutter*(.16+.84*Math.max(fil,inter));
        p.wx=gap*.15*lift*(p.as*c1+p.ac*s1);
        p.wy=gap*.23*lift*(p.bs*c2+p.bc*s2);
        p.stretch=1+(p.phase>.19?1.62*fil+.48*inter:0)*p.gutter;
        p.angle=az+.27*(p.bs*c2+p.bc*s2);if(!packed){p.co=Math.cos(p.angle);p.si=Math.sin(p.angle)}
        p.facet=p.phase>.936&&(fil+inter)>.72&&p.gutter>.22;
        if(p.veil>0){
          const rim=p.len-.42-.055*(p.s*ct+p.c*st)-.025*(p.b*ca+p.a*sa);
          const strip=finish?Math.max(0,1-Math.abs(rim)*5.8):0;
          const arc=.47+.33*(p.m*cb-p.n*sb)+.17*(p.s*cc-p.c*sc);
          const y=p.y/height,surf=clamp(1-Math.abs(y-crest)*6.7),surf2=clamp(1-Math.abs(y-back)*10);
          const chip=p.phase>.975?Math.max(0,Math.sin(14*p.phase-time*1.4+p.swirl))*.30:0;
          const emphasis=.42+.58*Math.max(strip,surf,pulse*.5);
          light=(.065+strip*strip*(.13+.27*arc)+pulse*(surf*surf*.19+surf2*surf2*.10)
            +emphasis*(fil*.25+inter*.19+mix*.16)+chip*(.39+surf))*p.veil;
          if(!finish){
            // Fixed graphic screen: larger ink dots in right and lower-left
            // paper windows. Small asymmetric clusters, not moving ridges
            // or an autonomous liquid field. Pointer temporarily bends it.
            const X=p.x/width,Y=p.y/height;
            const right=smooth((X-.39)/.35)*smooth((.91-Y)/.25);
            const lower=smooth((Y-.56)/.20)*smooth((.49-X)/.26);
            const diagonal=smooth((X+Y-.58)/.30)*smooth((1.52-X-Y)/.22);
            const tonal=Math.max(right,lower,diagonal*.48);
            const variation=.65+.35*Math.sin((p.i%7+2*p.j%5)*1.25)**2;
            light=(.11+.34*tonal*variation+.09*p.phase)*p.veil;
            p.wx=p.wy=0;
            p.stretch=p.phase>.65?1.18+.70*tonal:1;
            p.angle=p.phase>.82?-.74:.28;
            p.facet=p.phase>.968&&tonal>.28;
            if(!packed){p.co=Math.cos(p.angle);p.si=Math.sin(p.angle)}
          }
          if(finish){const low=(.070+.17*surf*surf+.07*fil+.06*inter)*p.veil*smooth((y-.49)/.26)*(1-smooth((u-.38)/.45));light=light*.68+low;}
        }
        if((drifting||tight)&&p.gutter>.001){
          const ax=p.x-cursor.x,ay=p.y-cursor.y,d2=ax*ax+ay*ay;
          if(drifting&&d2<limit){
            const d=Math.sqrt(d2)||.01,u=smooth(1-d/reach)*cursor.power,k=u*p.gutter;
            // A local curl is continuous at the origin. The radial part
            // fades to zero near the pointer, so the new brighter grains
            // never expose a hard circular cutout.
            const inner=smooth(d/(r*1.10)),out=r*.28*k*inner,twist=r*.19*k*smooth(d/(r*.72))*depart;
            const a=Math.atan2(ay,ax)+.13*depart*u,co=Math.cos(a),si=Math.sin(a);
            const tx=co*out-si*twist+cursor.vx*.15*k,ty=si*out+co*twist+cursor.vy*.15*k;
            const core=smooth((d-r*.36)/(r*.53));
            // Near the pointer the lattice breathes and brightens in place;
            // the surrounding grains carry the larger curl.
            if(core<.01){shiftX=tx*.14;shiftY=ty*.14}
            else{const [sx,sy]=freeSlot(p,tx,ty);shiftX=tx*.14*(1-core)+sx*core;shiftY=ty*.14*(1-core)+sy*core;}
            const glow=(.20*u+.48*u*u)*p.gutter;
            p.stretch=Math.max(p.stretch,1+1.28*k);
            if(!finish){
              // The local grains lean like ink nibs in the pointer's
              // direction of travel. The centre stays occupied; tint
              // accents group with the coloured plates rather than rainbow.
              const speed=clamp(Math.hypot(cursor.vx,cursor.vy)/(gap*2.8));
              const heading=Math.atan2(cursor.vy,cursor.vx);
              const dx=k*cursor.vx*.25,dy=k*cursor.vy*.25;
              shiftX=shiftX*.44+dx;shiftY=shiftY*.44+dy;
              p.stretch=Math.max(p.stretch,1+k*(.60+speed*1.12));
              p.angle=p.angle*(1-speed*k)+heading*speed*k;
              if(p.phase>.72&&k>.56)lane=1;
              if(k>.58&&p.phase>.94)p.facet=true;
              if(!packed){p.co=Math.cos(p.angle);p.si=Math.sin(p.angle)}
            }
            light=Math.max(light,glow*(finish?.72:1));
          }
          // Each tap owns its original spatial centre. Moving the pointer
          // afterwards creates wind, not a floating wave origin.
          if(tight)for(const wave of pulses){
            const age=(now-wave.stamp)/1000;if(age<0||age>1.3)continue;
            const x=p.x-wave.x,y=p.y-wave.y,d=Math.hypot(x,y)||1;
            const f=smooth(1-Math.abs(d-age*(width>800?680:460))/(gap*3.8))*(1-age/1.3)*p.gutter;
            shiftX+=x/d*f*gap*1.1;shiftY+=y/d*f*gap*1.1;
            light=Math.max(light,f*.50*(finish?.72:1));
            p.stretch=Math.max(p.stretch,1+1.7*f);
          }
        }
        if(trail.length&&!reduced.matches&&p.gutter>.1){
          for(let k=trail.length-1;k>=0;k--){
            const a=trail[k],x=p.x-a.x,y=p.y-a.y,d2=x*x+y*y;
            if(d2>r*r*2.7)continue;
            const fade=1-(now-a.stamp)/460;
            const e=Math.max(0,1-Math.abs(Math.sqrt(d2)/r-1.15)*2.4)*fade*fade;
            light=Math.max(light,.33*e*p.gutter);break;
          }
        }
        if(!forced&&moving>0&&(shiftX||shiftY||p.dx||p.dy)){
          p.vx=(p.vx+(shiftX-p.dx)*.115*dt)*springDecay;p.vy=(p.vy+(shiftY-p.dy)*.115*dt)*springDecay;
          p.dx+=p.vx*dt;p.dy+=p.vy*dt;
          if(Math.abs(p.dx)+Math.abs(p.dy)+Math.abs(p.vx)+Math.abs(p.vy)<.16)p.dx=p.dy=p.vx=p.vy=0;
        }else if(forced||moving<=0){p.dx=p.dy=p.vx=p.vy=0}
        light=clamp(light,0,finish?.46:.59);
        p.heat=forced?light:light+(p.heat-light)*(light>p.heat?.38:.84);
        if(p.heat<.014)continue;
        pools[lane*64+Math.min(63,Math.floor(p.heat*63))].push(p);
      }
    }
    if(packed){
      const sw=raster.width,sh=raster.height;
      for(let k=0;k<192;k++){
        const group=pools[k];if(!group.length)continue;
        const amp=(k%64)/63,r=gap*(.071+.183*amp)*pixel;
        const size=Math.max(2,Math.round(r*4)),color=rgb[k],a=opacity[k];
        for(let j=0;j<group.length;j++){
          const p=group[j];
          // A quarter-pixel atlas of antialiased bead stamps avoids solving
          // rotated ellipse/diamond distance fields for every pixel each frame.
          // The stamps are small, deterministic and reset when DPR/size changes.
          const qx=Math.round(((p.x+p.dx+p.wx)*pixel-.5)*4),qy=Math.round(((p.y+p.dy+p.wy)*pixel-.5)*4);
          const ix=Math.floor(qx/4),iy=Math.floor(qy/4),fx=(qx&3),fy=(qy&3);
          const aspect=p.facet?0:p.stretch<1.10?4:clamp(Math.round(p.stretch*4),4,9);
          const ang=aspect===4?12:clamp(Math.round(p.angle*12/Math.PI)+12,0,24);
          const key=(((size*10+aspect)*25+ang)*4+fx)*4+fy;
          let stamp=stampCache.get(key);
          if(!stamp){
            const rr=size*.25,stretch=Math.max(1,aspect*.25),facet=aspect===0;
            const major=rr*(facet?1.45:stretch),minor=rr*(facet?.78:1-.19*(1-1/stretch));
            const ext=Math.ceil((aspect===4?rr:major)+1.25),angle=(ang-12)*Math.PI/12,co=Math.cos(angle),si=Math.sin(angle);
            const offsets=[],coords=[],weights=[],inr=1/minor,im=1/major;
            for(let sy=-ext;sy<=ext;sy++)for(let sx=-ext;sx<=ext;sx++){
              const xd=sx-fx*.25,yd=sy-fy*.25;
              let coverage;
              if(aspect===4){coverage=clamp(rr+.5-Math.hypot(xd,yd));}
              else{
                const xx=(xd*co+yd*si)*im,yy=(yd*co-xd*si)*inr;
                const d=facet?Math.abs(xx)+Math.abs(yy):Math.sqrt(xx*xx+yy*yy);
                coverage=clamp((1-d)*minor+.5);
              }
              if(coverage>.004){offsets.push(sy*sw+sx);coords.push(sx,sy);weights.push(Math.round(255*coverage));}
            }
            stamp={extent:ext,offsets:Int32Array.from(offsets),coords:Int8Array.from(coords),weights:Uint8Array.from(weights)};
            // At typical DPR fewer than two thousand stamps are possible;
            // the cap preserves bounded memory even on unusual viewport sizes.
            if(stampCache.size>=3072)stampCache.clear();
            stampCache.set(key,stamp);
          }
          const {extent,offsets,coords,weights}=stamp,base=iy*sw+ix;
          if(ix>=extent&&iy>=extent&&ix+extent<sw&&iy+extent<sh){
            for(let n=0;n<offsets.length;n++){
              const pa=(a*weights[n]+127)/255|0,index=base+offsets[n];
              if(pa>(packed[index]>>>24))packed[index]=color|(pa<<24);
            }
          }else{
            for(let n=0;n<offsets.length;n++){
              const xx=ix+coords[n*2],yy=iy+coords[n*2+1];
              if(xx<0||yy<0||xx>=sw||yy>=sh)continue;
              const pa=(a*weights[n]+127)/255|0,index=yy*sw+xx;
              if(pa>(packed[index]>>>24))packed[index]=color|(pa<<24);
            }
          }
        }
        group.length=0;
      }
      ctx.putImageData(raster,0,0);return;
    }
    for(let k=0;k<192;k++){
      const group=pools[k]; if(!group.length)continue;
      const radius=gap*(.071+.183*(k%64)/63);
      ctx.fillStyle=signal[k];ctx.beginPath();
      for(let j=0;j<group.length;j++){
        const p=group[j],cx=p.x+p.dx+p.wx,cy=p.y+p.dy+p.wy;
        if(p.facet&&ctx.lineTo&&ctx.closePath){
          const a=radius*1.45,b=radius*.78,c=p.co,s=p.si;
          ctx.moveTo(cx+a*c,cy+a*s);ctx.lineTo(cx-b*s,cy+b*c);ctx.lineTo(cx-a*c,cy-a*s);ctx.lineTo(cx+b*s,cy-b*c);ctx.closePath();
        }else if(p.stretch>=1.10&&ctx.ellipse){
          const a=radius*Math.min(2.25,p.stretch),b=radius*(1-.19*(1-1/p.stretch));
          ctx.moveTo(cx+a*p.co,cy+a*p.si);ctx.ellipse(cx,cy,a,b,p.angle,0,tau);
        }else{ctx.moveTo(cx+radius,cy);ctx.arc(cx,cy,radius,0,tau);}
      }
      ctx.fill();group.length=0;
    }
  }
  function tick(now){
    request=0;
    if(!running||document.hidden||detached||reduced.matches)return;
    // Keep the background quieter when drawing is expensive, reserving time for the main content and input.
    const interval=moving>0?(renderCost>18?48:renderCost>8?31:12):finish?62:48;
    if(now-last>interval){
      const start=performance.now();paint(now);const cost=performance.now()-start;
      renderCost=renderCost?renderCost*.88+cost*.12:cost;
    }
    const needsTint=tint.some((n,i)=>Math.abs(n-schemes[target][i])>1);
    // A held mouse highlights the same grains and doesn't need another
    // animation frame once the spring and all short pulses have settled.
    if(!finish&&mouse.on&&!mouse.touch&&now-lastInput>1300&&!pulses.length&&!trail.length&&!needsTint)return;
    if(finish||mouse.on||moving>0||pulses.length||trail.length||needsTint){
      request=requestAnimationFrame(tick);
    }else{paint(now,true)}
  }
  function start(){
    if(!request&&running&&!document.hidden&&!detached&&!reduced.matches)request=requestAnimationFrame(tick);
  }
  function cycle(){
    if(request)cancelAnimationFrame(request);request=0;
    if(!running||document.hidden||detached)return;
    if(reduced.matches){paint(performance.now(),true);return}
    start();
  }
  function point(e){
    if(reduced.matches||!running||detached||e.pointerType==='touch'&&e.type==='pointermove')return;
    const b=root.getBoundingClientRect();
    const a=trail.at(-1);
    if(mouse.on&&(!a||Math.hypot(a.x-mouse.x,a.y-mouse.y)>gap*3)){
       trail.push({x:mouse.x,y:mouse.y,stamp:performance.now()});
       if(trail.length>5)trail.shift();
    }
    mouse.x=e.clientX-b.left;mouse.y=e.clientY-b.top;mouse.on=true;lastInput=performance.now();
    mouse.touch=e.pointerType==='touch'?performance.now()+460:0;moving=40;start();
  }
  function away(){if(!mouse.touch){mouse.on=false;start()}}
  function ripple(e){
    if(reduced.matches||!running||detached)return;
    if(e?.target?.closest?.('a,button,input,textarea,select'))return;
    if(e&&Number.isFinite(e.clientX))point(e);
    else{mouse.x=center.x;mouse.y=center.y;mouse.on=false}
    pulses.push({x:mouse.x,y:mouse.y,stamp:performance.now()});if(pulses.length>3)pulses.shift();
    counter++;moving=40;start();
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
  return {recolor(i){target=i%schemes.length;if(reduced.matches)paint(performance.now(),true);else start()},
    pulse:ripple,refresh(){palette();paint(performance.now(),true);if(mouse.on){lastInput=performance.now();start()}},
    suspend(yes){detached=yes;if(yes){mouse.on=false;mouse.touch=0;cursor.on=false;cursor.power=0;trail.length=pulses.length=0}cycle()}};
 }
 window.createMeter=meter;
})();
