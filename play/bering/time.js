(() => {
  'use strict';
  // Minutes relative to midnight in Big Diomede. Both local calendars are
  // computed from one UTC instant. The range never enters daylight saving time.
  const epoch=Date.UTC(2026,11,31,12,0,0),midnight=21*60;
  const $=id=>document.getElementById(id);
  const pad=n=>String(n).padStart(2,'0');
  const clocks=[$('west'),$('east')],pins=Array.from(document.querySelectorAll('.pin'));
  const jumps=[$('first'),$('second')],zones=[12,-9],marks=[0,midnight];
  const stage=document.querySelector('figure'),scrub=$('hour');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const coats=[$('amber'),$('ice')];
  const render=buildIslands($('land'),beringMesh,coats);
  let projection,topView=false,w=0,h=0,minutes=0,progressId=0,fxId=0;
  let holdUntil=0,lastTick=0,realTime=0,burst=null;
  function dateAt(offset,zone){
    const d=new Date(epoch+(offset+zone*60)*60000);
    const date=[d.getUTCFullYear(),pad(d.getUTCMonth()+1),pad(d.getUTCDate())].join('-');
    const time=pad(d.getUTCHours())+':'+pad(d.getUTCMinutes());
    return {time,date,iso:date+'T'+time+(zone<0?'-':'+')+pad(Math.abs(zone))+':00'};
  }
  function wait(delta){
    const hrs=Math.floor(delta/60),mins=delta%60;
    return [hrs?hrs+' 小时':'',mins?mins+' 分钟':''].filter(Boolean).join(' ');
  }
  function status(t){
    if(t<0)return '大岛再过 <b>'+wait(-t)+'</b> 就到新年';
    if(t<midnight)return '大岛已跨年，小岛还要等 <b>'+wait(midnight-t)+'</b>';
    if(t===midnight)return '小岛也到零点了。<b>新年快乐！</b>';
    return '两座岛都已进入 <b>2027 年</b>';
  }
  function place(el,p){el.style.left=100*p[0]+'%';el.style.top=100*p[1]+'%'}
  function size(force=false){
    const box=stage.getBoundingClientRect();
    if(!box.width||!box.height)return;
    if(!force&&Math.abs(w-box.width)<1&&Math.abs(h-box.height)<1)return;
    w=box.width;h=box.height;
    projection=render(w,h,topView);
    projection.pin.forEach((p,i)=>place(pins[i],p));
    place($('line'),projection.center);
    $('line').style.setProperty('--axis',(Math.PI/2+projection.lineAngle)+'rad');
    const scale=Math.min(2,window.devicePixelRatio||1);
    $('spark').width=Math.round(w*scale);$('spark').height=Math.round(h*scale);
    $('spark').getContext('2d').setTransform(scale,0,0,scale,0,0);
  }
  function paint(now){
    fxId=0;
    const ctx=$('spark').getContext('2d');ctx.clearRect(0,0,w,h);
    if(!burst||!projection||reduced.matches||document.hidden)return;
    const t=(now-burst.start)/1000;
    if(t>2.3){burst=null;return}
    const where=projection.pin[burst.side],x=where[0]*w,y=where[1]*h;
    const scale=Math.min(w*.154,h*.32,120);
    ctx.save();ctx.globalCompositeOperation='lighter';
    for(let j=0;j<3;j++){
      const u=(t-[0,.41,.69][j])/1.27;
      if(u<0||u>1)continue;
      const cx=x+scale*[0,.67,-.51][j],cy=y+scale*[-.18,.19,.44][j];
      const zoom=[.95,.60,.38][j]*scale;
      const c=burst.side?'#86e9ff':'#ffcc69';
      const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,zoom);
      glow.addColorStop(0,c+'88');glow.addColorStop(1,c+'00');
      ctx.globalAlpha=(1-u)**2;ctx.fillStyle=glow;ctx.fillRect(cx-zoom,cy-zoom,2*zoom,2*zoom);
      for(let k=0;k<38;k++){
        const a=(k/38+.075*j)*Math.PI*2,dist=(.56+.46*Math.abs(Math.sin(7*k+2*j)))*zoom;
        const pos=q=>[cx+Math.cos(a)*dist*(1-(1-q)**3),cy+Math.sin(a)*dist*(1-(1-q)**3)+zoom*q*q*.53];
        const p=pos(u),q=pos(Math.max(0,u-.062));
        ctx.strokeStyle=k%3===0?'#ffffff':c;ctx.fillStyle=ctx.strokeStyle;
        ctx.globalAlpha=(1-u)*(.68+.32*Math.cos(k+30*u));
        ctx.lineWidth=1.37;ctx.beginPath();ctx.moveTo(...q);ctx.lineTo(...p);ctx.stroke();
        ctx.fillRect(p[0],p[1],1.9,1.9);
      }
    }
    ctx.restore();fxId=requestAnimationFrame(paint);
  }
  function celebrate(side){
    $('announce').textContent=side?'小岛过零点了，两地都到了 2027 年。':minutes===0?'大岛过零点了。此刻小岛仍是 12 月 31 日凌晨 3 点。':$('message').textContent;
    if(reduced.matches||document.hidden)return;
    burst={side,start:performance.now()};
    const el=clocks[side];el.classList.remove('celebrate');
    void el.offsetWidth;el.classList.add('celebrate');
    if(!fxId)fxId=requestAnimationFrame(paint);
  }
  function settle(t,fire=false){
    const old=minutes;
    minutes=Math.max(-90,Math.min(1350,Math.round(t)));scrub.value=minutes;
    const clocksText=[];
    clocks.forEach((block,i)=>{
      const {iso,date,time}=dateAt(minutes,zones[i]);
      const clock=block.querySelector('time');
      const before=block.querySelector('strong');
      clock.setAttribute('datetime',iso);clock.textContent=time;
      const stamp=date.replaceAll('-','.');
      if(before.textContent!==stamp)before.textContent=stamp;
      clocksText.push((i===0?'大岛':'小岛')+' '+stamp+' '+time);
      const arrived=minutes>=marks[i];
      coats[i].style.opacity=arrived?String(.69+.28*Math.exp((marks[i]-minutes)/72)):'0';
      block.classList.toggle('arrived',arrived);pins[i].classList.toggle('arrived',arrived);
      jumps[i].setAttribute('aria-pressed',String(minutes===marks[i]));
    });
    if(burst&&minutes<marks[burst.side]){
      burst=null;clocks.forEach(el=>el.classList.remove('celebrate'));
    }
    $('message').innerHTML=status(minutes);
    scrub.setAttribute('aria-valuetext',clocksText.join('，')+'。'+$('message').textContent);
    scrub.parentElement.style.setProperty('--x',(minutes+90)/14.4+'%');
    if(minutes>=midnight&&(old<midnight||fire))celebrate(1);
    else if(minutes>=0&&(old<0||(fire&&minutes===0)))celebrate(0);
  }
  function stop(){
    if(progressId)cancelAnimationFrame(progressId);
    progressId=0;holdUntil=0;
    $('play').classList.remove('running');
    $('play').setAttribute('aria-label','自动演示两次跨年');$('play').title='自动演示两次跨年';
  }
  function tick(now){
    progressId=0;
    const dt=Math.min(125,Math.max(0,now-lastTick));lastTick=now;
    if(now>=holdUntil){
      const next=realTime+(realTime<0?58:realTime>midnight-24?44:120)*dt/1000;
      if(realTime<0&&next>=0){
        realTime=0;holdUntil=now+1780;settle(0,true);
      }else if(realTime<midnight&&next>=midnight){
        realTime=midnight;settle(midnight,true);stop();return;
      }else{
        realTime=next;
        if(Math.floor(next)!==minutes)settle(Math.floor(next));
      }
    }
    progressId=requestAnimationFrame(tick);
  }
  $('play').onclick=()=>{
    if(progressId){stop();return}
    if(minutes>=midnight||minutes===0)settle(-30);
    realTime=minutes;lastTick=performance.now();
    $('play').classList.add('running');
    $('play').setAttribute('aria-label','暂停演示');$('play').title='暂停演示';
    progressId=requestAnimationFrame(tick);
  };
  for(const b of jumps)b.onclick=()=>{stop();settle(Number(b.dataset.at),true)};
  scrub.addEventListener('input',()=>{stop();settle(Number(scrub.value))});
  scrub.addEventListener('pointerdown',stop);
  $('view').onclick=()=>{
    topView=!topView;
    $('view').setAttribute('aria-pressed',String(topView));
    $('view').querySelector('span').textContent=topView?'斜视':'俯视';
    size(true);
  };
  $('info').onclick=()=>{stop();$('notes').showModal()};
  $('notes').addEventListener('click',e=>{if(e.target===$('notes'))$('notes').close()});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){stop();burst=null}
  });
  let timer;
  function resize(){clearTimeout(timer);timer=setTimeout(()=>size(),120)}
  window.addEventListener('resize',resize);
  if(window.ResizeObserver)new ResizeObserver(resize).observe(stage);
  size();settle(0,true);
})();
