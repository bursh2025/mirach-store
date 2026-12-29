// A persistent viewing mode, separate from the transient press-and-hold preview.
;(()=>{
 const films=products.filter(p=>p.clip)
 const clamp=value=>Math.max(0,Math.min(1,value))
 const clock=value=>'0:'+String(Math.floor(value)).padStart(2,'0')
 let current

 function openFilm(product,offset){
  if(current?.open)return
  const stage=document.createElement('dialog')
  current=stage
  stage.className='cinema'
  stage.setAttribute('aria-labelledby','filmHeading')
  stage.innerHTML=`
   <div class="filmVisual">
    <div class="filmLight"></div>
    <div class="filmScreen"></div>
    <div class="filmTop">
     <button type="button" class="filmSave" aria-label="Сохранить">${icon('fav',22)}</button>
     <span>MI.RA.CH.</span>
     <button type="button" class="filmClose" aria-label="Закрыть видео" autofocus>${icon('x',24)}</button>
    </div>
    <button type="button" class="filmPrev" aria-label="Предыдущий образ">${icon('prev')}</button>
    <button type="button" class="filmNext" aria-label="Следующий образ">${icon('next')}</button>
    <div class="filmStatus" role="status"></div>
   </div>
   <div class="filmActions">
    <div class="filmHeading">
     <h2 id="filmHeading">В движении</h2>
     <button type="button" class="filmPlay" aria-label="Воспроизвести">${icon('play',17)}</button>
    </div>
    <div class="filmTiming"><span></span><span></span></div>
    <div class="filmStrip">
     <img width="756" height="192" draggable="false" alt="">
     <i aria-hidden="true"></i>
     <input type="range" min="0" max="1000" value="0" step="1" aria-label="Позиция видео" aria-describedby="filmHelp">
    </div>
    <p id="filmHelp">Проведите по кадрам</p>
    <div class="filmProduct">
     <a aria-live="polite"><strong></strong><span></span></a>
     <button type="button">Примерить ${icon('next',20)}</button>
    </div>
   </div>`
  const get=selector=>$(selector,stage)
  const screen=get('.filmScreen'),strip=get('.filmStrip'),slider=get('input')
  const status=get('.filmStatus'),control=get('.filmPlay')
  const timing=get('.filmTiming span'),number=get('.filmTiming span+span')
  let video,item,anim,noticeTimer,drag,swiped

  function loading(busy){
   clearTimeout(noticeTimer)
   if(busy)noticeTimer=setTimeout(()=>{status.textContent='Загружаем видео…'},350)
   else status.textContent=''
  }
  function dispose(){
   cancelAnimationFrame(anim)
   loading(false)
   if(!video)return
   const old=video
   video=null
   old.pause()
   old.removeAttribute('src')
   old.load()
   old.remove()
  }
  function show(p,start=0){
   dispose()
   item=p
   const v=video=document.createElement('video')
   const live=()=>v===video&&stage.open
   v.muted=v.defaultMuted=v.playsInline=true
   v.setAttribute('webkit-playsinline','')
   v.preload='auto'
   v.disablePictureInPicture=true
   v.setAttribute('aria-hidden','true')
   v.poster=base+'images/'+p.photo+'.webp'
   get('.filmLight').style.backgroundImage='url("'+v.poster+'")'
   get('.filmSave').dataset.fav=p.id
   refresh()
   get('.filmProduct a').href=entry(p)
   get('.filmProduct strong').textContent=p.name
   get('.filmProduct span').textContent=cash(p.price)
   get('.filmStrip img').src=base+'film/'+p.id+'.webp'
   number.textContent=(films.indexOf(p)+1)+' / '+films.length
   screen.replaceChildren(v)
   let target=start||null,lastPosition=-1,scrub
   function paint(fraction){
    const position=Math.round(clamp(fraction)*1000)
    if(position===lastPosition)return
    lastPosition=position
    slider.value=position
    strip.style.setProperty('--position',position/10+'%')
    const frame=String(Math.min(6,Math.floor(position*7/1000)))
    if(strip.style.getPropertyValue('--frame')!==frame)strip.style.setProperty('--frame',frame)
    const label=v.duration?clock(fraction*v.duration)+' / '+clock(Math.round(v.duration)):'0:00'
    if(timing.textContent!==label){
     timing.textContent=label
     slider.setAttribute('aria-valuetext',label)
    }
   }
   function track(){
    if(!live()||v.paused)return
    if(target===null&&!v.seeking&&v.duration)paint(v.currentTime/v.duration)
    anim=requestAnimationFrame(track)
   }
   function playing(on){
    control.setAttribute('aria-label',on?'Пауза':'Воспроизвести')
    control.classList.toggle('isPlaying',on)
    cancelAnimationFrame(anim)
    if(on)track()
   }
   function error(){
    if(!live())return
    loading(false)
    playing(false)
    status.textContent='Видео недоступно. Нажмите ▶ для повтора'
   }
   function play(){
    if(v.error)v.load()
    loading(true)
    v.play()?.catch(err=>{
     if(!live()||err.name==='AbortError')return
     if(err.name!=='NotAllowedError')return error()
     loading(false)
     playing(false)
     status.textContent='Нажмите ▶ для просмотра'
    })
   }
   // Keep only the most recent destination during a fast drag. This avoids
   // restarting a keyframe decode on every pointer movement on mobile WebKit.
   function seek(){
    if(target===null||!v.duration||v.seeking)return
    const time=Math.min(v.duration-.02,target*v.duration)
    target=null
    v.currentTime=time
   }
   function moveTo(fraction){
    const value=clamp(fraction)
    if(Math.round(value*1000)===lastPosition)return
    target=value
    paint(value)
    seek()
   }
   // Keyboard and assistive controls keep native range input. Track pointer
   // coordinates directly as WebKit can emit only the first input in a drag.
   slider.oninput=()=>{if(!scrub)moveTo(slider.valueAsNumber/1000)}
   function slide(e){
    if(scrub?.id===e.pointerId)moveTo((e.clientX-scrub.left)/scrub.width)
   }
   slider.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    e.preventDefault()
    const {left,width}=slider.getBoundingClientRect()
    scrub={id:e.pointerId,left,width,resume:!v.paused}
    v.pause()
    slider.setPointerCapture?.(e.pointerId)
    slide(e)
   }
   slider.onpointermove=slide
   slider.onpointerup=slider.onpointercancel=slider.onlostpointercapture=e=>{
    if(scrub?.id!==e.pointerId)return
    if(e.type==='pointerup')slide(e)
    const {resume}=scrub
    scrub=null
    if(resume&&live()&&!document.hidden)play()
   }
   control.onclick=()=>v.paused?play():v.pause()
   v.onloadedmetadata=()=>{
    if(!live())return
    lastPosition=-1
    paint(target??0)
    seek()
   }
   v.onseeked=()=>{
    if(!live())return
    seek()
    if(v.paused)loading(false)
   }
   v.onplaying=()=>{if(live()){loading(false);playing(true)}}
   v.onwaiting=()=>{if(live()&&!v.paused)loading(true)}
   v.onpause=()=>{if(live()&&v.paused){loading(false);playing(false)}}
   v.onended=()=>{if(live()&&!document.hidden){v.currentTime=0;play()}}
   v.onerror=error
   v.src=base+p.clip
   paint(start)
   playing(false)
   play()
  }
  function next(step){
   show(films[(films.indexOf(item)+step+films.length)%films.length])
  }
  get('.filmPrev').onclick=()=>next(-1)
  get('.filmNext').onclick=()=>next(1)
  get('.filmClose').onclick=()=>stage.close()
  get('.filmProduct button').onclick=()=>{
   stage.close()
   quick(item.id)
  }
  screen.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return
   drag=e.clientX
   swiped=false
   screen.setPointerCapture(e.pointerId)
  }
  screen.onpointerup=e=>{
   if(!e.isPrimary||drag==null)return
   const dx=e.clientX-drag
   drag=null
   swiped=Math.abs(dx)>50
   if(swiped)next(dx>0?-1:1)
  }
  screen.onpointercancel=()=>{drag=null}
  screen.onclick=()=>{if(!swiped)control.click()}
  stage.onkeydown=e=>{
   if(e.target===slider)return
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault()
    next(e.key==='ArrowRight'?1:-1)
   }
  }
  stage.onclose=()=>{
   dispose()
   stage.remove()
   if(current===stage){
    document.body.classList.remove('cinemaOpen')
    current=null
   }
  }
  document.body.append(stage)
  document.body.classList.add('cinemaOpen')
  stage.showModal()
  show(product,offset)
 }
 document.addEventListener('click',e=>{
  const trigger=e.target.closest('[data-cinema]')
  if(!trigger)return
  const p=find(trigger.dataset.cinema)
  if(!p?.clip)return
  e.preventDefault()
  openFilm(p,clamp(Number(trigger.dataset.cinemaStart)||0))
 })
 addEventListener('pagehide',()=>current?.close())
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&current?.open)$('video',current)?.pause()
 })
})()
