/* Optional touch controls for the single-player campaign. Load after nova.js. */
(() => {
  'use strict';
  const media = matchMedia('(pointer: coarse), (any-pointer: coarse)');
  if (!media.matches || document.getElementById('nova-touch-pause')) return;
  const byId = id => document.getElementById(id);
  const root = byId('game-container'), canvas = byId('game-canvas');
  const hud = byId('hud-endless'), row = byId('endless-skills-container');
  if (!root || !canvas || !hud || !row) return;
  const style = document.createElement('style');
  style.textContent = `
    #nova-touch-pause{display:none}
    #game-container[data-touch-flight] #game-canvas{touch-action:none}
    [data-touch-flight]:not([data-touch-steered]) #hud-endless::after{
      content:"拖动画面移动战机 · 自动射击";
      position:absolute;bottom:calc(80px + env(safe-area-inset-bottom));left:50%;
      transform:translateX(-50%);padding:6px 11px;border-radius:4px;color:#dbfafd;
      background:#081921da;font:500 12px/1.35 var(--ui-font-body);letter-spacing:.08em;
      white-space:nowrap;animation:nova-touch-hint 5s ease forwards;pointer-events:none
    }
    @keyframes nova-touch-hint{0%,80%{opacity:1}100%{opacity:0}}
    #game-container[data-touch-flight] .hud-endless-right{
      position:absolute;inset:auto 0 0 auto;min-width:0;max-width:none;
      padding:0;border:0;background:none;box-shadow:none;backdrop-filter:none;
      -webkit-backdrop-filter:none;transform:none;overflow:visible
    }
    [data-touch-flight] .hud-endless-right :is(.weapon-row,.hud-autofire),
    [data-touch-flight] #rotate-device-hint{display:none!important}
    [data-touch-flight] #hud-endless #endless-skills-container{
      position:absolute;bottom:max(12px,env(safe-area-inset-bottom));right:max(12px,env(safe-area-inset-right));
      top:auto;left:auto;transform:none;padding:0;background:none;border:0;box-shadow:none;
      width:max-content;gap:7px;pointer-events:none;align-items:end
    }
    [data-touch-flight] #endless-skills-container .skill-slot,
    [data-touch-flight] #nova-touch-pause{
      --signal:#8de8ee;
      display:flex!important;flex-flow:column;justify-content:center;align-items:center;gap:3px;
      box-sizing:border-box;min-width:0;min-height:0;width:clamp(48px,12vw,63px);
      height:clamp(53px,13vw,66px);padding:0;border-radius:10px 3px;border:1px solid #90dbe372;
      border-bottom:2px solid var(--signal);background:#0b171feb;color:var(--signal);
      font:650 12px/1.1 var(--ui-font-body);letter-spacing:.02em;box-shadow:0 3px 12px #0005;
      text-shadow:none;opacity:1;pointer-events:auto;touch-action:none;cursor:pointer;
      -webkit-tap-highlight-color:transparent;transition:background .12s
    }
    [data-touch-flight] #endless-skills-container .skill-slot::before{
      content:attr(data-command);display:block;position:static;inset:auto;background:none;
      width:auto;height:auto;transform:none;opacity:1;font-weight:700
    }
    [data-touch-flight] #endless-skills-container :is(.skill-slot .icon,.key-badge){display:none!important}
    [data-touch-flight] #endless-skills-container .label{
      display:block;position:static;font:500 11px/1.1 var(--ui-font-body);color:#e5ebec;text-shadow:none
    }
    [data-touch-flight] #endless-skills-container #endless-ult{--signal:#ffe095}
    [data-touch-flight] #endless-skills-container #endless-temp-skill{--signal:#d6b6ff}
    [data-touch-flight] #endless-skills-container #endless-temp-skill:is(.inactive,.is-empty){display:none!important}
    [data-touch-flight] #endless-skills-container .skill-slot:is(.cooling,.is-cooling,.charging,.is-charging){
      color:#b5bec5;border-color:#b0c4d252;background:#090e18b8
    }
    [data-touch-flight] #nova-touch-pause{
      position:absolute;bottom:max(12px,env(safe-area-inset-bottom));left:max(12px,env(safe-area-inset-left));
      width:44px;height:44px;border-color:#aabcc561;color:#e9e4da
    }
    [data-touch-flight] #endless-skills-container .skill-slot:active,
    [data-touch-flight] #nova-touch-pause:active{background:#255264;transform:scale(.95)}
    @media(max-width:767px),(max-height:600px){
      #game-container #char-select-screen.endless-mode.active{
        display:flex!important;justify-content:flex-start;align-items:stretch;
        flex-direction:column;overflow:auto!important;padding:12px!important;gap:10px
      }
      #char-select-screen.endless-mode :is(.p2-column,.select-center-vs,.lock-indicator,.tactical-select__operation){
        display:none!important
      }
      #char-select-screen.endless-mode .tactical-select__layout,
      #char-select-screen.endless-mode .p1-column,
      #char-select-screen.endless-mode .player-select-box{
        display:flex;flex-direction:column;flex:none!important;height:auto!important;min-height:0;
        overflow:visible;clip-path:none!important
      }
      #char-select-screen.endless-mode .tactical-select__header h2{font-size:1.5rem}
      #char-select-screen.endless-mode .player-box-content-split{display:flex;flex-wrap:wrap;justify-content:center;gap:10px}
      #char-select-screen.endless-mode .player-box-right{flex:1 1 220px;min-width:0}
      #char-select-screen.endless-mode .p1-roster-container{order:-1}
      #char-select-screen.endless-mode #p1-roster-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}
      #char-select-screen.endless-mode .tactical-select__lockbar{
        display:grid;position:sticky;bottom:0;z-index:4;grid-template-columns:1fr;
        background:#0b0d0e;padding:6px;flex:none
      }
      [data-touch-solo] #game-container #pause-screen:not(.hidden){max-height:100%;overflow:auto}
    }
    @media(min-width:570px){
      #char-select-screen.endless-mode #p1-roster-grid{grid-template-columns:repeat(4,minmax(0,1fr))!important}
    }
    @media(max-width:600px){
      [data-touch-solo] #app-wrapper{padding:0}
      [data-touch-solo] #app-wrapper #game-container{height:100vh;height:100dvh;max-height:none}
    }
  `;
  document.head.appendChild(style);
  const pause = document.createElement('button');
  pause.id='nova-touch-pause';
  pause.type='button';
  pause.setAttribute('aria-label','暂停游戏');
  pause.innerHTML='<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 2h3v12H3zm7 0h3v12h-3z"/></svg>';
  hud.appendChild(pause);
  const flying = () => media.matches && window.game?.state==='PLAYING' && window.game.selectedMode==='endless';
  const sync = () => {
    document.body.toggleAttribute('data-touch-solo',media.matches && window.game?.selectedMode==='endless');
    root.toggleAttribute('data-touch-flight',flying());
    if(window.game?.state==='CHAR_SELECT') root.removeAttribute('data-touch-steered');
  };
  const observer = new MutationObserver(sync);
  for (const el of [hud,byId('screen-overlay'),byId('pause-screen')]) {
    if(el) observer.observe(el,{attributes:true,attributeFilter:['class']});
  }
  window.addEventListener('DOMContentLoaded',sync);
  media.addEventListener?.('change',sync);
  sync();
  function tap(command) {
    if(!flying()) return;
    const code = command==='pause' ? 'KeyP' : window.game.controls?.p1?.[command];
    if(!code) return;
    for(const type of ['keydown','keyup']) {
      window.dispatchEvent(new KeyboardEvent(type,{code,cancelable:true}));
    }
    sync();
  }
  pause.addEventListener('click',()=>tap('pause'));
  for (const [id,command,label] of [
    ['skill1','skill1','技能一'],['skill2','skill2','技能二'],
    ['ult','ult','大招'],['temp-skill','tempSkill','道具']
  ]) {
    const slot=byId('endless-'+id);
    if(!slot) continue;
    slot.dataset.command=label;
    slot.setAttribute('role','button');
    slot.setAttribute('aria-label',label);
    slot.tabIndex=0;
    slot.addEventListener('pointerdown',e=>{
      if(e.button===0 && flying()) {e.preventDefault();tap(command);}
    });
    slot.addEventListener('click',e=>{if(e.detail===0)tap(command);});
    slot.addEventListener('keydown',e=>{
      if(e.code==='Space'||e.code==='Enter') {
        e.preventDefault();e.stopPropagation();
        if(!e.repeat) tap(command);
      }
    });
  }
  // A second finger can trigger a skill without releasing the active flight drag.
  row.addEventListener('touchend',e=>{if(flying())e.stopPropagation();},{passive:true});
  for(const type of ['touchstart','touchmove']) {
    canvas.addEventListener(type,e=>{
      if(!flying()) return;
      if(type==='touchstart')root.setAttribute('data-touch-steered','');
      if(e.touches.length<2 || !e.targetTouches.length) return;
      const point=e.targetTouches[0];
      if(e.touches[0].identifier===point.identifier) return;
      e.stopImmediatePropagation();e.preventDefault();
      canvas.dispatchEvent(new MouseEvent(type==='touchstart'?'mousedown':'mousemove',{
        clientX:point.clientX,clientY:point.clientY,bubbles:true
      }));
    },{capture:true,passive:false});
  }
  canvas.addEventListener('touchcancel',()=>{
    if(flying())window.dispatchEvent(new MouseEvent('mouseup'));
  },{passive:true});
})();
