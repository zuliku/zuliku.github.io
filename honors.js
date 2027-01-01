/* Only verified and cleared certificate files are entered in honorData. */
(() => {
 'use strict';
 const section=document.getElementById('honors'), data=document.getElementById('honorData');
 const collection=document.getElementById('honorCollection'),empty=document.getElementById('honorEmpty');
 const viewer=document.getElementById('honorViewer'),status=document.getElementById('honorStatus');
 if(!section||!data||!collection||!empty||!viewer||!status)return;
 let entries;
 try{entries=JSON.parse(data.textContent)}catch{return}
 if(!Array.isArray(entries))return;
 // Only images placed intentionally in the public, sanitized honors asset directory.
 const safeImage=s=>typeof s==='string'&&/^assets\/honors\/[a-zA-Z0-9][a-zA-Z0-9_-]*\.(?:webp|png|jpe?g)$/i.test(s);
 const clean=s=>typeof s==='string'?s.trim():'';
 const allowed=entries.filter(entry=>entry&&clean(entry.title)&&safeImage(entry.image));
 if(!allowed.length)return;
 const img=document.getElementById('honorImage'),title=document.getElementById('honorViewerTitle'),meta=document.getElementById('honorViewerMeta'),close=document.getElementById('honorClose');
 const fragment=document.createDocumentFragment();
 let opener=null;
 for(const entry of allowed){
  const name=clean(entry.title),detail=[clean(entry.issuer),clean(entry.date)].filter(Boolean).join(' · ');
  const card=document.createElement('a');card.className='honorCard';card.href=entry.image;card.target='_blank';card.rel='noopener noreferrer';
  const mount=document.createElement('span');mount.className='honorMount';
  const thumb=document.createElement('img');thumb.alt='';thumb.loading='lazy';thumb.decoding='async';thumb.src=entry.image;mount.append(thumb);
  const caption=document.createElement('span');caption.className='honorCaption';
  const label=document.createElement('strong');label.textContent=name;caption.append(label);
  if(detail){const small=document.createElement('small');small.textContent=detail;caption.append(small)}
  card.append(mount,caption);
  card.setAttribute('aria-label','查看证书：'+name);
  card.addEventListener('click',event=>{
   if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||typeof viewer.showModal!=='function'||viewer.open)return;
   event.preventDefault();opener=card;title.textContent=name;meta.textContent=detail;img.alt=name+'证书';img.src=entry.image;viewer.showModal();close.focus();
  });
  fragment.append(card);
 }
 collection.append(fragment);
 empty.hidden=true;collection.hidden=false;
 status.hidden=true;
 close.addEventListener('click',()=>viewer.close());
 viewer.addEventListener('click',e=>{if(e.target===viewer){const r=viewer.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)viewer.close()}});
 viewer.addEventListener('close',()=>{img.removeAttribute('src');opener?.focus({preventScroll:true});opener=null});
})();
