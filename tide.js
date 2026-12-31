/* Pelagic — a point study of a humpback. No clock or event handlers of its own. */
(() => {
 'use strict';
 const {sin, cos, abs, exp, pow, sqrt, min, max, floor, hypot, PI}=Math, TAU=PI*2;
 const clamp=x=>max(0,min(x,1)),lerp=(a,b,t)=>a+(b-a)*t;
 const smooth=(a,b,n)=>{const f=clamp((n-a)/(b-a));return f*f*(3-2*f)};
 const bell=(x,k)=>exp(-x*x/(k*k));
 const spline=(keys,x)=>{
   let i=0;
   while(i<keys.length-2&&keys[i+1][0]<x)i++;
   const p=keys[max(0,i-1)],a=keys[i],b=keys[i+1],q=keys[min(keys.length-1,i+2)];
   const d=b[0]-a[0],f=clamp((x-a[0])/d),u=1-f;
   return a.map((_,j)=>lerp(a[j],b[j],f*f*(3-2*f))+d*f*u*(u*(b[j]-p[j])/(b[0]-p[0])-f*(q[j]-a[j])/(q[0]-a[0])));
 };
 const bez=(curve,t)=>{
   const [a,b,c,d]=curve,u=1-t;
   return a.map((v,i)=>u*u*u*v+3*t*u*u*b[i]+3*u*t*t*c[i]+t*t*t*d[i]);
 };
 const normal=['081039','081952','0b2481','0e34aa','0f4bd6','1768ea','2d8cfa','57adf7','86d7ff','aadcf4',
  '042950','063f69','055880','077598','0495ae','10b4bf','41cfcb','75ddd8','a6eee0','c7eee3',
  '043261','0e5897','1a8eba','3ac1d3','62dac9','f19528','ffb92b','ffd770','ffffff','080f30'];
 const dusk=['12459a','175ac4','1b73f0','2788fb','4ea3ff','82c3fc','92ddff','ace7ff','baf0ff','cffaff',
  '126994','0c83a6','119ead','13bac6','26d7cf','35ecce','68f9d6','96fae3','bcffe9','d8fff1',
  '176998','1384b1','1aabbd','38deb5','67ecd6','ff8b22','ffb62b','ffcf70','ffffff','061536'];
 const palettes=[normal,dusk].map(a=>a.map(hex=>parseInt(hex.slice(4)+hex.slice(2,4)+hex.slice(0,2),16)));
 window.whale=function(canvas) {
   const g=canvas.getContext('2d');
   let seed=191208, W=canvas.width||760,H=canvas.height||580,scale=1,ox=0,oy=0;
   const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647};
   let pixels,frame,lo,hi;
   const tops=[],bottoms=[],dorsal=[],ventral=[],waves=[];
   let above,below;
   const points=[],layers=Array.from({length:8},()=>normal.map(()=>[]));
   const dot=(layer,x,y,z,r,tone,flap=0,drift=0)=>{
     if(r<.12||!isFinite(x+y+z+r))return;
     const p={x:x-378,y:y-276,z,r,flap,drift,phase:rand()*TAU,
        link:smooth(330,650,x),u:(x-300)*.009,pulse:rand(),xx:0,yy:0,rad:0,x0:0,y0:0};
     points.push(p);
     layers[layer][max(0,min(normal.length-1,floor(tone)))].push(p);return p;
   };
   // A continuous loft. The first coordinate is distance down the spine.
   // Each rib controls pitch, half-height, breadth and the receding spine.
   const axis=[
     [0,49,134,1,.50,.8,32],[8,55,138,25,.50,.81,33],[22,68,145,47,.51,.83,36],
     [48,90,157,70,.51,.87,40],[90,127,178,93,.50,.89,44],
     [144,176,204,110,.475,.91,43],[210,236,233,119,.455,.96,34],
     [292,311,270,110,.455,.96,15],[365,376,303,93,.455,.95,-9],
     [448,451,341,65,.47,.98,-38],[518,514,374,41,.43,1,-53],
     [565,560,391,26,.21,.97,-57],[595,590,390,18,-.32,.96,-56],
     [625,615,370,13,-.82,.91,-49],[657,638,343,10,-.81,1,-43]
   ];
   function surface(s,a) {
     const [,x,y,r,tilt,d,z]=s, v=sin(a),u=cos(a);
     return [x-v*r*sin(tilt),y+v*r*cos(tilt),z+u*r*d];
   }
   const seam=u=>.24-.18*smooth(0,75,u)-.08*smooth(75,143,u)-.18*smooth(143,194,u);
   // Raked rows follow the back and throat folds instead of a screen grid.
   const step=4.5;
   for(let it=0;it<167;it++){
     const u=it*3.95+.7, row=spline(axis,u),r=row[3];
     const count=max(1,2.42*r/step);
     for(let j=0;j<=count;j++){
       const arc=(j===floor(count)?1:(j+.01)/count)-.5;
       const vv=lerp(sin(arc*PI),2*arc,.55),a=Math.asin(vv),cc=cos(a),b=a-seam(u);
       const pos=surface(row,a);
       const [x,y,z]=pos;
       const glare=.62*max(0,-vv)+.16*cc;
       const rib=cos(42*(a+.11*sin(u*.018))+u*.02);
       const head=clamp(1-u/468);
       const belly=smooth(.14,.56,b)*smooth(548,288,u);
       const shadow=bell(u-314,117)*bell(a-.26,.58);
       const sheen=bell(a+1.04-.23*sin(u*.017),.24)*.34;
       const mottling=.052*sin(.041*x+.14*y)+.058*sin(.073*z+.08*x)+.05*(rand()-.5);
       let l=glare+sheen+head*.11-shadow*.45+mottling-.16;
       let tone=1+clamp(l)*5.88;
       let radius=1.82-.15*l-.27*(1-cc)+.11*rand();
       const lower=smooth(-.03,.02,b)*smooth(370,159,u);
       if(lower>.26) {
         const w=smooth(0,20,b*100), line=min(1,abs(b)*8);
         tone=10+8*clamp(.08+w*.68*lower+rib*.07+mottling);
         radius*=1-lower*(.33-.18*line);
       }
       if(belly>.24){
         const pleat=cos((a-.15+.17*sin(u*.009)+.0012*u)*37);
         const vel=clamp((.80-.36*vv+.11*pleat+.17*cc+shadow*.24+mottling)*belly);
         tone=10+floor(vel*9);
         radius*=1+belly*(-.23+.16*pleat);
       }
       if(u>304&&vv>.3) {
         const band=smooth(.25,.9,vv)*smooth(304,403,u);
         if(band>.12){tone=10+6*clamp(.05+band*.83+mottling);radius*=1-band*.13}
       }
       if(u<195&&abs(b)<.049)radius*=.31;
       if(rand()<.018&&l>.32){tone=rand()<.82?8:17;radius*=.85}
       if(rand()<.008&&belly>.3)tone=rand()<.6?1:8;
       if(u<60&&vv<-.18)radius*=.92;
       const pt=dot(3,x+(rand()-.5)*.29,y+(rand()-.5)*.27,z,radius,tone);
       if(pt&&j===0)dorsal.push(pt);
       if(pt&&j===floor(count))ventral.unshift(pt);
     }
   }
   // Mouth seam and the little tubercles on the rostrum.
   for(let k=0;k<=78;k++){
     const u=1+k*2.46;
     const row=spline(axis,u);
     const p=surface(row,seam(u));
     dot(4,...p,1.54,0);
     if(k>2){
       const hi=surface(row,seam(u)+.048);
       dot(4,...hi,1.17,k%7===0?17:18);
     }
   }
   for(let i=0;i<19;i++){
     const u=17+(i%7)*20+rand()*8;
     const p=surface(spline(axis,u),seam(u)-.11-.32*floor(i/7));
     dot(4,...p,2.86,2);
     dot(4,p[0]-.42,p[1]-.83,p[2]+1.1,1.66,i===2||i===15?26:8);
   }
   const eye=surface(spline(axis,207),-.161);
   const [ex,ey,ez]=eye;
   for(let k=0;k<28;k++){
     const t=k*TAU/28;
     dot(4,ex+cos(t)*9,ey+sin(t)*5.6+.24*cos(t)*9,ez+.2,1.95,1);
   }
   dot(4,ex,ey,ez+1,5.7,26);
   dot(5,ex+.1,ey+.2,ez+2,3.65,29);
   dot(6,ex-1.1,ey-1.2,ez+3,1.51,28);
   // The fins are curved sheets, with a leading edge and a scalloped trailing edge.
   function fin(layer,front,back,steps,depth,kind){
     const near=kind===1,tail=kind===2,far=kind===0;
     for(let i=0;i<=steps;i++){
       const t=i/steps, lead=bez(front,t), trailing=bez(back,t);
       const n=max(1,Math.round(hypot(lead[0]-trailing[0],lead[1]-trailing[1])/4.13));
       for(let j=0;j<=n;j++){
         const a=j/n,b=sin(a*PI);
         const bump=sin(t*PI)*(pow(1-a,4)*sin(t*PI*17)+pow(a,4)*sin(t*PI*25));
         const x=lerp(lead[0],trailing[0],a)+bump*(near?2.7:1.5);
         const y=lerp(lead[1],trailing[1],a)+bump*1.35;
         const z=lerp(lead[2],trailing[2],a)+sin(t*PI)*b*depth;
         const light=clamp((1-a)*.5+b*.03+sin(t*9+a*7)*.12+.25*t+.12*rand());
         let tone=far?10+light*7:tail?1+light*6:1+light*5;
         let rr=1.56+(rand()-.5)*.29;
         if(near){
           tone=1+clamp(.15+(1-a)*.72+sin(5*a+t*2.3)*.18-.28*(1-t))*6;
           if(a<.12+.33*sin(t*3.5)&&t>.09){tone=12+light*6;rr*=.91}
           if(a>.91&&t>.13)tone=10+t*3;
         }
         if(tail){
           const q=.43+.16*sin(t*4.5)+.07*sin(t*13);
           if(a<q)tone=10+clamp(.26+.47*(1-a/q)+.12*sin(t*13)+rand()*.1)*7;
           if(a>.94)tone=0;
         }
         if((near||tail)&&rand()<.034&&t>.4)tone=rand()>.1?17:26;
         if(far)rr*=.89;
         if(j===n||!j)rr*=.96;
         const pt=dot(layer,x,y,z,rr,tone,near?t:far?-.65*t:0);
         if(near&&j===0)tops.push(pt);
         if(near&&j===n)bottoms.unshift(pt);
       }
     }
   }
   fin(1,[[211,260,-21],[187,341,-42],[133,397,-72],[79,446,-108]],
     [[293,304,-19],[252,365,-46],[172,441,-81],[79,446,-108]],50,16,0);
   fin(2,[[398,230,-15],[430,239,-7],[448,250,-22],[483,242,-32]],
     [[464,303,-28],[465,280,-34],[464,256,-28],[483,242,-32]],32,8,3);
   fin(2,[[573,387,-51],[537,305,-70],[626,235,-106],[501,170,-106]],
     [[646,319,-32],[649,236,-49],[623,193,-89],[501,170,-106]],55,15,2);
   fin(2,[[590,393,-48],[650,423,-21],[705,361,6],[741,428,37]],
     [[646,319,-32],[666,332,-26],[704,302,12],[741,428,37]],40,24,2);
   fin(5,[[283,254,132],[223,318,158],[358,476,168],[451,504,158]],
     [[283,254,132],[382,277,141],[332,392,161],[451,504,158]],74,28,1);

   function wake(curve,n,width,size,kind){
     for(let j=0;j<n;j++){
       const f=rand(),[x,y,z]=bez(curve,f);
       const spread=width*(.2+.8*sin(f*PI))*(rand()-.5)*rand();
       const px=x+(rand()-.5)*width*.93;
       const py=y+spread;
       const r=size*(.15+.75*rand()**2);
       const tone=rand()<.037?25+rand()*2:kind===0?20+rand()*4:kind===1?13+rand()*4:4+rand()*3;
       dot(0,px,py,z,r,tone,0,1);
     }
   }
   wake([[85,299,-98],[191,454,-78],[551,552,-78],[739,269,-117]],490,116,1.78,0);
   wake([[116,100,-103],[260,23,-105],[421,154,-96],[499,253,-140]],216,86,1.65,1);
   wake([[389,371,-59],[545,418,-48],[651,515,-84],[749,406,-39]],240,105,1.86,2);
   wake([[46,176,-76],[57,290,-79],[105,366,-82],[166,347,-92]],82,70,1.36,0);
   // Short runs of pearls follow the local flow around the flukes.
   function current(curve,n,ink,width,spacing){
     for(let i=0;i<n;i++){
       const q=i/n,phase=sin(q*PI);
       if(rand()>.54+.43*phase)continue;
       const [x,y,z]=bez(curve,q);
       const r=(.48+rand()*.58)*pow(phase,.6)*width;
       dot(0,x+(rand()-.5)*spacing,y+(rand()-.5)*spacing,z,r,rand()<.035?26:ink,0,.18);
     }
   }
   current([[12,212,-55],[97,522,-66],[389,476,-30],[578,398,-69]],163,15,1.55,3);
   current([[14,222,-44],[97,520,-50],[372,511,-53],[600,384,-72]],162,22,1.09,3);
   current([[356,477,-75],[605,488,-62],[694,531,10],[733,355,-21]],92,22,1.28,3.4);
   current([[343,451,-65],[604,475,-71],[719,500,21],[736,351,-25]],105,16,1.03,2.4);
   current([[31,146,-68],[77,-14,-51],[328,62,-46],[459,207,-62]],123,22,1.36,2.1);
   current([[53,101,-68],[114,-12,-58],[292,67,-30],[407,179,-55]],107,16,.97,3.2);
   // Accents catch the light just outside the wave.
   for(const [x,y,r] of [[42,269,2.2],[313,77,2.2],[406,151,2.3],[655,237,2.3],[546,489,2.5],[503,459,2.1],[180,411,2.2],[240,444,2.4]]){
     dot(6,x,y,4,r,26,0,1);
   }
   const outline=tops.concat(bottoms,tops.slice(0,1));
   const hull=dorsal.concat(ventral,dorsal.slice(0,1));
   function shadeMask(){
     lo.fill(W);hi.fill(0);above.fill(H);below.fill(0);
     for(let j=1;j<outline.length;j++){
       const a=outline[j-1],b=outline[j];
       const first=max(0,Math.ceil(min(a.y0,b.y0))),last=min(H,Math.ceil(max(a.y0,b.y0)));
       for(let y=first;y<last;y++){
         const x=a.x0+(b.x0-a.x0)*((y-a.y0)/(b.y0-a.y0));
         lo[y]=min(lo[y],x);
         hi[y]=max(hi[y],x);
       }
     }
     for(let j=1;j<hull.length;j++){
       const a=hull[j-1],b=hull[j];
       const first=max(0,Math.ceil(min(a.x0,b.x0))),last=min(W,Math.ceil(max(a.x0,b.x0)));
       for(let x=first;x<last;x++){
         const y=a.y0+(b.y0-a.y0)*((x-a.x0)/(b.x0-a.x0));
         above[x]=min(above[x],y);
         below[x]=max(below[x],y);
       }
     }
   }
   function burst(t,x,y){
     if(!isFinite(t+x+y))return;
     const spray=[];
     for(let i=0;i<115;i++){
       const a=TAU*rand(),speed=34+176*rand()**.63;
       spray.push({vx:cos(a)*speed,vy:sin(a)*speed*.74-42,life:.53+.81*rand(),radius:.6+1.89*rand()**1.8,
          tint:i%17===0?26:i%5===0?6:13+i%6});
     }
     waves.push({t,x:(x-ox)/scale,y:(y-oy)/scale,spray,reach:0,force:0});
     if(waves.length>3)waves.shift();
   }
   // Rasterise tiny circular splats into one reusable transparent buffer.
   // Arithmetic edge coverage keeps the smallest highlights from flickering.
   function splat(x,y,r,tint){
     const d=r+.54, x0=max(0,Math.ceil(x-d)),x1=min(W-1,floor(x+d));
     const y0=max(0,Math.ceil(y-d)),y1=min(H-1,floor(y+d));
     const r2=d*d,inv=1/(2.16*r+.05);
     const strength=min(1,r*1.55);
     for(let j=y0;j<=y1;j++){
       const yy=r2-(y-j)*(y-j),base=j*W;
       for(let i=x0;i<=x1;i++){
         const cov=yy-(i-x)*(i-x);
         if(cov<=0)continue;
         const k=base+i,alpha=min(1,cov*inv)*strength;
         if(alpha>.994){pixels[k]=tint|0xff000000;continue}
         const back=pixels[k],opacity=alpha*255+(back>>>24)*(1-alpha);
         if(!back){pixels[k]=tint|(opacity<<24);continue}
         const s=alpha*255/opacity,v=1-s;
         pixels[k]=(opacity<<24)|(((back&255)*v+(tint&255)*s)|0)|
           ((((back>>8)&255)*v+((tint>>8)&255)*s)<<8)|
           ((((back>>16)&255)*v+((tint>>16)&255)*s)<<16);
       }
     }
   }
   function resize(w,h){
     w=max(1,Math.round(w)||1);h=max(1,Math.round(h)||1);
     if(frame&&w===W&&h===H&&canvas.width===w&&canvas.height===h)return;
     W=w;H=h;
     if(canvas.width!==W)canvas.width=W;
     if(canvas.height!==H)canvas.height=H;
     scale=min(W/760,H/580)*.948;
     ox=W/2;oy=H/2;
     frame=g.createImageData(W,H);pixels=new Uint32Array(frame.data.buffer);
     lo=new Float32Array(H);hi=new Float32Array(H);above=new Float32Array(W);below=new Float32Array(W);
   }
   resize(W,H);
   let last=-1,px=-1000,py=-1000,pressure=0;
   // Time is in seconds. Pointer and splash origins use backing-store pixels.
   function draw(t=0,mx=-1000,my=-1000,dark=false){
     const colors=palettes[dark?1:0],dt=last<0?.05:min(.09,max(.001,t-last));
     const pointed=mx>=0&&my>=0&&mx<W&&my<H;
     last=t;
     if(pointed){px=(mx-ox)/scale;py=(my-oy)/scale}
     pressure+=((pointed?1:0)-pressure)*(1-exp(-dt*10.5));
     const s1=sin(t*.74),s2=cos(t*.74);
     const yaw=.057*s1,pitch=-.071*s2,roll=.09+.032*sin(t*.81);
     const cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch);
     const cr=cos(roll),sr=sin(roll),stroke=sin(t*.8-.85);
     const swim=sin(t*.63),dy=11*swim;
     const time=t*1.44,limit=1+.11*(1-smooth(.4,.86,scale));
     for(let i=waves.length-1;i>=0;i--){
       const wave=waves[i],age=t-wave.t;
       if(age>1.4||age<0){waves.splice(i,1);continue}
       wave.reach=225*(1-exp(-age*1.58));
       wave.force=10.8*(1-smooth(.07,1.13,age))*smooth(0,.09,age);
     }
     pixels.fill(0);
     for(const p of points) {
       const bend=p.link*sin(t*1.26-p.u);
       let x=p.x+6*p.link*s1+stroke*13*p.flap;
       let y=p.y+30*bend-12*stroke*p.flap-p.link*67;
       let z=p.z+18*p.link*s2+42*p.flap*stroke;
       let r=p.r;
       if(p.drift){
         x+=sin(t*.44+p.phase)*17*p.drift;
         y+=cos(t*.64+p.phase)*11*p.drift;
         r*=.90-.17*p.drift+.24*sin(time+p.phase);
       }
       const zx=z*cy-x*sy,rx=x*cy+z*sy,ry=y*cp-zx*sp;
       const depth=(y*sp+zx*cp);
       const factor=2300/(2300-depth);
       let a=(rx*cr-ry*sr)*factor, b=(rx*sr+ry*cr)*factor+dy;
       p.x0=ox+a*scale;p.y0=oy+b*scale;
       if(!p.drift){
         const light=sin(p.u*8.9+p.y*.037-time*1.2+sin(p.u*3.5-p.z*.039+t*.85));
         if(light>.3)r*=1+.12*(light-.3);
         if(light<-.3)r*=1+.13*(light+.3);
       }
       for(let i=0;i<waves.length;i++){
         const wave=waves[i],dx=a-wave.x,dz=b-wave.y;
         const dist=sqrt(dx*dx+dz*dz+1),delta=dist-wave.reach;
         if(abs(delta)>47)continue;
         const waveFront=wave.force*bell(delta,19);
         a+=dx*waveFront/dist;b+=dz*waveFront/dist;r*=1+.02*waveFront;
       }
       if(pressure>.002){
         const dx=a-px, dz=b-py, q=dx*dx+dz*dz;
         if(q<12996){
           const range=1-q/12996, force=pressure*range*range;
           const power=force*(21+8*p.pulse)/sqrt(q+196);
           a+=dx*power-dz*force*.29;
           b+=dz*power+dx*force*.29;
           r*=1-.15*force;
         }
       }
       p.xx=ox+a*scale;p.yy=oy+b*scale;p.rad=r*factor*limit*scale;
     }
     shadeMask();
     for(let layer=0;layer<layers.length;layer++)for(let i=0;i<colors.length;i++){
       const vs=layers[layer][i],tint=colors[i];
       for(const p of vs){
         if(layer<5){
           const y=p.y0|0,x=p.x0|0;
           if(p.x0>lo[y]&&p.x0<hi[y])p.rad*=clamp(1-min(p.x0-lo[y],hi[y]-p.x0)/(3*scale));
           if(layer<3 && p.y0>above[x] && p.y0<below[x]){
             p.rad*=clamp(1-min(p.y0-above[x],below[x]-p.y0)/(3*scale));
           }
           if(p.rad<.1)continue;
         }
         splat(p.xx,p.yy,p.rad,tint);
       }
     }
     for(const wave of waves){
       const age=t-wave.t,s=(1-exp(-age*1.65))/.99;
       for(const q of wave.spray){
         const r=age/q.life;if(r>=1)continue;
         splat(ox+(wave.x+s*q.vx)*scale,oy+(wave.y+s*q.vy+74*age*age)*scale,
           q.radius*scale*1.17*smooth(0,.13,r)*(1-smooth(.32,1,r)),colors[q.tint]);
       }
     }
     g.putImageData(frame,0,0);
   }
   return {draw,resize,burst};
 };
})();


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
     longs=w>470?402:315;rings=w>470?54:42;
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
