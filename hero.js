/* A small optical impression follows the visitor; the lettering and the
   three main paper masks stay registered. No scroll capture or idle loop. */
(() => {
 'use strict';
 const stage=document.querySelector('.collagePhrase');if(!stage)return;
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 const papers=[...stage.querySelectorAll('.collageArtwork')];
 const props=['--print-x','--print-y','--print-edge-x','--print-edge-y','--print-paper-x','--print-paper-y','--print-screen-x','--print-screen-y','--print-glow'];
 let pending=null,frame=0,touch=null;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const reset=()=>{
   if(frame)window.cancelAnimationFrame(frame);
   frame=0;pending=null;touch=null;
   for(const prop of props)stage.style.removeProperty(prop);
 };
 function paint(){
   frame=0;const p=pending;pending=null;
   if(!p||reduced?.matches){reset();return}
   let art,rect;
   for(const candidate of papers){
     const box=candidate.getBoundingClientRect();
     if(box.width>0&&box.height>0&&p.x>=box.left&&p.x<=box.right&&p.y>=box.top&&p.y<=box.bottom){art=candidate;rect=box;break}
   }
   if(!art){reset();return}
   const x=clamp((p.x-rect.left)/rect.width,0,1),y=clamp((p.y-rect.top)/rect.height,0,1);
   const scale=art.viewBox.baseVal.width<500?.66:1,dx=(x-.5)*8*scale,dy=(y-.5)*6*scale;
   const v=[dx,dy,-dx*.38,dy*.40,dx*.34,-dy*.36,dx*.65,dy*.65];
   v.forEach((n,i)=>stage.style.setProperty(props[i],n.toFixed(2)+'px'));
   stage.style.setProperty('--print-glow','.82');
   const glow=art.querySelector('radialGradient.printGlowGradient'),box=art.viewBox.baseVal;
   if(glow){glow.setAttribute('cx',(box.x+x*box.width).toFixed(1));glow.setAttribute('cy',(box.y+y*box.height).toFixed(1))}
 }
 function queue(e){
   if(reduced?.matches||!Number.isFinite(e.clientX+e.clientY))return;
   pending={x:e.clientX,y:e.clientY};
   if(!frame)frame=window.requestAnimationFrame(paint);
 }
 const passive={passive:true};
 stage.addEventListener('pointermove',e=>{if(e.pointerType!=='touch'||e.pointerId===touch)queue(e)},passive);
 stage.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){touch=e.pointerId;queue(e)}},passive);
 stage.addEventListener('pointerup',e=>{if(e.pointerType==='touch'&&e.pointerId===touch)reset()},passive);
 stage.addEventListener('pointercancel',reset,passive);
 stage.addEventListener('pointerleave',reset,passive);
 window.addEventListener('blur',reset);
 reduced?.addEventListener?.('change',reset);
})();
