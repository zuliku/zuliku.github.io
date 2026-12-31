'use strict'
// An independent, local-only interactive sample. All courses & tasks are fictional.
const $=id=>document.getElementById(id)
const paths={
 home:'M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v6H3zM14 15h7v6h-7z',
 books:'M3 4q5-1 9 2 4-3 9-2v15q-5-1-9 2-4-3-9-2zM12 6v15',
 tasks:'M4 12l2 2 4-5M4 19l2 2 4-5M4 5l2 2 4-5M14 5h7M14 12h7M14 19h7',
 reset:'M4 3v6h6M4 9a8.4 8.4 0 1 1-.3 5',
 calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM7 3v4M17 3v4M3 11h18',
 plus:'M12 5v14M5 12h14',
 back:'m15 5-7 7 7 7',next:'m9 5 7 7-7 7',x:'M5 5l14 14M19 5 5 19',
 check:'M5 12l5 5L20 6',arrow:'M4 12h15M13 6l6 6-6 6',
 edit:'M5 15 17 3l4 4-12 12-5 1zM14 6l4 4M12 21h9',
 time:'M12 3a9 9 0 1 0 .01 0M12 7v5l4 2',
 pin:'M12 22s-7-7-7-13a7 7 0 1 1 14 0c0 6-7 13-7 13M12 6a3 3 0 1 0 .01 0',
 list:'M4 6h16M4 12h16M4 18h16'
}
const icon=(n,s=17)=>`<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24"><path d="${paths[n]}"/></svg>`
const safe=s=>String(s).replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]))
const pages={home:'总览',books:'课程',tasks:'任务'}
const courses=[
 {name:'交互设计',room:'设计室 202',color:'mint',desc:'从纸上原型到可点击的界面'},
 {name:'影像叙事',room:'影棚 03',color:'sand',desc:'用一组镜头讲一个小故事'},
 {name:'创意编程',room:'机房 301',color:'blue',desc:'让图形跟随鼠标和声音变化'},
 {name:'传播心理',room:'研讨室 2',color:'rose',desc:'观察注意力与信息选择'},
 {name:'视觉传达',room:'画室 105',color:'lilac',desc:'练习海报中的色彩和版式'}
]
const periods=[['08:30','10:05'],['10:20','11:55'],['14:00','15:35'],['15:50','17:25']]
const weekdays=Array.from('一二三四五六日')
const slots=[[0,0,2],[0,2,0],[1,1,1],[1,3,3],[2,0,0],[2,2,4],[3,1,2],[3,2,1],[4,0,3],[4,3,4]]
const seed=[
 [0,'提交交互原型',21,false],[1,'街角短片分镜',22,false],[2,'粒子动画练习',23,false],
 [4,'海报配色提案',26,false],[3,'整理访谈提纲',28,false],[0,'绘制用户旅程图',19,true],
 [2,'复习数组与循环',20,true],[0,'记录可用性测试',24,false]
]
const TODAY=21,daysInMonth=31
const todayWeek=8
const monday=week=>19+(week-todayWeek)*7
const dayLabel=d=>d<=0?'9/'+(d+30):d>31?'11/'+(d-31):'10/'+d
const dayIndex=d=>(d+2)%7
const weekFrom=d=>Math.floor((d+2)/7)+5
const byDay=(a,b)=>a.d-b.d||b.id-a.id
const titleFor=(c)=>courses[c].name
const duration=i=>periods[i].join(' – ')
const getCourseTasks=i=>tasks.filter(t=>t.c===i).sort((a,b)=>a.done-b.done||byDay(a,b))
let tasks=[],seq=0,week=todayWeek,focusDay=TODAY,view='home',status='all',subject='all',detail=null,editing=null,noticeTimer,undo=null
const field=n=>$('taskForm').elements.namedItem(n)
const allPages=Object.keys(pages)
const nav=$('nav'),root=$('main'),panel=$('detail'),editor=$('editor')
nav.innerHTML=`<button class="nav-logo" data-view="home" title="返回总览" aria-label="ClassFlow 返回总览"><img src="../../assets/classflow.png" width="40" height="40" alt=""></button><div class="nav-links">${allPages.map(k=>`<button data-view="${k}" title="${pages[k]}">${icon(k,19)}${pages[k]}</button>`).join('')}</div>`
$('reset').innerHTML=icon('reset',15)+'重置'
editor.querySelector('.icon').innerHTML=icon('x')
field('subject').innerHTML=courses.map((c,i)=>`<option value="${i}">${c.name}</option>`).join('')
field('day').innerHTML=Array.from({length:daysInMonth},(_,j)=>`<option value="${j+1}">10 月 ${j+1} 日 · 周${weekdays[dayIndex(j+1)]}${j+1===TODAY?'（今天）':''}</option>`).join('')
function restore(){
 seq=0;tasks=seed.map(([c,title,d,done])=>({id:++seq,c,title,d,done}))
 week=todayWeek;focusDay=TODAY;view='home';subject=status='all';editing=detail=null
 render();root.scrollTop=0
}
function progress(list){
 const n=list.filter(t=>t.done).length,pct=list.length?Math.round(n/list.length*100):0
 return `<div class="progress"><div role="progressbar" aria-label="任务进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width:${pct}%"></span></div><small>已完成 ${n} / ${list.length}</small></div>`
}
const addButton=(text='添加任务')=>`<button class="main-btn" data-action="new">${icon('plus',16)}${text}</button>`
function taskRow(t){
 const c=courses[t.c], due=t.d===TODAY?'今天':t.d===TODAY+1?'明天':dayLabel(t.d)
 return `<div class="task ${c.color} ${t.done?'done':''}">
  <button role="checkbox" aria-checked="${t.done}" aria-label="${safe(t.title)}" data-toggle="${t.id}" class="box"><i>${icon('check',15)}</i></button>
  <button data-edit="${t.id}" class="task-name" title="编辑任务"><b>${safe(t.title)}</b><small><i class="dot"></i>${c.name}</small></button>
  <button data-edit="${t.id}" aria-label="编辑或删除 ${safe(t.title)}" class="due ${!t.done&&t.d<=TODAY?'urgent':''}"><span>${t.done?'已完成':(t.d<TODAY?'逾期 ':'')+due}</span>${icon('edit',14)}</button>
 </div>`
}
function chip(c,index,full=false){
 const item=courses[c]
 return `<button class="lesson ${item.color}" data-course="${c}" title="${item.name} · ${duration(index)} · ${item.room}">
   ${full?`<small>${duration(index)}</small>`:''}<strong>${item.name}</strong><span>${item.room}</span>
 </button>`
}
function schedule(){
 const first=monday(week)
 const head=`<div class="heading">
  <h2>${week===todayWeek?'本周课表':'课程表'}</h2>
  <div class="stepper"><button data-week="-1" aria-label="上一周" ${week===5?'disabled':''}>${icon('back',13)}</button>
    <strong>第 ${week} 周</strong><button data-week="1" aria-label="下一周" ${week===9?'disabled':''}>${icon('next',13)}</button>
  </div>
  <span class="space"></span>
  ${week===todayWeek?`<button class="subtle" data-view="books">全部课程 ${icon('next',12)}</button>`:'<button class="subtle" data-action="today">回到本周</button>'}
 </div>`
 const days=weekdays.slice(0,5).map((label,i)=>{
  const day=first+i
  return `<button class="weekday ${day===TODAY?'today':''} ${day===focusDay?'selected':''}" data-day="${day}" aria-label="${dayLabel(day)} 周${label}">周${label}<span>${dayLabel(day)}</span></button>`
 }).join('')
 const rows=periods.map(([a,b],period)=>`<div class="period"><b>${a}</b><span>${b}</span></div>`+
  Array.from({length:5},(_,day)=>{
   const cell=slots.find(([col,row])=>col===day&&row===period)
   return `<div class="slot ${first+day===TODAY?'today':''}">${cell?chip(cell[2],period):''}</div>`
  }).join('')).join('')
 return `<section class="card timetable">${head}<div class="week"><div class="period first">${icon('time',15)}</div>${days}${rows}</div>
  <div class="compact"><div class="strip">${days}</div><div class="mobile-lessons">${slots.filter(([d])=>d===focusDay-first).map(([,i,c])=>chip(c,i,true)).join('')}</div></div>
 </section>`
}
function calendar(){
 const dates=Array.from({length:35},(_,index)=>{
  const d=index-2
  if(d<1||d>daysInMonth)return '<span class="outside">'+(d<1?d+30:d-31)+'</span>'
  const due=tasks.filter(t=>t.d===d&&!t.done).length
  return `<button data-date="${d}" class="${weekFrom(d)===week?'inrange ':''}${d===TODAY?'now ':''}${due?'with-due':''}" aria-label="10 月 ${d} 日，${due} 个待办">${d}</button>`
 }).join('')
 return `<section class="card month"><div class="heading"><h2>2026 年 10 月</h2><span class="space"></span><button data-action="today" class="subtle">今天 · 21 日</button></div>
  <div class="dates">${weekdays.map(x=>'<small>'+x+'</small>').join('')}${dates}</div></section>`
}
function home(){
 const pending=tasks.filter(t=>!t.done).sort(byDay)
 return `<div class="overview">${schedule()}<section class="card upcoming">
  <div class="heading"><h2>临近 DDL</h2><button class="subtle" data-view="tasks">全部任务 ${icon('next',12)}</button><span class="space"></span><button class="plus" data-action="new" title="添加任务" aria-label="添加任务">${icon('plus',17)}</button></div>
  ${progress(tasks)}<div class="queue">${pending.length?pending.map(taskRow).join(''):'<p class="empty">任务已完成，今天可以早点休息。</p>'}</div>
 </section>${calendar()}</div>`
}
function library(){
 return `<section class="library">
   <div class="heading"><h1>我的课程</h1><span class="faded">${courses.length} 门课程</span><span class="space"></span>${addButton()}</div>
   <div class="catalog">${courses.map((c,i)=>`<article class="card ${c.color}">
    <button class="open-course" aria-label="查看${c.name}的课程任务" data-course="${i}"><span class="bookmark">${icon('books',20)}</span> <span class="space"></span>${icon('arrow',18)}</button>
    <h2>${c.name}</h2><p>${c.desc}</p>
    <div class="course-times">${slots.filter(([,j,k])=>k===i).map(([d,r])=>`<span>周${weekdays[d]} ${periods[r][0]}</span>`).join('')}</div>
    ${progress(getCourseTasks(i))}
   </article>`).join('')}</div>
  </section>`
}
function checklist(){
 const scoped=tasks.filter(t=>subject==='all'||t.c===Number(subject))
 const shown=scoped.filter(t=>status==='all'||t.done===(status==='done')).sort((a,b)=>a.done-b.done||byDay(a,b))
 return `<section class="checklist">
  <div class="heading"><h1>任务清单</h1><span class="space"></span>${addButton()}</div>
  <section class="card taskboard">
   <div class="filters"><div class="seg">${[['all','全部'],['pending','待完成'],['done','已完成']].map(([id,label])=>`<button aria-pressed="${status===id}" data-filter="${id}">${label}</button>`).join('')}</div>
   <select aria-label="按课程筛选" id="subject"><option value="all">全部课程</option>${courses.map((c,i)=>`<option value="${i}" ${subject===String(i)?'selected':''}>${c.name}</option>`).join('')}</select></div>
   ${progress(scoped)}
   <div>${shown.length?shown.map(taskRow).join(''):'<p class="empty">这里还没有符合条件的任务。</p>'}</div>
  </section></section>`
}
function drawDetail(){
 let markup
 if(detail.c!==undefined){
   let i=detail.c,c=courses[i],items=getCourseTasks(i)
   markup=`<div class="course-profile ${c.color}"><h2 id="detailTitle">${c.name}</h2><p>${c.desc}</p>
   <div class="place">${icon('pin',15)}${c.room}</div>
   <div class="sessions">${slots.filter(([,j,k])=>k===i).map(([d,r])=>`<span>周${weekdays[d]}  ${duration(r)}</span>`).join('')}</div>
   </div>${progress(items)}
   <div class="heading"><h2>课程任务</h2><span class="space"></span>${addButton()}</div>
   ${items.map(taskRow).join('')||'<p class="empty">还没有任务，添加第一项吧。</p>'}`
 }else{
  const d=detail.d, lessons=slots.filter(([col])=>col===dayIndex(d)),items=tasks.filter(t=>t.d===d)
  markup=`<h2 id="detailTitle">${dayLabel(d)} · 周${weekdays[dayIndex(d)]}</h2>
   <div class="day-lessons">${lessons.map(([,i,c])=>chip(c,i,true)).join('')||'<p class="empty">当天没有课程。</p>'}</div>
   <div class="heading"><h2>当天截止</h2><span class="space"></span>${d>0&&d<=31?addButton():''}</div>
   ${items.map(taskRow).join('')||'<p class="empty">当天没有截止的任务。</p>'}`
 }
 panel.innerHTML=`<div class="heading"><span class="eyebrow">${detail.c!==undefined?'课程详情':'当日安排'}</span><span class="space"></span><button class="icon" data-dismiss aria-label="关闭详情">${icon('x')}</button></div>${markup}`
}
function render(){
 const oldProgress=[...document.querySelectorAll('[role=progressbar] span')].map(el=>el.style.width)
 const sc=root.scrollTop,scroll=root.querySelector('.queue')?.scrollTop||0
 $('where').innerHTML=`<b>${pages[view]}</b><span>第 ${week} 周 · ${dayLabel(monday(week))} – ${dayLabel(monday(week)+6)}</span>`
 nav.querySelectorAll('.nav-links button').forEach(b=>{if(b.dataset.view===view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')})
 root.innerHTML=({home,books:library,tasks:checklist})[view]()
 root.scrollTop=sc
 if(root.querySelector('.queue'))root.querySelector('.queue').scrollTop=scroll
 if(detail)drawDetail()
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.querySelectorAll('[role=progressbar] span').forEach((el,i)=>{
   const from=oldProgress[i]
   if(from&&from!==el.style.width)el.animate?.([{width:from},{width:el.style.width}],{duration:320,easing:'cubic-bezier(.2,.8,.2,1)'})
 })
}
function openDetail(data){
 detail=data;drawDetail()
 if(!panel.open)panel.showModal()
 panel.scrollTop=0
}
function openEditor(t=null){
 editing=t
 const c=t?.c??detail?.c??(view==='tasks'&&subject!=='all'?Number(subject):0)
 const d=t?.d??(detail?.d>=1&&detail?.d<=31?detail.d:TODAY)
 $('taskTitle').textContent=t?'编辑任务':'添加任务'
 editor.querySelector('.remove').hidden=!t
 field('title').setCustomValidity('')
 field('title').value=t?.title||''
 field('subject').value=String(c)
 field('day').value=String(d)
 editor.showModal()
 field('title').focus()
}
function toast(label,restoreAction=null){
 clearTimeout(noticeTimer)
 undo=restoreAction
 const el=$('toast')
 ;(panel.open?panel:document.body).append(el)
 el.hidden=false;el.textContent=label
 if(undo)el.insertAdjacentHTML('beforeend','<button data-action="undo">撤销</button>')
 noticeTimer=setTimeout(()=>{el.hidden=true;undo=null},undo?4300:2100)
}
function clearToast(){
 clearTimeout(noticeTimer)
 undo=null
 const el=$('toast')
 el.hidden=true
 document.body.append(el)
}
function commit(text,onUndo){
 if($('toast').parentElement===panel)document.body.append($('toast'))
 render();toast(text,onUndo)
}
function redraw(){
 if($('toast').parentElement===panel)document.body.append($('toast'))
 render()
}
field('title').addEventListener('input',()=>field('title').setCustomValidity(''))
$('taskForm').addEventListener('submit',event=>{
 event.preventDefault()
 const title=field('title').value.trim(),c=Number(field('subject').value),d=Number(field('day').value)
 if(!title){field('title').setCustomValidity('请填写任务名称');field('title').reportValidity();return}
 const old=editing&&{...editing},active=editing??{id:++seq,done:false}
 Object.assign(active,{title,c,d})
 if(!editing)tasks.push(active)
 if(view==='tasks'){if(subject!=='all')subject=String(c);status='all'}
 editor.close()
 commit(old?'任务已更新':'任务已添加',()=>{if(old)Object.assign(active,old);else tasks=tasks.filter(x=>x!==active)})
 if(root.querySelector('.queue'))root.querySelector('.queue').scrollTop=0
})
panel.addEventListener('close',()=>{detail=null;clearToast()})
document.querySelectorAll('dialog').forEach(dialog=>dialog.addEventListener('click',e=>{
 if(e.target!==dialog)return
 const r=dialog.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
}))
document.addEventListener('change',e=>{if(e.target.id==='subject'){subject=e.target.value;redraw();$('subject').focus({preventScroll:true})}})
document.addEventListener('click',event=>{
 const b=event.target.closest('button')
 if(!b||b.disabled)return
 const key=b.dataset,n=v=>Number(key[v])
 if('dismiss'in key){b.closest('dialog').close();return}
 if(key.action==='undo'&&undo){undo();clearToast();redraw();return}
 if('view'in key){
   clearToast();view=key.view;subject=status='all';redraw();root.scrollTop=0
   root.animate?.([{opacity:.65,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:165})
   return
 }
 if('toggle'in key){
   const t=tasks.find(t=>t.id===n('toggle'))
   t.done=!t.done
   const kbd=event.detail===0
   commit(t.done?'任务已完成':'已移回待完成',()=>{t.done=!t.done})
   if(kbd){
     const area=panel.open?panel:root
     const target=area.querySelector(`[data-toggle="${t.id}"]`)||area.querySelector('[data-toggle]')||area.querySelector('[data-action="new"]')
     target?.focus({preventScroll:true})
   }
   return
 }
 if('filter'in key){status=key.filter;redraw();root.querySelector(`[data-filter="${status}"]`).focus({preventScroll:true});return}
 if('week'in key||key.action==='today'){
   week=key.action==='today'?todayWeek:Math.max(5,Math.min(9,week+n('week')))
   focusDay=week===todayWeek?TODAY:monday(week)+(week===5?3:0)
   redraw()
   if('week'in key)root.querySelector(`[data-week="${key.week}"]`)?.focus({preventScroll:true})
   return
 }
 if('day'in key){
   focusDay=n('day')
   if(b.closest('.strip')){redraw();root.querySelector(`.strip [data-day="${focusDay}"]`).focus({preventScroll:true})}
   else openDetail({d:focusDay})
   return
 }
 if('date'in key){
   const d=n('date')
   week=weekFrom(d);focusDay=monday(week)+Math.min(dayIndex(d),4)
   redraw();openDetail({d});return
 }
 if('course'in key){clearToast();openDetail({c:n('course')});return}
 if('edit'in key){clearToast();openEditor(tasks.find(t=>t.id===n('edit')));return}
 if(key.action==='new'){clearToast();openEditor();return}
 if(key.action==='delete'&&editing){
   const deleted=editing
   tasks=tasks.filter(t=>t!==editing);editor.close()
   commit('任务已删除',()=>tasks.push(deleted));return
 }
 if(key.action==='reset'){clearToast();$('confirm').showModal();return}
 if(key.action==='restore'){$('confirm').close();restore();toast('已恢复示例数据')}
})
restore()

