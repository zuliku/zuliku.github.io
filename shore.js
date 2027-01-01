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
